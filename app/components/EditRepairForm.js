'use client';

import React, { useState, useEffect } from 'react';
import { Box, Button, Stack, Grid } from "@mui/material";
import CheckBox from "../components/Checkbox";
import ReusableInput from "../components/inputField1";
import DatePickerField from "../components/Datepicker";

export default function EditRepairForm({ onClose, id, imageTitle, action, psa_id }) {

  const [repairData, setRepairData] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    // In ADD mode, only psa_id is required
    if (action === "add" && !psa_id) return;

    // In EDIT mode, an id is required
    if (action === "edit" && !id) return;

    const fetchData = async () => {
      try {
        setLoading(true);

        const endpoint =
          action === "add"
            ? `/api/psa/edit/${psa_id}`
            : `/api/repair/edit/${id}`;

        const response = await fetch(endpoint);
        if (!response.ok) throw new Error("Failed to fetch data");

        const data = await response.json();

        if (action === "add") {
          // ONLY use psa_id — ignore all other API fields
          setRepairData({
            psa_id: data.psa_id,
          });
        }

        if (action === "edit") {
          // Load full repair object
          setRepairData(data);
        }

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [psa_id, id, action]);


  if (loading) return <div>Loading...</div>;
  if (error) return <div style={{ color: "red" }}>{error}</div>;

  // ------------------- Handlers -------------------

  const handleChangeText = (event) => {
    const { name, value } = event.target;
    setRepairData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleChange = (e, value, name) => {
    setRepairData((prev) => ({
      ...prev,
      [name || e.target.name]: value ?? e.target.value,
    }));
  };

  const handleChangeCheckbox = (name, value) => {
    setRepairData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const url = action === "add" ? `/api/repair` : `/api/repair/edit/${id}`;
    const method = action === "add" ? "POST" : "PUT";

    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(repairData),
      });

      if (!response.ok) throw new Error("Failed to save repair data");

      alert(`Repair ${action === "add" ? "added" : "updated"} successfully!`);
      window.location.href = "/repair";

    } catch (error) {
      alert("Failed to save data. Please try again.");
      console.error(error);
    }
  };

  // ------------------- JSX -------------------

  return (
    <form onSubmit={handleSubmit}>
      <Grid container spacing={2} sx={{ display: 'flex' }}>

        {/* LEFT IMAGE BOX */}
        <Grid sx={{ width: "23%", display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Box>
            <img
              src="/images/MENTIS.jpg"
              alt="Repair"
              width={250}
              height={250}
              style={{ border: "1px solid #ccc", objectFit: "cover" }}
            />
          </Box>
        </Grid>

        {/* RIGHT FORM */}
        <Grid sx={{ width: '75%' }}>
          <Grid container spacing={2}>

            {/* Column 1 */}
            <Grid sx={{ width: '30%' }}>
              <Stack spacing={2}>
                <ReusableInput label="PSA ID" name="psa_id"
                  inputValue={repairData.psa_id || ""} fullWidth />

                <DatePickerField
                  label="Date of Repair"
                  name="repair_date"
                  value={repairData.repair_date || ""}
                  onChange={handleChange}
                  fullWidth
                />

                <ReusableInput
                  label="Fault Description"
                  name="fault_description"
                  onChange={handleChangeText}
                  inputValue={repairData.fault_description || ""}
                  fullWidth
                />
              </Stack>
            </Grid>

            {/* Column 2 */}
            <Grid sx={{ width: '30%' }}>
              <Stack spacing={2}>
                <ReusableInput
                  label="Status"
                  name="status"
                  onChange={handleChangeText}
                  inputValue={repairData.status || ""}
                  fullWidth
                />

                <ReusableInput
                  label="Spare Used"
                  name="spare_used"
                  onChange={handleChangeText}
                  inputValue={repairData.spare_used || ""}
                  fullWidth
                />

                <ReusableInput
                  label="Cost of Spares"
                  name="cost_of_spares"
                  onChange={handleChangeText}
                  inputValue={repairData.cost_of_spares || ""}
                  fullWidth
                />
              </Stack>
            </Grid>

            {/* Column 3 */}
            <Grid sx={{ width: '30%' }}>
              <Stack spacing={2}>
                <ReusableInput
                  label="Attended By"
                  name="attended_by"
                  onChange={handleChangeText}
                  inputValue={repairData.attended_by || ""}
                  fullWidth
                />
              </Stack>
            </Grid>

            {/* Wide Row */}
            <Grid sx={{ width: '95%' }}>
              <Stack spacing={2}>
                <ReusableInput
                  label="Action Taken"
                  name="action_taken"
                  onChange={handleChangeText}
                  inputValue={repairData.action_taken || ""}
                  multiline
                  rows={2}
                  fullWidth
                />

                <ReusableInput
                  label="Remarks"
                  name="remarks"
                  onChange={handleChangeText}
                  inputValue={repairData.remarks || ""}
                  multiline
                  rows={1}
                  fullWidth
                />
              </Stack>
            </Grid>

          </Grid>
        </Grid>

        {/* Buttons */}
        <Grid container justifyContent="flex-end" spacing={2} sx={{ width: '100%', marginTop: 2 }}>
          <Grid>
            <Button variant="contained" color="primary" type="submit">
              Submit
            </Button>
          </Grid>
          <Grid>
            <Button variant="outlined" color="secondary" onClick={onClose}>
              Close
            </Button>
          </Grid>
        </Grid>
      </Grid>
    </form>
  );
}
