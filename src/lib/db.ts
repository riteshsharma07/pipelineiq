import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import bcrypt from "bcryptjs";

import type { DealInput, DealQuery, Role, Stage } from "@/lib/validators";

const dbPath = process.env.DATABASE_URL?.replace("file:", "") ?? join(process.cwd(), "data", "pipelineiq.sqlite");

type DatabaseSync = {
  exec(sql: string): void;
  prepare(sql: string): {
    get(...params: unknown[]): Record<string, unknown> | undefined;
    all(...params: unknown[]): Record<string, unknown>[];
    run(...params: unknown[]): { changes: number; lastInsertRowid: number | bigint };
  };
};

const requireModule = createRequire(import.meta.url);
const DatabaseSyncCtor = (() => {
  try {
    return (requireModule("node:sqlite") as { DatabaseSync: new (path: string) => DatabaseSync }).DatabaseSync;
  } catch {
    return null;
  }
})();

let instance: DatabaseSync | null = null;

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  emailVerifiedAt: string | null;
};

export type Deal = {
  id: string;
  company: string;
  contact: string;
  value: number;
  stage: Stage;
  probability: number;
  closeDate: string;
  nextStep: string;
  ownerId: string;
  ownerName: string;
  createdAt: string;
  updatedAt: string;
};

export type AuditEntry = {
  id: string;
  actorName: string;
  action: string;
  entity: string;
  entityId: string;
  createdAt: string;
};

type MemoryUser = User & { passwordHash: string };
type MemoryDeal = Deal & { deletedAt: string | null };
type MemorySession = { id: string; userId: string; expiresAt: string };
type MemoryAudit = { id: string; actorId: string; action: string; entity: string; entityId: string; createdAt: string };

let memoryState:
  | {
      users: MemoryUser[];
      sessions: MemorySession[];
      deals: MemoryDeal[];
      audit: MemoryAudit[];
    }
  | null = null;

function now() {
  return new Date().toISOString();
}

function shouldUseMemoryStore() {
  return process.env.VERCEL === "1" || !DatabaseSyncCtor;
}

function encodeMemorySession(user: User, expires: string) {
  return `memory.${Buffer.from(JSON.stringify({ user, expires }), "utf8").toString("base64url")}`;
}

function decodeMemorySession(sessionId: string) {
  if (!sessionId.startsWith("memory.")) return undefined;
  try {
    const parsed = JSON.parse(Buffer.from(sessionId.slice("memory.".length), "base64url").toString("utf8")) as {
      user?: User;
      expires?: string;
    };
    if (!parsed.user || !parsed.expires || parsed.expires <= now()) return undefined;
    return parsed.user;
  } catch {
    return undefined;
  }
}

function getMemory() {
  if (memoryState) return memoryState;
  const createdAt = now();
  const passwordHash = bcrypt.hashSync("demo1234", 12);
  const users: MemoryUser[] = [
    { id: randomUUID(), name: "Asha Menon", email: "demo@pipelineiq.dev", role: "admin", emailVerifiedAt: createdAt, passwordHash },
    { id: randomUUID(), name: "Maya Rivera", email: "maya@pipelineiq.dev", role: "member", emailVerifiedAt: createdAt, passwordHash },
    { id: randomUUID(), name: "Noah Chen", email: "noah@pipelineiq.dev", role: "viewer", emailVerifiedAt: createdAt, passwordHash },
  ];
  const seedDeals = [
    ["Acme Cloud", "Priya Sharma", 68000, "Proposal", 65, "2026-08-20", "Send security appendix", users[0].id],
    ["Northstar Health", "Ethan Brooks", 124000, "Negotiation", 80, "2026-08-12", "Finalize legal redlines", users[1].id],
    ["BrightCart", "Leah Gomez", 45000, "Discovery", 25, "2026-09-03", "Map Shopify data flow", users[0].id],
    ["FinEdge Labs", "Kabir Rao", 91000, "Qualified", 45, "2026-08-28", "Book technical workshop", users[1].id],
    ["UrbanLeaf", "Sam Taylor", 28000, "Won", 100, "2026-07-30", "Schedule onboarding", users[0].id],
    ["Atlas Freight", "Mina Patel", 72000, "Lost", 0, "2026-07-18", "Revisit next quarter", users[1].id],
  ] as const;
  const deals: MemoryDeal[] = seedDeals.map(([company, contact, value, stage, probability, closeDate, nextStep, ownerId]) => ({
    id: randomUUID(),
    company,
    contact,
    value,
    stage,
    probability,
    closeDate,
    nextStep,
    ownerId,
    ownerName: users.find((user) => user.id === ownerId)?.name ?? "Unassigned",
    createdAt,
    updatedAt: createdAt,
    deletedAt: null,
  }));
  memoryState = { users, sessions: [], deals, audit: [] };
  return memoryState;
}

