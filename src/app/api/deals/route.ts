import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth";
import { listDeals, saveDeal } from "@/lib/db";
import { dealQuerySchema, dealSchema } from "@/lib/validators";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const query = dealQuerySchema.parse(params);
    return NextResponse.json(listDeals(user, query));
  } catch {
    return NextResponse.json({ error: "Sign in to view deals." }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (user.role === "viewer") return NextResponse.json({ error: "Viewer accounts cannot create deals." }, { status: 403 });
    const parsed = dealSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Deal data is incomplete." }, { status: 400 });
    const id = saveDeal(user, parsed.data);
    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not create deal." }, { status: 400 });
  }
}
