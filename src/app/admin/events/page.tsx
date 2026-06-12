"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Event, EventTicket } from "@/types";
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
  Pencil,
  Trash2,
  Ticket,
  Clock,
  Users,
  PartyPopper,
} from "lucide-react";
import { format } from "date-fns";

const emptyForm = {
  title: "",
  description: "",
  event_date: "",
  event_time: "",
  ticket_price: "",
  capacity: "",
};

type FormType = typeof emptyForm;

type EventFormProps = {
  form: FormType;
  setForm: React.Dispatch<React.SetStateAction<FormType>>;
  formError: string;
};

function EventForm({ form, setForm, formError }: EventFormProps) {
  return (
    <div className="space-y-4 mt-2">
      <div className="space-y-1.5">
        <Label className="text-stone-700 text-sm">Event title *</Label>
        <Input
          placeholder="e.g. Live Music Night"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="border-stone-200"
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-stone-700 text-sm">Description (optional)</Label>
        <textarea
          placeholder="Describe the event..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          rows={3}
          className="w-full rounded-md border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 focus:outline-none focus:ring-2 focus:ring-green-700 resize-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-stone-700 text-sm">Event date *</Label>
          <Input
            type="date"
            value={form.event_date}
            onChange={(e) => setForm({ ...form, event_date: e.target.value })}
            className="border-stone-200"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-stone-700 text-sm">Event time</Label>
          <Input
            type="time"
            value={form.event_time}
            onChange={(e) => setForm({ ...form, event_time: e.target.value })}
            className="border-stone-200"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-stone-700 text-sm">Ticket price (Rs.) *</Label>
          <Input
            type="number"
            placeholder="500"
            min={0}
            value={form.ticket_price}
            onChange={(e) => setForm({ ...form, ticket_price: e.target.value })}
            className="border-stone-200"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-stone-700 text-sm">Capacity (optional)</Label>
          <Input
            type="number"
            placeholder="100"
            min={1}
            value={form.capacity}
            onChange={(e) => setForm({ ...form, capacity: e.target.value })}
            className="border-stone-200"
          />
        </div>
      </div>

      {formError && (
        <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-md">
          {formError}
        </p>
      )}
    </div>
  );
}

