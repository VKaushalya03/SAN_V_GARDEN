// src/app/(back-office)/bookings/page.tsx
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Booking, Menu } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Search,
  Filter,
  Plus,
  Eye,
  Edit,
  FileText,
  Trash2,
  CheckCircle,
  XCircle,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock,
  Users,
  Phone,
} from "lucide-react";
import { format } from "date-fns";

// ─── Brand tokens ──────────────────────────────────────────────
const FOREST = "#1B4D1E";
const LEAF = "#4A8C2A";
const CREAM = "#F9F6F0";
const BORDER = "#e8e3db";

// ─── Status config ─────────────────────────────────────────────
const STATUS_STYLES: Record<string, { bg: string; color: string }> = {
  pending: { bg: "#F59E0B20", color: "#F59E0B" },
  confirmed: { bg: `${LEAF}20`, color: LEAF },
  invoiced: { bg: "#3B82F620", color: "#3B82F6" },
  cancelled: { bg: "#EF444420", color: "#EF4444" },
};

const STATUSES = [
  "All Status",
  "pending",
  "confirmed",
  "invoiced",
  "cancelled",
];
const PAGE_SIZE = 8;

const emptyForm = {
  customer_name: "",
  contact_number: "",
  booking_date: "",
  arrival_time: "",
  number_of_persons: 1,
  notes: "",
  selected_menus: [] as string[],
};

// ─── StatusBadge ───────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const s = STATUS_STYLES[status] ?? { bg: BORDER, color: "#666" };
  return (
    <span
      className="px-2.5 py-1 rounded-full text-xs font-medium capitalize"
      style={{ backgroundColor: s.bg, color: s.color }}
    >
      {status}
    </span>
  );
}

// ─── IconBtn ───────────────────────────────────────────────────
function IconBtn({
  icon: Icon,
  title,
  onClick,
  danger = false,
}: {
  icon: React.ElementType;
  title?: string;
  onClick?: () => void;
  danger?: boolean;
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      className="w-7 h-7 flex items-center justify-center rounded border transition-colors"
      style={{ borderColor: BORDER }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = danger ? "#EF4444" : LEAF;
        e.currentTarget.style.background = danger ? "#EF444410" : `${LEAF}10`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = BORDER;
        e.currentTarget.style.background = "transparent";
      }}
    >
      <Icon
        className="w-3.5 h-3.5"
        style={{ color: danger ? "#EF4444" : FOREST }}
      />
    </button>
  );
}

