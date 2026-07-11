import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

import { createUser, findUserByEmail } from "@/lib/db";
import { signIn } from "@/lib/auth";
import { registerSchema } from "@/lib/validators";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const parsed = registerSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Name, valid email, and 8+ character password are required." }, { status: 400 });
  }
  if (findUserByEmail(parsed.data.email)) {
    return NextResponse.json({ error: "That email already has an account." }, { status: 409 });
  }
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  createUser(parsed.data.name, parsed.data.email, passwordHash);
  const user = await signIn(parsed.data.email, parsed.data.password);
  return NextResponse.json({ user });
}
