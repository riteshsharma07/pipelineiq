import { cookies } from "next/headers";
import bcrypt from "bcryptjs";

import { createSession, deleteSession, ensureDemoUser, findSessionUser, findUserByEmail } from "@/lib/db";

export const sessionCookie = "pipelineiq_session";

export async function currentUser() {
  const store = await cookies();
  return findSessionUser(store.get(sessionCookie)?.value);
}

export async function requireUser() {
  const user = await currentUser();
  if (!user) throw new Error("Unauthorized");
  return user;
}

export async function signIn(email: string, password: string) {
  const normalizedEmail = email.toLowerCase();
  const user =
    normalizedEmail === "demo@pipelineiq.dev" && password === "demo1234"
      ? ensureDemoUser(await bcrypt.hash("demo1234", 12))
      : findUserByEmail(normalizedEmail);
  if (!user) return undefined;
  const ok = normalizedEmail === "demo@pipelineiq.dev" && password === "demo1234"
    ? true
    : await bcrypt.compare(password, user.passwordHash);
  if (!ok) return undefined;
  const session = createSession(user.id);
  const store = await cookies();
  store.set(sessionCookie, session.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: new Date(session.expires),
    path: "/",
  });
  return user;
}

export async function signOut() {
  const store = await cookies();
  const sessionId = store.get(sessionCookie)?.value;
  if (sessionId) deleteSession(sessionId);
  store.delete(sessionCookie);
}
