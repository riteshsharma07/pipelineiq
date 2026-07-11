import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth";
import { deleteDeal, saveDeal } from "@/lib/db";
import { dealSchema } from "@/lib/validators";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, context: Context) {
  try {
    const user = await requireUser();
    if (user.role === "viewer") return NextResponse.json({ error: "Viewer accounts cannot update deals." }, { status: 403 });
    const parsed = dealSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Deal data is incomplete." }, { status: 400 });
    const { id } = await context.params;
    saveDeal(user, parsed.data, id);
    return NextResponse.json({ id });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not update deal." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: Context) {
  try {
    const user = await requireUser();
    if (user.role === "viewer") return NextResponse.json({ error: "Viewer accounts cannot delete deals." }, { status: 403 });
    const { id } = await context.params;
    deleteDeal(user, id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not delete deal." }, { status: 400 });
  }
}
