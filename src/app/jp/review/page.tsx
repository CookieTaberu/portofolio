import type { Metadata } from "next";
import { ReviewClient } from "@/components/jp/tools";

export const metadata: Metadata = {
  title: "FSRS Review Queue",
  description:
    "Global cross-course spaced repetition powered by the FSRS-5 scheduler with live interval previews.",
};

export default function ReviewPage() {
  return <ReviewClient />;
}