function dealVisibleTo(user: User, deal: MemoryDeal) {
  return !deal.deletedAt && (user.role === "admin" || deal.ownerId === user.id);
}

export function getDb() {
  if (instance) return instance;
  if (!DatabaseSyncCtor) throw new Error("SQLite is not available in this runtime.");
  mkdirSync(dirname(dbPath), { recursive: true });
  instance = new DatabaseSyncCtor(dbPath);
  instance.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'member', 'viewer')),
      email_verified_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS deals (
      id TEXT PRIMARY KEY,
      company TEXT NOT NULL,
      contact TEXT NOT NULL,
      value INTEGER NOT NULL,
      stage TEXT NOT NULL,
      probability INTEGER NOT NULL,
      close_date TEXT NOT NULL,
      next_step TEXT NOT NULL,
      owner_id TEXT NOT NULL REFERENCES users(id),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT
    );

    CREATE INDEX IF NOT EXISTS deals_search_idx ON deals(company, contact, stage);
    CREATE INDEX IF NOT EXISTS deals_sort_idx ON deals(updated_at, id);

    CREATE TABLE IF NOT EXISTS audit_log (
      id TEXT PRIMARY KEY,
      actor_id TEXT NOT NULL REFERENCES users(id),
      action TEXT NOT NULL,
      entity TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
  seedDatabase(instance);
  return instance;
}

