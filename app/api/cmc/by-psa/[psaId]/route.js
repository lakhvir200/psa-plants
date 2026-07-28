import dbConnect, { pool } from "../../../../util/dbpg";
import { NextResponse } from "next/server";

// This function runs when a GET request is made to /api/service-report/edit/:id
export async function GET(request, context) {
    const { psaId } = await context.params; // id from frontend route becomes psa_id here
    const psa_id = psaId; // optional clarity
    console.log("Fetching CMC reports for PSA ID:", psa_id);

    try {
        await dbConnect();
        const query = `
         SELECT 
        cmc_amc.*,
        cmc_reports.file_url
        FROM cmc_amc
        LEFT JOIN cmc_reports
        ON cmc_amc.start_date = cmc_reports.start_date
        AND cmc_amc.psa_id = cmc_reports.psa_id
        WHERE cmc_amc.psa_id = $1;
        `;
        const result = await pool.query(query, [psa_id]);
        return NextResponse.json(result.rows); // send array of records
    } catch (err) {
        console.error("Error fetching service reports:", err);
        return NextResponse.json(
            { error: "Failed to fetch service reports" },
            { status: 500 }
        );
    }
}
