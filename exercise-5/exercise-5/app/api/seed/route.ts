import { NextResponse } from 'next/server';
import { connectDB, Movie, User, Review } from '@/lib/db';

export async function GET() {
  try {
    await connectDB();

    // Clear existing sample data to avoid duplicates
    await Promise.all([Movie.deleteMany({}), User.deleteMany({}), Review.deleteMany({})]);

    const movies = await Movie.insertMany([
      {
        title: 'Inception',
        year: 2010,
        genre: 'Sci-Fi, Action',
        rating: 8.8,
        director: 'Christopher Nolan',
        description: 'A thief who steals corporate secrets through dream-sharing technology.',
      },
      {
        title: 'Interstellar',
        year: 2014,
        genre: 'Sci-Fi, Drama',
        rating: 8.7,
        director: 'Christopher Nolan',
        description: 'A team of explorers travel through a wormhole in space to ensure humanity survival.',
      },
      {
        title: 'The Dark Knight',
        year: 2008,
        genre: 'Action, Crime',
        rating: 9.0,
        director: 'Christopher Nolan',
        description: 'Batman raises the stakes in his war on crime against the Joker.',
      },
      {
        title: 'Parasite',
        year: 2019,
        genre: 'Thriller, Drama',
        rating: 8.5,
        director: 'Bong Joon Ho',
        description: 'Greed and class discrimination threaten a newly formed symbiotic relationship.',
      },
    ]);

    const users = await User.insertMany([
      { name: 'Amina Hassan', email: 'amina@example.com', age: 28, favorite_genre: 'Sci-Fi' },
      { name: 'Omar Farah', email: 'omar@example.com', age: 22, favorite_genre: 'Action' },
      { name: 'Hodan Ali', email: 'hodan@example.com', age: 31, favorite_genre: 'Drama' },
    ]);

    await Review.insertMany([
      {
        movie_id: movies[0]._id,
        user_id: users[0]._id,
        rating: 9,
        comment: 'Mind-bending masterpiece!',
      },
      {
        movie_id: movies[2]._id,
        user_id: users[2]._id,
        rating: 10,
        comment: 'Best superhero film ever made.',
      },
    ]);

    return NextResponse.json({
      message: 'MongoDB Compass seeded successfully!',
      counts: { movies: movies.length, users: users.length, reviews: 2 },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
