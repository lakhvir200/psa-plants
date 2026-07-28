'use client';
import React, { useState } from "react";
import { Box, Button, Grid, Typography, Paper, Stack } from "@mui/material";
import ReusableInput from "../components/inputField1";
import DatePickerField from "../components/Datepicker";
import { useRouter } from "next/navigation"; // A

export default function EditServiceReport({ onClose, id, service_date, remarks, imageTitle, action, psa_id }) {
  const router = useRouter();
  // console.log('from edit service form',id, imageTitle)
  const [file, setFile] = useState(null);
  const [fileURL, setFileURL] = useState("");
  const [progress, setProgress] = useState(0);

  const [form, setForm] = useState({
    psa_id: id,
    service_date: service_date,
    remarks: remarks
  });
  console.log(form)
  const handleSubmit = async () => {
  if (!file) return alert("Please choose a file");

  const formData = new FormData();
  formData.append("file", file);
  formData.append("psa_id", form.psa_id);
  formData.append("service_date", form.service_date);
  formData.append("remarks", form.remarks);

  const xhr = new XMLHttpRequest();
  xhr.open("POST", `/api/service-report`, true);

  xhr.upload.onprogress = (event) => {
    if (event.lengthComputable) {
      setProgress(Math.round((event.loaded / event.total) * 100));
    }
  };

  xhr.onload = () => {
    if (xhr.status === 200) {
      alert("File uploaded successfully!");

      setFile(null);
      setFileURL("");
      setForm({ psa_id: "", service_date: null, remarks: "" });
      setProgress(0);
      onClose();
    } else {
      alert("Failed to upload.");
    }
  };

  xhr.send(formData);
};

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;

    // Only size validation
    if (f.size > 5 * 1024 * 1024) {
      alert("Maximum file size is 5MB");
      e.target.value = null;
      return;
    }

    setFile(f);

    // Preview (PDF or Image)
    if (f.type.startsWith("image/")) {
      setFileURL(URL.createObjectURL(f));
    } else if (f.type === "application/pdf") {
      setFileURL(URL.createObjectURL(f));
    } else {
      setFileURL(null); // no preview for other types
    }
  };
  const handleDateChange = (e, value, name) => {
    setForm((prev) => ({
      ...prev,
      [name || e.target.name]: value ?? e.target.value,

    }));
  };
  const handleChangeText = (event) => {
    const { name, value } = event.target;
    setForm((prevState) => ({
      ...prevState,
      [name]: value,
    }));
  };
  return (
    <Box
      sx={{
        height: '100%',
        width: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'top',
        backgroundColor: '#f4f6f8', // optional: soft background
        px: 2,
      }}
    >
      <Grid
        container
        spacing={8}
        sx={{
          maxWidth: '900px',
          width: '100%',
          backgroundColor: '#fff',
          borderRadius: 2,
          boxShadow: 3,
          p: 3,
        }}
      >
        {/* Left Side: Thumbnail Preview */}

        <Grid item xs={12} md={8}>
          <Paper elevation={3} sx={{ height: '80%', width: '100%', p: 1 }}>
            <Typography variant="h6" mb={1} align="center">
              Preview
            </Typography>

            <Box sx={{ height: 'calc(100% - 40px)' }}>
              {fileURL ? (
                <embed
                  src={fileURL}
                  type="application/pdf"
                  width="100%"
                  height="100%"
                  style={{ borderRadius: 8 }}
                />
              ) : (
                <Box
                  sx={{
                    height: '100%',
                    width: "100%",
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    color: 'text.secondary',
                  }}
                >
                  <Typography variant="body2">No file selected</Typography>
                </Box>
              )}
            </Box>
          </Paper>
        </Grid>


        {/* Right Side: Upload Form */}
        <Grid item xs={12} md={7}>
          <Paper elevation={2} sx={{ p: 3 }}>
            <Stack spacing={3}>
              <Typography variant="h6" align="center">Upload Service Report</Typography>
              <ReusableInput
                label="PSA ID"
                name="psa_id"
                onChange={handleChangeText}
                inputValue={form.psa_id || ''}
                fullWidth
              />
              <DatePickerField
                label="Service Date"
                name="service_date"
                value={form.service_date || ""}
                onChange={handleDateChange}
                fullWidth
              />
              <ReusableInput
                label="Remarks"
                name="remarks"
                onChange={handleChangeText}
                inputValue={form.remarks || ''}
                fullWidth
              />
              <input
                type="file"
                accept="application/pdf"
                onChange={handleFileChange}
              />
              <Button variant="contained" color="primary" onClick={handleSubmit}>
                Upload
              </Button>
              {progress > 0 && (
                <progress value={progress} max="100" style={{ width: '100%' }}>
                  {progress}%
                </progress>
              )}
            </Stack>
          </Paper>
        </Grid>
      </Grid>
    </Box>

  );
}
