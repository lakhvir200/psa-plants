import { pool } from "../../util/dbpg"; // Ensure this matches your project path setup
import { NextResponse } from "next/server";

// 🔍 GET: Fetch all active locations sorted cleanly by name
export async function GET() {
  try {
    const result = await pool.query(
      "SELECT id, name FROM locations ORDER BY name ASC"
    );
    return NextResponse.json(result.rows);
  } catch (err) {
    console.error("Fetch Locations Error:", err);
    return NextResponse.json(
      { error: "Failed to load locations." },
      { status: 500 }
    );
  }
}

// 📥 POST: Write a unique new location into the master database
export async function POST(req) {
  try {
    const { name } = await req.json();

    if (!name || name.trim() === "") {
      return NextResponse.json(
        { error: "Location name field is required" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `INSERT INTO locations (name) 
       VALUES ($1) 
       RETURNING *`,
      [name.trim()]
    );

    return NextResponse.json(result.rows[0]);
  } catch (err) {
    console.error("Location Insertion Error:", err);
    
    // Catch PostgreSQL Unique Key Constraint violation (Code 23505)
    if (err.code === "23505") {
      return NextResponse.json(
        { error: "A location with this structural label already exists." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}