"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { Menu } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, UtensilsCrossed } from "lucide-react";

const emptyForm = {
  name: "",
  description: "",
  price: "",
  available: true,
};

export default function MenusPage() {
  const supabase = createClient();

  const [menus, setMenus] = useState<Menu[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState<Menu | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  const fetchMenus = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("menus")
      .select("*")
      .order("created_at", { ascending: false });
    setMenus(data || []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    const loadMenus = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("menus")
        .select("*")
        .order("created_at", { ascending: false });
      setMenus(data || []);
      setLoading(false);
    };

    loadMenus();
  }, [supabase]);

  async function handleAdd() {
    setFormError("");
    if (!form.name || !form.price) {
      setFormError("Name and price are required.");
      return;
    }
    const price = parseFloat(form.price);
    if (isNaN(price) || price < 0) {
      setFormError("Please enter a valid price.");
      return;
    }

    setFormLoading(true);
    const { error } = await supabase.from("menus").insert({
      name: form.name,
      description: form.description || null,
      price,
      available: form.available,
    });

    if (error) {
      setFormError("Failed to add menu. Please try again.");
      setFormLoading(false);
      return;
    }

    setForm(emptyForm);
    setAddOpen(false);
    setFormLoading(false);
    fetchMenus();
  }

  async function handleEdit() {
    if (!selectedMenu) return;
    setFormError("");
    if (!form.name || !form.price) {
      setFormError("Name and price are required.");
      return;
    }
    const price = parseFloat(form.price);
    if (isNaN(price) || price < 0) {
      setFormError("Please enter a valid price.");
      return;
    }

    setFormLoading(true);
    const { error } = await supabase
      .from("menus")
      .update({
        name: form.name,
        description: form.description || null,
        price,
        available: form.available,
      })
      .eq("id", selectedMenu.id);

    if (error) {
      setFormError("Failed to update menu. Please try again.");
      setFormLoading(false);
      return;
    }

    setForm(emptyForm);
    setSelectedMenu(null);
    setEditOpen(false);
    setFormLoading(false);
    fetchMenus();
  }

  async function handleToggleAvailability(menu: Menu) {
    await supabase
      .from("menus")
      .update({ available: !menu.available })
      .eq("id", menu.id);
    fetchMenus();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this menu item? This cannot be undone.")) return;
    await supabase.from("menus").delete().eq("id", id);
    fetchMenus();
  }

  function openEdit(menu: Menu) {
    setSelectedMenu(menu);
    setForm({
      name: menu.name,
      description: menu.description || "",
      price: menu.price.toString(),
      available: menu.available,
    });
    setFormError("");
    setEditOpen(true);
  }

  const available = menus.filter((m) => m.available);
  const unavailable = menus.filter((m) => !m.available);

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-stone-800">Menus</h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Manage lunch menus — changes reflect instantly on the customer site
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
          <Plus className="w-4 h-4 mr-2" /> Add menu
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <p className="text-2xl font-semibold text-stone-800">
            {menus.length}
          </p>
          <p className="text-xs text-stone-500 mt-0.5">Total menus</p>
        </div>
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <p className="text-2xl font-semibold text-green-700">
            {available.length}
          </p>
          <p className="text-xs text-stone-500 mt-0.5">Available</p>
        </div>
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <p className="text-2xl font-semibold text-stone-400">
            {unavailable.length}
          </p>
          <p className="text-xs text-stone-500 mt-0.5">Unavailable</p>
        </div>
      </div>

      {/* Menu list */}
      {loading ? (
        <div className="py-16 text-center text-stone-400 text-sm">
          Loading menus...
        </div>
      ) : menus.length === 0 ? (
        <div className="py-16 text-center">
          <UtensilsCrossed className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <p className="text-stone-400 text-sm">
            No menus yet. Add your first menu item.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {menus.map((menu) => (
            <div
              key={menu.id}
              className={`bg-white rounded-xl border p-4 flex items-center gap-4 transition-opacity ${
                menu.available
                  ? "border-stone-200"
                  : "border-stone-100 opacity-60"
              }`}
            >
              {/* Icon */}
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                  menu.available ? "bg-green-50" : "bg-stone-100"
                }`}
              >
                <UtensilsCrossed
                  className={`w-5 h-5 ${menu.available ? "text-green-700" : "text-stone-400"}`}
                />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-stone-800 truncate">
                    {menu.name}
                  </p>
                  <span
                    className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
                      menu.available
                        ? "bg-green-50 text-green-700 border-green-200"
                        : "bg-stone-50 text-stone-500 border-stone-200"
                    }`}
                  >
                    {menu.available ? "Available" : "Unavailable"}
                  </span>
                </div>
                {menu.description && (
                  <p className="text-sm text-stone-500 mt-0.5 truncate">
                    {menu.description}
                  </p>
                )}
              </div>

              {/* Price */}
              <p className="text-stone-800 font-semibold shrink-0">
                Rs. {menu.price.toLocaleString()}
              </p>

              {/* Actions */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleToggleAvailability(menu)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    menu.available
                      ? "text-stone-500 hover:bg-stone-100"
                      : "text-green-700 hover:bg-green-50"
                  }`}
                  title={menu.available ? "Mark unavailable" : "Mark available"}
                >
                  {menu.available ? "Hide" : "Show"}
                </button>
                <button
                  onClick={() => openEdit(menu)}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100"
                  title="Edit"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(menu.id)}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-red-500 hover:bg-red-50"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Menu Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-stone-800">Add new menu</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label className="text-stone-700 text-sm">Menu name *</Label>
              <Input
                placeholder="e.g. Rice & Curry"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="border-stone-200"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-stone-700 text-sm">
                Description (optional)
              </Label>
              <Input
                placeholder="e.g. Traditional Sri Lankan rice with 5 curries"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                className="border-stone-200"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-stone-700 text-sm">Price (Rs.) *</Label>
              <Input
                type="number"
                placeholder="1500"
                min={0}
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="border-stone-200"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.available}
                onChange={(e) =>
                  setForm({ ...form, available: e.target.checked })
                }
                className="accent-green-700 w-4 h-4"
              />
              <span className="text-sm text-stone-700">
                Available on customer site
              </span>
            </label>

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
                onClick={handleAdd}
                disabled={formLoading}
              >
                {formLoading ? "Saving..." : "Save menu"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Menu Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-stone-800">Edit menu</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label className="text-stone-700 text-sm">Menu name *</Label>
              <Input
                placeholder="e.g. Rice & Curry"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="border-stone-200"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-stone-700 text-sm">
                Description (optional)
              </Label>
              <Input
                placeholder="e.g. Traditional Sri Lankan rice with 5 curries"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                className="border-stone-200"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-stone-700 text-sm">Price (Rs.) *</Label>
              <Input
                type="number"
                placeholder="1500"
                min={0}
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="border-stone-200"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.available}
                onChange={(e) =>
                  setForm({ ...form, available: e.target.checked })
                }
                className="accent-green-700 w-4 h-4"
              />
              <span className="text-sm text-stone-700">
                Available on customer site
              </span>
            </label>

            {formError && (
              <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-md">
                {formError}
              </p>
            )}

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
                {formLoading ? "Saving..." : "Update menu"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
