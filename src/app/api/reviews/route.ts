import { and, desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

import { isSameOriginRequest } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";
import { reviews } from "@/lib/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_REVIEW_LENGTH = 1000;
const MAX_NAME_LENGTH = 80;
const MAX_PROFESSION_LENGTH = 80;
const MAX_COUNTRY_LENGTH = 60;

function cleanOptionalText(value: unknown) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

export async function GET() {
  try {
    const publicReviews = await getDb()
      .select({
        id: reviews.id,
        text: reviews.text,
        name: reviews.name,
        profession: reviews.profession,
        country: reviews.country,
      })
      .from(reviews)
      .where(and(eq(reviews.allowPublish, true), eq(reviews.isPublished, true)))
      .orderBy(desc(reviews.createdAt));

    return NextResponse.json(
      { reviews: publicReviews },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Reviews are unavailable right now. Please try again later." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return NextResponse.json({ error: "Review data is invalid." }, { status: 400 });
  }

  const body = input as Record<string, unknown>;
  if (typeof body.text !== "string" || !body.text.trim()) {
    return NextResponse.json({ error: "Please write a few words about your walk." }, { status: 400 });
  }
  const text = body.text.trim();
  if (text.length > MAX_REVIEW_LENGTH) {
    return NextResponse.json({ error: `Please keep your review to ${MAX_REVIEW_LENGTH} characters or fewer.` }, { status: 400 });
  }

  if (typeof body.name !== "string" || !body.name.trim()) {
    return NextResponse.json({ error: "Please add your name." }, { status: 400 });
  }
  const name = cleanOptionalText(body.name);
  if (name.length > MAX_NAME_LENGTH) {
    return NextResponse.json({ error: `Please keep your name to ${MAX_NAME_LENGTH} characters or fewer.` }, { status: 400 });
  }

  if (
    (body.profession !== undefined && body.profession !== null && typeof body.profession !== "string")
    || (body.country !== undefined && body.country !== null && typeof body.country !== "string")
  ) {
    return NextResponse.json({ error: "Profession and country must be text." }, { status: 400 });
  }
  const profession = cleanOptionalText(body.profession);
  const country = cleanOptionalText(body.country);
  if (profession.length > MAX_PROFESSION_LENGTH) {
    return NextResponse.json({ error: `Please keep your profession to ${MAX_PROFESSION_LENGTH} characters or fewer.` }, { status: 400 });
  }
  if (country.length > MAX_COUNTRY_LENGTH) {
    return NextResponse.json({ error: `Please keep your country to ${MAX_COUNTRY_LENGTH} characters or fewer.` }, { status: 400 });
  }
  if (typeof body.allowPublish !== "boolean") {
    return NextResponse.json({ error: "Please choose whether your review may be considered for publication." }, { status: 400 });
  }

  try {
    await getDb().insert(reviews).values({
      text,
      name,
      profession: profession || null,
      country: country || null,
      allowPublish: body.allowPublish,
      isPublished: false,
    });
    return NextResponse.json({ ok: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json(
      { error: "Your review could not be saved because the review service is unavailable. Please try again later." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
