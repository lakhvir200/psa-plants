import dbConnect, { pool } from "../../util/dbpg";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    // Ensure database connection pool is active
    await dbConnect();

    const result = await pool.query(`
      SELECT
        i.id,
        i.item_name,
        i.specification,
        i.unit,
        l.id AS location_id,
        COALESCE(l.name, 'Unassigned Location') AS location_name,
        
        -- Pull and average the rate from transactions table 't' for this location context
        COALESCE(AVG(CASE WHEN t.transaction_type = 'IN' THEN t.rate END), 0) AS rate,
        
        -- Aggregate explicit incoming inventory total for this specific location
        COALESCE(SUM(CASE WHEN t.transaction_type = 'IN' THEN t.quantity ELSE 0 END), 0) AS total_in,
        
        -- Aggregate explicit outgoing inventory total for this specific location
        COALESCE(SUM(CASE WHEN t.transaction_type = 'OUT' THEN t.quantity ELSE 0 END), 0) AS total_out,
        
        -- Complete accounting formula matching location matrix split:
        -- (Only apply legacy base opening_stock when location_id is null to avoid duplicate counting)
        (CASE WHEN l.id IS NULL THEN i.opening_stock ELSE 0 END
          + COALESCE(SUM(CASE WHEN t.transaction_type = 'IN' THEN t.quantity ELSE 0 END), 0)
          - COALESCE(SUM(CASE WHEN t.transaction_type = 'OUT' THEN t.quantity ELSE 0 END), 0)
        ) AS current_stock
      FROM items i
      -- Cross-join generates location matrix lines per item profile
      CROSS JOIN locations l
      -- Left join ties entries down directly to both item structural tracking and branch identity matching
      LEFT JOIN stock_transactions t ON t.item_id = i.id AND t.location_id = l.id
      GROUP BY 
        i.id, 
        i.item_name, 
        i.specification, 
        i.unit, 
        i.opening_stock,
        l.id,
        l.name
      -- Filters table to only reveal active branch combinations or base quantities
      HAVING COALESCE(SUM(CASE WHEN t.transaction_type = 'IN' THEN t.quantity ELSE 0 END), 0) > 0
          OR COALESCE(SUM(CASE WHEN t.transaction_type = 'OUT' THEN t.quantity ELSE 0 END), 0) > 0
          OR i.opening_stock > 0
      ORDER BY i.item_name ASC, location_name ASC
    `);

    return NextResponse.json(result.rows);
  } catch (err) {
    console.error("❌ Stock dashboard API aggregation breakdown failure:", err);
    return NextResponse.json(
      { error: "Internal Server Ledger Error", details: err.message }, 
      { status: 500 }
    );
  }
}