// ─── BookingForm (shared by Add + Edit dialogs) ────────────────
function BookingForm({
  form,
  setForm,
  menus,
  formError,
  formLoading,
  onSubmit,
  onCancel,
  mode,
}: {
  form: typeof emptyForm;
  setForm: React.Dispatch<React.SetStateAction<typeof emptyForm>>;
  menus: Menu[];
  formError: string;
  formLoading: boolean;
  onSubmit: () => void;
  onCancel: () => void;
  mode: "add" | "edit";
}) {
  function toggleMenu(id: string) {
    setForm((prev) => ({
      ...prev,
      selected_menus: prev.selected_menus.includes(id)
        ? prev.selected_menus.filter((m) => m !== id)
        : [...prev.selected_menus, id],
    }));
  }

  return (
    <div className="space-y-4 mt-2">
      {/* Name + Phone */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-sm" style={{ color: "#555" }}>
            Customer name <span className="text-red-400">*</span>
          </Label>
          <Input
            placeholder="John Silva"
            value={form.customer_name}
            onChange={(e) =>
              setForm({ ...form, customer_name: e.target.value })
            }
            style={{ borderColor: BORDER }}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm" style={{ color: "#555" }}>
            Contact number <span className="text-red-400">*</span>
          </Label>
          <Input
            placeholder="077 123 4567"
            value={form.contact_number}
            onChange={(e) =>
              setForm({ ...form, contact_number: e.target.value })
            }
            style={{ borderColor: BORDER }}
          />
        </div>
      </div>

      {/* Date + Time */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-sm" style={{ color: "#555" }}>
            Booking date <span className="text-red-400">*</span>
          </Label>
          <Input
            type="date"
            value={form.booking_date}
            min={new Date().toISOString().split("T")[0]}
            onChange={(e) => setForm({ ...form, booking_date: e.target.value })}
            style={{ borderColor: BORDER }}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm" style={{ color: "#555" }}>
            Arrival time <span className="text-red-400">*</span>
          </Label>
          <Input
            type="time"
            value={form.arrival_time}
            onChange={(e) => setForm({ ...form, arrival_time: e.target.value })}
            style={{ borderColor: BORDER }}
          />
        </div>
      </div>

      {/* Persons */}
      <div className="space-y-1.5">
        <Label className="text-sm" style={{ color: "#555" }}>
          Number of persons <span className="text-red-400">*</span>{" "}
          <span className="text-gray-400 font-normal">(max 10)</span>
        </Label>
        <Input
          type="number"
          min={1}
          max={10}
          value={form.number_of_persons}
          onChange={(e) =>
            setForm({
              ...form,
              number_of_persons: parseInt(e.target.value) || 1,
            })
          }
          style={{ borderColor: BORDER }}
        />
      </div>

      {/* Menu selection */}
      {menus.length > 0 && (
        <div className="space-y-2">
          <Label className="text-sm" style={{ color: "#555" }}>
            Lunch menu{" "}
            <span className="text-gray-400 font-normal">(optional)</span>
          </Label>
          <div className="space-y-2">
            {menus.map((menu) => {
              const selected = form.selected_menus.includes(menu.id);
              return (
                <label
                  key={menu.id}
                  className="flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors"
                  style={{
                    borderColor: selected ? LEAF : BORDER,
                    backgroundColor: selected ? `${LEAF}08` : "transparent",
                  }}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleMenu(menu.id)}
                      className="accent-green-700"
                    />
                    <span className="text-sm" style={{ color: FOREST }}>
                      {menu.name}
                    </span>
                  </div>
                  <span className="text-sm font-medium text-gray-500">
                    Rs. {menu.price.toLocaleString()}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Notes */}
      <div className="space-y-1.5">
        <Label className="text-sm" style={{ color: "#555" }}>
          Notes <span className="text-gray-400 font-normal">(optional)</span>
        </Label>
        <Input
          placeholder="Any special requests..."
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          style={{ borderColor: BORDER }}
        />
      </div>

      {/* Error */}
      {formError && (
        <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-md">
          {formError}
        </p>
      )}

      {/* Actions */}
      <div className="flex gap-2 pt-1">
        <Button
          variant="outline"
          className="flex-1"
          style={{ borderColor: BORDER }}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          className="flex-1 text-white"
          style={{ backgroundColor: FOREST }}
          onClick={onSubmit}
          disabled={formLoading}
        >
          {formLoading
            ? "Saving..."
            : mode === "add"
              ? "Save booking"
              : "Update booking"}
        </Button>
      </div>
    </div>
  );
}

// ─── Page ──────────────────────────────────────────────────────
export default function BookingsPage() {
  const supabase = createClient();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [page, setPage] = useState(1);

  // Dialogs
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  // Form
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  // ── Fetch ────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);

      const [{ data: bookingsData }, { data: menusData }] = await Promise.all([
        supabase
          .from("bookings")
          .select(
            `
            *,
            booking_menus (
              *,
              menu: menus (*)
            )
          `,
          )
          .order("created_at", { ascending: false }),
        supabase.from("menus").select("*").eq("available", true),
      ]);

      if (!cancelled) {
        setBookings(bookingsData || []);
        setMenus(menusData || []);
        setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  async function fetchBookings() {
    setLoading(true);
    const { data } = await supabase
      .from("bookings")
      .select(
        `
        *,
        booking_menus (
          *,
          menu: menus (*)
        )
      `,
      )
      .order("created_at", { ascending: false });
    setBookings(data || []);
    setLoading(false);
  }

  // ── Filter + paginate ────────────────────────────────────────
  const filtered = bookings.filter((b) => {
    const q = search.toLowerCase();
    const matchSearch =
      b.customer_name.toLowerCase().includes(q) ||
      b.contact_number.includes(q) ||
      b.booking_id.toLowerCase().includes(q);
    const matchStatus =
      statusFilter === "All Status" || b.status === statusFilter;
    return matchSearch && matchStatus;
  });

  // Clamp page to valid range inline — no effect, no ref
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  // ── Add ──────────────────────────────────────────────────────
  async function handleAdd() {
    setFormError("");
    if (
      !form.customer_name ||
      !form.contact_number ||
      !form.booking_date ||
      !form.arrival_time
    ) {
      setFormError("Please fill in all required fields.");
      return;
    }
    if (form.number_of_persons < 1 || form.number_of_persons > 10) {
      setFormError("Number of persons must be between 1 and 10.");
      return;
    }
    setFormLoading(true);

    // Capacity check
    const { data: existing } = await supabase
      .from("bookings")
      .select("number_of_persons")
      .eq("booking_date", form.booking_date)
      .neq("status", "cancelled");

    const taken = existing?.reduce((s, b) => s + b.number_of_persons, 0) ?? 0;
    if (taken + form.number_of_persons > 10) {
      setFormError(
        `Only ${10 - taken} spot${10 - taken === 1 ? "" : "s"} remaining on this date.`,
      );
      setFormLoading(false);
      return;
    }

    const { data: newBooking, error } = await supabase
      .from("bookings")
      .insert({
        customer_name: form.customer_name,
        contact_number: form.contact_number,
        booking_date: form.booking_date,
        arrival_time: form.arrival_time,
        number_of_persons: form.number_of_persons,
        notes: form.notes || null,
        status: "pending",
      })
      .select()
      .single();

    if (error || !newBooking) {
      setFormError("Failed to create booking. Please try again.");
      setFormLoading(false);
      return;
    }

    if (form.selected_menus.length > 0) {
      await supabase.from("booking_menus").insert(
        form.selected_menus.map((menu_id) => ({
          booking_id: newBooking.id,
          menu_id,
          quantity: 1,
        })),
      );
    }

    setForm(emptyForm);
    setAddOpen(false);
    setFormLoading(false);
    fetchBookings();
  }

  // ── Edit ─────────────────────────────────────────────────────
  function openEdit(booking: Booking) {
    setSelectedBooking(booking);
    setFormError("");
    setForm({
      customer_name: booking.customer_name,
      contact_number: booking.contact_number,
      booking_date: booking.booking_date,
      arrival_time: booking.arrival_time.slice(0, 5),
      number_of_persons: booking.number_of_persons,
      notes: booking.notes ?? "",
      selected_menus: booking.booking_menus?.map((bm) => bm.menu_id) ?? [],
    });
    setEditOpen(true);
  }

  async function handleEdit() {
    if (!selectedBooking) return;
    setFormError("");
    if (
      !form.customer_name ||
      !form.contact_number ||
      !form.booking_date ||
      !form.arrival_time
    ) {
      setFormError("Please fill in all required fields.");
      return;
    }
    if (form.number_of_persons < 1 || form.number_of_persons > 10) {
      setFormError("Number of persons must be between 1 and 10.");
      return;
    }
    setFormLoading(true);

    const { error } = await supabase
      .from("bookings")
      .update({
        customer_name: form.customer_name,
        contact_number: form.contact_number,
        booking_date: form.booking_date,
        arrival_time: form.arrival_time,
        number_of_persons: form.number_of_persons,
        notes: form.notes || null,
      })
      .eq("id", selectedBooking.id);

    if (error) {
      setFormError("Failed to update booking. Please try again.");
      setFormLoading(false);
      return;
    }

    // Replace menus: delete old → insert new
    await supabase
      .from("booking_menus")
      .delete()
      .eq("booking_id", selectedBooking.id);

    if (form.selected_menus.length > 0) {
      await supabase.from("booking_menus").insert(
        form.selected_menus.map((menu_id) => ({
          booking_id: selectedBooking.id,
          menu_id,
          quantity: 1,
        })),
      );
    }

    setEditOpen(false);
    setFormLoading(false);
    fetchBookings();
  }

  // ── Status actions ───────────────────────────────────────────
  async function handleConfirm(id: string) {
    await supabase
      .from("bookings")
      .update({ status: "confirmed" })
      .eq("id", id);
    fetchBookings();
  }

  async function handleCancel(id: string) {
    await supabase
      .from("bookings")
      .update({ status: "cancelled" })
      .eq("id", id);
    fetchBookings();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this booking permanently?")) return;
    // Delete in correct order due to foreign key constraints
    // 1. Delete invoices linked to this booking
    await supabase.from("invoices").delete().eq("booking_id", id);
    // 2. Delete booking_menus (references booking)
    await supabase.from("booking_menus").delete().eq("booking_id", id);
    // 3. Finally delete the booking
    await supabase.from("bookings").delete().eq("id", id);
    fetchBookings();
  }

  // ─── Render ──────────────────────────────────────────────────
  return (
    <div className="max-w-[1400px]">
      {/* Page heading */}
      <div className="flex items-center justify-between mb-6">
        <h2
          className="text-2xl font-normal"
          style={{ fontFamily: "Georgia, serif", color: FOREST }}
        >
          Booking Management
        </h2>
      </div>

      {/* Filter bar */}
      <div
        className="rounded-[10px] p-4 mb-5 flex flex-wrap items-center gap-3"
        style={{ border: `0.5px solid ${BORDER}`, backgroundColor: "#fff" }}
      >
        {/* Search */}
        <div
          className="flex items-center gap-2 px-3 py-2 rounded-lg border flex-1 min-w-[200px]"
          style={{ borderColor: BORDER }}
        >
          <Search className="w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, phone or booking #..."
            className="flex-1 outline-none bg-transparent text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Status */}
        <div
          className="flex items-center gap-2 px-3 py-2 rounded-lg border"
          style={{ borderColor: BORDER }}
        >
          <Filter className="w-4 h-4 text-gray-400" />
          <select
            className="outline-none bg-transparent text-sm pr-2 capitalize"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Date */}
        <input
          type="date"
          className="px-3 py-2 rounded-lg border outline-none text-sm"
          style={{ borderColor: BORDER }}
        />

        {/* Add */}
        <button
          className="px-4 py-2 rounded-lg text-white text-sm font-medium flex items-center gap-2 ml-auto"
          style={{ backgroundColor: FOREST }}
          onClick={() => {
            setForm(emptyForm);
            setFormError("");
            setAddOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Add Booking
        </button>
      </div>

      {/* Table */}
      <div
        className="rounded-[10px] overflow-hidden"
        style={{ border: `0.5px solid ${BORDER}`, backgroundColor: "#fff" }}
      >
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ backgroundColor: CREAM }}>
                {[
                  "Booking #",
                  "Guest Details",
                  "Date",
                  "Time",
                  "Persons",
                  "Menu",
                  "Status",
                  "Actions",
                ].map((col) => (
                  <th
                    key={col}
                    className="text-left px-4 py-3 text-[11px] uppercase tracking-wider font-medium"
                    style={{ color: "#888" }}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-16 text-center text-sm text-gray-400"
                  >
                    Loading bookings…
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-16 text-center text-sm text-gray-400"
                  >
                    No bookings found
                  </td>
                </tr>
              ) : (
                paginated.map((booking) => (
                  <tr
                    key={booking.id}
                    className="border-t transition-colors"
                    style={{ borderColor: BORDER }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.backgroundColor = CREAM)
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.backgroundColor = "transparent")
                    }
                  >
                    {/* Booking # */}
                    <td
                      className="px-4 py-3 text-sm font-medium"
                      style={{ color: FOREST }}
                    >
                      {booking.booking_id}
                    </td>

                    {/* Guest */}
                    <td className="px-4 py-3">
                      <div
                        className="text-sm font-medium"
                        style={{ color: FOREST }}
                      >
                        {booking.customer_name}
                      </div>
                      <div className="text-xs text-gray-500">
                        {booking.contact_number}
                      </div>
                    </td>

                    {/* Date */}
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {format(new Date(booking.booking_date), "dd MMM yyyy")}
                    </td>

                    {/* Time */}
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {booking.arrival_time.slice(0, 5)}
                    </td>

                    {/* Persons */}
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {booking.number_of_persons}
                    </td>

                    {/* Menu */}
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {booking.booking_menus &&
                      booking.booking_menus.length > 0 ? (
                        booking.booking_menus
                          .map((bm) => bm.menu?.name)
                          .join(", ")
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      <StatusBadge status={booking.status} />
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <IconBtn
                          icon={Eye}
                          title="View details"
                          onClick={() => {
                            setSelectedBooking(booking);
                            setViewOpen(true);
                          }}
                        />
                        <IconBtn
                          icon={Edit}
                          title="Edit booking"
                          onClick={() => openEdit(booking)}
                        />
                        {(booking.status === "confirmed" ||
                          booking.status === "invoiced") && (
                          <IconBtn icon={FileText} title="Create invoice" />
                        )}
                        {booking.status === "pending" && (
                          <IconBtn
                            icon={CheckCircle}
                            title="Confirm booking"
                            onClick={() => handleConfirm(booking.id)}
                          />
                        )}
                        <IconBtn
                          icon={Trash2}
                          title="Delete booking"
                          danger
                          onClick={() => handleDelete(booking.id)}
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div
          className="border-t px-4 py-3 flex items-center justify-between"
          style={{ borderColor: BORDER }}
        >
          <span className="text-sm text-gray-600">
            Showing{" "}
            {filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–
            {Math.min(currentPage * PAGE_SIZE, filtered.length)} of{" "}
            {filtered.length} bookings
          </span>
          <div className="flex items-center gap-1.5">
            <button
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
              className="px-3 py-1.5 rounded text-sm flex items-center gap-1 border disabled:opacity-40 transition-colors hover:bg-gray-50"
              style={{ borderColor: BORDER }}
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className="px-3 py-1.5 rounded text-sm border transition-colors"
                style={{
                  backgroundColor: p === currentPage ? FOREST : "transparent",
                  color: p === currentPage ? "#fff" : "#333",
                  borderColor: p === currentPage ? FOREST : BORDER,
                }}
              >
                {p}
              </button>
            ))}
            <button
              disabled={currentPage === totalPages}
              onClick={() => setPage(currentPage + 1)}
              className="px-3 py-1.5 rounded text-sm flex items-center gap-1 border disabled:opacity-40 transition-colors hover:bg-gray-50"
              style={{ borderColor: BORDER }}
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ── Add Booking Dialog ───────────────────────────────── */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle
              style={{ color: FOREST, fontFamily: "Georgia, serif" }}
            >
              Add new booking
            </DialogTitle>
          </DialogHeader>
          <BookingForm
            form={form}
            setForm={setForm}
            menus={menus}
            formError={formError}
            formLoading={formLoading}
            onSubmit={handleAdd}
            onCancel={() => setAddOpen(false)}
            mode="add"
          />
        </DialogContent>
      </Dialog>

      {/* ── Edit Booking Dialog ──────────────────────────────── */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle
              style={{ color: FOREST, fontFamily: "Georgia, serif" }}
            >
              Edit booking
              {selectedBooking && (
                <span className="ml-2 text-sm font-normal text-gray-400">
                  {selectedBooking.booking_id}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>
          <BookingForm
            form={form}
            setForm={setForm}
            menus={menus}
            formError={formError}
            formLoading={formLoading}
            onSubmit={handleEdit}
            onCancel={() => setEditOpen(false)}
            mode="edit"
          />
        </DialogContent>
      </Dialog>

      {/* ── View Booking Dialog ──────────────────────────────── */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle
              style={{ color: FOREST, fontFamily: "Georgia, serif" }}
            >
              Booking details
            </DialogTitle>
          </DialogHeader>
          {selectedBooking && (
            <div className="space-y-4 mt-2">
              {/* Guest + status */}
              <div className="flex items-start justify-between">
                <div>
                  <h3
                    className="font-semibold text-lg"
                    style={{ color: FOREST }}
                  >
                    {selectedBooking.customer_name}
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {selectedBooking.booking_id}
                  </p>
                </div>
                <StatusBadge status={selectedBooking.status} />
              </div>

              {/* Info grid */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    icon: CalendarDays,
                    label: "Date",
                    value: format(
                      new Date(selectedBooking.booking_date),
                      "dd MMM yyyy",
                    ),
                  },
                  {
                    icon: Clock,
                    label: "Arrival",
                    value: selectedBooking.arrival_time.slice(0, 5),
                  },
                  {
                    icon: Users,
                    label: "Persons",
                    value: String(selectedBooking.number_of_persons),
                  },
                  {
                    icon: Phone,
                    label: "Contact",
                    value: selectedBooking.contact_number,
                  },
                ].map(({ icon: Icon, label, value }) => (
                  <div
                    key={label}
                    className="rounded-lg p-3"
                    style={{ backgroundColor: CREAM }}
                  >
                    <div
                      className="flex items-center gap-1.5 text-xs mb-1"
                      style={{ color: "#888" }}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                    </div>
                    <p
                      className="text-sm font-medium"
                      style={{ color: FOREST }}
                    >
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Menus */}
              {selectedBooking.booking_menus &&
                selectedBooking.booking_menus.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-500 mb-2">Selected menus</p>
                    <div className="space-y-1.5">
                      {selectedBooking.booking_menus.map((bm) => (
                        <div
                          key={bm.id}
                          className="flex justify-between text-sm px-3 py-2 rounded-lg"
                          style={{ backgroundColor: CREAM }}
                        >
                          <span style={{ color: FOREST }}>{bm.menu?.name}</span>
                          <span className="text-gray-500">
                            Rs. {bm.menu?.price.toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* Notes */}
              {selectedBooking.notes && (
                <div className="rounded-lg px-3 py-2 bg-amber-50 border border-amber-100">
                  <p className="text-xs font-medium text-amber-700 mb-0.5">
                    Notes
                  </p>
                  <p className="text-sm text-amber-800">
                    {selectedBooking.notes}
                  </p>
                </div>
              )}

              {/* Confirm / Cancel (pending only) */}
              {selectedBooking.status === "pending" && (
                <div className="flex gap-2 pt-1">
                  <Button
                    className="flex-1 text-white"
                    style={{ backgroundColor: LEAF }}
                    onClick={() => {
                      handleConfirm(selectedBooking.id);
                      setViewOpen(false);
                    }}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Confirm
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 border-red-200 text-red-600 hover:bg-red-50"
                    onClick={() => {
                      handleCancel(selectedBooking.id);
                      setViewOpen(false);
                    }}
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
