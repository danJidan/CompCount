import React from "react";
import { NavLink, Outlet } from "react-router-dom";
import { ClipboardList, Cpu, Crosshair, FolderKanban, LayoutDashboard, ScrollText, Zap } from "lucide-react";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/quick", label: "Hitung Cepat", icon: Zap, end: false },
  { to: "/projects", label: "Projects", icon: FolderKanban, end: false },
  { to: "/components", label: "Komponen", icon: Cpu, end: false },
  { to: "/inventory", label: "Laporan", icon: ClipboardList, end: false },
  { to: "/audit", label: "Audit", icon: ScrollText, end: false },
];

export const AppLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="print:hidden h-14 bg-slate-900 text-white px-4 flex items-center justify-between border-b border-slate-800 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-5">
          <NavLink to="/" className="flex items-center gap-2 font-semibold text-sm tracking-tight shrink-0">
            <Crosshair className="w-5 h-5 text-emerald-400" />
            <span>ElectroCount</span>
          </NavLink>
          <nav className="flex items-center gap-1">
            {navItems.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs sm:text-sm whitespace-nowrap transition ${
                    isActive
                      ? "bg-slate-800 text-white font-medium"
                      : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
};
