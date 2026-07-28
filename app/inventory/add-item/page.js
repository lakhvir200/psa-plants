"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";

export default function AddItem() {
  const router = useRouter();

  // All State Declarations
  const [items, setItems] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null); 

  const [form, setForm] = useState({
    item_name: "",
    specification: "",
    unit: "pcs",
  });

  const resetForm = () => {
    setForm({
      item_name: "",
      specification: "",
      unit: "pcs",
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
      setLoading(true);
      const res = await axios.get("/api/items");
      setItems(res.data || []);
    } catch (err) {
      console.error("Error loading registry data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Derived State Computations for Cards
  const totalItemsCount = items.length;

  const validate = () => {
    const newErrors = {};
    if (!form.item_name.trim()) newErrors.item_name = "Item name is required";
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) return;

    try {
      setLoading(true);
      
      const payload = {
        item_name: form.item_name ? form.item_name.trim() : "",
        specification: form.specification && form.specification.trim() !== "" ? form.specification.trim() : null,
        unit: form.unit ? form.unit.trim() : "pcs",
      };

      if (editingId) {
        await axios.put(`/api/items/${editingId}`, payload);
        alert("Item updated successfully! ✏️");
      } else {
        await axios.post("/api/items", payload);
        alert("Item saved successfully! 🎉");
      }

      resetForm();
      await loadData(); 
    } catch (err) {
      console.error("Submission failed:", err);
      alert(err.response?.data?.error || "Failed to save item entry.");
    } finally {
      setLoading(false);
    }
  };
  
  const handleEditClick = (item) => {
    console.log("Editing Item:", item);
    setEditingId(item.id);
    setForm({
      item_name: item.item_name || "",
      specification: item.specification || "",
      unit: item.unit || "pcs",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";

  return (
    <div className="relative min-h-screen bg-slate-50 p-4 pt-2">
      <div className="max-w-7xl mx-auto space-y-4">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Items Registry</h1>
            <p className="text-slate-500 text-xs mt-0.5">Manage and configure master inventory items</p>
          </div>

          {/* KPI Cards Strip */}
          <div className="grid grid-cols-1 gap-3 sm:w-auto w-full">
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-2 shadow-xs min-w-[140px]">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Unique SKUs</p>
              <p className="text-base font-bold text-slate-800">{totalItemsCount}</p>
            </div>
          </div>
        </div>

        {/* 📦 NEW ITEM INTAKE FORM */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
          <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-1.5">
            <h2 className="text-sm font-semibold text-slate-800">
              {editingId ? "✏️ Edit Existing Catalog Item" : "📦 New Item Register"}
            </h2>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs text-red-500 hover:underline font-medium">
                Dismiss Edit Mode
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Item Name *</label>
                <input
                  type="text"
                  name="item_name"
                  list="inventory-items"
                  value={form.item_name}
                  onChange={handleInputChange}
                  placeholder="Select or type item label name"
                  className={`${inputClass} ${errors.item_name ? "border-red-500" : ""}`}
                  required
                />
                <datalist id="inventory-items">
                  {[...new Set(items.map((i) => i.item_name))].map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
                {errors.item_name && (
                  <p className="text-red-500 text-[11px] mt-0.5">{errors.item_name}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Specification Template</label>
                <input
                  type="text"
                  name="specification"
                  value={form.specification}
                  onChange={handleInputChange}
                  placeholder="e.g. 630G / Hard / 5mm"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Layout arranged smoothly with Unit Selection and Form Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Unit Type</label>
                <select
                  name="unit"
                  value={form.unit}
                  onChange={handleInputChange}
                  className={inputClass}
                >
                  <option value="pcs">Pieces (pcs)</option>
                  <option value="nos">Nos (nos)</option>
                  <option value="set">Set (set)</option>
                </select>
              </div>

              {/* Grid space spacer */}
              <div className="hidden md:block"></div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => router.push("/inventory")}
                  className="w-1/3 border border-slate-300 text-slate-700 py-2 rounded-xl text-xs font-semibold hover:bg-slate-50 transition h-[38px]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className={`w-2/3 text-white py-2 rounded-xl text-xs font-semibold transition shadow-xs h-[38px] ${
                    editingId ? "bg-amber-500 hover:bg-amber-600" : "bg-blue-600 hover:bg-blue-700"
                  } disabled:opacity-50`}
                >
                  {loading ? "Committing..." : editingId ? "Update Item" : "Save Item"}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* MASTER DATA GRID WORKSPACE */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b bg-slate-50/50">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Existing Master Registry</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-700 border-b border-slate-200 font-bold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-2.5 text-left">Item Name</th>
                  <th className="px-4 py-2.5 text-left">Specification Matrix</th>
                  <th className="px-4 py-2.5 text-center">Unit</th>
                  <th className="px-4 py-2.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-10 text-slate-400 font-medium bg-white">
                      No component item records verified inside database schema.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr 
                      key={item.id} 
                      className={`hover:bg-slate-50/80 transition-colors ${
                        editingId === item.id ? "bg-amber-50/60 font-medium" : ""
                      }`}
                    >
                      <td className="px-4 py-2 font-semibold text-slate-900">{item.item_name}</td>
                      <td className="px-4 py-2 text-slate-500">
                        {item.specification || <span className="text-slate-300 italic">None</span>}
                      </td>
                      
                      <td className="px-4 py-2 text-center">
                        <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-bold uppercase border border-slate-200">
                          {item.unit || "pcs"}
                        </span>
                      </td>
                      
                      <td className="px-4 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleEditClick(item)}
                          className="px-2 py-0.5 text-[11px] font-semibold text-blue-600 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition"
                        >
                          Modify
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-1.5 bg-slate-100 border-t border-slate-200 text-[11px] text-slate-400 font-medium text-right">
            System State: Configured Workspace
          </div>
        </div>

      </div>
    </div>
  );
}