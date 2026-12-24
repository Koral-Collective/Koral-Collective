"use client";

import { useCallback, useEffect, useState } from "react";

type AdminReview = {
  id: string;
  text: string;
  name: string;
  profession: string | null;
  country: string | null;
  allowPublish: boolean;
  isPublished: boolean;
  createdAt: string;
};

function displayDateTime(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

export function ReviewsDashboard() {
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [listMode, setListMode] = useState<"all" | "pending" | "published">("all");

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/reviews", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load reviews.");
      setReviews(result.reviews);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load reviews.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadReviews(); }, [loadReviews]);

  async function setPublished(review: AdminReview, isPublished: boolean) {
    setBusyId(review.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: review.id, isPublished }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update review.");
      await loadReviews();
      setNotice(isPublished ? "Review published." : "Review unpublished.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update review.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteReview(review: AdminReview) {
    if (!window.confirm(`Delete the review from ${review.name}? This cannot be undone.`)) return;
    setBusyId(review.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/reviews", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: review.id }),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "Could not delete review.");
      }
      await loadReviews();
      setNotice("Review deleted.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete review.");
    } finally {
      setBusyId(null);
    }
  }

  const buttonClass = "border border-[var(--color-border-strong)] px-3 py-2 text-xs font-semibold transition-colors hover:bg-[var(--color-bg-subtle)] disabled:cursor-not-allowed disabled:opacity-50";
  const filteredReviews = reviews.filter((review) =>
    listMode === "all" || (listMode === "published" ? review.isPublished : !review.isPublished),
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border-strong)] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
            Workspace / Reviews
          </p>
          <h1 className="mt-1 font-serif font-medium">Reviews</h1>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            Reviews left by walkers. Only consented, published reviews appear on the Offerings page.
            Times are shown in India Standard Time (IST).
          </p>
        </div>
        <div className="text-right text-xs text-[var(--color-text-muted)]">
          <span className="font-semibold text-[var(--color-text-primary)]">
            {reviews.filter((review) => !review.isPublished).length}
          </span>{" "}
          pending <span className="mx-1">·</span>{" "}
          <span className="font-semibold text-[var(--color-text-primary)]">
            {reviews.filter((review) => review.isPublished).length}
          </span>{" "}
          published
        </div>
      </div>

      <section className="mt-8" aria-labelledby="reviews-list-heading">
        <div className="flex items-center justify-between gap-4">
          <h2 id="reviews-list-heading" className="font-serif text-2xl font-medium">
            Reviews{" "}
            <span className="font-sans text-sm font-normal text-[var(--color-text-muted)]">
              ({filteredReviews.length})
            </span>
          </h2>
          <button type="button" onClick={() => void loadReviews()} disabled={loading} className={buttonClass}>
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {(["all", "pending", "published"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setListMode(mode)}
              aria-pressed={listMode === mode}
              className={`rounded-md border px-3 py-2 text-xs font-semibold capitalize ${
                listMode === mode
                  ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] text-white"
                  : buttonClass
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        {error ? <p role="alert" className="mt-5 text-sm text-red-800">{error}</p> : null}
        {notice ? <p role="status" className="mt-5 text-sm text-[var(--color-brand-primary)]">{notice}</p> : null}
        {loading ? <p role="status" className="mt-5 text-sm text-[var(--color-text-muted)]">Loading reviews…</p> : null}
        {!loading && !error && !reviews.length ? (
          <p className="mt-5 border border-dashed border-[var(--color-border-strong)] p-6 text-sm text-[var(--color-text-muted)]">
            No reviews yet. They will appear here when walkers submit them.
          </p>
        ) : null}
        {!loading && reviews.length > 0 && !filteredReviews.length ? (
          <p className="mt-5 border border-dashed border-[var(--color-border-strong)] p-6 text-sm text-[var(--color-text-muted)]">
            No reviews match this view.
          </p>
        ) : null}

        <ul className="mt-5 space-y-4">
          {filteredReviews.map((review) => (
            <li key={review.id} className="border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-serif text-xl font-medium text-[var(--color-text-primary)]">{review.name}</h3>
                  {[review.profession, review.country].some(Boolean) ? (
                    <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                      {[review.profession, review.country].filter(Boolean).join(" · ")}
                    </p>
                  ) : null}
                  <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                    Submitted {displayDateTime(review.createdAt)}
                  </p>
                  <p className="mt-2 text-xs text-[var(--color-text-muted)]">
                    Publication consent:{" "}
                    <span className={review.allowPublish ? "font-semibold text-green-900" : "font-semibold text-red-900"}>
                      {review.allowPublish ? "Granted" : "Not granted"}
                    </span>
                  </p>
                </div>
                <span className={`shrink-0 border px-2.5 py-1 text-xs font-semibold ${
                  review.isPublished
                    ? "border-green-800/30 bg-green-50 text-green-900"
                    : "border-[var(--color-border-strong)] text-[var(--color-text-muted)]"
                }`}>
                  {review.isPublished ? "Published" : "Pending"}
                </span>
              </div>

              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[var(--color-text-muted)]">
                {review.text}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyId === review.id || (!review.allowPublish && !review.isPublished)}
                  onClick={() => void setPublished(review, !review.isPublished)}
                  title={!review.allowPublish && !review.isPublished ? "The visitor did not grant publication permission." : undefined}
                  className={buttonClass}
                >
                  {busyId === review.id ? "Saving…" : review.isPublished ? "Unpublish" : "Publish"}
                </button>
                <button
                  type="button"
                  disabled={busyId === review.id}
                  onClick={() => void deleteReview(review)}
                  className="border border-red-800/40 px-3 py-2 text-xs font-semibold text-red-900 transition-colors hover:bg-red-50 disabled:cursor-wait disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
              {!review.allowPublish && !review.isPublished ? (
                <p className="mt-2 text-xs text-[var(--color-text-muted)]">
                  This review cannot be published without the visitor&apos;s permission.
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
