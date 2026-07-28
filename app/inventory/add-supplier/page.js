"use client";

import { useEffect, useState, Suspense } from "react";
import axios from "axios";
import { useRouter, useSearchParams } from "next/navigation";

function SupplierRegistryForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Determine if acting as a modal via URL query (?modal=true)
  const isModal = searchParams.get("modal") === "true";

  // State Declarations
  const [suppliers, setSuppliers] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    supplier_name: "",
    contact_person: "",
    mobile: "",
    email: "",
    address: "",
    gst_no: "",
  });

  const resetForm = () => {
    setForm({
      supplier_name: "",
      contact_person: "",
      mobile: "",
      email: "",
      address: "",
      gst_no: "",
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

  const handleSupplierChange = (value) => {
    const existing = suppliers.find((s) => s.supplier_name === value);

    if (existing) {
      setEditingId(existing.id);
      setForm({
        supplier_name: existing.supplier_name,
        contact_person: existing.contact_person || "",
        mobile: existing.mobile || "",
        email: existing.email || "",
        address: existing.address || "",
        gst_no: existing.gst_no || "",
      });
    } else {
      setForm((prev) => ({ ...prev, supplier_name: value }));
    }

    if (errors.supplier_name) {
      setErrors((prev) => ({ ...prev, supplier_name: "" }));
    }
  };

  const loadData = async () => {
    try {
      const res = await axios.get("/api/suppliers");
      setSuppliers(res.data || []);
    } catch (err) {
      console.error("Error loading suppliers:", err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Derived Metrics
  const totalSuppliersCount = suppliers.length;
  const suppliersWithGstCount = suppliers.filter((s) => s.gst_no && s.gst_no.trim() !== "").length;

  const validate = () => {
    const newErrors = {};
    if (!form.supplier_name.trim()) newErrors.supplier_name = "Supplier name is required";
    
    if (form.mobile && !/^\+?[0-9\s-]{7,15}$/.test(form.mobile)) {
      newErrors.mobile = "Please enter a valid mobile number";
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
        supplier_name: form.supplier_name,
        contact_person: form.contact_person || null,
        mobile: form.mobile || null,
        email: form.email || null,
        address: form.address || null,
        gst_no: form.gst_no || null,
      };

      if (editingId) {
        await axios.put(`/api/suppliers/${editingId}`, payload);
        alert("Supplier configurations updated successfully! ✏️");
      } else {
        await axios.post("/api/suppliers", payload);
        alert("Supplier registered successfully! 🎉");
      }

      resetForm();
      await loadData();
    } catch (err) {
      console.error("Submission failed:", err);
      alert(err.response?.data?.error || "Failed to save supplier data.");
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (supplier) => {
    setEditingId(supplier.id);
    setForm({
      supplier_name: supplier.supplier_name || "",
      contact_person: supplier.contact_person || "",
      mobile: supplier.mobile || "",
      email: supplier.email || "",
      address: supplier.address || "",
      gst_no: supplier.gst_no || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancel = () => {
    router.push("/inventory");
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition";

  return (
    <div className={isModal ? "relative p-2" : "relative min-h-screen bg-slate-50 p-4 pt-2"}>
      <div className={isModal ? "w-full space-y-4" : "max-w-7xl mx-auto space-y-4"}>
        
        {/* Header Block (Hidden inside dynamic popups/modals) */}
        {!isModal && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
            <div>
              <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Supplier Registry</h1>
              <p className="text-slate-500 text-xs mt-0.5">Manage and configure master distribution vendors</p>
            </div>

            {/* KPI Analytics Ribbon Strip */}
            <div className="grid grid-cols-2 gap-3 sm:w-auto w-full">
              <div className="bg-white border border-slate-200 rounded-xl px-4 py-1.5 shadow-xs min-w-[140px]">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Active Vendors</p>
                <p className="text-base font-bold text-slate-800">{totalSuppliersCount}</p>
              </div>
              <div className="bg-white border border-blue-100 rounded-xl px-4 py-1.5 shadow-xs bg-gradient-to-b from-white to-blue-50/20 min-w-[140px]">
                <p className="text-[10px] text-blue-500 font-bold uppercase tracking-wide">GST Compliant</p>
                <p className="text-base font-bold text-blue-600">{suppliersWithGstCount}</p>
              </div>
            </div>
          </div>
        )}

        {/* 🏢 NEW SUPPLIER DATA INTAKE CARD (STACKED) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
          <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-1.5">
            <h2 className="text-sm font-semibold text-slate-800">
              {editingId ? "✏️ Edit Vendor Profile" : "🏢 New Supplier Register"}
            </h2>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs text-red-500 hover:underline font-medium">
                Dismiss Edit Mode
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Supplier Name *</label>
                <input
                  type="text"
                  name="supplier_name"
                  list="inventory-suppliers"
                  value={form.supplier_name}
                  onChange={(e) => handleSupplierChange(e.target.value)}
                  placeholder="Select or type vendor name"
                  className={`${inputClass} ${errors.supplier_name ? "border-red-500" : ""}`}
                  required
                />
                <datalist id="inventory-suppliers">
                  {[...new Set(suppliers.map((s) => s.supplier_name))].map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
                {errors.supplier_name && (
                  <p className="text-red-500 text-[11px] mt-0.5">{errors.supplier_name}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Contact Person</label>
                <input
                  type="text"
                  name="contact_person"
                  value={form.contact_person}
                  onChange={handleInputChange}
                  placeholder="e.g. John Doe"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Mobile Number</label>
                <input
                  type="text"
                  name="mobile"
                  value={form.mobile}
                  onChange={handleInputChange}
                  placeholder="e.g. 9876543210"
                  className={`${inputClass} ${errors.mobile ? "border-red-500" : ""}`}
                />
                {errors.mobile && (
                  <p className="text-red-500 text-[11px] mt-0.5">{errors.mobile}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">GSTIN Mapping</label>
                <input
                  type="text"
                  name="gst_no"
                  value={form.gst_no}
                  onChange={handleInputChange}
                  placeholder="e.g. 07AAAAA1111A1Z1"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleInputChange}
                  placeholder="e.g. info@vendor.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Physical Address Space</label>
                <input
                  type="text"
                  name="address"
                  value={form.address}
                  onChange={handleInputChange}
                  placeholder="Street, City, State details..."
                  className={inputClass}
                />
              </div>
            </div>

            {/* Action Buttons Row */}
            <div className="flex justify-end gap-2 pt-1 border-t border-slate-50 mt-1">
              <button
                type="button"
                onClick={handleCancel}
                className="px-5 py-2 border border-slate-300 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 transition h-[36px]"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className={`px-8 text-white py-2 rounded-xl text-xs font-semibold transition shadow-xs h-[36px] ${
                  editingId ? "bg-amber-500 hover:bg-amber-600" : "bg-blue-600 hover:bg-blue-700"
                } disabled:opacity-50`}
              >
                {loading ? "Committing..." : editingId ? "Update Profile" : "Save Vendor"}
              </button>
            </div>
          </form>
        </div>

        {/* ONBOARDED VENDORS INTERACTION GRID */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b bg-slate-50/50">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Onboarded Suppliers Registry</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-700 border-b border-slate-200 font-bold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-2.5 text-left">Vendor & Contact</th>
                  <th className="px-4 py-2.5 text-left">Mobile Number</th>
                  <th className="px-4 py-2.5 text-center">GSTIN Mapping</th>
                  <th className="px-4 py-2.5 text-left">Email & Address</th>
                  <th className="px-4 py-2.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {suppliers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-10 text-slate-400 font-medium bg-white">
                      No vendor registry items declared in database schema.
                    </td>
                  </tr>
                ) : (
                  suppliers.map((supplier) => (
                    <tr 
                      key={supplier.id} 
                      className={`hover:bg-slate-50/80 transition-colors ${
                        editingId === supplier.id ? "bg-amber-50/60 font-medium" : ""
                      }`}
                    >
                      <td className="px-4 py-2">
                        <div className="font-semibold text-slate-900">{supplier.supplier_name}</div>
                        {supplier.contact_person && (
                          <div className="text-[10px] text-slate-400 font-medium">Attn: {supplier.contact_person}</div>
                        )}
                      </td>
                      <td className="px-4 py-2 font-mono text-slate-600">{supplier.mobile || <span className="text-slate-300">—</span>}</td>
                      <td className="px-4 py-2 text-center">
                        {supplier.gst_no ? (
                          <span className="bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono">
                            {supplier.gst_no}
                          </span>
                        ) : (
                          <span className="text-slate-300 italic text-[11px]">Unregistered</span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-slate-500 max-w-xs truncate">
                        <div className="font-medium text-slate-600">{supplier.email || <span className="text-slate-300">—</span>}</div>
                        {supplier.address && (
                          <div className="text-slate-400 text-[11px] truncate mt-0.5">{supplier.address}</div>
                        )}
                      </td>
                      <td className="px-4 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleEditClick(supplier)}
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
            System State: Live Vendor Database
          </div>
        </div>

      </div>
    </div>
  );
}

export default function AddSupplierPage() {
  return (
    <Suspense fallback={<div className="p-6 text-slate-500 text-center text-xs">Loading registry context...</div>}>
      <SupplierRegistryForm />
    </Suspense>
  );
}