export default function EventsPage() {
  const supabase = createClient();

  const [events, setEvents] = useState<Event[]>([]);
  const [tickets, setTickets] = useState<EventTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [ticketsOpen, setTicketsOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [form, setForm] = useState<FormType>(emptyForm);
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("events")
        .select("*")
        .order("event_date", { ascending: true });
      setEvents(data || []);
      setLoading(false);
    };
    load();
  }, [supabase]);

  async function fetchEvents() {
    setLoading(true);
    const { data } = await supabase
      .from("events")
      .select("*")
      .order("event_date", { ascending: true });
    setEvents(data || []);
    setLoading(false);
  }

  async function fetchTicketsForEvent(eventId: string) {
    const { data } = await supabase
      .from("event_tickets")
      .select("*")
      .eq("event_id", eventId)
      .order("purchased_at", { ascending: false });
    setTickets(data || []);
  }

  function validateForm() {
    if (!form.title) return "Event title is required.";
    if (!form.event_date) return "Event date is required.";
    if (!form.ticket_price) return "Ticket price is required.";
    if (parseFloat(form.ticket_price) < 0)
      return "Ticket price cannot be negative.";
    if (form.capacity && parseInt(form.capacity) < 1)
      return "Capacity must be at least 1.";
    return null;
  }

  async function handleAdd() {
    const error = validateForm();
    if (error) {
      setFormError(error);
      return;
    }

    setFormLoading(true);
    const { error: dbError } = await supabase.from("events").insert({
      title: form.title,
      description: form.description || null,
      event_date: form.event_date,
      event_time: form.event_time || null,
      ticket_price: parseFloat(form.ticket_price),
      capacity: form.capacity ? parseInt(form.capacity) : null,
    });

    if (dbError) {
      setFormError("Failed to add event. Please try again.");
      setFormLoading(false);
      return;
    }

    setForm(emptyForm);
    setAddOpen(false);
    setFormLoading(false);
    fetchEvents();
  }

  async function handleEdit() {
    if (!selectedEvent) return;
    const error = validateForm();
    if (error) {
      setFormError(error);
      return;
    }

    setFormLoading(true);
    const { error: dbError } = await supabase
      .from("events")
      .update({
        title: form.title,
        description: form.description || null,
        event_date: form.event_date,
        event_time: form.event_time || null,
        ticket_price: parseFloat(form.ticket_price),
        capacity: form.capacity ? parseInt(form.capacity) : null,
      })
      .eq("id", selectedEvent.id);

    if (dbError) {
      setFormError("Failed to update event. Please try again.");
      setFormLoading(false);
      return;
    }

    setForm(emptyForm);
    setSelectedEvent(null);
    setEditOpen(false);
    setFormLoading(false);
    fetchEvents();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this event? All ticket records will also be deleted."))
      return;
    await supabase.from("events").delete().eq("id", id);
    fetchEvents();
  }

  function openEdit(event: Event) {
    setSelectedEvent(event);
    setForm({
      title: event.title,
      description: event.description || "",
      event_date: event.event_date,
      event_time: event.event_time || "",
      ticket_price: event.ticket_price.toString(),
      capacity: event.capacity?.toString() || "",
    });
    setFormError("");
    setEditOpen(true);
  }

  async function openTickets(event: Event) {
    setSelectedEvent(event);
    await fetchTicketsForEvent(event.id);
    setTicketsOpen(true);
  }

  const upcomingEvents = events.filter(
    (e) => new Date(e.event_date) >= new Date(new Date().toDateString()),
  );
  const pastEvents = events.filter(
    (e) => new Date(e.event_date) < new Date(new Date().toDateString()),
  );

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-stone-800">Events</h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Manage upcoming events and monitor ticket sales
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
          <Plus className="w-4 h-4 mr-2" /> Add event
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <p className="text-2xl font-semibold text-stone-800">
            {events.length}
          </p>
          <p className="text-xs text-stone-500 mt-0.5">Total events</p>
        </div>
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <p className="text-2xl font-semibold text-green-700">
            {upcomingEvents.length}
          </p>
          <p className="text-xs text-stone-500 mt-0.5">Upcoming</p>
        </div>
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <p className="text-2xl font-semibold text-stone-400">
            {pastEvents.length}
          </p>
          <p className="text-xs text-stone-500 mt-0.5">Past events</p>
        </div>
      </div>

      {/* Events list */}
      {loading ? (
        <div className="py-16 text-center text-stone-400 text-sm">
          Loading events...
        </div>
      ) : events.length === 0 ? (
        <div className="py-16 text-center">
          <PartyPopper className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <p className="text-stone-400 text-sm">
            No events yet. Add your first event.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((event) => {
            const isPast =
              new Date(event.event_date) < new Date(new Date().toDateString());
            return (
              <div
                key={event.id}
                className={`bg-white rounded-xl border p-4 transition-opacity ${
                  isPast ? "border-stone-100 opacity-60" : "border-stone-200"
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Date badge */}
                  <div
                    className={`shrink-0 w-14 rounded-lg text-center py-2 ${
                      isPast ? "bg-stone-100" : "bg-green-50"
                    }`}
                  >
                    <p
                      className={`text-lg font-bold leading-tight ${
                        isPast ? "text-stone-400" : "text-green-800"
                      }`}
                    >
                      {format(new Date(event.event_date), "dd")}
                    </p>
                    <p
                      className={`text-xs uppercase ${
                        isPast ? "text-stone-400" : "text-green-600"
                      }`}
                    >
                      {format(new Date(event.event_date), "MMM")}
                    </p>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-stone-800">
                        {event.title}
                      </p>
                      {isPast && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-stone-100 text-stone-500 border border-stone-200">
                          Past
                        </span>
                      )}
                    </div>
                    {event.description && (
                      <p className="text-sm text-stone-500 mt-0.5 line-clamp-1">
                        {event.description}
                      </p>
                    )}
                    <div className="flex items-center gap-4 mt-2 flex-wrap">
                      {event.event_time && (
                        <span className="flex items-center gap-1 text-xs text-stone-500">
                          <Clock className="w-3.5 h-3.5" />
                          {event.event_time.slice(0, 5)}
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-xs text-stone-500">
                        <Ticket className="w-3.5 h-3.5" />
                        Rs. {event.ticket_price.toLocaleString()} per ticket
                      </span>
                      {event.capacity && (
                        <span className="flex items-center gap-1 text-xs text-stone-500">
                          <Users className="w-3.5 h-3.5" />
                          {event.capacity} capacity
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openTickets(event)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-green-700 hover:bg-green-50 transition-colors"
                    >
                      <Ticket className="w-3.5 h-3.5" />
                      Tickets
                    </button>
                    <button
                      onClick={() => openEdit(event)}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(event.id)}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-red-500 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Event Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent
          className="max-w-md max-h-[90vh] overflow-y-auto"
          aria-describedby={undefined}
        >
          <DialogHeader>
            <DialogTitle className="text-stone-800">Add new event</DialogTitle>
          </DialogHeader>
          <EventForm form={form} setForm={setForm} formError={formError} />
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
              onClick={handleAdd}
              disabled={formLoading}
            >
              {formLoading ? "Saving..." : "Save event"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Event Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent
          className="max-w-md max-h-[90vh] overflow-y-auto"
          aria-describedby={undefined}
        >
          <DialogHeader>
            <DialogTitle className="text-stone-800">Edit event</DialogTitle>
          </DialogHeader>
          <EventForm form={form} setForm={setForm} formError={formError} />
          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              className="flex-1 border-stone-200"
              onClick={() => setEditOpen(false)}
            >
              Cancel
            </Button>
            <Button
              className="flex-1 bg-green-800 hover:bg-green-700 text-white"
              onClick={handleEdit}
              disabled={formLoading}
            >
              {formLoading ? "Saving..." : "Update event"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Tickets Dialog */}
      <Dialog open={ticketsOpen} onOpenChange={setTicketsOpen}>
        <DialogContent className="max-w-lg" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle className="text-stone-800">
              Ticket sales — {selectedEvent?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="mt-2">
            {selectedEvent && (
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="bg-stone-50 rounded-lg p-3 text-center">
                  <p className="text-lg font-semibold text-stone-800">
                    {tickets.reduce((sum, t) => sum + t.quantity, 0)}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">Tickets sold</p>
                </div>
                <div className="bg-stone-50 rounded-lg p-3 text-center">
                  <p className="text-lg font-semibold text-stone-800">
                    {selectedEvent.capacity
                      ? selectedEvent.capacity -
                        tickets.reduce((sum, t) => sum + t.quantity, 0)
                      : "∞"}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">Remaining</p>
                </div>
                <div className="bg-stone-50 rounded-lg p-3 text-center">
                  <p className="text-lg font-semibold text-green-700">
                    Rs.{" "}
                    {(
                      tickets.reduce((sum, t) => sum + t.quantity, 0) *
                      (selectedEvent.ticket_price || 0)
                    ).toLocaleString()}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">Revenue</p>
                </div>
              </div>
            )}

            {tickets.length === 0 ? (
              <div className="py-8 text-center">
                <Ticket className="w-8 h-8 text-stone-300 mx-auto mb-2" />
                <p className="text-sm text-stone-400">No tickets sold yet</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {tickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="flex items-center justify-between bg-stone-50 rounded-lg px-3 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-stone-800">
                        {ticket.buyer_name}
                      </p>
                      <p className="text-xs text-stone-400 mt-0.5">
                        {ticket.contact_number}
                      </p>
                      {ticket.email && (
                        <p className="text-xs text-stone-400">{ticket.email}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-stone-800">
                        {ticket.quantity} ticket{ticket.quantity > 1 ? "s" : ""}
                      </p>
                      <p className="text-xs text-stone-400 mt-0.5">
                        {format(new Date(ticket.purchased_at), "dd MMM yyyy")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
