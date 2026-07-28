import dbConnect, { pool } from "../../util/dbpg";
import { NextResponse } from "next/server";
export async function GET() {

  console.log('api repiair')
  try {
    await dbConnect();
     const query = `
    SELECT 
     repair_maint.*, 
    hospital_data.customer_name, 
    hospital_data.specification, 
    hospital_data.model, 
    hospital_data.state, 
    hospital_data.city,
    hospital_data.service_hrs 
FROM  
    repair_maint
INNER JOIN  
    hospital_data 
ON  
   repair_maint.psa_id = hospital_data.psa_id 
ORDER BY   
    repair_maint.repair_date DESC;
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
