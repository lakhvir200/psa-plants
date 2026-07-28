import { pool } from "../../../util/dbpg";
import { NextResponse } from "next/server";

export async function POST(req) {
  const client = await pool.connect();

  try {
    const {
      item_id,
      quantity,
      location_id,
      psa_id,
      invoice_no,
      invoice_date,
      remarks,
    } = await req.json();

    // 1. Core Validation
    if (!item_id || !quantity) {
      return NextResponse.json(
        { error: "Missing required fields: item_id and quantity are mandatory." },
        { status: 400 }
      );
    }

    const qtyNum = Number(quantity);
    if (qtyNum <= 0) {
      return NextResponse.json({ error: "Quantity must be greater than 0." }, { status: 400 });
    }

    // --- START DATABASE TRANSACTION BLOCK ---
    await client.query("BEGIN");

    // 2. Fetch the latest 'IN' rate for this item directly from stock_transactions
    const rateQueryResult = await client.query(`
      SELECT rate FROM stock_transactions 
      WHERE item_id = $1 AND transaction_type = 'IN'
      ORDER BY created_at DESC, id DESC
      LIMIT 1
    `, [Number(item_id)]);

    const resolvedRate = rateQueryResult.rowCount > 0 ? Number(rateQueryResult.rows[0].rate) : 0.00;
    const computed_amount = qtyNum * resolvedRate;

    // 3a. 🎯 ROW LOCK STEP: Lock the primary item record safely first without GROUP BY
    const lockCheck = await client.query(`
      SELECT item_name FROM items 
      WHERE id = $1 
      FOR UPDATE;
    `, [Number(item_id)]);

    if (lockCheck.rowCount === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Target item record row not found." }, { status: 404 });
    }

    const itemName = lockCheck.rows[0].item_name;

    // 3b. 🎯 AGGREGATION STEP: Safely run the ledger math while holding the row lock
    const stockCheck = await client.query(`
      SELECT 
        (i.opening_stock + COALESCE(SUM(
          CASE 
            WHEN t.transaction_type = 'IN' THEN t.quantity
            WHEN t.transaction_type = 'OUT' THEN -t.quantity
            ELSE 0
          END
        ), 0)) AS live_current_stock
      FROM items i
      LEFT JOIN stock_transactions t ON t.item_id = i.id
      WHERE i.id = $1
      GROUP BY i.id, i.opening_stock;
    `, [Number(item_id)]);

    const currentStock = Number(stockCheck.rows[0]?.live_current_stock || 0);

    if (currentStock < qtyNum) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: `Insufficient inventory for ${itemName}. Available limit: ${currentStock} units.` },
        { status: 400 }
      );
    }

    // 4. Insert transaction log using the auto-resolved rate
    const insertQuery = `
      INSERT INTO stock_transactions (
        item_id, quantity, rate, amount, transaction_type,
        location_id, psa_id, supplier_id, invoice_no, invoice_date, remarks
      )
      VALUES ($1, $2, $3, $4, 'OUT', $5, $6, NULL, $7, $8, $9)
      RETURNING *;
    `;

    const insertValues = [
      Number(item_id),
      qtyNum,
      resolvedRate,
      computed_amount,
      location_id ? Number(location_id) : 1,
      psa_id && psa_id.trim() !== "" ? psa_id.trim() : null,
      invoice_no || null,
      invoice_date || null,
      remarks || null,
    ];

    const result = await client.query(insertQuery, insertValues);

    await client.query("COMMIT");
    // --- END DATABASE TRANSACTION BLOCK ---

    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Stock Out POST Error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  } finally {
    client.release();
  }
}