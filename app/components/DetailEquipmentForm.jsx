'use client';

// import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react';
import CustomDataGrid from "../components/DataGrid";
//import Grid from '../components/DataGrid';
import { Box, TextField, Typography, Paper, Button, Stack, Grid } from "@mui/material";
import ReusableInput from "../components/InputField";
import CheckBox from "../components/Checkbox";
import VisibilityIcon from "@mui/icons-material/Visibility";

export default function EquipmentDetail({ psa_id, onClose, imageTitle }) {
  //   const router = useRouter();
  //   const { psa_id } = router.query;
  //console.log(psa_id, imageTitle)
  const [equipmentData, setEquipmentData] = useState({});
  const [error, setError] = useState(null);
  const [rows, setRows] = useState([]);
  const [columns, setColumns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedType, setSelectedType] = useState("");
  // console.log(psa_id)
  useEffect(() => {
    const fetchEquipmentData = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/psa/edit/${psa_id}`);
        if (!response.ok) {
          throw new Error("Failed to fetch equipment data");
        }
        const data = await response.json();
        setEquipmentData(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchEquipmentData();
  }, [psa_id]);
  // console.log(equipmentData)
  if (!equipmentData) return <div>Loading...</div>;

const fetchData = async (type) => {
  setSelectedType(type);
  setLoading(true);

  try {
    const res = await fetch(`/api/${type}/${psa_id}`);
    const data = await res.json();

    setRows(data);

    const hiddenColumns = ["id", "uploaded_at", "created_at", "is_active"];

    if (data.length > 0) {
      const dynamicColumns = Object.keys(data[0])
        .filter((key) => !hiddenColumns.includes(key))
        .map((key) => {
          const isDateColumn =
            key.toLowerCase().includes("date") &&
            data.some((row) => isIsoDate(row[key]));

          const isFileColumn =
            key.toLowerCase().includes("file") ||
            key.toLowerCase().includes("url");

          return {
            field: key,
            headerName: key.replace(/_/g, " ").toUpperCase(),
            flex: 1,

            // 📅 Format date
            valueFormatter: isDateColumn
              ? (value) => formatDate(value)
              : undefined,

            // 📄 File column → View button with icon
            renderCell: isFileColumn
              ? (params) =>
                  params.value ? (
                    <a
                      href={params.value}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        color: "#1976d2",
                        textDecoration: "none",
                        fontWeight: 500,
                      }}
                    >
                      <VisibilityIcon fontSize="small" />
                      View
                    </a>
                  ) : (
                    "No File"
                  )
              : undefined,
          };
        });

      setColumns(dynamicColumns);
    } else {
      setColumns([]);
    }
  } catch (err) {
    console.error(err);
    setRows([]);
    setColumns([]);
  } finally {
    setLoading(false);
  }
};
console.log(rows)
  
  // date detection helper
  const isIsoDate = (value) =>
    typeof value === "string" && !isNaN(Date.parse(value));

  const formatDate = (value) => {
    if (!value) return value;

    const d = new Date(value);
    if (isNaN(d)) return value;

    return `${String(d.getDate()).padStart(2, "0")}-${String(
      d.getMonth() + 1
    ).padStart(2, "0")}-${d.getFullYear()}`;
  };

  return (

    <Grid container spacing={2} sx={{ display: 'flex' }}>
      {/* Image Section */}
      <Grid sx={{ width: "12%", display: "flex", flexDirection: "column", alignItems: "left" }}>
        <Box>
          <img
            src="/images/MENTIS.jpg"
            alt={equipmentData.model}
            width={150}
            height={150}
            style={{ border: "1px solid #ccc", objectFit: "cover" }} // Optional styling
          />
        </Box>
      </Grid>

      {/* Input Fields Section */}
      <Grid sx={{ width: '75%' }}>
        <Paper sx={{ padding: 1 }}>
          <Grid container spacing={2}>
            {/* First Column */}
            <Grid sx={{ width: '30%' }}>
              <Stack spacing={1}>
                <Typography variant="body1"><strong>Customer Name:</strong> {equipmentData.customer_name}</Typography>
                <Typography variant="body1"><strong>State:</strong> {equipmentData.state}</Typography>

              </Stack>
            </Grid>

            {/* Second Column */}
            <Grid sx={{ width: '30%' }}>
              <Stack spacing={1}>
                <Typography variant="body1"><strong>City:</strong> {equipmentData.city}</Typography>
                <Typography variant="body1"><strong>Model:</strong> {equipmentData.model}</Typography>


              </Stack>
            </Grid>

            {/* Third Column */}
            <Grid sx={{ width: '30%' }}>
              <Stack spacing={1}>
                <Typography variant="body1">
                  <strong>Date of Installation:</strong> {new Date(equipmentData.date_of_installation).toLocaleDateString('en-GB')}
                </Typography>
                {/* <CheckBox name="ISACTIVE" label="Active" value={equipmentData.isactive} /> */}
                <Typography variant="body1">
                  <strong>ID:</strong> {equipmentData.psa_id}
                </Typography>
              </Stack>
            </Grid>

            {/* Additional Fields */}
            <Grid sx={{ width: '45%' }}>
              <Typography variant="body1"><strong>Specification:</strong> {equipmentData.specification}</Typography>
            </Grid>

            <Grid sx={{ width: '45%' }}>
              <Typography variant="body1"><strong>Remarks:</strong> {equipmentData.remarks}</Typography>
            </Grid>
          </Grid>
        </Paper>
      </Grid>

      {/* Sidebar and Placeholder Section */}
      <Grid container spacing={2} sx={{ width: '100%', }}>
        <Grid sx={{ width: '10%' }}>
          <Paper sx={{ height: '150%', padding: 2 }}>
            <Stack spacing={1} >
              <Button variant="contained" onClick={() => fetchData("repair-report/edit")}>
                Repair
              </Button>
              <Button variant="contained" onClick={() => fetchData("services/by-psa")}>
                Service
              </Button>
              <Button variant="contained" onClick={() => fetchData("cmc/by-psa")}>
                CMC
              </Button>
              <Button variant="contained" onClick={() => fetchData("documents")}>
                Documents
              </Button>
            </Stack>
          </Paper>
        </Grid>
        <Grid sx={{ width: '86%' }}>
          <Paper sx={{ height: '150%', padding: 2, width: '100%' }}>
            {/* <Typography variant="h1">This space is for Data Grid</Typography> */}
            <CustomDataGrid
              rows={rows}
              columns={columns}
              checkboxSelection={false}
              loading={loading}
            />
          </Paper>
        </Grid>
      </Grid>

      {/* Action Buttons */}
      {/* <Grid container justifyContent="flex-end" spacing={2} sx={{ width: '100%', marginTop: 2 }}>
        <Grid item>
          <Button variant="contained" color="primary" type="submit">
            Submit
          </Button>
        </Grid>
        <Grid item>
          <Button variant="outlined" color="secondary" onClick={onClose}>
            Close
          </Button>
        </Grid>
      </Grid> */}
    </Grid>





  );
}
