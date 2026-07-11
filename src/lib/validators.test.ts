import { describe, expect, it } from "vitest";

import { dealQuerySchema, dealSchema, registerSchema } from "@/lib/validators";

describe("validators", () => {
  it("accepts a complete deal payload", () => {
    const result = dealSchema.safeParse({
      company: "Acme Cloud",
      contact: "Priya Sharma",
      value: "68000",
      stage: "Proposal",
      probability: 65,
      closeDate: "2026-08-20",
      nextStep: "Send security appendix",
      ownerId: "user-1",
    });

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.value).toBe(68000);
  });

  it("rejects weak registration payloads", () => {
    const result = registerSchema.safeParse({ name: "A", email: "nope", password: "short" });
    expect(result.success).toBe(false);
  });

  it("defaults deal query state for shareable URLs", () => {
    const query = dealQuerySchema.parse({});
    expect(query).toMatchObject({ q: "", stage: "All", sort: "updatedAt", dir: "desc", page: 1 });
  });
});
