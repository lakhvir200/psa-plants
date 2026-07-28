import { Pool } from "pg";

// Create a connection pool using DATABASE_URL
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    // Neon certificates are fully signed, so we can safely enforce 
    // validation (true) in production to eliminate security risks.
    rejectUnauthorized: process.env.NODE_ENV === "production",
  },
});

// Database connection check
export default async function dbConnect() {
  try {
    const client = await pool.connect();
    try {
      await client.query("SELECT NOW()");
    } finally {
      client.release();
    }
  } catch (err) {
    console.error("Database connection error:", err.stack);
  }
}