import dbConnect, { pool } from "../../util/dbpg";
import { NextResponse } from "next/server";
export async function GET() {

  console.log('api repiair')
  try {
    await dbConnect();
    const query = `
    SELECT 
        rm.*,
        hd.customer_name,
        hd.specification,
        hd.state,
        hd.city
    FROM repair_maint rm
    INNER JOIN hospital_data hd 
        ON rm.psa_id = hd.psa_id
    INNER JOIN (
        -- Get only the latest record for each psa_id
        SELECT psa_id, MAX(repair_date) AS last_date
        FROM repair_maint
        GROUP BY psa_id
    ) t ON rm.psa_id = t.psa_id 
       AND rm.repair_date = t.last_date
    WHERE rm.status = 'Pending'
    ORDER BY rm.repair_date DESC;
`;


    const result = await pool.query(query);
    if (!result.rows.length) {
      return NextResponse.json(
        { message: "No data found" },
        { status: 404 }
      );
    }
    return NextResponse.json(result.rows, { status: 200 });
  } catch (error) {
    console.error("Database query error:", error.message);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    await dbConnect();

    const data = await request.json();

    const {
      psa_id,
      repair_date,
      fault_description,
      action_taken,
      status,
      spare_used,
      cost_of_spares,
      attended_by,
      remarks,
    } = data;

    if (!psa_id) {
      return NextResponse.json(
        { error: "Missing psa_id in request body" },
        { status: 400 }
      );
    }

    const query = `
      INSERT INTO public.repair_maint (
        psa_id,
        repair_date,
        fault_description,
        action_taken,
        status,
        spare_used,
        cost_of_spares,
        attended_by,
        remarks
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *;
    `;

    const values = [
      psa_id,
      repair_date || null,
      fault_description || null,
      action_taken || null,
      status || null,
      spare_used || null,
      cost_of_spares || null,
      attended_by || null,
      remarks || null,
    ];

    const result = await pool.query(query, values);

    return NextResponse.json(result.rows[0], { status: 201 });

  } catch (err) {
    console.error("Database Insert Error:", err.message);
    return NextResponse.json(
      { error: "Internal Server Error", details: err.message },
      { status: 500 }
    );
  }
}
