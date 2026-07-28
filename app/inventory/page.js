"use client";

import { useEffect, useState, useMemo } from "react";
import axios from "axios";

export default function Dashboard() {
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("ALL");
  const [filterLowStock, setFilterLowStock] = useState(false);

  useEffect(() => {
    axios
      .get("/api/stock")
      .then((res) => {
        setStock(res.data || []);
      })
      .catch((err) => {
        console.error("Error fetching inventory dashboard metrics:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  // ⚡ Memoize locations list to prevent extraction on every filter state change
  const locationsList = useMemo(() => {
    return ["ALL", ...new Set(stock.map((s) => s.location_name).filter(Boolean))];
  }, [stock]);

  // ⚡ Filter data down by warehouse node selection first
  const computationalStockPool = useMemo(() => {
    return stock.filter((s) => 
      selectedLocation === "ALL" ? true : s.location_name === selectedLocation
    );
  }, [stock, selectedLocation]);

  // ⚡ Group calculations inside a single useMemo block to run loops efficiently
  const metrics = useMemo(() => {
    const totalUniqueItems = new Set(computationalStockPool.map((s) => s.id)).size;
    
    let grandTotalStockQty = 0;
    let totalInboundQty = 0;
    let totalOutboundQty = 0;
    let totalInventoryValue = 0;
    let lowStockItemsCount = 0;

    computationalStockPool.forEach((s) => {
      const currentStock = Number(s.current_stock || 0);
      grandTotalStockQty += currentStock;
      totalInboundQty += Number(s.total_in || 0);
      totalOutboundQty += Number(s.total_out || 0);
      totalInventoryValue += currentStock * Number(s.rate || 0);
      
      if (currentStock < 5) {
        lowStockItemsCount++;
      }
    });

    return {
      totalUniqueItems,
      grandTotalStockQty,
      totalInboundQty,
      totalOutboundQty,
      totalInventoryValue,
      lowStockItemsCount
    };
  }, [computationalStockPool]);

  // ⚡ Client Side Filtering Logic (Runs efficiently on keystroke)
  const filteredStock = useMemo(() => {
    const lowerQuery = searchQuery.toLowerCase().trim();
    
    return computationalStockPool.filter((s) => {
      const matchesSearch = lowerQuery === "" ||
        String(s.item_name || "").toLowerCase().includes(lowerQuery) ||
        String(s.specification || "").toLowerCase().includes(lowerQuery);
      
      const matchesLowStock = filterLowStock ? Number(s.current_stock || 0) < 5 : true;

      return matchesSearch && matchesLowStock;
    });
  }, [computationalStockPool, searchQuery, filterLowStock]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="text-sm font-medium text-slate-500 animate-pulse">
          Loading multi-warehouse ledger metrics...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4 max-w-7xl mx-auto bg-slate-50/50 min-h-screen">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Inventory Stock Dashboard</h1>
          <p className="text-slate-500 text-xs mt-0.5">Real-time localized valuations, branch balances, and storage nodes</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 bg-white border border-slate-200 rounded-lg px-3 py-1.5 shadow-2xs self-start sm:self-center">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          Multi-Location Tracker Active
        </div>
      </div>

      {/* BRANCH / STORAGE HUB QUICK FILTERS */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400 px-2">Warehouse Node:</span>
        {locationsList.map((loc) => (
          <button
            key={loc}
            type="button"
            onClick={() => setSelectedLocation(loc)}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
              selectedLocation === loc
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {loc === "ALL" ? "🌐 Global Aggregate" : `📍 ${loc}`}
          </button>
        ))}
      </div>

      {/* HIGH-DENSITY KPI CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Unique Items ({selectedLocation})</p>
          <h3 className="text-xl font-black text-slate-800 mt-0.5">{metrics.totalUniqueItems}</h3>
          <p className="text-[10px] text-slate-400 mt-0.5">Active Catalog Lines</p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Inbound (📦)</p>
          <h3 className="text-xl font-black text-blue-600 mt-0.5">{metrics.totalInboundQty.toLocaleString()}</h3>
          <p className="text-[10px] text-slate-400 mt-0.5">Cumulative Receipts</p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Outbound (📤)</p>
          <h3 className="text-xl font-black text-rose-600 mt-0.5">{metrics.totalOutboundQty.toLocaleString()}</h3>
          <p className="text-[10px] text-slate-400 mt-0.5">Cumulative Dispatches</p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Current Balance</p>
          <h3 className="text-xl font-black text-emerald-600 mt-0.5">{metrics.grandTotalStockQty.toLocaleString()}</h3>
          <p className="text-[10px] text-slate-400 mt-0.5">Available Units Available</p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-rose-200 bg-rose-50/10 shadow-2xs col-span-2 lg:col-span-1">
          <p className="text-[10px] text-rose-500 font-bold uppercase tracking-wide">Critical Deficit</p>
          <h3 className="text-xl font-black text-red-600 mt-0.5">{metrics.lowStockItemsCount}</h3>
          <p className="text-[10px] text-red-400 mt-0.5">Less than 5 units on floor</p>
        </div>
      </div>

      {/* VALUATION SUMMARY BANNER */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 shadow-2xs">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Estimated Node Valuation ({selectedLocation === "ALL" ? "Global" : selectedLocation})
          </span>
          <span className="text-xl font-extrabold text-slate-900 tracking-tight">
            ₹{metrics.totalInventoryValue.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
        <div className="text-xs text-slate-500 max-w-md sm:text-right">
          Calculated dynamically based on real-time on-hand balances isolated within the active viewport filter ruleset.
        </div>
      </div>

      {/* DATA TABLE PANEL FRAME */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        
        {/* Interactive Query/Filter Strip */}
        <div className="p-3 bg-slate-50/70 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <input
              type="text"
              placeholder="Search items, specs, cartridges..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-[250px]"
            />
            
            <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-slate-600">
              <input
                type="checkbox"
                checked={filterLowStock}
                onChange={(e) => setFilterLowStock(e.target.checked)}
                className="rounded border-slate-300 text-red-600 focus:ring-red-500 h-3.5 w-3.5"
              />
              Show Deficit Lines Only (&lt; 5)
            </label>
          </div>

          <div className="text-xs text-slate-500 font-medium">
            Displaying {filteredStock.length} balance configurations
          </div>
        </div>

        {/* Full Columns Master Data Grid View */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-slate-100 text-slate-700 border-b border-slate-200 font-bold uppercase tracking-wider">
              <tr>
                <th className="text-left p-3 pl-4">Item Details</th>
                <th className="text-left p-3">Storage Location</th>
                <th className="text-left p-3">Specification Matrix</th>
                <th className="text-right p-3">Total In</th>
                <th className="text-right p-3">Total Out</th>
                <th className="text-right p-3">Avg Rate</th>
                <th className="text-right p-3">On Hand</th>
                <th className="text-right p-3 pr-4">Asset Value</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredStock.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400 font-medium bg-white">
                    No matching item distribution pipelines found for the active filter subset.
                  </td>
                </tr>
              ) : (
                filteredStock.map((s, index) => {
                  const itemStock = Number(s.current_stock || 0);
                  const isLow = itemStock < 5;
                  const itemRate = Number(s.rate || 0);
                  const lineValuation = itemStock * itemRate;

                  return (
                    <tr key={`${s.id}-${s.location_id || index}-${index}`} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 pl-4 font-semibold text-slate-900">{s.item_name}</td>
                      <td className="p-3">
                        <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded text-[11px] font-semibold">
                          📍 {s.location_name}
                        </span>
                      </td>
                      <td className="p-3 text-slate-500">
                        {s.specification ? s.specification : <span className="text-slate-300 italic">None</span>}
                      </td>
                      <td className="p-3 text-right font-mono text-blue-600 font-medium">
                        {Number(s.total_in || 0).toLocaleString()}
                      </td>
                      <td className="p-3 text-right font-mono text-rose-600 font-medium">
                        {Number(s.total_out || 0).toLocaleString()}
                      </td>
                      <td className="p-3 text-right font-mono text-slate-500">
                        ₹{itemRate.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-3 text-right">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-bold inline-block font-mono min-w-[40px] text-center ${
                            isLow 
                              ? "bg-red-50 text-red-600 border border-red-100 animate-pulse" 
                              : "bg-emerald-50 text-emerald-700 border border-emerald-100"
                          }`}
                        >
                          {itemStock.toLocaleString()}
                        </span>
                      </td>
                      <td className="p-3 text-right pr-4 font-bold text-slate-800 font-mono">
                        ₹{lineValuation.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Operational View System Status Footer */}
        <div className="p-2.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-400 flex items-center justify-between font-medium">
          <span>Active Viewport Filters: Segmented by Location Constraints</span>
          <span>System Matrix Verified</span>
        </div>

      </div>

    </div>
  );
}