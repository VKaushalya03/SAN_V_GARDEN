"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Feedback } from "@/types";
import { MessageSquare, Check, EyeOff, Trash2, Star } from "lucide-react";
import { format } from "date-fns";

export default function FeedbackPage() {
  const supabase = createClient();

  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "approved" | "pending">("all");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("feedback")
        .select("*")
        .order("submitted_at", { ascending: false });
      setFeedback(data || []);
      setLoading(false);
    };
    load();
  }, [supabase]);

  async function fetchFeedback() {
    setLoading(true);
    const { data } = await supabase
      .from("feedback")
      .select("*")
      .order("submitted_at", { ascending: false });
    setFeedback(data || []);
    setLoading(false);
  }

  async function handleApprove(id: string) {
    await supabase.from("feedback").update({ approved: true }).eq("id", id);
    fetchFeedback();
  }

  async function handleHide(id: string) {
    await supabase.from("feedback").update({ approved: false }).eq("id", id);
    fetchFeedback();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this feedback permanently?")) return;
    await supabase.from("feedback").delete().eq("id", id);
    fetchFeedback();
  }

  const filtered = feedback.filter((f) => {
    if (filter === "approved") return f.approved;
    if (filter === "pending") return !f.approved;
    return true;
  });

  const counts = {
    all: feedback.length,
    approved: feedback.filter((f) => f.approved).length,
    pending: feedback.filter((f) => !f.approved).length,
  };

  function StarRating({ rating }: { rating: number | null }) {
    if (!rating)
      return <span className="text-xs text-stone-400">No rating</span>;
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={`w-3.5 h-3.5 ${
              i <= rating ? "text-amber-400 fill-amber-400" : "text-stone-200"
            }`}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-stone-800">Feedback</h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Approve feedback to display it on the customer site
          </p>
        </div>
      </div>

      {/* Stat cards / filter tabs */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {(["all", "approved", "pending"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-xl p-4 text-left transition-all border ${
              filter === f
                ? "bg-green-800 border-green-800 text-white"
                : "bg-white border-stone-200 hover:border-stone-300"
            }`}
          >
            <p
              className={`text-2xl font-semibold ${filter === f ? "text-white" : "text-stone-800"}`}
            >
              {counts[f]}
            </p>
            <p
              className={`text-xs mt-0.5 capitalize ${filter === f ? "text-green-200" : "text-stone-500"}`}
            >
              {f === "all" ? "Total feedback" : f}
            </p>
          </button>
        ))}
      </div>

      {/* Feedback list */}
      {loading ? (
        <div className="py-16 text-center text-stone-400 text-sm">
          Loading feedback...
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center">
          <MessageSquare className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <p className="text-stone-400 text-sm">
            {filter === "all" ? "No feedback yet" : `No ${filter} feedback`}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className={`bg-white rounded-xl border p-4 transition-all ${
                item.approved ? "border-green-100" : "border-stone-200"
              }`}
            >
              <div className="flex items-start gap-4">
                {/* Avatar */}
                <div className="shrink-0 w-10 h-10 rounded-full bg-stone-100 flex items-center justify-center">
                  <span className="text-sm font-semibold text-stone-600">
                    {item.customer_name.charAt(0).toUpperCase()}
                  </span>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-stone-800">
                      {item.customer_name}
                    </p>
                    {item.approved && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-200">
                        <Check className="w-3 h-3" /> Approved
                      </span>
                    )}
                    {!item.approved && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                        Pending
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 mt-1">
                    <StarRating rating={item.rating} />
                    <span className="text-xs text-stone-400">
                      {format(new Date(item.submitted_at), "dd MMM yyyy")}
                    </span>
                  </div>

                  <p className="text-sm text-stone-600 mt-2 leading-relaxed">
                    {item.message}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  {!item.approved ? (
                    <button
                      onClick={() => handleApprove(item.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-green-700 hover:bg-green-50 border border-green-200 transition-colors"
                      title="Approve — shows on customer site"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve
                    </button>
                  ) : (
                    <button
                      onClick={() => handleHide(item.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-stone-500 hover:bg-stone-100 border border-stone-200 transition-colors"
                      title="Hide from customer site"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      Hide
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded-lg text-stone-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                    title="Delete permanently"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
