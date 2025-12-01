"use client";
import React, { useState, useEffect } from "react";
import CustomDataGrid from "../components/DataGrid.jsx";
import { Paper, Box, Button, TextField, CircularProgress } from "@mui/material";
import ReusableModal from "../components/DialogPopup";
import EditRepair from '../components/EditRepairForm.js';
import EquipmentDetail from '../components/DetailEquipmentForm.jsx';
import debounce from "lodash.debounce";
import ExportToExcelButton from '../components/ExportToExcelButton.jsx';

export default function RepairPage() {

  const [equipments, setEquipments] = useState([]);
  const [allEquipments, setAllEquipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");

  // modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [openDialogName, setOpenDialogName] = useState('');
  const [dialogContent, setDialogContent] = useState(null);

  const handleOpen = () => setIsModalOpen(true);
  const handleClose = () => setIsModalOpen(false);

  const handleSearch = (e) => {
    if (e.target.value.length === 0 || e.target.value.length > 2)
      setSearchText(e.target.value.toLowerCase());
  };

  // -------------------------
  // FETCH MAIN REPAIR RECORDS
  // -------------------------
  const fetchRepairs = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/repair");
      const data = await res.json();

      if (Array.isArray(data)) {
        const formatted = data.map((item, index) => ({
          id: item.id || index,
          ...item,
        }));

        setAllEquipments(formatted);
        setEquipments(formatted);
      }
    } catch (err) {
      console.error("Error fetching repairs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRepairs();
  }, []);

  // -------------------------
  //  LOCAL SEARCH FILTERING
  // -------------------------
  useEffect(() => {
    if (!searchText.trim()) {
      setEquipments(allEquipments);
      return;
    }

    const term = searchText.toLowerCase();

    const filtered = allEquipments.filter(item =>
      item.customer_name?.toLowerCase().includes(term) //||
     // item.fault_description?.toLowerCase().includes(term) ||
      //item.action_taken?.toLowerCase().includes(term) ||
      //item.psa_id?.toString().includes(term)
    );

    setEquipments(filtered);
  }, [searchText, allEquipments]);


  // -------------------------
  //   COLUMN DEFINITIONS
  // -------------------------
  const columnDefs = [
    { headerName: "ID", field: "psa_id", width: 70 },
    { headerName: "CUSTOMER NAME", field: "customer_name", width: 200 },

    {
      field: "repair_date",
      headerName: "Date",
      width: 100,
      renderCell: (params) => {
        if (!params.value) return "";
        const date = new Date(params.value);
        return `${String(date.getDate()).padStart(2, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${date.getFullYear()}`;
      },
    },

    { headerName: "Description", field: "fault_description", width: 180 },
    { headerName: "ACTION TAKEN", field: "action_taken", width: 300 },
    { headerName: "Status", field: "status", width: 100 },
    { headerName: "Spare used", field: "spare_used", width: 120 },
    { headerName: "Spares Cost", field: "cost_of_spares", width: 120 },
    { headerName: "Attended by", field: "attended_by", width: 120 },
    { headerName: "Remarks", field: "remarks", width: 150 },
  ];

  const initialColumnVisibility = {};

  const rows1 = equipments.map((item) => ({
    id: item.psa_id,
    ...item,
  }));

  // -------------------------
  //   CONTEXT MENU (RIGHT CLICK)
  // -------------------------
  const contextMenuItems = [
    {
      label: "Add Repair",
      action: (row) => {
        setDialogContent(
          <EditRepair
            psa_id={row.psa_id}
            action={'add'}
            onClose={handleClose}
          />
        );
        setOpenDialogName('Add Repair');
        handleOpen();
      }
    },
    {
      label: "Edit",
      action: (row) => {
        setDialogContent(
          <EditRepair
            id={row.id}
            action={'edit'}
            onClose={handleClose}
          />
        );
        setOpenDialogName('Edit Repair');
        handleOpen();
      }
    },
    {
      label: "View Detail",
      action: (row) => {
        setDialogContent(
          <EquipmentDetail psa_id={row.psa_id} onClose={handleClose} />
        );
        setOpenDialogName('View Detail');
        handleOpen();
      }
    }
  ];

  // -------------------------
  //  VIEW ALL REPAIR RECORDS
  // -------------------------
  const ViewAllRepairs = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/repair/all-records");
      const data = await res.json();

      if (Array.isArray(data)) {
        const formatted = data.map((item, index) => ({
          id: item.id || index,
          ...item,
        }));

        setAllEquipments(formatted);
        setEquipments(formatted);
      }
    } finally {
      setLoading(false);
    }
  };

  const exportData = rows1.map(({ id, ...rest }) => rest);

  return (
    <div style={{ marginLeft: "5px" }}>
      <h2>Repair Detail</h2>

      {loading ? (
        <CircularProgress />
      ) : (
        <Paper elevation={3} style={{ padding: "10px" }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" marginBottom="10px">
            <TextField
              label="Search"
              variant="outlined"
              size="small"
              style={{ width: "15%" }}
              onChange={handleSearch}
            />

            <Box display="flex" gap="10px">
              <Button onClick={ViewAllRepairs} variant="contained" color="secondary">
                All Repairs
              </Button>

              <Button onClick={fetchRepairs} variant="contained" color="secondary">
                Pending Repairs
              </Button>

              <ExportToExcelButton data={exportData} filename="repairs" label="Export to XLS" />
            </Box>
          </Box>

          <ReusableModal open={isModalOpen} onClose={handleClose} title={openDialogName}>
            {dialogContent}
          </ReusableModal>

          <CustomDataGrid
            rows={rows1}
            columns={columnDefs}
            checkboxSelection={false}
            initialColumnVisibility={initialColumnVisibility}
            contextMenuItems={contextMenuItems}
          />
        </Paper>
      )}
    </div>
  );
}
