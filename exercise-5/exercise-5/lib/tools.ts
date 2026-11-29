import { tool } from 'ai';
import { z } from 'zod';
import { connectDB, Movie, User, Review } from './db';

// ==========================================
// 1. DATABASE CHAT TOOL (MongoDB Compass)
// ==========================================
export const databaseChatTool = tool({
  description:
    'Convert natural language queries into MongoDB operations on movies, users, or reviews collections. Supports filtering, sorting, and counting by genre.',
  parameters: z.object({
    collection: z.enum(['movies', 'users', 'reviews']).describe('Target MongoDB collection'),
    operation: z
      .enum(['find', 'count_by_genre'])
      .describe('Use "count_by_genre" to count movies grouped by genre, otherwise "find"'),
    filter: z
      .record(z.any())
      .optional()
      .describe(
        'MongoDB filter object. Examples: { "genre": { "$regex": "Sci-Fi", "$options": "i" } }, { "age": { "$gt": 25 } }, { "rating": { "$gt": 8.5 } }'
      ),
    limit: z.number().min(1).max(50).default(10).describe('Max documents to return'),
  }),
  execute: async ({ collection, operation, filter = {}, limit }) => {
    try {
      await connectDB();

      // Security validation: block unsafe operators
      const serialized = JSON.stringify(filter);
      if (serialized.includes('$where') || serialized.includes('$function')) {
        return { success: false, error: 'Unsafe query operator blocked.' };
      }

      if (operation === 'count_by_genre') {
        const counts = await Movie.aggregate([
          { $group: { _id: '$genre', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]);
        return {
          success: true,
          metadata: { collection: 'movies', operation, totalGroups: counts.length },
          results: counts,
        };
      }

      const modelMap = { movies: Movie, users: User, reviews: Review };
      const TargetModel = modelMap[collection];

      const results = await TargetModel.find(filter).limit(limit).lean();

      return {
        success: true,
        metadata: {
          collection,
          operation,
          filterApplied: filter,
          count: results.length,
        },
        results,
      };
    } catch (error: any) {
      return {
        success: false,
        error: `Database error: ${error.message}`,
      };
    }
  },
});

// ==========================================
// 2. MOVIE DATABASE TOOL (OMDb API + Cache)
// ==========================================
export const movieDatabaseTool = tool({
  description:
    'Fetch detailed movie info (plot, cast, ratings, poster, runtime) from OMDb API by title and year, search partial titles, recommend movies, and cache results in MongoDB.',
  parameters: z.object({
    title: z.string().describe('Movie title or keyword to search'),
    year: z.string().optional().describe('Optional release year, e.g. "2014"'),
    partialSearch: z
      .boolean()
      .default(false)
      .describe('Set true for partial title matching or keyword recommendations; false for exact title details'),
  }),
  execute: async ({ title, year, partialSearch }) => {
    try {
      await connectDB();
      const apiKey = process.env.OMDB_API_KEY;
      if (!apiKey) throw new Error('OMDB_API_KEY is missing in .env.local');

      // 1. Check MongoDB cache first for exact lookups
      if (!partialSearch) {
        const cacheFilter: any = { title: { $regex: `^${title}$`, $options: 'i' } };
        if (year) cacheFilter.year = Number(year);

        const cached = await Movie.findOne(cacheFilter).lean();
        if (cached) {
          return {
            success: true,
            source: 'mongodb_cache',
            movie: cached,
          };
        }
      }

      // 2. Call OMDb API (t= exact title, s= partial match search)
      const queryParam = partialSearch ? `s=${encodeURIComponent(title)}` : `t=${encodeURIComponent(title)}`;
      const yearParam = year ? `&y=${encodeURIComponent(year)}` : '';
      const url = `https://omdbapi.com{queryParam}${yearParam}&plot=full&apikey=${apiKey}`;

      const res = await fetch(url);
      if (res.status === 429) {
        return { success: false, error: 'OMDb API daily rate limit exceeded (1000 requests/day).' };
      }
      if (!res.ok) {
        throw new Error(`OMDb HTTP status ${res.status}`);
      }

      const data = await res.json();

      // 3. Handle "Movie not found!"
      if (data.Response === 'False') {
        return {
          success: false,
          error: data.Error || 'Movie not found.',
          hint: !partialSearch ? 'Try calling again with partialSearch: true' : undefined,
        };
      }

      // 4. Return list if partial search
      if (partialSearch) {
        return {
          success: true,
          source: 'omdb_search',
          totalResults: data.totalResults,
          matches: data.Search,
        };
      }

      // 5. Cache exact movie result in MongoDB Compass
      const savedMovie = await Movie.findOneAndUpdate(
        { imdbID: data.imdbID },
        {
          title: data.Title,
          year: parseInt(data.Year, 10) || 0,
          genre: data.Genre,
          rating: parseFloat(data.imdbRating) || 0,
          director: data.Director,
          description: data.Plot,
          cast: data.Actors,
          poster: data.Poster,
          runtime: data.Runtime,
          imdbID: data.imdbID,
          cachedAt: new Date(),
        },
        { upsert: true, new: true }
      ).lean();

      return {
        success: true,
        source: 'omdb_api_cached',
        movie: savedMovie,
      };
    } catch (error: any) {
      // Fallback: search local MongoDB cache if external API fails
      const fallback = await Movie.find({ title: { $regex: title, $options: 'i' } }).limit(5).lean();
      return {
        success: false,
        error: `OMDb API failed: ${error.message}`,
        fallbackCache: fallback,
      };
    }
  },
});

// ==========================================
// 3. DAD JOKES TOOL (icanhazdadjoke API)
// ==========================================
export const dadJokesTool = tool({
  description: 'Fetch a random dad joke or search dad jokes by keyword.',
  parameters: z.object({
    searchTerm: z.string().optional().describe('Optional topic/keyword for the joke (e.g., "movie", "computer")'),
  }),
  execute: async ({ searchTerm }) => {
    try {
      const endpoint = searchTerm
        ? `https://icanhazdadjoke.com{encodeURIComponent(searchTerm)}&limit=3`
        : 'https://icanhazdadjoke.com';

      const res = await fetch(endpoint, {
        headers: { Accept: 'application/json', 'User-Agent': 'AI-SDK-Exercise (student@example.com)' },
      });

      if (!res.ok) throw new Error(`Dad Joke API error: ${res.status}`);
      const data = await res.json();

      if (searchTerm) {
        return {
          success: true,
          jokes: data.results?.map((j: any) => j.joke) || [],
        };
      }

      return {
        success: true,
        joke: data.joke,
      };
    } catch (error: any) {
      return {
        success: false,
        fallbackJoke: "Why don't scientists trust atoms? Because they make up everything!",
        error: error.message,
      };
    }
  },
});
