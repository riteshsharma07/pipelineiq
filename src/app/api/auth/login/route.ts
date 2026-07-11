import { NextResponse } from "next/server";

import { signIn } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Use a valid email and password." }, { status: 400 });
  }
  const user = await signIn(parsed.data.email, parsed.data.password);
  if (!user) {
    return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  }
  return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}
