"use client";

import { useEffect, useState } from "react";
import axios from "axios";

export default function StockOutPage() {
  // All State Declarations
  const [transactions, setTransactions] = useState([]);
  const [items, setItems] = useState([]);
  const [hospitalData, setHospitalData] = useState([]);
  const [errors, setErrors] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [allTransactions, setAllTransactions] = useState([]);
  const [locations, setLocations] = useState([]);

  // Filter & Grid Sort States
  const [selectedPsaFilter, setSelectedPsaFilter] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const [form, setForm] = useState({
    item_id: "",
    quantity: "",
    rate: "",
    invoice_no: "",
    invoice_date: new Date().toISOString().split("T")[0],
    remarks: "",
    psa_id: "",
  });

  const resetForm = () => {
    setForm({
      item_id: "",
      quantity: "",
      rate: "",
      invoice_no: "",
      invoice_date: new Date().toISOString().split("T")[0],
      remarks: "",
      psa_id: "",
    });
    setErrors({});
    setEditingId(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => {
      const updatedForm = { ...prev, [name]: value };

      if (name === "item_id") {
        if (value === "") {
          updatedForm.rate = "";
        } else {
          const historicalPurchase = allTransactions.find(
            (t) => String(t.item_id) === String(value) && t.transaction_type === "IN"
          );

          if (historicalPurchase) {
            updatedForm.rate = Number(historicalPurchase.rate) || 0;
          } else {
            updatedForm.rate = 0;
          }
        }
      }
      return updatedForm;
    });

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const loadData = async () => {
    try {
      const [transactionRes, itemRes, hospitalRes, locationRes] = await Promise.all([
        axios.get("/api/transactions/list"),
        axios.get("/api/items"),
        axios.get("/api/psa"),
        axios.get("/api/locations"),
      ]);
      const rawLocations = locationRes.data;
      const normalizedLocations = Array.isArray(rawLocations)
        ? rawLocations
        : (rawLocations?.locations || rawLocations?.data || []);


      const rawTransactions = transactionRes.data || [];
      setAllTransactions(rawTransactions);
      setTransactions(rawTransactions.filter(t => t.transaction_type === "OUT"));
      setItems(itemRes.data || []);
      setHospitalData(hospitalRes.data || []);
      setLocations(normalizedLocations);
    } catch (err) {
      console.error("Error loading inventory layout modules:", err);
    }
  };
  console.log(items);
  useEffect(() => {
    loadData();
  }, []);

  const handleEditClick = (tx) => {
    setEditingId(tx.id);

    const matchedItem = items.find(i => i.id === tx.item_id || i.item_name === tx.item_name);

    setForm({
      item_id: matchedItem ? String(matchedItem.id) : "",
      quantity: tx.quantity || "",
      rate: tx.rate || "",
      invoice_no: tx.invoice_no || "",
      invoice_date: tx.invoice_date
        ? new Date(tx.invoice_date).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0],
      remarks: tx.remarks || "",
      psa_id: tx.psa_id || "",
    });
    setErrors({});
  };

  // Computations
  const totalEstimation = (Number(form.quantity) || 0) * (Number(form.rate) || 0);
  const totalQty = transactions.reduce((sum, t) => sum + Number(t.quantity || 0), 0);
  const totalValue = transactions.reduce((sum, t) => sum + Number(t.amount || 0), 0);

  // Sort Execution Logic Handler
  const requestSort = (key) => {
    let direction = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  // 1. Sort dropdown lists globally by Customer Name (A-Z)
  const sortedHospitalOptions = [...hospitalData].sort((a, b) => {
    const nameA = (a.customer_name || "").toLowerCase();
    const nameB = (b.customer_name || "").toLowerCase();
    return nameA.localeCompare(nameB);
  });

  // 2. Client-side Filter Calculation Matrix
  const filteredTransactions = transactions.filter((t) => {
    if (!selectedPsaFilter) return true;
    return String(t.psa_id || "").toLowerCase() === selectedPsaFilter.toLowerCase();
  });

  // 3. Grid Row Data Sorter Matrix Execution Engine
  const sortedTransactions = [...filteredTransactions].sort((a, b) => {
    if (!sortConfig.key) return 0;

    let valA, valB;

    if (sortConfig.key === "customer_name") {
      const matchA = hospitalData.find(h => String(h.psa_id) === String(a.psa_id));
      const matchB = hospitalData.find(h => String(h.psa_id) === String(b.psa_id));
      valA = (matchA?.customer_name || a.customer_name || "").toLowerCase();
      valB = (matchB?.customer_name || b.customer_name || "").toLowerCase();
    } else {
      valA = a[sortConfig.key];
      valB = b[sortConfig.key];
    }

    if (valA === undefined || valA === null) return 1;
    if (valB === undefined || valB === null) return -1;

    if (typeof valA === "number" && typeof valB === "number") {
      return sortConfig.direction === "asc" ? valA - valB : valB - valA;
    }

    valA = String(valA).toLowerCase();
    valB = String(valB).toLowerCase();

    if (valA < valB) return sortConfig.direction === "asc" ? -1 : 1;
    if (valA > valB) return sortConfig.direction === "asc" ? 1 : -1;
    return 0;
  });

  // Native Data Grid Excel Export Engine — Structured CSV Format
  // Native Data Grid Excel Export Engine — Structured CSV Format
  const handleExportToExcel = () => {
    if (sortedTransactions.length === 0) {
      alert("No dispatch records available to export!");
      return;
    }

    // Define column headers
    const headers = [
      "Date",
      "Item Name",
      "Specification",
      "Customer Name",
      "PSA / Bed ID",
      "Quantity",
      "Rate (INR)",
      "Total Amount (INR)",
      "Remarks"
    ];

    // Process and sanitize row values to prevent breakdown across columns
    const rows = sortedTransactions.map((t) => {
      const matchedHospital = hospitalData.find(h => String(h.psa_id) === String(t.psa_id));

      const rowData = [
        t.invoice_date ? new Date(t.invoice_date).toLocaleDateString() : "N/A",
        t.item_name || t.item_id || "",
        t.specification || "N/A",
        matchedHospital?.customer_name || t.customer_name || "N/A",
        t.psa_id || "Global",
        t.quantity || 0,
        t.rate || 0,
        t.amount || 0,
        t.remarks || ""
      ];

      // Escape quotes and wrap text fields containing commas in double quotes to force individual column cells
      return rowData.map(value => {
        const strValue = String(value).replace(/"/g, '""');
        return strValue.includes(",") || strValue.includes("\n") ? `"${strValue}"` : strValue;
      });
    });

    // Combine headers and data rows with standard line breaks
    const csvContent = [headers, ...rows].map(row => row.join(",")).join("\r\n");

    // '\uFEFF' is the UTF-8 Byte Order Mark (BOM). This explicitly tells Excel to open the file using UTF-8 encoding
    // so characters, symbols, and values align perfectly inside clean grid rows and columns.
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Stock_Out_Report_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const validate = () => {
    const newErrors = {};
    if (!form.item_id) newErrors.item_id = "Please select an item";
    if (!form.quantity || Number(form.quantity) <= 0) newErrors.quantity = "Valid quantity required";
    if (!form.invoice_date) newErrors.invoice_date = "Issue date required";

    const selectedItem = items.find(i => String(i.id) === String(form.item_id));
    if (selectedItem && !editingId) {
      const availableStock = Number(selectedItem.current_stock ?? selectedItem.opening_stock ?? 0);
      if (Number(form.quantity) > availableStock) {
        newErrors.quantity = `Exceeds inventory limit (${availableStock} available)`;
      }
    }
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const payload = {
      item_id: Number(form.item_id),
      quantity: Number(form.quantity),
      location_id: 1,
      psa_id: form.psa_id && form.psa_id.trim() !== "" ? form.psa_id.trim() : null,
      invoice_no: form.invoice_no || null,
      invoice_date: form.invoice_date || null,
      remarks: form.remarks || null,
    };

    try {
      setLoading(true);
      if (editingId) {
        await axios.put(`/api/transactions/out/${editingId}`, payload);
        alert("Stock dispatch updated successfully! ✏️");
      } else {
        await axios.post("/api/transactions/out", payload);
        alert("Stock dispatch registered successfully! 📦");
      }
      resetForm();
      await loadData();
    } catch (err) {
      alert(err.response?.data?.error || "Transaction process validation failure.");
    } finally {
      setLoading(false);
    }
  };

  const renderSortIndicator = (key) => {
    if (sortConfig.key !== key) return <span className="text-slate-300 ml-1">↕</span>;
    return sortConfig.direction === "asc" ? (
      <span className="text-orange-500 font-bold ml-1">↑</span>
    ) : (
      <span className="text-orange-500 font-bold ml-1">↓</span>
    );
  };

  const horizontalInputClass =
    "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500";

  return (
    <div className="relative min-h-screen bg-slate-50 p-4 pt-2">
      <div className="max-w-7xl mx-auto space-y-4">

        {/* Header Dashboard Metrics */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Stock Out</h1>
            <p className="text-slate-500 text-xs mt-0.5">Issue and allocate items from storage pool</p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:w-auto w-full">
            <div className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-xs min-w-[85px]">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Dispatches</p>
              <p className="text-base font-bold text-slate-800">{transactions.length}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-xs min-w-[85px]">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Total Issued</p>
              <p className="text-base font-bold text-slate-800">{totalQty}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-xs min-w-[105px]">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Total Dispatched</p>
              <p className="text-base font-bold text-orange-600">₹{totalValue.toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* TWO-ROW COMPACT FORM LAYOUT */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
          <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-1.5">
            <h2 className="text-sm font-semibold text-slate-800">
              {editingId ? "✏️ Edit Issue Details" : "➕ New Stock Issue"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-red-500 hover:underline font-medium"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">

            {/* ROW 1: Select Item, PSA / Hospital, Issue / Pass No */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Select Item</label>
                <select
                  name="item_id"
                  value={form.item_id}
                  onChange={handleInputChange}
                  className={`${horizontalInputClass} ${errors.item_id ? "border-red-500" : ""}`}
                >
                  <option value="">Select Item</option>
                  {items.map((item) => {
                    const matchedLocation = locations.find(l => Number(l.id) === Number(item.location_id));
                    const locationName = matchedLocation
                      ? (matchedLocation.location_name || matchedLocation.name)
                      : `Unknown Loc (${item.location_id || 'N/A'})`;

                    return (
                      <option key={item.id} value={item.id}>
                        {item.item_name} {item.specification ? `(${item.specification})` : ""} —
                        [Bal: {Number(item.current_stock ?? item.opening_stock).toLocaleString()}] —
                        [Loc: {locationName}]
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">PSA / Hospital</label>
                <select
                  name="psa_id"
                  value={form.psa_id}
                  onChange={handleInputChange}
                  className={horizontalInputClass}
                >
                  <option value="">Select PSA ID</option>
                  {sortedHospitalOptions.map((h) => (
                    <option key={h.psa_id} value={h.psa_id}>
                      {h.customer_name ? `${h.customer_name} ` : ""}— [{h.psa_id}]
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Issue / Pass No</label>
                <input
                  type="text"
                  name="invoice_no"
                  value={form.invoice_no}
                  onChange={handleInputChange}
                  className={horizontalInputClass}
                  placeholder="GP-402"
                />
              </div>
            </div>

            {/* ROW 2: Issue Date, Auto Rate, Quantity, Remarks, and Issue Stock Action Tray */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-12 gap-3 items-end">
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Issue Date</label>
                <input
                  type="date"
                  name="invoice_date"
                  value={form.invoice_date}
                  onChange={handleInputChange}
                  className={`${horizontalInputClass} ${errors.invoice_date ? "border-red-500" : ""}`}
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-400 mb-1">Auto Rate (₹)</label>
                <input
                  type="text"
                  name="rate"
                  value={form.rate !== "" ? `₹ ${Number(form.rate).toLocaleString()}` : "Select item..."}
                  className={`${horizontalInputClass} bg-slate-50 cursor-not-allowed font-medium text-slate-500 border-dashed`}
                  readOnly
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Quantity</label>
                <input
                  type="number"
                  name="quantity"
                  placeholder="0"
                  value={form.quantity}
                  onChange={handleInputChange}
                  className={`${horizontalInputClass} ${errors.quantity ? "border-red-500" : ""}`}
                />
              </div>

              <div className="lg:col-span-3">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Remarks</label>
                <input
                  type="text"
                  name="remarks"
                  placeholder="Tracking notes..."
                  value={form.remarks}
                  onChange={handleInputChange}
                  className={horizontalInputClass}
                />
              </div>

              {/* Combined Submission & Estimation Tray inside Row 2 */}
              <div className="lg:col-span-3 w-full">
                <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-dashed border-slate-200 h-[38px] w-full">
                  <div className="text-left px-1 flex-1 min-w-0">
                    <span className="text-[10px] text-slate-400 block font-medium leading-none mb-0.5 truncate">Estimated Total</span>
                    <span className="text-xs font-bold text-orange-600 truncate block">
                      ₹{totalEstimation.toLocaleString()}
                    </span>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className={`px-4 text-white text-xs font-medium h-full rounded-lg transition shadow-xs whitespace-nowrap text-center flex-shrink-0 ${editingId ? "bg-amber-500 hover:bg-amber-600" : "bg-orange-600 hover:bg-orange-700"
                      } ${loading ? "opacity-50 cursor-not-allowed" : ""}`}
                  >
                    {loading ? "..." : editingId ? "Update" : "Issue Stock"}
                  </button>
                </div>
              </div>
            </div>

          </form>

          {Object.keys(errors).length > 0 && (
            <p className="text-red-500 text-[11px] font-medium mt-2">
              ⚠️ {errors.item_id || errors.quantity || errors.invoice_date || "Please fix structural errors."}
            </p>
          )}
        </div>

        {/* DATA GRID DISPATCHES CONTAINER */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">

          <div className="px-4 py-2.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-semibold text-sm text-slate-800 whitespace-nowrap">Recent Dispatches</h2>
              <span className="text-xs font-medium text-slate-300 hidden sm:inline">|</span>

              {/* Filter Area Selection Element */}
              <div className="flex items-center gap-2">
                <select
                  value={selectedPsaFilter}
                  onChange={(e) => setSelectedPsaFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 min-w-[180px]"
                >
                  <option value="">🔍 Filter by Customer (All)</option>
                  {sortedHospitalOptions.map((h) => (
                    <option key={h.psa_id} value={h.psa_id}>
                      {h.customer_name ? `${h.customer_name.substring(0, 18)}...` : h.psa_id}
                    </option>
                  ))}
                </select>

                {selectedPsaFilter && (
                  <button
                    type="button"
                    onClick={() => setSelectedPsaFilter("")}
                    className="px-2 py-1 text-xs text-slate-500 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 font-medium transition flex items-center gap-1"
                  >
                    Clear ×
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-center">
              {sortConfig.key && (
                <button
                  type="button"
                  onClick={() => setSortConfig({ key: null, direction: "asc" })}
                  className="text-[11px] text-slate-400 hover:text-orange-600 transition font-medium"
                >
                  Reset Sorting
                </button>
              )}

              <button
                type="button"
                onClick={handleExportToExcel}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition shadow-xs"
              >
                <span>📊 Export to Excel</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-medium border-b border-slate-100 select-none">
                  <th onClick={() => requestSort("invoice_date")} className="px-4 py-2 text-left cursor-pointer hover:bg-slate-100 hover:text-slate-900 transition whitespace-nowrap">
                    Date {renderSortIndicator("invoice_date")}
                  </th>
                  <th onClick={() => requestSort("item_name")} className="px-4 py-2 text-left cursor-pointer hover:bg-slate-100 hover:text-slate-900 transition whitespace-nowrap">
                    Item {renderSortIndicator("item_name")}
                  </th>
                  <th onClick={() => requestSort("specification")} className="px-4 py-2 text-left cursor-pointer hover:bg-slate-100 hover:text-slate-900 transition whitespace-nowrap">
                    Specification {renderSortIndicator("specification")}
                  </th>
                  <th onClick={() => requestSort("customer_name")} className="px-4 py-2 text-left cursor-pointer hover:bg-slate-100 hover:text-slate-900 transition whitespace-nowrap">
                    Customer Name {renderSortIndicator("customer_name")}
                  </th>
                  <th onClick={() => requestSort("psa_id")} className="px-4 py-2 text-left cursor-pointer hover:bg-slate-100 hover:text-slate-900 transition whitespace-nowrap">
                    PSA / Bed {renderSortIndicator("psa_id")}
                  </th>
                  <th onClick={() => requestSort("quantity")} className="px-4 py-2 text-right cursor-pointer hover:bg-slate-100 hover:text-slate-900 transition whitespace-nowrap">
                    Qty {renderSortIndicator("quantity")}
                  </th>
                  <th onClick={() => requestSort("rate")} className="px-4 py-2 text-right cursor-pointer hover:bg-slate-100 hover:text-slate-900 transition whitespace-nowrap">
                    Rate {renderSortIndicator("rate")}
                  </th>
                  <th onClick={() => requestSort("amount")} className="px-4 py-2 text-right cursor-pointer hover:bg-slate-100 hover:text-slate-900 transition whitespace-nowrap">
                    Total {renderSortIndicator("amount")}
                  </th>
                  <th className="px-4 py-2 text-center whitespace-nowrap text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-8 text-slate-400">
                      No stock issuance logs matching selected criteria
                    </td>
                  </tr>
                ) : (
                  sortedTransactions.map((t, i) => {
                    // Safe parsing using optional chaining (?.)
                    const matchedHospital = hospitalData?.find(h => String(h.psa_id) === String(t.psa_id));
                    
                    // FIXED: Declared and extracted the item name inside the loop scope
                    const currentItemName = t.item_name || (t.item_id ? `Item ID: ${t.item_id}` : "N/A");

                    return (
                      <tr
                        key={t.id || `tx-${i}`}
                        className={`border-b border-slate-100 last:border-0 hover:bg-slate-50/50 ${editingId === t.id ? "bg-amber-50/60 hover:bg-amber-50" : ""}`}
                      >
                        <td className="px-4 py-2 whitespace-nowrap text-slate-500">
                          {t.invoice_date ? new Date(t.invoice_date).toLocaleDateString() : "N/A"}
                        </td>
                        <td className="px-4 py-2 font-medium text-slate-900">
                          {currentItemName}
                        </td>
                        <td className="px-4 py-2 text-slate-500">
                          {t.specification || "N/A"}
                        </td>
                        <td className="px-4 py-2 font-medium text-slate-700">
                          {matchedHospital?.customer_name || t.customer_name || "N/A"}
                        </td>
                        <td className="px-4 py-2">
                          <span className="bg-slate-100 text-slate-700 font-mono text-[11px] px-1.5 py-0.5 rounded">
                            {t.psa_id || "Global"}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-right font-medium text-slate-800">
                          {t.quantity || 0}
                        </td>
                        <td className="px-4 py-2 text-right whitespace-nowrap text-slate-500">
                          ₹ {Number(t.rate || 0).toLocaleString()}
                        </td>
                        <td className="px-4 py-2 text-right font-semibold text-orange-600 whitespace-nowrap">
                          ₹ {Number(t.amount || 0).toLocaleString()}
                        </td>
                        <td className="px-4 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleEditClick(t)}
                            className="px-2 py-0.5 text-[11px] font-medium text-amber-600 bg-amber-50 border border-amber-200 rounded-md hover:bg-amber-100 transition"
                          >
                            Edit ✏️
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
);
}