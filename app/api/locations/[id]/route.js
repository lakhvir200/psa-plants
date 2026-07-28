import { pool } from "../../../util/dbpg";  // Verify path matches your setup
import { NextResponse } from "next/server";

// ✏️ PUT: Update an existing location name
export async function PUT(req, { params }) {
  try {
    const { id } = await params;
    const { name } = await req.json();

    // Validation
    if (!name || name.trim() === "") {
      return NextResponse.json(
        { error: "Location name is required" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `UPDATE locations 
       SET name = $1 
       WHERE id = $2 
       RETURNING *`,
      [name.trim(), id]
    );

    // If no row was found to update
    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: "Location record not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(result.rows[0]);
  } catch (err) {
    console.error("Location Update Error:", err);

    // Catch PostgreSQL Unique Key Constraint violation (Code 23505)
    if (err.code === "23505") {
      return NextResponse.json(
        { error: "A location with this name already exists." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}

// ❌ OPTIONAL DELETE: Remove a location if it's no longer used
export async function DELETE(req, { params }) {
  try {
    const { id } = params;

    const result = await pool.query(
      "DELETE FROM locations WHERE id = $1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: "Location record not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Location deleted successfully" });
  } catch (err) {
    console.error("Location Deletion Error:", err);
    
    // Catch foreign key violations if items/transactions are linked to this location
    if (err.code === "23503") {
      return NextResponse.json(
        { error: "Cannot delete location; it is currently tied to active stock entries." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}