"use client";

import { useState, type FormEvent } from "react";

import { Section } from "@/components/ui/Section";

type Status = "idle" | "sending" | "sent" | "error";
const MAX_REVIEW_LENGTH = 1000;

const fieldClass = "w-full border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-4 py-3 font-sans text-base text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] focus-visible:ring-offset-2";
const labelClass = "mb-2 block text-sm font-medium text-[var(--color-text-primary)]";

export function ReviewForm() {
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [profession, setProfession] = useState("");
  const [country, setCountry] = useState("");
  const [allowPublish, setAllowPublish] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text.trim() || !name.trim() || status === "sending") return;

    setStatus("sending");
    setMessage("");
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, name, profession, country, allowPublish }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your review could not be shared. Please try again.");

      setText("");
      setName("");
      setProfession("");
      setCountry("");
      setAllowPublish(false);
      setStatus("sent");
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Your review could not be shared. Please try again.");
      setStatus("error");
    }
  }

  return (
    <Section
      as="section"
      aria-labelledby="review-heading"
      containerSize="narrow"
      className="min-h-screen bg-[var(--color-bg-base)] pt-32 sm:pt-40 lg:pt-40"
    >
      <h1 id="review-heading" className="mt-4 font-serif font-medium text-[var(--color-text-primary)]">
        Leave a review
      </h1>

      {status === "sent" ? (
        <p role="status" className="mt-6 text-base leading-relaxed text-[var(--color-text-muted)] sm:text-lg">
          Thank you! Your review has been received. It will remain private unless you gave permission for
          publication, and will only appear on our Offerings page after admin approval.
        </p>
      ) : (
        <>
          <p className="mt-6 text-base leading-relaxed text-[var(--color-text-muted)] sm:text-lg">
            Thank you for walking with us! Please tell us about your experience.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="review-text" className={labelClass}>Your review</label>
              <textarea
                id="review-text"
                value={text}
                onChange={(event) => setText(event.target.value)}
                maxLength={MAX_REVIEW_LENGTH}
                rows={7}
                required
                className={`${fieldClass} leading-relaxed`}
              />
              <p className="mt-1 text-right text-xs text-[var(--color-text-muted)]" aria-live="polite">
                {text.length} / {MAX_REVIEW_LENGTH}
              </p>
            </div>

            <div>
              <label htmlFor="review-name" className={labelClass}>Your name</label>
              <input
                id="review-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={80}
                autoComplete="name"
                required
                className={fieldClass}
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="review-profession" className={labelClass}>
                  Profession <span className="font-normal text-[var(--color-text-muted)]">(optional)</span>
                </label>
                <input
                  id="review-profession"
                  type="text"
                  value={profession}
                  onChange={(event) => setProfession(event.target.value)}
                  maxLength={80}
                  className={fieldClass}
                />
              </div>
              <div>
                <label htmlFor="review-country" className={labelClass}>
                  Country <span className="font-normal text-[var(--color-text-muted)]">(optional)</span>
                </label>
                <input
                  id="review-country"
                  type="text"
                  value={country}
                  onChange={(event) => setCountry(event.target.value)}
                  maxLength={60}
                  autoComplete="country-name"
                  className={fieldClass}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="review-consent" className="flex items-start gap-3 text-sm leading-relaxed text-[var(--color-text-primary)]">
                <input
                  id="review-consent"
                  type="checkbox"
                  checked={allowPublish}
                  onChange={(event) => setAllowPublish(event.target.checked)}
                  className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-brand-primary)]"
                />
                <span>I give permission for my review to be published on the Koral Collective website.</span>
              </label>
              <p className="pl-7 text-xs leading-relaxed text-[var(--color-text-muted)]">
                Permission is optional. Reviews are never published automatically; an admin must approve them.
                If you leave this unchecked, your review remains private.
              </p>
            </div>

            {status === "error" ? (
              <p role="alert" className="text-sm text-red-800">{message}</p>
            ) : null}

            <button
              type="submit"
              disabled={status === "sending" || !text.trim() || !name.trim()}
              className="inline-flex cursor-pointer items-center border border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] px-4 py-2.5 font-sans text-sm font-medium tracking-wide text-[var(--color-text-inverse)] transition-colors hover:bg-transparent hover:text-[var(--color-brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
            >
              {status === "sending" ? "Sharing…" : "Share"}
            </button>
          </form>
        </>
      )}
    </Section>
  );
}