function seedDatabase(db: DatabaseSync) {
  const hasUsers = db.prepare("SELECT id FROM users LIMIT 1").get();
  if (hasUsers) return;

  const createdAt = now();
  const users = [
    { id: randomUUID(), name: "Asha Menon", email: "demo@pipelineiq.dev", role: "admin" as Role },
    { id: randomUUID(), name: "Maya Rivera", email: "maya@pipelineiq.dev", role: "member" as Role },
    { id: randomUUID(), name: "Noah Chen", email: "noah@pipelineiq.dev", role: "viewer" as Role },
  ];
  const passwordHash = bcrypt.hashSync("demo1234", 12);
  const insertUser = db.prepare(
    "INSERT INTO users (id, name, email, password_hash, role, email_verified_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  for (const user of users) {
    insertUser.run(user.id, user.name, user.email, passwordHash, user.role, createdAt, createdAt);
  }

  const insertDeal = db.prepare(`
    INSERT INTO deals (id, company, contact, value, stage, probability, close_date, next_step, owner_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const deals = [
    ["Acme Cloud", "Priya Sharma", 68000, "Proposal", 65, "2026-08-20", "Send security appendix", users[0].id],
    ["Northstar Health", "Ethan Brooks", 124000, "Negotiation", 80, "2026-08-12", "Finalize legal redlines", users[1].id],
    ["BrightCart", "Leah Gomez", 45000, "Discovery", 25, "2026-09-03", "Map Shopify data flow", users[0].id],
    ["FinEdge Labs", "Kabir Rao", 91000, "Qualified", 45, "2026-08-28", "Book technical workshop", users[1].id],
    ["UrbanLeaf", "Sam Taylor", 28000, "Won", 100, "2026-07-30", "Schedule onboarding", users[0].id],
    ["Atlas Freight", "Mina Patel", 72000, "Lost", 0, "2026-07-18", "Revisit next quarter", users[1].id],
  ] as const;
  for (const deal of deals) {
    insertDeal.run(randomUUID(), ...deal, createdAt, createdAt);
  }
}

export function findUserByEmail(email: string) {
  if (shouldUseMemoryStore()) {
    return getMemory().users.find((user) => user.email === email);
  }
  return getDb()
    .prepare("SELECT id, name, email, password_hash as passwordHash, role, email_verified_at as emailVerifiedAt FROM users WHERE email = ?")
    .get(email) as (User & { passwordHash: string }) | undefined;
}

export function ensureDemoUser(passwordHash: string) {
  if (shouldUseMemoryStore()) {
    const state = getMemory();
    const existing = state.users.find((user) => user.email === "demo@pipelineiq.dev");
    if (existing) {
      existing.passwordHash = passwordHash;
      existing.role = "admin";
      existing.emailVerifiedAt = existing.emailVerifiedAt ?? now();
      return existing;
    }
    const user: MemoryUser = {
      id: randomUUID(),
      name: "Asha Menon",
      email: "demo@pipelineiq.dev",
      role: "admin",
      emailVerifiedAt: now(),
      passwordHash,
    };
    state.users.push(user);
    return user;
  }
  const existing = findUserByEmail("demo@pipelineiq.dev");
  if (existing) {
    getDb()
      .prepare("UPDATE users SET password_hash = ?, role = 'admin', email_verified_at = COALESCE(email_verified_at, ?) WHERE email = ?")
      .run(passwordHash, now(), "demo@pipelineiq.dev");
    return findUserByEmail("demo@pipelineiq.dev")!;
  }

  const user: User = {
    id: randomUUID(),
    name: "Asha Menon",
    email: "demo@pipelineiq.dev",
    role: "admin",
    emailVerifiedAt: now(),
  };
  getDb()
    .prepare("INSERT INTO users (id, name, email, password_hash, role, email_verified_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(user.id, user.name, user.email, passwordHash, user.role, user.emailVerifiedAt, now());
  return { ...user, passwordHash };
}

export function createUser(name: string, email: string, passwordHash: string) {
  if (shouldUseMemoryStore()) {
    const user: MemoryUser = {
      id: randomUUID(),
      name,
      email,
      role: "member",
      emailVerifiedAt: now(),
      passwordHash,
    };
    getMemory().users.push(user);
    return user;
  }
  const user: User = {
    id: randomUUID(),
    name,
    email,
    role: "member",
    emailVerifiedAt: now(),
  };
  getDb()
    .prepare("INSERT INTO users (id, name, email, password_hash, role, email_verified_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(user.id, user.name, user.email, passwordHash, user.role, user.emailVerifiedAt, now());
  return user;
}

export function createSession(userId: string) {
  const expires = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString();
  if (shouldUseMemoryStore()) {
    const user = getMemory().users.find((item) => item.id === userId);
    if (!user) throw new Error("User not found");
    const id = encodeMemorySession(user, expires);
    getMemory().sessions.push({ id, userId, expiresAt: expires });
    return { id, expires };
  }
  const id = randomUUID();
  getDb().prepare("INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)").run(id, userId, expires, now());
  return { id, expires };
}

export function deleteSession(id: string) {
  if (shouldUseMemoryStore()) {
    const state = getMemory();
    state.sessions = state.sessions.filter((session) => session.id !== id);
    return;
  }
  getDb().prepare("DELETE FROM sessions WHERE id = ?").run(id);
}

export function findSessionUser(sessionId: string | undefined) {
  if (!sessionId) return undefined;
  if (shouldUseMemoryStore()) {
    const statelessUser = decodeMemorySession(sessionId);
    if (statelessUser) return statelessUser;
    const session = getMemory().sessions.find((item) => item.id === sessionId && item.expiresAt > now());
    if (!session) return undefined;
    return getMemory().users.find((user) => user.id === session.userId);
  }
  return getDb()
    .prepare(
      `SELECT users.id, users.name, users.email, users.role, users.email_verified_at as emailVerifiedAt
       FROM sessions JOIN users ON users.id = sessions.user_id
       WHERE sessions.id = ? AND sessions.expires_at > ?`,
    )
    .get(sessionId, now()) as User | undefined;
}

export function listUsers() {
  if (shouldUseMemoryStore()) {
    return [...getMemory().users].sort((a, b) => a.name.localeCompare(b.name));
  }
  return getDb()
    .prepare("SELECT id, name, email, role, email_verified_at as emailVerifiedAt FROM users ORDER BY name")
    .all() as User[];
}

function whereFor(user: User, query: DealQuery) {
  const conditions = ["deals.deleted_at IS NULL"];
  const params: unknown[] = [];
  if (user.role !== "admin") {
    conditions.push("deals.owner_id = ?");
    params.push(user.id);
  }
  if (query.stage !== "All") {
    conditions.push("deals.stage = ?");
    params.push(query.stage);
  }
  if (query.q.trim()) {
    conditions.push("(deals.company LIKE ? OR deals.contact LIKE ? OR deals.next_step LIKE ?)");
    const like = `%${query.q.trim()}%`;
    params.push(like, like, like);
  }
  return { where: conditions.join(" AND "), params };
}

export function listDeals(user: User, query: DealQuery) {
  if (shouldUseMemoryStore()) {
    const filtered = getMemory().deals
      .filter((deal) => dealVisibleTo(user, deal))
      .filter((deal) => query.stage === "All" || deal.stage === query.stage)
      .filter((deal) => {
        const needle = query.q.trim().toLowerCase();
        return !needle || [deal.company, deal.contact, deal.nextStep].some((value) => value.toLowerCase().includes(needle));
      });
    const dirFactor = query.dir === "asc" ? 1 : -1;
    const sorted = filtered.sort((a, b) => {
      const av = a[query.sort];
      const bv = b[query.sort];
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dirFactor;
      return String(av).localeCompare(String(bv)) * dirFactor || a.id.localeCompare(b.id);
    });
    return { rows: sorted.slice(0, 25), total: sorted.length, pageSize: 25 };
  }
  const { where, params } = whereFor(user, query);
  const sortMap: Record<DealQuery["sort"], string> = {
    company: "deals.company",
    value: "deals.value",
    stage: "deals.stage",
    closeDate: "deals.close_date",
    updatedAt: "deals.updated_at",
  };
  const pageSize = 25;
  const offset = (query.page - 1) * pageSize;
  const rows = getDb()
    .prepare(
      `SELECT deals.id, deals.company, deals.contact, deals.value, deals.stage, deals.probability,
        deals.close_date as closeDate, deals.next_step as nextStep, deals.owner_id as ownerId,
        users.name as ownerName, deals.created_at as createdAt, deals.updated_at as updatedAt
       FROM deals JOIN users ON users.id = deals.owner_id
       WHERE ${where}
       ORDER BY ${sortMap[query.sort]} ${query.dir.toUpperCase()}, deals.id ASC
       LIMIT ? OFFSET ?`,
    )
    .all(...params, pageSize, offset) as Deal[];
  const total = getDb().prepare(`SELECT COUNT(*) as count FROM deals WHERE ${where}`).get(...params) as { count: number };
  return { rows, total: total.count, pageSize };
}

export function saveDeal(actor: User, input: DealInput, id?: string) {
  const timestamp = now();
  if (shouldUseMemoryStore()) {
    const state = getMemory();
    const ownerName = state.users.find((user) => user.id === input.ownerId)?.name ?? "Unassigned";
    if (id) {
      const existing = state.deals.find((deal) => deal.id === id && !deal.deletedAt);
      if (!existing || (actor.role !== "admin" && existing.ownerId !== actor.id)) throw new Error("Not authorized");
      Object.assign(existing, { ...input, ownerName, updatedAt: timestamp });
      writeAudit(actor.id, "updated", "deal", id);
      return id;
    }
    const dealId = randomUUID();
    state.deals.push({ id: dealId, ...input, ownerName, createdAt: timestamp, updatedAt: timestamp, deletedAt: null });
    writeAudit(actor.id, "created", "deal", dealId);
    return dealId;
  }
  const db = getDb();
  if (id) {
    const existing = db.prepare("SELECT owner_id as ownerId FROM deals WHERE id = ? AND deleted_at IS NULL").get(id) as { ownerId: string } | undefined;
    if (!existing || (actor.role !== "admin" && existing.ownerId !== actor.id)) throw new Error("Not authorized");
    db.prepare(
      `UPDATE deals SET company = ?, contact = ?, value = ?, stage = ?, probability = ?, close_date = ?,
       next_step = ?, owner_id = ?, updated_at = ? WHERE id = ?`,
    ).run(input.company, input.contact, input.value, input.stage, input.probability, input.closeDate, input.nextStep, input.ownerId, timestamp, id);
    writeAudit(actor.id, "updated", "deal", id);
    return id;
  }
  const dealId = randomUUID();
  db.prepare(
    `INSERT INTO deals (id, company, contact, value, stage, probability, close_date, next_step, owner_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(dealId, input.company, input.contact, input.value, input.stage, input.probability, input.closeDate, input.nextStep, input.ownerId, timestamp, timestamp);
  writeAudit(actor.id, "created", "deal", dealId);
  return dealId;
}

export function deleteDeal(actor: User, id: string) {
  if (shouldUseMemoryStore()) {
    const existing = getMemory().deals.find((deal) => deal.id === id && !deal.deletedAt);
    if (!existing || (actor.role !== "admin" && existing.ownerId !== actor.id)) throw new Error("Not authorized");
    existing.deletedAt = now();
    existing.updatedAt = now();
    writeAudit(actor.id, "deleted", "deal", id);
    return;
  }
  const existing = getDb().prepare("SELECT owner_id as ownerId FROM deals WHERE id = ? AND deleted_at IS NULL").get(id) as { ownerId: string } | undefined;
  if (!existing || (actor.role !== "admin" && existing.ownerId !== actor.id)) throw new Error("Not authorized");
  getDb().prepare("UPDATE deals SET deleted_at = ?, updated_at = ? WHERE id = ?").run(now(), now(), id);
  writeAudit(actor.id, "deleted", "deal", id);
}

export function listAudit() {
  if (shouldUseMemoryStore()) {
    const state = getMemory();
    return state.audit
      .map((entry) => ({
        id: entry.id,
        actorName: state.users.find((user) => user.id === entry.actorId)?.name ?? "Unknown",
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId,
        createdAt: entry.createdAt,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 12);
  }
  return getDb()
    .prepare(
      `SELECT audit_log.id, users.name as actorName, audit_log.action, audit_log.entity,
       audit_log.entity_id as entityId, audit_log.created_at as createdAt
       FROM audit_log JOIN users ON users.id = audit_log.actor_id
       ORDER BY audit_log.created_at DESC LIMIT 12`,
    )
    .all() as AuditEntry[];
}

function writeAudit(actorId: string, action: string, entity: string, entityId: string) {
  if (shouldUseMemoryStore()) {
    getMemory().audit.unshift({ id: randomUUID(), actorId, action, entity, entityId, createdAt: now() });
    return;
  }
  getDb().prepare("INSERT INTO audit_log (id, actor_id, action, entity, entity_id, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .run(randomUUID(), actorId, action, entity, entityId, now());
}
