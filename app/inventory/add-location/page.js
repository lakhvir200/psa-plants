"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";

export default function LocationsRegistry() {
  const router = useRouter();

  // All State Declarations
  const [locations, setLocations] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    name: "",
  });

  const resetForm = () => {
    setForm({ name: "" });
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
      const res = await axios.get("/api/locations");
      setLocations(res.data || []);
    } catch (err) {
      console.error("Error loading locations:", err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Derived State Computations for Cards
  const totalLocationsCount = locations.length;

  const validate = () => {
    const newErrors = {};
    if (!form.name.trim()) {
      newErrors.name = "Location name is required";
    }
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
        name: form.name ? form.name.trim() : "",
      };

      if (editingId) {
        await axios.put(`/api/locations/${editingId}`, payload);
        alert("Location updated successfully! ✏️");
      } else {
        await axios.post("/api/locations", payload);
        alert("Location saved successfully! 🎉");
      }

      resetForm();
      await loadData();
    } catch (err) {
      console.error("Submission failed:", err);
      alert(err.response?.data?.error || "Failed to save location entry.");
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (location) => {
    setEditingId(location.id);
    setForm({
      name: location.name || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";

  return (
    <div className="relative min-h-screen bg-slate-50 p-4 pt-2">
      <div className="max-w-4xl mx-auto space-y-4">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Locations Registry</h1>
            <p className="text-slate-500 text-xs mt-0.5">Manage and configure master physical storage zones</p>
          </div>

          {/* KPI Card Strip */}
          <div className="sm:w-auto w-full">
            <div className="bg-white border border-blue-100 rounded-xl px-4 py-2 shadow-xs bg-gradient-to-b from-white to-blue-50/20 min-w-[140px]">
              <p className="text-[10px] text-blue-500 font-bold uppercase tracking-wide">Total Locations</p>
              <p className="text-xl font-bold text-blue-600">{totalLocationsCount}</p>
            </div>
          </div>
        </div>

        {/* 🏢 NEW LOCATION FORM */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
          <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-1.5">
            <h2 className="text-sm font-semibold text-slate-800">
              {editingId ? "✏️ Edit Location Details" : "🏢 Register New Location"}
            </h2>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs text-red-500 hover:underline font-medium">
                Dismiss Edit Mode
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Location Name *</label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleInputChange}
                  placeholder="e.g. Warehouse A, Rack-3, Central Hub"
                  className={`${inputClass} ${errors.name ? "border-red-500" : ""}`}
                  required
                />
                {errors.name && (
                  <p className="text-red-500 text-[11px] mt-0.5">{errors.name}</p>
                )}
              </div>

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
                  {loading ? "Committing..." : editingId ? "Update" : "Save Location"}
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
                  <th className="px-4 py-2.5 text-left w-20">ID</th>
                  <th className="px-4 py-2.5 text-left">Location Name</th>
                  <th className="px-4 py-2.5 text-center w-28">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {locations.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="text-center py-10 text-slate-400 font-medium bg-white">
                      No location records verified inside database schema.
                    </td>
                  </tr>
                ) : (
                  locations.map((loc) => (
                    <tr 
                      key={loc.id} 
                      className={`hover:bg-slate-50/80 transition-colors ${
                        editingId === loc.id ? "bg-amber-50/60 font-medium" : ""
                      }`}
                    >
                      <td className="px-4 py-2 font-mono text-slate-400">#{loc.id}</td>
                      <td className="px-4 py-2 font-semibold text-slate-900">{loc.name}</td>
                      <td className="px-4 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleEditClick(loc)}
                          className="px-3 py-0.5 text-[11px] font-semibold text-blue-600 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition"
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