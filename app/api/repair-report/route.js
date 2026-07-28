import { put } from '@vercel/blob';
import dbConnect, { pool } from "../../util/dbpg";
import { NextResponse } from 'next/server';
import { PDFDocument } from "pdf-lib";
// import pool from "@/lib/db";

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
    repair_maint.repair_date DESC;`

    const result = await pool.query(query);

    return NextResponse.json(result.rows);
  } catch (err) {
    console.error("Failed to fetch service reports:", err);
    return NextResponse.json({ error: "Failed to fetch service reports" }, { status: 500 });
  }
}

// export async function GET() {
//   const { id } = context.params;

//   try {
//     await dbConnect();

//     const query = `
//       SELECT id, psa_id, service_date, file_url, remarks, created_at
//       FROM service_reports
      
//     `;
// //WHERE id = $1
//     const result = await pool.query(query);
// //, [id]
//     if (result.rows.length === 0) {
//       return NextResponse.json({ error: "Report not found" }, { status: 404 });
//     }

//     return NextResponse.json(result.rows[0]);
//   } catch (err) {
//     console.error("Failed to fetch service report:", err);
//     return NextResponse.json(
//       { error: "Internal Server Error" },
//       { status: 500 }
//     );
//   }
// }

// export async function POST(req) {
//   const formData = await req.formData();
//   const file = formData.get("file");
//   const psa_id = formData.get("psa_id");
//   const service_date = formData.get("service_date");
//   const remarks = formData.get("remarks") || null;

//   if (!file || file.type !== "application/pdf") {
//     return NextResponse.json({ error: "Only PDF files allowed" }, { status: 400 });
//   }

//   if (file.size > 5 * 1024 * 1024) {
//     return NextResponse.json({ error: "Max file size is 5MB" }, { status: 400 });
//   }
//   //console.log("Blob Token:", process.env.BLOB_READ_WRITE_TOKEN);
//   try {
//     // Upload to Vercel Blob storage
//     // const blob = await put(file.name, file, {
//       const blob = await put(`service-reports/${file.name}`, file, {
//         access: 'public',
//         token: process.env.BLOB_READ_WRITE_TOKEN,
//       });

//       // Save metadata to PostgreSQL
//       await dbConnect();
//       const query = `
//       INSERT INTO service_reports (psa_id, service_date, file_url, remarks)
//       VALUES ($1, $2, $3, $4)
//       RETURNING *
//     `;
//       const result = await pool.query(query, [
//         psa_id,
//         service_date,
//         blob.url,
//         remarks,
//       ]);

//       return NextResponse.json({
//         success: true,
//         file_url: blob.url,
//         inserted: result.rows[0],
//       });
//     } catch (err) {
//       console.error("Upload or DB insert failed:", err);
//       return NextResponse.json({ error: "Upload or DB insert failed" }, { status: 500 });
//     }
//   }


export async function POST(req) {
  const formData = await req.formData();
  let file = formData.get("file");

  const psa_id = formData.get("psa_id");
  const service_date = formData.get("service_date");
  const remarks = formData.get("remarks") || null;

  if (!file) {
    return NextResponse.json({ error: "File is required" }, { status: 400 });
  }

  // Size check only
  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: "Max file size is 5MB" }, { status: 400 });
  }

  try {
    let pdfFile = file;

    // 🔹 If NOT PDF → convert IMAGE to PDF
    if (file.type !== "application/pdf") {
      const imageBytes = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.create();

      let image;
      if (file.type === "image/png") {
        image = await pdfDoc.embedPng(imageBytes);
      } else {
        // jpg / jpeg / webp handled here
        image = await pdfDoc.embedJpg(imageBytes);
      }

      const page = pdfDoc.addPage([image.width, image.height]);
      page.drawImage(image, {
        x: 0,
        y: 0,
        width: image.width,
        height: image.height,
      });

      const pdfBytes = await pdfDoc.save();

      pdfFile = new File(
        [pdfBytes],
        file.name.replace(/\.[^/.]+$/, "") + ".pdf",
        { type: "application/pdf" }
      );
    }

    // 🔹 Upload PDF to Vercel Blob
    const blob = await put(`service-reports/${pdfFile.name}`, pdfFile, {
      access: "public",
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });

    // 🔹 Save to DB
    await dbConnect();
    const query = `
      INSERT INTO service_reports (psa_id, service_date, file_url, remarks)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;

    const result = await pool.query(query, [
      psa_id,
      service_date,
      blob.url,
      remarks,
    ]);

    return NextResponse.json({
      success: true,
      file_url: blob.url,
      inserted: result.rows[0],
    });

  } catch (err) {
    console.error("Upload failed:", err);
    return NextResponse.json(
      { error: "Upload or DB insert failed" },
      { status: 500 }
    );
  }
}