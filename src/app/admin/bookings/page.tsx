"use client";

import { useEffect, useState, useCallback } from "react";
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
  Plus,
  Search,
  CheckCircle,
  XCircle,
  Trash2,
  Eye,
  CalendarDays,
  Clock,
  Users,
  Phone,
} from "lucide-react";
import { format } from "date-fns";

const statusColors: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  confirmed: "bg-green-100 text-green-800 border-green-200",
  cancelled: "bg-red-100 text-red-800 border-red-200",
};

const emptyForm = {
  customer_name: "",
  contact_number: "",
  booking_date: "",
  arrival_time: "",
  number_of_persons: 1,
  notes: "",
  selected_menus: [] as string[],
};

export default function BookingsPage() {
  const supabase = createClient();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Dialogs
  const [addOpen, setAddOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  // Form
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  const fetchBookings = useCallback(async () => {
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
      .order("booking_date", { ascending: false });

    setBookings(data || []);
    setLoading(false);
  }, [supabase]);

  const fetchMenus = useCallback(async () => {
    const { data } = await supabase
      .from("menus")
      .select("*")
      .eq("available", true);
    setMenus(data || []);
  }, [supabase]);

  useEffect(() => {
    const loadData = async () => {
      // Fetch bookings
      setLoading(true);
      const { data: bookingsData } = await supabase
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
        .order("booking_date", { ascending: false });

      setBookings(bookingsData || []);
      setLoading(false);

      // Fetch menus
      const { data: menusData } = await supabase
        .from("menus")
        .select("*")
        .eq("available", true);
      setMenus(menusData || []);
    };

    loadData();
  }, [supabase]);

  async function handleAddBooking() {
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

    // Check if date is already fully booked (max 10 persons rule)
    const { data: existing } = await supabase
      .from("bookings")
      .select("number_of_persons")
      .eq("booking_date", form.booking_date)
      .neq("status", "cancelled");

    const totalPersons =
      existing?.reduce((sum, b) => sum + b.number_of_persons, 0) || 0;
    if (totalPersons + form.number_of_persons > 10) {
      setFormError(`This date only has ${10 - totalPersons} spots remaining.`);
      setFormLoading(false);
      return;
    }

    // Insert booking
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

    // Insert selected menus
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
    await supabase.from("bookings").delete().eq("id", id);
    fetchBookings();
  }

  function toggleMenuSelection(menuId: string) {
    setForm((prev) => ({
      ...prev,
      selected_menus: prev.selected_menus.includes(menuId)
        ? prev.selected_menus.filter((id) => id !== menuId)
        : [...prev.selected_menus, menuId],
    }));
  }

  const filtered = bookings.filter((b) => {
    const matchesSearch =
      b.customer_name.toLowerCase().includes(search.toLowerCase()) ||
      b.contact_number.includes(search);
    const matchesStatus = statusFilter === "all" || b.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const counts = {
    all: bookings.length,
    pending: bookings.filter((b) => b.status === "pending").length,
    confirmed: bookings.filter((b) => b.status === "confirmed").length,
    cancelled: bookings.filter((b) => b.status === "cancelled").length,
  };

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-stone-800">Bookings</h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Manage all day-out reservations
          </p>
        </div>
        <Button
          onClick={() => {
            setForm(emptyForm);
            setFormError("");
            setAddOpen(true);
          }}
          className="bg-green-800 hover:bg-green-700 text-white"
        >
          <Plus className="w-4 h-4 mr-2" /> Add booking
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {(["all", "pending", "confirmed", "cancelled"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`rounded-xl p-4 text-left transition-all border ${
              statusFilter === s
                ? "bg-green-800 border-green-800 text-white"
                : "bg-white border-stone-200 text-stone-700 hover:border-stone-300"
            }`}
          >
            <p
              className={`text-2xl font-semibold ${statusFilter === s ? "text-white" : "text-stone-800"}`}
            >
              {counts[s]}
            </p>
            <p
              className={`text-xs mt-0.5 capitalize ${statusFilter === s ? "text-green-200" : "text-stone-500"}`}
            >
              {s === "all" ? "Total bookings" : s}
            </p>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
        <Input
          placeholder="Search by name or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 border-stone-200"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-stone-400 text-sm">
            Loading bookings...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-stone-400 text-sm">
            No bookings found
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
                    Date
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
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((booking) => (
                  <tr
                    key={booking.id}
                    className="hover:bg-stone-50 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-stone-800">
                        {booking.customer_name}
                      </p>
                      <p className="text-xs text-stone-400 mt-0.5">
                        {booking.contact_number}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      {format(new Date(booking.booking_date), "dd MMM yyyy")}
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      {booking.arrival_time.slice(0, 5)}
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      {booking.number_of_persons}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${statusColors[booking.status]}`}
                      >
                        {booking.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-stone-500 text-xs">
                      {booking.booking_menus &&
                      booking.booking_menus.length > 0 ? (
                        booking.booking_menus
                          .map((bm) => bm.menu?.name)
                          .join(", ")
                      ) : (
                        <span className="text-stone-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        <button
                          onClick={() => {
                            setSelectedBooking(booking);
                            setViewOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100"
                          title="View details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {booking.status === "pending" && (
                          <>
                            <button
                              onClick={() => handleConfirm(booking.id)}
                              className="p-1.5 rounded-lg text-stone-400 hover:text-green-600 hover:bg-green-50"
                              title="Confirm booking"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleCancel(booking.id)}
                              className="p-1.5 rounded-lg text-stone-400 hover:text-red-500 hover:bg-red-50"
                              title="Cancel booking"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleDelete(booking.id)}
                          className="p-1.5 rounded-lg text-stone-400 hover:text-red-500 hover:bg-red-50"
                          title="Delete booking"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Booking Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-stone-800">
              Add new booking
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-stone-700 text-sm">
                  Customer name *
                </Label>
                <Input
                  placeholder="John Silva"
                  value={form.customer_name}
                  onChange={(e) =>
                    setForm({ ...form, customer_name: e.target.value })
                  }
                  className="border-stone-200"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-stone-700 text-sm">
                  Contact number *
                </Label>
                <Input
                  placeholder="077 123 4567"
                  value={form.contact_number}
                  onChange={(e) =>
                    setForm({ ...form, contact_number: e.target.value })
                  }
                  className="border-stone-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-stone-700 text-sm">Booking date *</Label>
                <Input
                  type="date"
                  value={form.booking_date}
                  min={new Date().toISOString().split("T")[0]}
                  onChange={(e) =>
                    setForm({ ...form, booking_date: e.target.value })
                  }
                  className="border-stone-200"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-stone-700 text-sm">Arrival time *</Label>
                <Input
                  type="time"
                  value={form.arrival_time}
                  onChange={(e) =>
                    setForm({ ...form, arrival_time: e.target.value })
                  }
                  className="border-stone-200"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-stone-700 text-sm">
                Number of persons * (max 10)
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
                className="border-stone-200"
              />
            </div>

            {/* Menu selection */}
            {menus.length > 0 && (
              <div className="space-y-2">
                <Label className="text-stone-700 text-sm">
                  Lunch menu (optional)
                </Label>
                <div className="grid grid-cols-1 gap-2">
                  {menus.map((menu) => (
                    <label
                      key={menu.id}
                      className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                        form.selected_menus.includes(menu.id)
                          ? "border-green-600 bg-green-50"
                          : "border-stone-200 hover:border-stone-300"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={form.selected_menus.includes(menu.id)}
                          onChange={() => toggleMenuSelection(menu.id)}
                          className="accent-green-700"
                        />
                        <span className="text-sm text-stone-700">
                          {menu.name}
                        </span>
                      </div>
                      <span className="text-sm font-medium text-stone-600">
                        Rs. {menu.price.toLocaleString()}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-stone-700 text-sm">Notes (optional)</Label>
              <Input
                placeholder="Any special requests..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="border-stone-200"
              />
            </div>

            {formError && (
              <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-md">
                {formError}
              </p>
            )}

            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                className="flex-1 border-stone-200"
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-green-800 hover:bg-green-700 text-white"
                onClick={handleAddBooking}
                disabled={formLoading}
              >
                {formLoading ? "Saving..." : "Save booking"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Booking Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-stone-800">
              Booking details
            </DialogTitle>
          </DialogHeader>
          {selectedBooking && (
            <div className="space-y-4 mt-2">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-stone-800 text-lg">
                  {selectedBooking.customer_name}
                </h3>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusColors[selectedBooking.status]}`}
                >
                  {selectedBooking.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-stone-50 rounded-lg p-3">
                  <div className="flex items-center gap-1.5 text-stone-500 text-xs mb-1">
                    <CalendarDays className="w-3.5 h-3.5" /> Date
                  </div>
                  <p className="text-stone-800 text-sm font-medium">
                    {format(
                      new Date(selectedBooking.booking_date),
                      "dd MMM yyyy",
                    )}
                  </p>
                </div>
                <div className="bg-stone-50 rounded-lg p-3">
                  <div className="flex items-center gap-1.5 text-stone-500 text-xs mb-1">
                    <Clock className="w-3.5 h-3.5" /> Arrival
                  </div>
                  <p className="text-stone-800 text-sm font-medium">
                    {selectedBooking.arrival_time.slice(0, 5)}
                  </p>
                </div>
                <div className="bg-stone-50 rounded-lg p-3">
                  <div className="flex items-center gap-1.5 text-stone-500 text-xs mb-1">
                    <Users className="w-3.5 h-3.5" /> Persons
                  </div>
                  <p className="text-stone-800 text-sm font-medium">
                    {selectedBooking.number_of_persons}
                  </p>
                </div>
                <div className="bg-stone-50 rounded-lg p-3">
                  <div className="flex items-center gap-1.5 text-stone-500 text-xs mb-1">
                    <Phone className="w-3.5 h-3.5" /> Contact
                  </div>
                  <p className="text-stone-800 text-sm font-medium">
                    {selectedBooking.contact_number}
                  </p>
                </div>
              </div>

              {selectedBooking.booking_menus &&
                selectedBooking.booking_menus.length > 0 && (
                  <div>
                    <p className="text-xs text-stone-500 mb-2">
                      Selected menus
                    </p>
                    <div className="space-y-1.5">
                      {selectedBooking.booking_menus.map((bm) => (
                        <div
                          key={bm.id}
                          className="flex justify-between text-sm bg-stone-50 px-3 py-2 rounded-lg"
                        >
                          <span className="text-stone-700">
                            {bm.menu?.name}
                          </span>
                          <span className="text-stone-500">
                            Rs. {bm.menu?.price.toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {selectedBooking.notes && (
                <div className="bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                  <p className="text-xs text-amber-700 font-medium mb-0.5">
                    Notes
                  </p>
                  <p className="text-sm text-amber-800">
                    {selectedBooking.notes}
                  </p>
                </div>
              )}

              {selectedBooking.status === "pending" && (
                <div className="flex gap-2 pt-1">
                  <Button
                    className="flex-1 bg-green-800 hover:bg-green-700 text-white"
                    onClick={() => {
                      handleConfirm(selectedBooking.id);
                      setViewOpen(false);
                    }}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" /> Confirm
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 border-red-200 text-red-600 hover:bg-red-50"
                    onClick={() => {
                      handleCancel(selectedBooking.id);
                      setViewOpen(false);
                    }}
                  >
                    <XCircle className="w-4 h-4 mr-2" /> Cancel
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
