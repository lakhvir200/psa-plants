import { pool } from "../../../util/dbpg"; 
import { NextResponse } from "next/server";

export async function POST(req) {
  const client = await pool.connect();

  try {
    const body = await req.json();
    
    // Destructure all fields from your frontend payload
    const { 
      item_id, quantity, rate, transaction_type, 
      location_id, supplier_id, invoice_no, invoice_date, remarks 
    } = body;

    // Basic Validation
    if (!item_id || !quantity || !transaction_type || !location_id) {
      return NextResponse.json({ error: "Missing required transaction fields." }, { status: 400 });
    }

    // Calculate Amount
    const amount = Number(quantity) * Number(rate);

    await client.query("BEGIN");

    const txInsertQuery = `
      INSERT INTO stock_transactions 
      (item_id, quantity, rate, amount, transaction_type, location_id, supplier_id, invoice_no, invoice_date, remarks)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;

    const result = await client.query(txInsertQuery, [
      item_id,
      quantity,
      rate,
      amount,
      transaction_type,
      location_id,
      supplier_id || null,
      invoice_no || null,
      invoice_date || null,
      remarks || null
    ]);

    await client.query("COMMIT");
    
    return NextResponse.json(result.rows[0], { status: 201 });

  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Transaction Error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  } finally {
    client.release();
  }
}