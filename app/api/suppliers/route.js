import { pool } from "../../util/dbpg";
import { NextResponse } from "next/server";

export async function GET() {
  const result = await pool.query(
    `
    SELECT *
    FROM suppliers
    ORDER BY supplier_name
    `
  );

  return NextResponse.json(result.rows);
}

export async function POST(req) {
  try {
    const {
      supplier_name,
      contact_person, // 🆕 Added
      mobile,
      email,          // 🆕 Added
      address,        // 🆕 Added
      gst_no,
    } = await req.json();

    // Basic validation to protect database constraints
    if (!supplier_name || !supplier_name.trim()) {
      return NextResponse.json(
        { error: "Supplier name is required" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `
      INSERT INTO suppliers
      (
        supplier_name,
        contact_person,
        mobile,
        email,
        address,
        gst_no
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
      `,
      [
        supplier_name.trim(),
        contact_person || null,
        mobile || null,
        email || null,
        address || null,
        gst_no || null,
      ]
    );

    return NextResponse.json(result.rows[0]);
  } catch (err) {
    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}