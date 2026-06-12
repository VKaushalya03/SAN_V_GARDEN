"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";
import {
  Download,
  BarChart2,
  TrendingUp,
  CalendarDays,
  FileText,
} from "lucide-react";

type BookingReport = {
  id: string;
  customer_name: string;
  contact_number: string;
  booking_date: string;
  arrival_time: string;
  number_of_persons: number;
  status: string;
  menus: string;
};

type SalesReport = {
  id: string;
  customer_name: string;
  booking_date: string;
  package_charge: number;
  menu_charge: number;
  extra_charges: number;
  total: number;
  sent_at: string | null;
};

const today = new Date();

const presets = [
  {
    label: "This month",
    from: format(startOfMonth(today), "yyyy-MM-dd"),
    to: format(endOfMonth(today), "yyyy-MM-dd"),
  },
  {
    label: "Last month",
    from: format(startOfMonth(subMonths(today, 1)), "yyyy-MM-dd"),
    to: format(endOfMonth(subMonths(today, 1)), "yyyy-MM-dd"),
  },
  {
    label: "Last 3 months",
    from: format(startOfMonth(subMonths(today, 2)), "yyyy-MM-dd"),
    to: format(endOfMonth(today), "yyyy-MM-dd"),
  },
];

export default function ReportsPage() {
  const supabase = createClient();

  const [activeTab, setActiveTab] = useState<
    "bookings" | "sales" | "summary" | "commission"
  >("bookings");
  const [fromDate, setFromDate] = useState(presets[0].from);
  const [toDate, setToDate] = useState(presets[0].to);
  const [loading, setLoading] = useState(false);

  const [bookingReport, setBookingReport] = useState<BookingReport[]>([]);
  const [salesReport, setSalesReport] = useState<SalesReport[]>([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);

      if (activeTab === "bookings") {
        const { data } = await supabase
          .from("bookings")
          .select(
            `
            id, customer_name, contact_number,
            booking_date, arrival_time, number_of_persons, status,
            booking_menus (menu: menus (name))
          `,
          )
          .gte("booking_date", fromDate)
          .lte("booking_date", toDate)
          .order("booking_date", { ascending: true });

        setBookingReport(
          (data || []).map((b) => ({
            id: b.id as string,
            customer_name: b.customer_name as string,
            contact_number: b.contact_number as string,
            booking_date: b.booking_date as string,
            arrival_time: b.arrival_time as string,
            number_of_persons: b.number_of_persons as number,
            status: b.status as string,
            menus: Array.isArray(b.booking_menus)
              ? b.booking_menus
                  .flatMap((bm) =>
                    Array.isArray(bm.menu) ? bm.menu.map((m) => m.name) : [],
                  )
                  .filter(Boolean)
                  .join(", ") || "—"
              : "—",
          })),
        );
      }

      if (
        activeTab === "sales" ||
        activeTab === "summary" ||
        activeTab === "commission"
      ) {
        const { data } = await supabase
          .from("invoices")
          .select(
            `
            id, package_charge, menu_charge, extra_charges, total, sent_at, created_at,
            booking: bookings (customer_name, booking_date)
          `,
          )
          .gte("created_at", fromDate)
          .lte("created_at", toDate + "T23:59:59")
          .order("created_at", { ascending: true });

        setSalesReport(
          (data || []).map((inv) => {
            const booking = Array.isArray(inv.booking)
              ? inv.booking[0]
              : inv.booking;
            return {
              id: inv.id as string,
              customer_name: (booking?.customer_name as string) || "—",
              booking_date: (booking?.booking_date as string) || "—",
              package_charge: inv.package_charge as number,
              menu_charge: inv.menu_charge as number,
              extra_charges: inv.extra_charges as number,
              total: inv.total as number,
              sent_at: inv.sent_at as string | null,
            };
          }),
        );
      }

      setLoading(false);
    };

    load();
  }, [fromDate, toDate, activeTab, supabase]);

  function exportCSV() {
    let headers: string[] = [];
    let rows: string[][] = [];

    if (activeTab === "bookings") {
      headers = [
        "Date",
        "Customer",
        "Contact",
        "Arrival",
        "Persons",
        "Status",
        "Menus",
      ];
      rows = bookingReport.map((b) => [
        format(new Date(b.booking_date), "dd MMM yyyy"),
        b.customer_name,
        b.contact_number,
        b.arrival_time.slice(0, 5),
        b.number_of_persons.toString(),
        b.status,
        b.menus,
      ]);
    } else {
      headers = [
        "Date",
        "Customer",
        "Package (Rs.)",
        "Menu (Rs.)",
        "Extra (Rs.)",
        "Total (Rs.)",
        "Sent",
      ];
      rows = salesReport.map((s) => [
        s.booking_date !== "—"
          ? format(new Date(s.booking_date), "dd MMM yyyy")
          : "—",
        s.customer_name,
        s.package_charge.toString(),
        s.menu_charge.toString(),
        s.extra_charges.toString(),
        s.total.toString(),
        s.sent_at ? "Yes" : "No",
      ]);
    }

    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${v}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sanvgarden-${activeTab}-${fromDate}-to-${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Summary calculations
  const totalRevenue = salesReport.reduce((sum, s) => sum + s.total, 0);
  const avgRevenue =
    salesReport.length > 0 ? totalRevenue / salesReport.length : 0;

  const tabs = [
    { key: "bookings", label: "Booking report" },
    { key: "sales", label: "Sales report" },
    { key: "summary", label: "Sales summary" },
    { key: "commission", label: "Commission report" },
  ] as const;

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-stone-800">Reports</h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Filter by date range and export to CSV
          </p>
        </div>
        <Button
          onClick={exportCSV}
          variant="outline"
          className="border-stone-200 text-stone-700 hover:bg-stone-50"
        >
          <Download className="w-4 h-4 mr-2" /> Export CSV
        </Button>
      </div>

      {/* Date filter */}
      <div className="bg-white rounded-xl border border-stone-200 p-4 mb-6">
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">
              From
            </label>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="border-stone-200 w-40"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">
              To
            </label>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="border-stone-200 w-40"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {presets.map((preset) => (
              <button
                key={preset.label}
                onClick={() => {
                  setFromDate(preset.from);
                  setToDate(preset.to);
                }}
                className={`px-3 py-2 rounded-lg text-sm border transition-colors ${
                  fromDate === preset.from && toDate === preset.to
                    ? "bg-green-800 text-white border-green-800"
                    : "border-stone-200 text-stone-600 hover:border-stone-300"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 bg-stone-100 p-1 rounded-xl w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? "bg-white text-stone-800 shadow-sm"
                : "text-stone-500 hover:text-stone-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading ? (
        <div className="py-16 text-center text-stone-400 text-sm">
          Loading report...
        </div>
      ) : (
        <>
          {/* BOOKINGS REPORT */}
          {activeTab === "bookings" && (
            <div>
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="bg-white rounded-xl border border-stone-200 p-4">
                  <p className="text-2xl font-semibold text-stone-800">
                    {bookingReport.length}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Total bookings
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-stone-200 p-4">
                  <p className="text-2xl font-semibold text-green-700">
                    {
                      bookingReport.filter((b) => b.status === "confirmed")
                        .length
                    }
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">Confirmed</p>
                </div>
                <div className="bg-white rounded-xl border border-stone-200 p-4">
                  <p className="text-2xl font-semibold text-stone-800">
                    {bookingReport.reduce(
                      (sum, b) => sum + b.number_of_persons,
                      0,
                    )}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">Total guests</p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
                {bookingReport.length === 0 ? (
                  <div className="py-16 text-center">
                    <CalendarDays className="w-10 h-10 text-stone-300 mx-auto mb-3" />
                    <p className="text-stone-400 text-sm">
                      No bookings in this date range
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-stone-100 bg-stone-50">
                          <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Date
                          </th>
                          <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Customer
                          </th>
                          <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Arrival
                          </th>
                          <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Persons
                          </th>
                          <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Status
                          </th>
                          <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Menus
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {bookingReport.map((b) => (
                          <tr key={b.id} className="hover:bg-stone-50">
                            <td className="px-4 py-3 text-stone-600">
                              {format(new Date(b.booking_date), "dd MMM yyyy")}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-stone-800">
                                {b.customer_name}
                              </p>
                              <p className="text-xs text-stone-400">
                                {b.contact_number}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-stone-600">
                              {b.arrival_time.slice(0, 5)}
                            </td>
                            <td className="px-4 py-3 text-stone-600">
                              {b.number_of_persons}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
                                  b.status === "confirmed"
                                    ? "bg-green-50 text-green-700 border-green-200"
                                    : b.status === "cancelled"
                                      ? "bg-red-50 text-red-700 border-red-200"
                                      : "bg-amber-50 text-amber-700 border-amber-200"
                                }`}
                              >
                                {b.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-stone-500 text-xs">
                              {b.menus}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SALES REPORT */}
          {activeTab === "sales" && (
            <div>
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="bg-white rounded-xl border border-stone-200 p-4">
                  <p className="text-2xl font-semibold text-stone-800">
                    {salesReport.length}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Total invoices
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-stone-200 p-4">
                  <p className="text-2xl font-semibold text-green-700">
                    Rs. {totalRevenue.toLocaleString()}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">Total revenue</p>
                </div>
                <div className="bg-white rounded-xl border border-stone-200 p-4">
                  <p className="text-2xl font-semibold text-stone-800">
                    Rs. {Math.round(avgRevenue).toLocaleString()}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Avg per invoice
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
                {salesReport.length === 0 ? (
                  <div className="py-16 text-center">
                    <BarChart2 className="w-10 h-10 text-stone-300 mx-auto mb-3" />
                    <p className="text-stone-400 text-sm">
                      No sales in this date range
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-stone-100 bg-stone-50">
                          <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Customer
                          </th>
                          <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Visit date
                          </th>
                          <th className="text-right px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Package
                          </th>
                          <th className="text-right px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Menu
                          </th>
                          <th className="text-right px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Extra
                          </th>
                          <th className="text-right px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Total
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {salesReport.map((s) => (
                          <tr key={s.id} className="hover:bg-stone-50">
                            <td className="px-4 py-3 font-medium text-stone-800">
                              {s.customer_name}
                            </td>
                            <td className="px-4 py-3 text-stone-600">
                              {s.booking_date !== "—"
                                ? format(
                                    new Date(s.booking_date),
                                    "dd MMM yyyy",
                                  )
                                : "—"}
                            </td>
                            <td className="px-4 py-3 text-right text-stone-600">
                              Rs. {s.package_charge.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-right text-stone-600">
                              Rs. {s.menu_charge.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-right text-stone-600">
                              Rs. {s.extra_charges.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-stone-800">
                              Rs. {s.total.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-stone-200 bg-stone-50">
                          <td
                            colSpan={5}
                            className="px-4 py-3 text-sm font-semibold text-stone-700 text-right"
                          >
                            Total revenue
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-green-800">
                            Rs. {totalRevenue.toLocaleString()}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SALES SUMMARY */}
          {activeTab === "summary" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white rounded-xl border border-stone-200 p-5">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-green-700" />
                    </div>
                    <p className="font-medium text-stone-800">
                      Revenue breakdown
                    </p>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-stone-500">Package charges</span>
                      <span className="font-medium text-stone-800">
                        Rs.{" "}
                        {salesReport
                          .reduce((s, r) => s + r.package_charge, 0)
                          .toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-stone-500">Menu charges</span>
                      <span className="font-medium text-stone-800">
                        Rs.{" "}
                        {salesReport
                          .reduce((s, r) => s + r.menu_charge, 0)
                          .toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-stone-500">Extra charges</span>
                      <span className="font-medium text-stone-800">
                        Rs.{" "}
                        {salesReport
                          .reduce((s, r) => s + r.extra_charges, 0)
                          .toLocaleString()}
                      </span>
                    </div>
                    <div className="border-t border-stone-100 pt-3 flex justify-between text-sm font-semibold">
                      <span className="text-stone-700">Total</span>
                      <span className="text-green-800">
                        Rs. {totalRevenue.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-stone-200 p-5">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center">
                      <CalendarDays className="w-5 h-5 text-green-700" />
                    </div>
                    <p className="font-medium text-stone-800">Period stats</p>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-stone-500">Total invoices</span>
                      <span className="font-medium text-stone-800">
                        {salesReport.length}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-stone-500">Invoices sent</span>
                      <span className="font-medium text-stone-800">
                        {salesReport.filter((s) => s.sent_at).length}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-stone-500">
                        Average per invoice
                      </span>
                      <span className="font-medium text-stone-800">
                        Rs. {Math.round(avgRevenue).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-stone-500">Highest invoice</span>
                      <span className="font-medium text-stone-800">
                        Rs.{" "}
                        {salesReport.length > 0
                          ? Math.max(
                              ...salesReport.map((s) => s.total),
                            ).toLocaleString()
                          : 0}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Daily breakdown */}
              {salesReport.length > 0 && (
                <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
                  <div className="px-4 py-3 border-b border-stone-100 bg-stone-50">
                    <p className="text-sm font-medium text-stone-700">
                      Daily sales
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-stone-100">
                          <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Date
                          </th>
                          <th className="text-right px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Invoices
                          </th>
                          <th className="text-right px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Revenue
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {Object.entries(
                          salesReport.reduce(
                            (acc, s) => {
                              const date =
                                s.booking_date !== "—"
                                  ? s.booking_date
                                  : "Unknown";
                              if (!acc[date])
                                acc[date] = { count: 0, total: 0 };
                              acc[date].count++;
                              acc[date].total += s.total;
                              return acc;
                            },
                            {} as Record<
                              string,
                              { count: number; total: number }
                            >,
                          ),
                        )
                          .sort(([a], [b]) => a.localeCompare(b))
                          .map(([date, data]) => (
                            <tr key={date} className="hover:bg-stone-50">
                              <td className="px-4 py-3 text-stone-600">
                                {date !== "Unknown"
                                  ? format(new Date(date), "dd MMM yyyy")
                                  : "Unknown"}
                              </td>
                              <td className="px-4 py-3 text-right text-stone-600">
                                {data.count}
                              </td>
                              <td className="px-4 py-3 text-right font-medium text-stone-800">
                                Rs. {data.total.toLocaleString()}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* COMMISSION REPORT */}
          {activeTab === "commission" && (
            <div>
              <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
                {salesReport.length === 0 ? (
                  <div className="py-16 text-center">
                    <FileText className="w-10 h-10 text-stone-300 mx-auto mb-3" />
                    <p className="text-stone-400 text-sm">
                      No invoices in this date range
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-stone-100 bg-stone-50">
                          <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Invoice
                          </th>
                          <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Customer
                          </th>
                          <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Visit date
                          </th>
                          <th className="text-right px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Invoice total
                          </th>
                          <th className="text-right px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Commission (10%)
                          </th>
                          <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                            Sent
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {salesReport.map((s) => (
                          <tr key={s.id} className="hover:bg-stone-50">
                            <td className="px-4 py-3">
                              <p className="font-mono text-xs text-stone-500">
                                #{s.id.slice(0, 8).toUpperCase()}
                              </p>
                            </td>
                            <td className="px-4 py-3 font-medium text-stone-800">
                              {s.customer_name}
                            </td>
                            <td className="px-4 py-3 text-stone-600">
                              {s.booking_date !== "—"
                                ? format(
                                    new Date(s.booking_date),
                                    "dd MMM yyyy",
                                  )
                                : "—"}
                            </td>
                            <td className="px-4 py-3 text-right text-stone-800">
                              Rs. {s.total.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-right font-medium text-green-700">
                              Rs. {Math.round(s.total * 0.1).toLocaleString()}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
                                  s.sent_at
                                    ? "bg-green-50 text-green-700 border-green-200"
                                    : "bg-amber-50 text-amber-700 border-amber-200"
                                }`}
                              >
                                {s.sent_at ? "Sent" : "Pending"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-stone-200 bg-stone-50">
                          <td
                            colSpan={3}
                            className="px-4 py-3 text-sm font-semibold text-stone-700 text-right"
                          >
                            Total
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-stone-800">
                            Rs. {totalRevenue.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-green-800">
                            Rs.{" "}
                            {Math.round(totalRevenue * 0.1).toLocaleString()}
                          </td>
                          <td></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
