import dbConnect, { pool } from "../../../../util/dbpg";
import { NextResponse } from "next/server";

// GET /api/service-report/[psaId]
export async function GET(request, context) {
    const { psaId } = await context.params;
    const psa_id = psaId;

    console.log("Fetching Service reports for PSA ID:", psa_id);

    try {
        await dbConnect();

        const query = `
      SELECT 
    sr.*,
    hd.service_hrs,
    (sr.current_hrs + hd.service_hrs) AS next_service_due
    FROM service_records sr

    JOIN hospital_data hd
    ON sr.psa_id = hd.psa_id

    WHERE sr.psa_id = $1

    ORDER BY sr.service_date DESC;
    
    `;

        const result = await pool.query(query, [psa_id]);

        if (!result.rows || result.rows.length === 0) {
            return NextResponse.json(
                { message: "No service records found", data: [] },
                { status: 200 }
            );
        }

        return NextResponse.json(result.rows);
    } catch (err) {
        console.error("Error fetching service reports:", err);

        return NextResponse.json(
            { error: "Failed to fetch service reports" },
            { status: 500 }
        );
    }
}