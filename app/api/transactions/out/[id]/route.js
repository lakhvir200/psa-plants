import { pool } from "../../../../util/dbpg";
import { NextResponse } from "next/server";

export async function PUT(req, { params }) {
  const client = await pool.connect();

  try {
    const resolvedParams = await params;
    const id = resolvedParams.id;
    const {
      item_id,
      quantity,
      location_id,
      psa_id,
      invoice_no,
      invoice_date,
      remarks,
    } = await req.json();

    const newQty = Number(quantity);
    if (newQty <= 0) {
      return NextResponse.json({ error: "Quantity must be greater than 0." }, { status: 400 });
    }

    // --- START DATABASE TRANSACTION BLOCK ---
    await client.query("BEGIN");

    // 1. Fetch latest baseline rate for the requested item_id
    const rateQueryResult = await client.query(`
      SELECT rate FROM stock_transactions 
      WHERE item_id = $1 AND transaction_type = 'IN'
      ORDER BY created_at DESC, id DESC
      LIMIT 1
    `, [Number(item_id)]);

    const resolvedRate = rateQueryResult.rowCount > 0 ? Number(rateQueryResult.rows[0].rate) : 0.00;
    const computed_amount = newQty * resolvedRate;

    // 2. Fetch historical record state snapshot row configuration before modifying it
    const oldTxResult = await client.query(
      "SELECT item_id, quantity FROM stock_transactions WHERE id = $1 AND transaction_type = 'OUT' FOR UPDATE",
      [id]
    );

    if (oldTxResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Target historical stock-out entry not found." }, { status: 404 });
    }

    // 3. 🎯 ROW LOCK: Lock the target item's base row to serialize parallel operations safely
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

    // 4. 🎯 LEDGER AGGREGATION BALANCING:
    // Calculate the total inventory available EXCLUDING this current transaction row ($2).
    // This gives us the accurate baseline pool before applying the edited quantity change.
    const stockCheckResult = await client.query(`
      SELECT 
        (i.opening_stock + COALESCE(SUM(
          CASE 
            WHEN t.transaction_type = 'IN' THEN t.quantity
            WHEN t.transaction_type = 'OUT' THEN -t.quantity
            ELSE 0
          END
        ), 0)) AS live_current_stock
      FROM items i
      LEFT JOIN stock_transactions t ON t.item_id = i.id AND t.id != $2
      WHERE i.id = $1
      GROUP BY i.id, i.opening_stock;
    `, [Number(item_id), id]);

    const availablePoolStock = Number(stockCheckResult.rows[0]?.live_current_stock || 0);

    if (availablePoolStock < newQty) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: `Insufficient inventory for ${itemName}. Available limit (excluding this record): ${availablePoolStock} units.` },
        { status: 400 }
      );
    }

    // 5. 🎯 REMOVED MANUAL `UPDATE items SET opening_stock ...` STATEMENTS!
    // We do not decrement or increment `opening_stock`. Updating the `stock_transactions` 
    // table below dynamically handles it for subsequent ledger evaluations.

    // 6. Apply the final updates to your transaction log table
    const updateQuery = `
      UPDATE stock_transactions
      SET item_id = $1, quantity = $2, rate = $3, amount = $4,
          location_id = $5, psa_id = $6, invoice_no = $7, invoice_date = $8, remarks = $9
      WHERE id = $10 AND transaction_type = 'OUT'
      RETURNING *;
    `;

    const result = await client.query(updateQuery, [
      Number(item_id),
      newQty,
      resolvedRate,
      computed_amount,
      location_id ? Number(location_id) : 1,
      psa_id && psa_id.trim() !== "" ? psa_id.trim() : null,
      invoice_no || null,
      invoice_date || null,
      remarks || null,
      id
    ]);

    await client.query("COMMIT");
    // --- END DATABASE TRANSACTION BLOCK ---

    return NextResponse.json(result.rows[0], { status: 200 });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Stock Out PUT Error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  } finally {
    client.release();
  }
}