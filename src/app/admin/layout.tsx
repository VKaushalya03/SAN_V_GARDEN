"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  LayoutDashboard,
  Calendar,
  CheckSquare,
  FileText,
  UtensilsCrossed,
  PartyPopper,
  MessageSquare,
  TrendingUp,
  FileBarChart,
  Bed,
  Lock,
  Menu,
  X,
  LogOut,
  Leaf,
} from "lucide-react";

const navSections = [
  {
    section: "Overview",
    items: [
      { to: "/admin/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    ],
  },
  {
    section: "Bookings",
    items: [
      { to: "/admin/bookings", icon: Calendar, label: "All Bookings" },
      { to: "/admin/confirmations", icon: CheckSquare, label: "Confirmations" },
      { to: "/admin/invoices", icon: FileText, label: "Invoices" },
    ],
  },
  {
    section: "Operations",
    items: [
      { to: "/admin/menus", icon: UtensilsCrossed, label: "Menu Items" },
      { to: "/admin/events", icon: PartyPopper, label: "Events" },
      { to: "/admin/feedback", icon: MessageSquare, label: "Feedback" },
    ],
  },
  {
    section: "Analytics",
    items: [
      { to: "/admin/sales", icon: TrendingUp, label: "Sales Overview" },
      { to: "/admin/reports", icon: FileBarChart, label: "Reports" },
    ],
  },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (pathname === "/admin/login") {
    return (
      <div className="min-h-screen" style={{ backgroundColor: "#F9F6F0" }}>
        {children}
      </div>
    );
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div
      className="flex h-screen overflow-hidden"
      style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}
    >
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
        fixed top-0 left-0 h-full w-[220px] flex flex-col z-30
        transition-transform duration-200
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0 lg:static lg:z-auto
      `}
        style={{ backgroundColor: "#1B4D1E" }}
      >
        {/* Logo */}
        <div className="p-5 pb-4 border-b border-white/10">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <Leaf className="w-5 h-5 text-white" />
            </div>
            <div>
              <p
                className="text-white text-sm font-semibold leading-tight"
                style={{ fontFamily: "Georgia, serif" }}
              >
                SAN V GARDEN
              </p>
              <p className="text-white/50 text-xs">Back Office</p>
            </div>
            <button
              className="ml-auto lg:hidden text-white/50"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <span
            className="inline-block px-2 py-0.5 text-[10px] rounded-full text-white font-medium"
            style={{ backgroundColor: "#4A8C2A" }}
          >
            Day-Out Phase
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-3 overflow-y-auto">
          {navSections.map((section) => (
            <div key={section.section} className="mb-5">
              <div
                className="px-3 mb-2 text-[10px] uppercase tracking-wider font-medium"
                style={{ color: "rgba(255,255,255,0.4)" }}
              >
                {section.section}
              </div>
              {section.items.map((item) => {
                const active = pathname.startsWith(item.to);
                return (
                  <button
                    key={item.to}
                    onClick={() => {
                      router.push(item.to);
                      setSidebarOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 mb-1 rounded-lg text-[13px] transition-colors text-left"
                    style={
                      active
                        ? { backgroundColor: "#4A8C2A", color: "#fff" }
                        : { color: "rgba(255,255,255,0.7)" }
                    }
                    onMouseEnter={(e) => {
                      if (!active)
                        e.currentTarget.style.backgroundColor =
                          "rgba(255,255,255,0.05)";
                    }}
                    onMouseLeave={(e) => {
                      if (!active)
                        e.currentTarget.style.backgroundColor = "transparent";
                    }}
                  >
                    <item.icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}

          {/* Coming soon */}
          <div
            className="px-3 mb-2 text-[10px] uppercase tracking-wider font-medium"
            style={{ color: "rgba(255,255,255,0.4)" }}
          >
            Coming Soon
          </div>
          <div
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] cursor-not-allowed"
            style={{ color: "rgba(255,255,255,0.3)" }}
          >
            <Bed className="w-4 h-4" />
            <span>Room Bookings</span>
            <Lock className="w-3 h-3 ml-auto" />
          </div>
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-colors text-left"
            style={{ color: "rgba(255,255,255,0.7)" }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.05)")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.backgroundColor = "transparent")
            }
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header
          className="h-[56px] border-b flex items-center px-6 shrink-0"
          style={{
            backgroundColor: "rgba(255,255,255,0.6)",
            borderColor: "rgba(232,227,219,0.5)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
          }}
        >
          <button
            className="lg:hidden mr-4"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" style={{ color: "#1B4D1E" }} />
          </button>
          <h1
            className="text-xl"
            style={{ fontFamily: "Georgia, serif", color: "#1B4D1E" }}
          >
            SAN V GARDEN Back Office
          </h1>
        </header>

        {/* Page content */}
        <main
          className="flex-1 overflow-y-auto p-6"
          style={{ backgroundColor: "#E8F0E1" }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
