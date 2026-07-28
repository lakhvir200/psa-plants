"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";

export default function Page() {
  const router = useRouter();

  // All State Declarations
  const [transactions, setTransactions] = useState([]);
  const [items, setItems] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [locations, setLocations] = useState([]);
  const [errors, setErrors] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);

  // Advanced Grid Filter States
  const [selectedItemFilter, setSelectedItemFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [form, setForm] = useState({
    item_id: "",
    supplier_id: "",
    location_id: "",
    quantity: "",
    rate: "",
    invoice_no: "",
    invoice_date: new Date().toISOString().split("T")[0],
    remarks: "",
  });

  const resetForm = () => {
    setForm({
      item_id: "",
      supplier_id: "",
      location_id: "",
      quantity: "",
      rate: "",
      invoice_no: "",
      invoice_date: new Date().toISOString().split("T")[0],
      remarks: "",
    });
    setErrors({});
    setEditingId(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const loadData = async () => {
    try {
      const [transactionRes, itemRes, supplierRes, locationRes] = await Promise.all([
        axios.get("/api/transactions/list"),
        axios.get("/api/items"),
        axios.get("/api/suppliers"),
        axios.get("/api/locations"),
      ]);

      // 🔍 Debugging checkpoints: Open your browser console to inspect these!
      console.log("Transactions Raw Response:", itemRes.data);
      console.log("Transactions Raw Response:", transactionRes.data);
      console.log("Locations Raw Response:", locationRes.data);

      const allTransactions = transactionRes.data || [];
      const filteredInTransactions = allTransactions.filter(t => t.transaction_type === "IN");
      // const filteredInTransactions = allTransactions

      // Defensive check for wrapper structures
      const rawLocations = locationRes.data;
      const normalizedLocations = Array.isArray(rawLocations)
        ? rawLocations
        : (rawLocations?.locations || rawLocations?.data || []);

      setTransactions(filteredInTransactions);
      setItems(itemRes.data || []);
      setSuppliers(supplierRes.data || []);
      setLocations(normalizedLocations);
    } catch (err) {
      console.error("Error loading data:", err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleEditClick = (transaction) => {
    const targetId = transaction.id || transaction.t_id;
    setEditingId(targetId);

    // 1. Match the Item
    const matchedItem = items.find(
      (item) => String(item.id) === String(transaction.item_id)
    );

    // 2. Match the Supplier (This must be defined before setForm)
    const matchedSupplier = suppliers.find(
      (s) => String(s.id) === String(transaction.supplier_id)
    );

    // 3. Match the Location
    const matchedLocation = locations.find((l) => {
      const matchById = transaction.location_id && String(l.id) === String(transaction.location_id);
      const matchByLocName = transaction.location_name && String(l.location_name || "").toLowerCase() === String(transaction.location_name || "").toLowerCase();
      const matchByName = transaction.location_name && String(l.name || "").toLowerCase() === String(transaction.location_name || "").toLowerCase();
      return matchById || matchByLocName || matchByName;
    });

    // Debugging log
   // console.log("Match Results:", { matchedItem, matchedSupplier, matchedLocation });

    // 4. Set the Form (Now matchedSupplier is safely defined)
    setForm({
      item_id: matchedItem ? String(matchedItem.id) : String(transaction.item_id || ""),
      item_name: matchedItem ? matchedItem.item_name : (transaction.item_name || ""),
      specification: matchedItem ? matchedItem.specification : (transaction.specification || ""),

      // Now matchedSupplier exists here
      supplier_id: matchedSupplier ? String(matchedSupplier.id) : String(transaction.supplier_id || ""),

      location_id: matchedLocation ? String(matchedLocation.id) : String(transaction.location_id || ""),
      quantity: transaction.quantity || "",
      rate: transaction.rate || "",
      invoice_no: transaction.invoice_no || "",
      invoice_date: transaction.invoice_date
        ? new Date(transaction.invoice_date).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0],
      remarks: transaction.remarks || "",
    });

    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };


  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedItemFilter("");
  };

  const filteredTransactions = transactions.filter((t) => {
    if (selectedItemFilter) {
      const itemTargetId = t.item_id || t.item_name;
      const matchesDropdownId = String(itemTargetId) === selectedItemFilter;
      const matchesDropdownName = String(t.item_name).toLowerCase() === items.find(i => String(i.id) === selectedItemFilter)?.item_name?.toLowerCase();

      if (!matchesDropdownId && !matchesDropdownName) return false;
    }

    if (searchQuery.trim() !== "") {
      const query = searchQuery.toLowerCase();
      const matchItemName = String(t.item_name || "").toLowerCase().includes(query);
      const matchSupplier = String(t.supplier_name || "").toLowerCase().includes(query);
      const matchLocation = String(t.location_name || "").toLowerCase().includes(query);
      const matchInvoice = String(t.invoice_no || "").toLowerCase().includes(query);
      const matchRemarks = String(t.remarks || "").toLowerCase().includes(query);

      if (!matchItemName && !matchSupplier && !matchLocation && !matchInvoice && !matchRemarks) return false;
    }

    return true;
  });

  const totalQty = filteredTransactions.reduce((sum, t) => sum + Number(t.quantity || 0), 0);
  const totalValue = filteredTransactions.reduce((sum, t) => sum + Number(t.amount || t.total || 0), 0);
  const total = (Number(form.quantity) || 0) * (Number(form.rate) || 0);

  const handleExportToExcel = () => {
    if (filteredTransactions.length === 0) {
      alert("No stock records available to export inside current view!");
      return;
    }

    const headers = [
      "Date",
      "Item Name",
      "Specification",
      "Supplier Name",
      "Storage Location",
      "Invoice No.",
      "Quantity",
      "Rate (INR)",
      "Total Amount (INR)",
      "Remarks"
    ];

    const rows = filteredTransactions.map((t) => {
      const rowData = [
        t.invoice_date ? new Date(t.invoice_date).toLocaleDateString() : "N/A",
        t.item_name || t.item_id || "",
        t.specification || "N/A",
        t.supplier_name || "N/A",
        t.location_name || "N/A",
        t.invoice_no || "N/A",
        t.quantity || 0,
        t.rate || 0,
        t.amount || t.total || 0,
        t.remarks || ""
      ];

      return rowData.map(value => {
        const strValue = String(value).replace(/"/g, '""');
        return strValue.includes(",") || strValue.includes("\n") ? `"${strValue}"` : strValue;
      });
    });

    const csvContent = [headers, ...rows].map(row => row.join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Stock_In_Grid_Export_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const validate = () => {
    const newErrors = {};
    if (!form.item_id) newErrors.item_id = "Required";
    // if (!form.supplier_id) newErrors.supplier_id = "Required";
    if (!form.location_id) newErrors.location_id = "Required";
    if (!form.quantity || Number(form.quantity) <= 0) {
      newErrors.quantity = "Required";
    }
    if (!form.invoice_date) newErrors.invoice_date = "Required";
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) return;

    const payload = {
      item_id: Number(form.item_id),
      supplier_id: form.supplier_id ? Number(form.supplier_id) : null,
      quantity: Number(form.quantity),
      rate: Number(form.rate),
      transaction_type: "IN",
      location_id: Number(form.location_id),
      psa_id: null,
      invoice_no: form.invoice_no || null,
      invoice_date: form.invoice_date || null,
      remarks: form.remarks || null,

    };
    console.log(payload);

    try {
      setLoading(true);
      if (editingId) {
        await axios.put(`/api/transactions/in/${editingId}`, payload);
        alert("Stock entry updated successfully! ✏️");
      } else {
        await axios.post("/api/transactions/in", payload);
        alert("Stock entry saved successfully! 🎉");
      }
      resetForm();
      await loadData();
    } catch (err) {
      console.error("Submission failed:", err);
      alert(err.response?.data?.error || "Failed to save stock entry.");
    } finally {
      setLoading(false);
    }
  };

  const horizontalInputClass =
    "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";

  return (
    <div className="relative min-h-screen bg-slate-50 p-4 pt-2">
      <div className="max-w-7xl mx-auto space-y-4">

        {/* Header Dashboard Metrics */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Stock In</h1>
            <p className="text-slate-500 text-xs mt-0.5">Receive inventory from suppliers</p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:w-auto w-full">
            <div className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-xs min-w-[85px]">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Records</p>
              <p className="text-base font-bold text-slate-800">{filteredTransactions.length}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-xs min-w-[85px]">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Total Qty</p>
              <p className="text-base font-bold text-slate-800">{totalQty}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-xs min-w-[105px]">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Total Value</p>
              <p className="text-base font-bold text-green-600">₹{totalValue.toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* FORM PANEL */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
          <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-1.5">
            <h2 className="text-sm font-semibold text-slate-800">
              {editingId ? "✏️ Edit Stock Entry" : "➕ New Stock Entry"}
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

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Item</label>
                <select
                  name="item_id"
                  value={form.item_id}
                  onChange={handleInputChange}
                  className={`${horizontalInputClass} ${errors.item_id ? "border-red-500" : ""}`}
                >
                  <option value="">Select Item</option>
                  {items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.item_name} {item.specification ? `(${item.specification})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Supplier</label>
                <select
                  name="supplier_id"
                  value={form.supplier_id}
                  onChange={handleInputChange}
                  className={`${horizontalInputClass} ${errors.supplier_id ? "border-red-500" : ""}`}
                >
                  <option value="">Select Supplier</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.supplier_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Storage Location</label>
                <select
                  name="location_id"
                  value={form.location_id}
                  onChange={handleInputChange}
                  className={`${horizontalInputClass} ${errors.location_id ? "border-red-500" : ""}`}
                >
                  <option value="">Select Location</option>
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {/* Fallback to l.name if l.location_name is missing */}
                      {l.location_name || l.name || `Location ID: ${l.id}`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Invoice No</label>
                <input
                  type="text"
                  name="invoice_no"
                  value={form.invoice_no}
                  onChange={handleInputChange}
                  className={horizontalInputClass}
                  placeholder="INV-001"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Invoice Date</label>
                <input
                  type="date"
                  name="invoice_date"
                  value={form.invoice_date}
                  onChange={handleInputChange}
                  className={`${horizontalInputClass} ${errors.invoice_date ? "border-red-500" : ""}`}
                />
              </div>

              <div>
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

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Rate</label>
                <input
                  type="number"
                  name="rate"
                  placeholder="₹ 0.00"
                  value={form.rate}
                  onChange={handleInputChange}
                  className={horizontalInputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Remarks</label>
                <input
                  type="text"
                  name="remarks"
                  placeholder="Optional notes..."
                  value={form.remarks}
                  onChange={handleInputChange}
                  className={horizontalInputClass}
                />
              </div>

              <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-dashed border-slate-200 h-[38px]">
                <div className="text-left px-1 flex-1 min-w-[65px]">
                  <span className="text-xs font-bold text-blue-600 truncate block">
                    ₹{total.toLocaleString()}
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className={`flex-1 text-white text-xs font-medium h-full px-3 rounded-lg transition shadow-xs whitespace-nowrap text-center ${editingId ? "bg-amber-500 hover:bg-amber-600" : "bg-blue-600 hover:bg-blue-700"
                    } ${loading ? "opacity-50 cursor-not-allowed" : ""}`}
                >
                  {loading ? "..." : editingId ? "Update" : "Save"}
                </button>
              </div>
            </div>
          </form>

          {Object.keys(errors).length > 0 && (
            <p className="text-red-500 text-[11px] font-medium mt-2">
              ⚠️ Please check and fill in required fields.
            </p>
          )}
        </div>

        {/* HIGH-PERFORMANCE DATA GRID PANEL */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">

          {/* Data Grid Toolbar Controls Header */}
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
                <h2 className="font-bold text-sm text-slate-800 tracking-tight whitespace-nowrap">Stock Ledger View</h2>
              </div>

              <span className="hidden sm:inline text-slate-300 font-light">|</span>

              {/* Text Search Control Component */}
              <div className="relative w-full sm:w-[260px]">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search items, suppliers, locations, invoices..."
                  className="bg-white border border-slate-300 rounded-lg pl-3 pr-3 py-1.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 w-full shadow-inner"
                />
              </div>

              {/* Selector Option Dropdown control */}
              <select
                value={selectedItemFilter}
                onChange={(e) => setSelectedItemFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 min-w-[170px] shadow-xs"
              >
                <option value="">All Registered Items</option>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.item_name} {item.specification ? `(${item.specification.substring(0, 10)}...)` : ""}
                  </option>
                ))}
              </select>

              {/* Conditional Reset / Clear Command Button */}
              {(searchQuery || selectedItemFilter) && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="text-xs text-red-600 hover:text-red-700 font-medium flex items-center gap-1 bg-red-50 border border-red-200 px-2.5 py-1.5 rounded-lg transition hover:bg-red-100"
                >
                  Clear Filters ✕
                </button>
              )}
            </div>

            {/* Excel Download Engine Link Trigger */}
            <button
              type="button"
              onClick={handleExportToExcel}
              className="flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100/80 active:bg-emerald-100 transition shadow-xs whitespace-nowrap"
            >
              📥 Export XLS
            </button>
          </div>

          {/* Interactive Responsive Grid Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Item Details</th>
                  <th className="px-4 py-3 font-semibold">Specification</th>
                  <th className="px-4 py-3 font-semibold">Supplier</th>
                  <th className="px-4 py-3 font-semibold">Location</th>
                  <th className="px-4 py-3 font-semibold">Invoice Ref</th>
                  <th className="px-4 py-3 font-semibold text-right">Qty</th>
                  <th className="px-4 py-3 font-semibold text-right">Rate</th>
                  <th className="px-4 py-3 font-semibold text-right">Total</th>
                  <th className="px-4 py-3 font-semibold text-center">Action Grid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center py-12 text-slate-400 bg-white font-medium">
                      No stock ledger entries found matching active layout views.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((t, index) => {
                    const currentId = t.id || t.t_id;
                    const isEditing = editingId === currentId;
                    return (
                      <tr
                        key={currentId || index}
                        className={`hover:bg-slate-50 transition-colors ${isEditing ? "bg-amber-50/70 hover:bg-amber-50/90 font-medium" : index % 2 === 0 ? "bg-white" : "bg-slate-50/30"
                          }`}
                      >
                        <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-500">
                          {t.invoice_date ? new Date(t.invoice_date).toLocaleDateString("en-IN", { day: '2-digit', month: 'short', year: 'numeric' }) : "—"}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900 max-w-[200px] truncate">
                          {t.item_name || t.item_id}
                        </td>
                        <td className="px-4 py-3 text-slate-500 max-w-[150px] truncate">
                          {t.specification || <span className="text-slate-300 font-light italic">None</span>}
                        </td>
                        <td className="px-4 py-3 text-slate-600 font-medium max-w-[150px] truncate">
                          {t.supplier_name || "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-600 font-medium max-w-[120px] truncate">
                          {t.location_name ||
                            locations.find(l => Number(l.id) === Number(t.location_id))?.location_name ||
                            locations.find(l => Number(l.id) === Number(t.location_id))?.name || (
                              <span className="text-slate-300 font-light italic">N/A</span>
                            )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-800 border border-slate-200/60 font-mono">
                            {t.invoice_no || "N/A"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-slate-800">
                          {Number(t.quantity || 0).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap text-slate-500 font-mono">
                          ₹{Number(t.rate || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-emerald-600 whitespace-nowrap font-mono bg-emerald-50/10">
                          ₹{Number(t.amount || t.total || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-3 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleEditClick(t)}
                            className="inline-flex items-center justify-center px-2.5 py-1 text-xs font-semibold text-blue-600 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 hover:text-blue-700 active:scale-[0.98] transition"
                          >
                            Modify ✏️
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Data Grid Summary Footer Segment */}
          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-slate-500 text-[11px] font-medium">
            <span>Showing {filteredTransactions.length} of {transactions.length} total grid entries</span>
            <span>Active Currency: INR (₹)</span>
          </div>
        </div>

      </div>
    </div>
  );
}