import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import bcrypt from "bcryptjs";

import type { DealInput, DealQuery, Role, Stage } from "@/lib/validators";

const dbPath = process.env.DATABASE_URL?.replace("file:", "") ?? join(process.cwd(), "data", "pipelineiq.sqlite");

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

function now() {
  return new Date().toISOString();
}

export function getDb() {
  if (instance) return instance;
  mkdirSync(dirname(dbPath), { recursive: true });
  instance = new DatabaseSync(dbPath);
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
  return getDb()
    .prepare("SELECT id, name, email, password_hash as passwordHash, role, email_verified_at as emailVerifiedAt FROM users WHERE email = ?")
    .get(email) as (User & { passwordHash: string }) | undefined;
}

export function ensureDemoUser(passwordHash: string) {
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
  const id = randomUUID();
  const expires = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString();
  getDb().prepare("INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)").run(id, userId, expires, now());
  return { id, expires };
}

export function deleteSession(id: string) {
  getDb().prepare("DELETE FROM sessions WHERE id = ?").run(id);
}

export function findSessionUser(sessionId: string | undefined) {
  if (!sessionId) return undefined;
  return getDb()
    .prepare(
      `SELECT users.id, users.name, users.email, users.role, users.email_verified_at as emailVerifiedAt
       FROM sessions JOIN users ON users.id = sessions.user_id
       WHERE sessions.id = ? AND sessions.expires_at > ?`,
    )
    .get(sessionId, now()) as User | undefined;
}

export function listUsers() {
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
  const existing = getDb().prepare("SELECT owner_id as ownerId FROM deals WHERE id = ? AND deleted_at IS NULL").get(id) as { ownerId: string } | undefined;
  if (!existing || (actor.role !== "admin" && existing.ownerId !== actor.id)) throw new Error("Not authorized");
  getDb().prepare("UPDATE deals SET deleted_at = ?, updated_at = ? WHERE id = ?").run(now(), now(), id);
  writeAudit(actor.id, "deleted", "deal", id);
}

export function listAudit() {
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
  getDb().prepare("INSERT INTO audit_log (id, actor_id, action, entity, entity_id, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .run(randomUUID(), actorId, action, entity, entityId, now());
}
