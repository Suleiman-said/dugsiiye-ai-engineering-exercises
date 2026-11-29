import mongoose, { Schema, model, models } from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI!;

if (!MONGODB_URI) {
  throw new Error('Please define the MONGODB_URI environment variable in .env.local');
}

export async function connectDB() {
  if (mongoose.connection.readyState >= 1) return;
  return mongoose.connect(MONGODB_URI);
}

// 1. Movies Schema (Supports DB Chat + OMDb API Cache)
const MovieSchema = new Schema({
  title: { type: String, required: true, index: true },
  year: { type: Number, required: true },
  genre: { type: String, required: true },
  rating: { type: Number, required: true },
  director: { type: String },
  description: { type: String },
  // OMDb extra cached fields
  cast: { type: String },
  poster: { type: String },
  runtime: { type: String },
  imdbID: { type: String, unique: true, sparse: true },
  cachedAt: { type: Date, default: Date.now },
});

// 2. Users Schema
const UserSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  age: { type: Number, required: true },
  favorite_genre: { type: String },
});

// 3. Reviews Schema
const ReviewSchema = new Schema({
  movie_id: { type: Schema.Types.ObjectId, ref: 'Movie', required: true },
  user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 10 },
  comment: { type: String },
  date: { type: Date, default: Date.now },
});

export const Movie = models.Movie || model('Movie', MovieSchema);
export const User = models.User || model('User', UserSchema);
export const Review = models.Review || model('Review', ReviewSchema);
