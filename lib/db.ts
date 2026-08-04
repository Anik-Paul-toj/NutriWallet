/**
 * lib/db.ts
 *
 * Convenience re-export so callers can import from "@/lib/db" directly.
 * All implementation lives in lib/db/dbConnect.ts.
 */

export { dbConnect as connectDB } from "@/lib/db/dbConnect";
