import type { Metadata } from "next";

import { ReviewForm } from "@/components/reviews/ReviewForm";

export const metadata: Metadata = {
  title: "Leave a review",
  description: "Share your experience walking with The Koral Collective.",
};

export default function ReviewPage() {
  return <ReviewForm />;
}
