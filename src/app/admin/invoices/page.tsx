"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { Invoice, Booking } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Plus, Search, Mail, FileText, CheckCircle, Eye } from "lucide-react";
import { format } from "date-fns";

const emptyForm = {
  booking_id: "",
  package_charge: "",
  menu_charge: "",
  extra_charges: "",
  extra_charges_note: "",
  guest_email: "",
};

export default function InvoicesPage() {
  const supabase = createClient();

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [confirmedBookings, setConfirmedBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [sendEmailOpen, setSendEmailOpen] = useState(false);
  const [sendInvoice, setSendInvoice] = useState<Invoice | null>(null);
  const [sendEmail, setSendEmail] = useState("");
  const [sendError, setSendError] = useState("");

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("invoices")
      .select(
        `
        *,
        booking: bookings (
          *,
          booking_menus (*, menu: menus (*))
        )
      `,
      )
      .order("created_at", { ascending: false });
    setInvoices(data || []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    const loadData = async () => {
      // Fetch invoices
      setLoading(true);
      const { data: invoicesData } = await supabase
        .from("invoices")
        .select(
          `
          *,
          booking: bookings (
            *,
            booking_menus (*, menu: menus (*))
          )
        `,
        )
        .order("created_at", { ascending: false });
      setInvoices(invoicesData || []);
      setLoading(false);

      // Fetch confirmed bookings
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
        .eq("status", "confirmed")
        .order("booking_date", { ascending: false });
      setConfirmedBookings(bookingsData || []);
    };

    loadData();
  }, [supabase]);

  // Auto-fill menu charge when booking is selected
  function handleBookingSelect(bookingId: string) {
    const booking = confirmedBookings.find((b) => b.id === bookingId);
    if (!booking) return;
    const menuCharge =
      booking.booking_menus?.reduce(
        (sum, bm) => sum + (bm.menu?.price || 0) * booking.number_of_persons,
        0,
      ) || 0;
    setForm((prev) => ({
      ...prev,
      booking_id: bookingId,
      menu_charge: menuCharge.toString(),
    }));
  }

  async function handleCreateInvoice() {
    setFormError("");
    if (!form.booking_id) {
      setFormError("Please select a booking.");
      return;
    }
    if (!form.package_charge) {
      setFormError("Package charge is required.");
      return;
    }

    setFormLoading(true);
    const { error } = await supabase.from("invoices").insert({
      booking_id: form.booking_id,
      package_charge: parseFloat(form.package_charge) || 0,
      menu_charge: parseFloat(form.menu_charge) || 0,
      extra_charges: parseFloat(form.extra_charges) || 0,
      extra_charges_note: form.extra_charges_note || null,
    });

    if (error) {
      setFormError("Failed to create invoice. Please try again.");
      setFormLoading(false);
      return;
    }

    setForm(emptyForm);
    setAddOpen(false);
    setFormLoading(false);
    fetchInvoices();
  }

  async function handleSendEmail() {
    if (!sendInvoice) return;
    setSendError("");
    if (!sendEmail || !sendEmail.includes("@")) {
      setSendError("Please enter a valid email address.");
      return;
    }

    setSendingId(sendInvoice.id);
    const res = await fetch("/api/invoices/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        invoiceId: sendInvoice.id,
        guestEmail: sendEmail,
      }),
    });

    const result = await res.json();
    setSendingId(null);

    if (!res.ok) {
      setSendError(result.error || "Failed to send email.");
      return;
    }

    setSendEmailOpen(false);
    setSendInvoice(null);
    setSendEmail("");
    fetchInvoices();
  }

  const selectedBooking = confirmedBookings.find(
    (b) => b.id === form.booking_id,
  );
  const total =
    (parseFloat(form.package_charge) || 0) +
    (parseFloat(form.menu_charge) || 0) +
    (parseFloat(form.extra_charges) || 0);

  const filtered = invoices.filter((inv) => {
    const name = inv.booking?.customer_name?.toLowerCase() || "";
    return name.includes(search.toLowerCase());
  });

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-stone-800">Invoices</h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Create and send invoices for confirmed bookings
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
          <Plus className="w-4 h-4 mr-2" /> Create invoice
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <p className="text-2xl font-semibold text-stone-800">
            {invoices.length}
          </p>
          <p className="text-xs text-stone-500 mt-0.5">Total invoices</p>
        </div>
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <p className="text-2xl font-semibold text-green-700">
            {invoices.filter((i) => i.sent_at).length}
          </p>
          <p className="text-xs text-stone-500 mt-0.5">Sent</p>
        </div>
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <p className="text-2xl font-semibold text-stone-800">
            Rs.{" "}
            {invoices
              .reduce((sum, i) => sum + (i.total || 0), 0)
              .toLocaleString()}
          </p>
          <p className="text-xs text-stone-500 mt-0.5">Total revenue</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
        <Input
          placeholder="Search by guest name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 border-stone-200"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-stone-400 text-sm">
            Loading invoices...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <FileText className="w-10 h-10 text-stone-300 mx-auto mb-3" />
            <p className="text-stone-400 text-sm">No invoices yet</p>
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
                    Guest
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                    Visit date
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                    Total
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">
                    Status
                  </th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((invoice) => (
                  <tr
                    key={invoice.id}
                    className="hover:bg-stone-50 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs text-stone-500">
                        #{invoice.id.slice(0, 8).toUpperCase()}
                      </p>
                      <p className="text-xs text-stone-400 mt-0.5">
                        {format(new Date(invoice.created_at), "dd MMM yyyy")}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-stone-800">
                        {invoice.booking?.customer_name}
                      </p>
                      <p className="text-xs text-stone-400 mt-0.5">
                        {invoice.booking?.contact_number}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      {invoice.booking?.booking_date
                        ? format(
                            new Date(invoice.booking.booking_date),
                            "dd MMM yyyy",
                          )
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-stone-800">
                        Rs. {invoice.total.toLocaleString()}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {invoice.sent_at ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-200">
                          <CheckCircle className="w-3 h-3" /> Sent
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        <button
                          onClick={() => {
                            setSelectedInvoice(invoice);
                            setViewOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100"
                          title="View invoice"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setSendInvoice(invoice);
                            setSendEmail("");
                            setSendError("");
                            setSendEmailOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-stone-400 hover:text-green-600 hover:bg-green-50"
                          title="Send invoice by email"
                        >
                          <Mail className="w-4 h-4" />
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

      {/* Create Invoice Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle className="text-stone-800">Create invoice</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label className="text-stone-700 text-sm">
                Confirmed booking *
              </Label>
              <select
                value={form.booking_id}
                onChange={(e) => handleBookingSelect(e.target.value)}
                className="w-full h-9 rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-800 focus:outline-none focus:ring-2 focus:ring-green-700"
              >
                <option value="">Select a booking...</option>
                {confirmedBookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.customer_name} —{" "}
                    {format(new Date(b.booking_date), "dd MMM yyyy")} (
                    {b.number_of_persons} pax)
                  </option>
                ))}
              </select>
            </div>

            {selectedBooking && (
              <div className="bg-green-50 border border-green-100 rounded-lg px-3 py-2 text-xs text-green-800">
                {selectedBooking.booking_menus &&
                selectedBooking.booking_menus.length > 0 ? (
                  <p>
                    Menus:{" "}
                    {selectedBooking.booking_menus
                      .map((bm) => bm.menu?.name)
                      .join(", ")}
                  </p>
                ) : (
                  <p>No menus selected for this booking</p>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-stone-700 text-sm">
                  Package charge (Rs.) *
                </Label>
                <Input
                  type="number"
                  placeholder="5000"
                  min={0}
                  value={form.package_charge}
                  onChange={(e) =>
                    setForm({ ...form, package_charge: e.target.value })
                  }
                  className="border-stone-200"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-stone-700 text-sm">
                  Menu charge (Rs.)
                </Label>
                <Input
                  type="number"
                  placeholder="0"
                  min={0}
                  value={form.menu_charge}
                  onChange={(e) =>
                    setForm({ ...form, menu_charge: e.target.value })
                  }
                  className="border-stone-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-stone-700 text-sm">
                  Extra charges (Rs.)
                </Label>
                <Input
                  type="number"
                  placeholder="0"
                  min={0}
                  value={form.extra_charges}
                  onChange={(e) =>
                    setForm({ ...form, extra_charges: e.target.value })
                  }
                  className="border-stone-200"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-stone-700 text-sm">
                  Extra charges note
                </Label>
                <Input
                  placeholder="e.g. BBQ addon"
                  value={form.extra_charges_note}
                  onChange={(e) =>
                    setForm({ ...form, extra_charges_note: e.target.value })
                  }
                  className="border-stone-200"
                />
              </div>
            </div>

            {/* Total preview */}
            {total > 0 && (
              <div className="flex justify-between items-center bg-green-800 text-white px-4 py-3 rounded-lg">
                <span className="text-sm font-medium">Total</span>
                <span className="text-lg font-semibold">
                  Rs. {total.toLocaleString()}
                </span>
              </div>
            )}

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
                onClick={handleCreateInvoice}
                disabled={formLoading}
              >
                {formLoading ? "Creating..." : "Create invoice"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Invoice Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-md" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle className="text-stone-800">
              Invoice #{selectedInvoice?.id.slice(0, 8).toUpperCase()}
            </DialogTitle>
          </DialogHeader>
          {selectedInvoice && (
            <div className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-stone-50 rounded-lg p-3">
                  <p className="text-xs text-stone-500 mb-1">Guest</p>
                  <p className="text-sm font-medium text-stone-800">
                    {selectedInvoice.booking?.customer_name}
                  </p>
                </div>
                <div className="bg-stone-50 rounded-lg p-3">
                  <p className="text-xs text-stone-500 mb-1">Visit date</p>
                  <p className="text-sm font-medium text-stone-800">
                    {selectedInvoice.booking?.booking_date
                      ? format(
                          new Date(selectedInvoice.booking.booking_date),
                          "dd MMM yyyy",
                        )
                      : "—"}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm px-1">
                  <span className="text-stone-500">Package charge</span>
                  <span className="text-stone-800">
                    Rs. {selectedInvoice.package_charge.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-sm px-1">
                  <span className="text-stone-500">Menu charge</span>
                  <span className="text-stone-800">
                    Rs. {selectedInvoice.menu_charge.toLocaleString()}
                  </span>
                </div>
                {selectedInvoice.extra_charges > 0 && (
                  <div className="flex justify-between text-sm px-1">
                    <span className="text-stone-500">
                      {selectedInvoice.extra_charges_note || "Extra charges"}
                    </span>
                    <span className="text-stone-800">
                      Rs. {selectedInvoice.extra_charges.toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="flex justify-between font-semibold text-sm bg-green-800 text-white px-3 py-2.5 rounded-lg">
                  <span>Total</span>
                  <span>Rs. {selectedInvoice.total.toLocaleString()}</span>
                </div>
              </div>

              {selectedInvoice.sent_at && (
                <p className="text-xs text-green-700 bg-green-50 border border-green-100 px-3 py-2 rounded-lg">
                  Sent on{" "}
                  {format(
                    new Date(selectedInvoice.sent_at),
                    "dd MMM yyyy, hh:mm a",
                  )}
                </p>
              )}

              <Button
                className="w-full bg-green-800 hover:bg-green-700 text-white"
                onClick={() => {
                  setViewOpen(false);
                  setSendInvoice(selectedInvoice);
                  setSendEmail("");
                  setSendError("");
                  setSendEmailOpen(true);
                }}
              >
                <Mail className="w-4 h-4 mr-2" />
                Send to guest
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Send Email Dialog */}
      <Dialog open={sendEmailOpen} onOpenChange={setSendEmailOpen}>
        <DialogContent className="max-w-sm" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle className="text-stone-800">
              Send invoice by email
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <p className="text-sm text-stone-500">
              Enter the guest email address. The invoice PDF will be attached
              automatically.
            </p>
            <div className="space-y-1.5">
              <Label className="text-stone-700 text-sm">Guest email *</Label>
              <Input
                type="email"
                placeholder="guest@example.com"
                value={sendEmail}
                onChange={(e) => setSendEmail(e.target.value)}
                className="border-stone-200"
              />
            </div>

            {sendError && (
              <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-md">
                {sendError}
              </p>
            )}

            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 border-stone-200"
                onClick={() => setSendEmailOpen(false)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-green-800 hover:bg-green-700 text-white"
                onClick={handleSendEmail}
                disabled={sendingId === sendInvoice?.id}
              >
                {sendingId === sendInvoice?.id ? "Sending..." : "Send invoice"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
