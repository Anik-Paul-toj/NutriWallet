/**
 * lib/db/dbConnect.ts
 *
 * Singleton MongoDB connection using Mongoose.
 * Caches the connection on the global object to avoid duplicate connections
 * during Next.js hot-reload in development.
 */

import mongoose from "mongoose";
import { env } from "@/config/env";

// ─── Types ────────────────────────────────────────────────────────────────────

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

// Extend the NodeJS global type so TypeScript knows about the cache.
declare global {
  // eslint-disable-next-line no-var
  var _mongooseCache: MongooseCache | undefined;
}

// ─── Cache ────────────────────────────────────────────────────────────────────

const cache: MongooseCache = global._mongooseCache ?? { conn: null, promise: null };

if (!global._mongooseCache) {
  global._mongooseCache = cache;
}

// ─── Connect ──────────────────────────────────────────────────────────────────

export async function dbConnect(): Promise<typeof mongoose> {
  // Return existing connection if available.
  if (cache.conn) {
    return cache.conn;
  }

  // Return the in-flight promise if a connection is already being established.
  if (!cache.promise) {
    const opts: mongoose.ConnectOptions = {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    };

    cache.promise = mongoose
      .connect(env.MONGODB_URI, opts)
      .then((m) => {
        console.log("[dbConnect] Connected to MongoDB Atlas");
        return m;
      })
      .catch((err) => {
        // Reset the promise on failure so the next call can retry.
        cache.promise = null;
        console.error("[dbConnect] MongoDB connection error:", err);
        throw err;
      });
  }

  cache.conn = await cache.promise;
  return cache.conn;
}
