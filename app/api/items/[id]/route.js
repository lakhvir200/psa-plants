import { pool } from "../../../util/dbpg"; 
import { NextResponse } from "next/server";

export async function PUT(req, { params }) {
  const client = await pool.connect();

  try {
    const { id } = await params; // Item ID from URL
    const body = await req.json();
    
    // Extract fields matching your frontend payload
    const { item_name, specification, unit, opening_stock, location_id } = body;

    if (!item_name) {
      return NextResponse.json({ error: "Item name is required." }, { status: 400 });
    }

    // --- START ATOMIC TRANSACTION ---
    await client.query("BEGIN");

    // 1. Update master item text fields
    const itemQuery = `
      UPDATE items
      SET item_name = $1, specification = $2, unit = $3, opening_stock = $4
      WHERE id = $5
      RETURNING *
    `;
    const itemValues = [
      item_name.trim(),
      specification && specification.trim() !== "" ? specification.trim() : null,
      unit || "pcs",
      opening_stock !== undefined ? Number(opening_stock) : 0,
      Number(id)
    ];
    const itemResult = await client.query(itemQuery, itemValues);

    if (itemResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }

    // 2. Update or Insert the location tracking entry inside stock_transactions
    if (location_id) {
      // Check if a transaction row already exists for this item
      const txCheck = await client.query(
        "SELECT id FROM stock_transactions WHERE item_id = $1 LIMIT 1",
        [Number(id)]
      );

      if (txCheck.rowCount > 0) {
        // Update the location on the existing transaction row(s)
        await client.query(
          "UPDATE stock_transactions SET location_id = $1 WHERE item_id = $2",
          [Number(location_id), Number(id)]
        );
      } else {
        // If no transaction row exists yet, insert an initial baseline entry
        const insertTxQuery = `
          INSERT INTO stock_transactions (item_id, quantity, rate, amount, transaction_type, location_id, remarks)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `;
        await client.query(insertTxQuery, [
          Number(id),
          opening_stock !== undefined ? Number(opening_stock) : 0,
          0, // Default rate
          0, // Default amount
          'IN', // Transaction type
          Number(location_id),
          'Initial entry baseline location assignment'
        ]);
      }
    }

    await client.query("COMMIT");
    // --- END ATOMIC TRANSACTION ---

    return NextResponse.json(itemResult.rows[0], { status: 200 });

  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Master Registry Update Error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  } finally {
    client.release();
  }
}