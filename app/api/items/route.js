import { pool } from "../../util/dbpg"; // Using your centralized db pool import
import { NextResponse } from "next/server";

// ==========================================
// 1. GET ALL ITEMS WITH REAL-TIME LEDGER STOCK
// ==========================================
export async function GET() {
  try {
    // 🎯 UPDATED: Aggregates opening stock + IN transactions - OUT transactions
   const query = `
  SELECT 
    i.id, 
    i.item_name, 
    i.specification, 
    i.unit, 
    i.opening_stock,
    i.created_at,
    -- Safely grab the most recent location_id assigned to this item
    (
      SELECT location_id 
      FROM stock_transactions 
      WHERE item_id = i.id 
      ORDER BY created_at DESC, id DESC 
      LIMIT 1
    ) AS location_id,
    (i.opening_stock + COALESCE(SUM(
      CASE 
        WHEN t.transaction_type = 'IN' THEN t.quantity
        WHEN t.transaction_type = 'OUT' THEN -t.quantity
        ELSE 0
      END
    ), 0)) AS current_stock
  FROM items i
  LEFT JOIN stock_transactions t ON t.item_id = i.id
  GROUP BY i.id, i.item_name, i.specification, i.unit, i.opening_stock, i.created_at
  ORDER BY i.created_at DESC;
`; 
    const result = await pool.query(query);
    return NextResponse.json(result.rows, { status: 200 });
  } catch (err) {
    console.error("❌ GET Items Route Error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// ==========================================
// 2. INSERT NEW ITEM (POST)
// ==========================================
export async function POST(req) {
  try {
    const body = await req.json();
    const { item_name, specification, unit, opening_stock } = body; 

    // Strict validation
    if (!item_name || item_name.trim() === "") {
      return NextResponse.json(
        { error: "Missing required field: item_name is mandatory." },
        { status: 400 }
      );
    }

    // Prepare values 
    const finalItemName = item_name.trim();
    const finalSpecification = specification && specification.trim() !== "" ? specification.trim() : null;
    const finalUnit = unit && unit.trim() !== "" ? unit.trim() : "pcs";
    const finalStock = opening_stock !== undefined && opening_stock !== null ? Number(opening_stock) : 0; 

    const query = `
      INSERT INTO items (item_name, specification, unit, opening_stock)
      VALUES ($1, $2, $3, $4)
      RETURNING id, item_name, specification, unit, opening_stock, created_at;
    `;
    
    const values = [finalItemName, finalSpecification, finalUnit, finalStock]; 
    const result = await pool.query(query, values);

    return NextResponse.json(result.rows[0], { status: 201 });

  } catch (err) {
    console.error("❌ POST Items Route Error:", err);

    if (err.code === "23505") {
      return NextResponse.json(
        { error: "An item with this exact name and specification combination already exists." },
        { status: 409 }
      );
    }

    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}