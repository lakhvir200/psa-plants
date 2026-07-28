import { pool } from "../../../../util/dbpg"; 
import { NextResponse } from "next/server";

export async function PUT(req, { params }) {
  const client = await pool.connect();

  try {
    const { id } = await params; 
    const body = await req.json();
    
    const item_id = body.item_id ?? body.itemId;
    const quantity = body.quantity;
    const rate = body.rate;
    const transaction_type = body.transaction_type ?? body.transactionType;
    const location_id = body.location_id ?? body.locationId; 
    const psa_id = body.psa_id ?? body.psaId;
    const supplier_id = body.supplier_id ?? body.supplierId;
    const invoice_no = body.invoice_no ?? body.invoiceNo;
    const invoice_date = body.invoice_date ?? body.invoiceDate;
    const remarks = body.remarks;

    if (!item_id || !quantity  || !transaction_type) {
      return NextResponse.json(
        { error: "Missing required core structural parameters." },
        { status: 400 }
      );
    }

    const computed_amount = (Number(quantity) || 0) * (Number(rate) || 0);

    // --- START ATOMIC TRANSACTION BLOCK ---
    await client.query("BEGIN");

    // 1. Look up old transaction
    const existingTxResult = await client.query(
      "SELECT item_id, quantity, transaction_type FROM stock_transactions WHERE id = $1 FOR UPDATE",
      [id]
    );

    if (existingTxResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: "Target transaction record row not found." },
        { status: 404 }
      );
    }

    const oldTx = existingTxResult.rows[0];
    const oldItemId = Number(oldTx.item_id);
    const oldQty = Number(oldTx.quantity);
    const oldType = oldTx.transaction_type;

    // 2. Reverse old stock allocation from items master table
    const reverseStockAdjustment = oldType === "IN" ? -oldQty : oldQty;
    await client.query(
      "UPDATE items SET opening_stock = opening_stock + $1 WHERE id = $2",
      [reverseStockAdjustment, oldItemId]
    );

    // 3. Verify stock limits
    const stockCheckResult = await client.query(
      "SELECT opening_stock FROM items WHERE id = $1 FOR UPDATE",
      [Number(item_id)]
    );

    if (stockCheckResult.rowCount === 0) {
      throw new Error("Target master registry item not found.");
    }

    const currentStockLevel = Number(stockCheckResult.rows[0].opening_stock);
    const newStockAdjustment = transaction_type === "IN" ? Number(quantity) : -Number(quantity);
    
    if (currentStockLevel + newStockAdjustment < 0) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: `Insufficient inventory balance.` },
        { status: 400 }
      );
    }

    // 4. ✅ FIXED: Update ONLY the stock balance on the items table
    await client.query(
      "UPDATE items SET opening_stock = opening_stock + $1 WHERE id = $2",
      [newStockAdjustment, Number(item_id)]
    );

    // 5. Save updates to the transaction record (including the new location_id)
    const updateQuery = `
      UPDATE stock_transactions
      SET
        item_id = $1,
        quantity = $2,
        rate = $3,
        amount = $4,
        transaction_type = $5,
        location_id = $6,
        psa_id = $7,
        supplier_id = $8,
        invoice_no = $9,
        invoice_date = $10,
        remarks = $11
      WHERE id = $12
      RETURNING *
    `;

    const updateValues = [
      Number(item_id),
      Number(quantity),
      Number(rate),
      computed_amount,
      transaction_type,
      // Fallback cleanly to null if no location is specified, allowing changes from '1'
      location_id !== undefined && location_id !== null && location_id !== "" ? Number(location_id) : null,
      psa_id || null,
      supplier_id ? Number(supplier_id) : null,
      invoice_no || null,
      invoice_date || null,
      remarks || null,
      id,
    ];

    const result = await client.query(updateQuery, updateValues);

    await client.query("COMMIT");
    // --- END ATOMIC TRANSACTION BLOCK ---

    return NextResponse.json(result.rows[0], { status: 200 });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Transaction Update Error:", err);

    if (err.code === "23503") {
      return NextResponse.json(
        { error: "Foreign Key check failed. The specified location_id does not exist." },
        { status: 400 }
      );
    }

    return NextResponse.json({ error: err.message }, { status: 500 });
  } finally {
    client.release();
  }
}