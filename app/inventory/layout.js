"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  PlusCircle,
  ArrowDownCircle,
  ArrowUpCircle,
  Menu,
  MapPin,
} from "lucide-react";
import { useState } from "react";

export default function InventoryLayout({ children }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(true);

  const menu = [
    { name: "Dashboard", href: "/inventory", icon: LayoutDashboard },
    { name: "Add Item", href: "/inventory/add-item", icon: PlusCircle },
    { name: "Add Supplier", href: "/inventory/add-supplier", icon: PlusCircle },
    { name: "Add Location", href: "/inventory/add-location", icon: MapPin },
    { name: "Stock In", href: "/inventory/stock-in", icon: ArrowDownCircle },
    { name: "Stock Out", href: "/inventory/stock-out", icon: ArrowUpCircle },
  ];

  return (
    <div className="flex h-screen bg-gray-50">
      
      {/* SIDEBAR: Changed 'to-slate-300' to 'to-slate-800' for dark theme text-white contrast readability */}
      <div className={`${open ? "w-44" : "w-16"} bg-gradient-to-b from-slate-700 to-slate-900 text-white transition-all duration-300 flex flex-col`}>
        <div className="flex items-center justify-between p-4 border-b border-slate-800 shrink-0">
          {open && <h2 className="text-lg font-bold tracking-tight">Inventory</h2>}
          <Menu className="cursor-pointer hover:text-slate-300 transition-colors" onClick={() => setOpen(!open)} />
        </div>

        <nav className="p-2 flex-1 overflow-y-auto space-y-1">
          {menu.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 p-3 rounded-lg transition-all text-sm font-medium ${
                  active 
                    ? "bg-blue-600 text-white shadow-md" 
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon size={18} className="shrink-0" />
                {open && <span className="truncate">{item.name}</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}