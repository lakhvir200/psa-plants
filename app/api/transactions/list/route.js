import { pool } from "../../../util/dbpg"
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const result = await pool.query(`
      SELECT
        st.id,
        st.created_at,
        st.item_id,       -- Included to make frontend edit matching 100% reliable
        st.quantity,
        st.rate,
        st.amount,
        st.transaction_type,
        st.location_id,
        st.invoice_no,
        st.invoice_date,
        st.remarks,
        st.psa_id,        -- 🆕 Added to return Bed IDs for Stock Out transactions
        st.supplier_id,   -- Included for completeness

        i.item_name,
        i.specification,

        s.supplier_name,
        
        hd.psa_id AS hospital_psa_ref -- Verify relation links are valid if needed

      FROM stock_transactions st

      LEFT JOIN items i
        ON i.id = st.item_id

      LEFT JOIN suppliers s
        ON s.id = st.supplier_id

      LEFT JOIN hospital_data hd
        ON hd.psa_id = st.psa_id -- 🆕 Safely join your hospital tracking table

      -- 💡 REMOVED: st.transaction_type = 'IN' constraint so both pages receive data
      ORDER BY st.created_at DESC
    `);

    return NextResponse.json(result.rows);
  } catch (err) {
    console.error("❌ Transaction List Fetch Error:", err);
    return NextResponse.json(
      { error: "Failed to compile transaction data registers." },
      { status: 500 }
    );
  }
}