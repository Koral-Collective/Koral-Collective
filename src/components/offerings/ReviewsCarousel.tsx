"use client";

import { useEffect, useState } from "react";

import { CarouselArrows } from "@/components/ui/CarouselControls";
import { Section } from "@/components/ui/Section";

type PublicReview = {
  id: string;
  text: string;
  name: string;
  profession: string | null;
  country: string | null;
};

type ReviewCard = {
  key: string;
  text: string;
  part: number;
  parts: number;
  review: PublicReview;
};

function splitReviewText(text: string): string[] {
  if (text.length <= 500) return [text];

  const middle = Math.floor(text.length / 2);
  let cut = -1;
  let bestDistance = Infinity;
  const sentenceEnd = /[.!?…]["”’)]*\s+/g;
  let match: RegExpExecArray | null;

  while ((match = sentenceEnd.exec(text))) {
    const position = match.index + match[0].length;
    const distance = Math.abs(position - middle);
    if (distance < bestDistance) {
      cut = position;
      bestDistance = distance;
    }
  }

  if (cut === -1 || bestDistance > 150) {
    const before = text.lastIndexOf(" ", middle);
    const after = text.indexOf(" ", middle);
    const candidates = [before, after]
      .filter((position) => position > 0 && position < text.length)
      .map((position) => position + 1);
    cut = candidates.length
      ? candidates.reduce((closest, position) =>
        Math.abs(position - middle) < Math.abs(closest - middle) ? position : closest)
      : middle;
  }

  return [text.slice(0, cut), text.slice(cut)];
}

function toCards(reviews: PublicReview[]): ReviewCard[] {
  return reviews.flatMap((review) => {
    const parts = splitReviewText(review.text);
    return parts.map((text, part) => ({
      key: `${review.id}-${part}`,
      text,
      part,
      parts: parts.length,
      review,
    }));
  });
}

export function ReviewsCarousel() {
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [start, setStart] = useState(0);
  const [perView, setPerView] = useState(1);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/reviews", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Reviews are unavailable right now.");
        setReviews(result.reviews);
        setStatus("ready");
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setStatus("error");
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const update = () => setPerView(query.matches ? 2 : 1);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const cards = toCards(reviews);
  const activeStart = cards.length ? start % cards.length : 0;
  const visible = Array.from(
    { length: Math.min(perView, cards.length) },
    (_, offset) => cards[(activeStart + offset) % cards.length],
  );

  return (
    <Section
      as="section"
      aria-labelledby="reviews-heading"
      className="bg-[var(--color-bg-base)] pt-8 sm:pt-10 lg:pt-12"
    >
      <hr className="mb-8 border-0 border-t border-[var(--color-border-strong)]" />
      <div className="flex items-center justify-between gap-4">
        <h2 id="reviews-heading" className="min-w-0 font-serif font-medium text-[var(--color-text-primary)]">
          From our walkers
        </h2>
        {cards.length > perView ? (
          <CarouselArrows
            activeIndex={activeStart}
            count={cards.length}
            onSelect={setStart}
            itemLabel="review"
          />
        ) : null}
      </div>

      {status === "loading" ? (
        <p role="status" className="mt-6 text-sm text-[var(--color-text-muted)]">Loading reviews…</p>
      ) : status === "error" ? (
        <p role="status" className="mt-6 text-sm text-[var(--color-text-muted)]">
          Reviews are unavailable right now. Please try again later.
        </p>
      ) : cards.length === 0 ? (
        <p className="mt-6 text-sm text-[var(--color-text-muted)]">No reviews have been shared yet.</p>
      ) : (
        <div aria-live="polite" className="mt-6 grid gap-6 md:grid-cols-2">
          {visible.map((card) => {
            const details = [card.review.profession, card.review.country].filter(Boolean).join(" · ");
            return (
              <figure
                key={card.key}
                className="flex h-full flex-col justify-between border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6"
              >
                <blockquote className="whitespace-pre-wrap font-serif text-lg leading-relaxed text-[var(--color-text-primary)]">
                  {card.part === 0 ? "“" : ""}
                  {card.text}
                  {card.part === card.parts - 1 ? "”" : ""}
                </blockquote>
                <figcaption className="mt-5 border-t border-[var(--color-border-subtle)] pt-3 text-sm text-[var(--color-text-muted)]">
                  <span className="block font-medium text-[var(--color-text-primary)]">{card.review.name}</span>
                  {details ? <span className="block">{details}</span> : null}
                  {card.parts > 1 ? (
                    <span className="mt-1 block text-xs">{card.part + 1} of {card.parts}</span>
                  ) : null}
                </figcaption>
              </figure>
            );
          })}
        </div>
      )}
    </Section>
  );
}
