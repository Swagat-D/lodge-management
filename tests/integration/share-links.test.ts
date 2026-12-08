import { describe, expect, it } from "vitest";
import { User } from "@/lib/db/models/user";
import { ShareLink } from "@/lib/db/models/share-link";
import type { Actor } from "@/lib/types";
import {
  createShareLink,
  hashShareToken,
  listShareLinks,
  resolveShareToken,
  revokeShareLink,
} from "@/lib/services/share-links";

async function makeAdmin(): Promise<Actor> {
  const user = await User.create({
    name: "Share Admin",
    email: `share-admin-${Date.now()}@lodge.test`,
    passwordHash: "x",
    role: "ADMIN",
  });
  return { id: String(user._id), role: "ADMIN" };
}

describe("share-links service", () => {
  it("create stores only hash; token resolves", async () => {
    const actor = await makeAdmin();
    const created = await createShareLink({ label: "Front desk TV", expiresInDays: 7 }, actor);

    const doc = await ShareLink.findById(created.id).lean();
    expect(doc).toBeTruthy();
    expect(doc!.tokenHash).toBe(hashShareToken(created.token));
    expect(doc!.tokenHash).not.toBe(created.token);
    const json = JSON.stringify(doc);
    expect(json.includes(created.token)).toBe(false);
    expect(Object.values(doc!).some((value) => value === created.token)).toBe(false);

    const resolved = await resolveShareToken(created.token);
    expect(resolved).toEqual({ id: created.id });
    expect(created.path).toBe(`/share/${created.token}`);
  });

  it("revoked link does not resolve", async () => {
    const actor = await makeAdmin();
    const created = await createShareLink({ label: "Temp", expiresInDays: null }, actor);
    await revokeShareLink(created.id, actor);
    expect(await resolveShareToken(created.token)).toBeNull();
  });

  it("expired link does not resolve", async () => {
    const actor = await makeAdmin();
    const created = await createShareLink({ label: "Expired soon", expiresInDays: 1 }, actor);
    await ShareLink.updateOne(
      { _id: created.id },
      { $set: { expiresAt: new Date(Date.now() - 60_000) } },
    );
    expect(await resolveShareToken(created.token)).toBeNull();
  });

  it("lastAccessedAt throttled to once per minute", async () => {
    const actor = await makeAdmin();
    const created = await createShareLink({ label: "Throttle", expiresInDays: null }, actor);
    const t0 = new Date("2026-06-15T10:00:00.000Z");
    await resolveShareToken(created.token, t0);
    const afterFirst = await ShareLink.findById(created.id).lean();
    expect(afterFirst!.lastAccessedAt?.toISOString()).toBe(t0.toISOString());

    const t1 = new Date("2026-06-15T10:00:30.000Z");
    await resolveShareToken(created.token, t1);
    const afterSecond = await ShareLink.findById(created.id).lean();
    expect(afterSecond!.lastAccessedAt?.toISOString()).toBe(t0.toISOString());

    const t2 = new Date("2026-06-15T10:01:00.000Z");
    await resolveShareToken(created.token, t2);
    const afterThird = await ShareLink.findById(created.id).lean();
    expect(afterThird!.lastAccessedAt?.toISOString()).toBe(t2.toISOString());
  });

  it("list states computed correctly", async () => {
    const actor = await makeAdmin();
    const active = await createShareLink({ label: "Active", expiresInDays: null }, actor);
    const expired = await createShareLink({ label: "Expired", expiresInDays: 1 }, actor);
    const revoked = await createShareLink({ label: "Revoked", expiresInDays: null }, actor);

    await ShareLink.updateOne(
      { _id: expired.id },
      { $set: { expiresAt: new Date(Date.now() - 1000) } },
    );
    await revokeShareLink(revoked.id, actor);

    const list = await listShareLinks();
    const byId = new Map(list.map((item) => [item.id, item] as const));
    expect(byId.get(active.id)?.state).toBe("active");
    expect(byId.get(expired.id)?.state).toBe("expired");
    expect(byId.get(revoked.id)?.state).toBe("revoked");
    expect(byId.get(active.id)?.createdByName).toBe("Share Admin");
  });
});
