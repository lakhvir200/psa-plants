import dbConnect, { pool } from "../../../util/dbpg";
import { NextResponse } from "next/server";

export async function GET() {
  const result = await pool.query(`
    SELECT
      i.id,
      i.item_name,
      i.specification,
      i.unit,
      i.opening_stock +
      COALESCE(SUM(
        CASE 
          WHEN t.transaction_type = 'IN' THEN t.quantity
          WHEN t.transaction_type = 'OUT' THEN -t.quantity
        END
      ), 0) AS current_stock
    FROM items i
    LEFT JOIN stock_transactions t ON t.item_id = i.id
    GROUP BY i.id
    ORDER BY i.item_name
  `);

  return NextResponse.json(result.rows);
}