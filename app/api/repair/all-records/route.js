import dbConnect, { pool } from "../../../util/dbpg";
import { NextResponse } from "next/server";

export async function GET() {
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
