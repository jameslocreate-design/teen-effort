import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ coords: vi.fn(), precision: "zip", fetch: vi.fn() }));
vi.mock("@/lib/geo", () => ({ getCurrentCoords: mocks.coords }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  auth: { getSession: async () => ({ data: { session: { access_token: "test-token", user: { id: "test-user" } } } }) },
  from: () => { const query = { select: () => query, eq: () => query, maybeSingle: async () => ({ data: { privacy_settings: { location_precision: mocks.precision } }, error: null }) }; return query; },
} }));
import { generateDateIdeas, type DateFilters } from "@/lib/date-planner";
const filters: DateFilters = { cost: null, location: null, activity: null, distance: null, timeRange: null, cuisine: null, latitude: 39.1031, longitude: -84.512, funActivity: null, mood: null };
beforeEach(() => {
  localStorage.clear();
  Object.defineProperty(AbortSignal, "timeout", { configurable: true, value: () => new AbortController().signal });
  mocks.precision = "zip";
  mocks.coords.mockReset().mockResolvedValue({ latitude: 40.08123, longitude: -82.80876 });
  mocks.fetch.mockReset().mockResolvedValue({ ok: true, json: async () => ({ address: { city: "New Albany", state: "Ohio" }, ideas: [] }) });
  vi.stubGlobal("fetch", mocks.fetch);
});
describe("fresh privacy-aware date generation", () => {
  it("generates At Home without location access or leaking old coordinates", async () => {
    mocks.coords.mockRejectedValue(new Error("denied"));
    await generateDateIdeas({ ...filters, dateOptions: ["at_home", "seasonal"], cost: ["Under $10"] });
    expect(mocks.coords).not.toHaveBeenCalled();
    expect(mocks.fetch).toHaveBeenCalledTimes(1);
    const body = JSON.parse(mocks.fetch.mock.calls[0][1].body);
    expect(body.dateOptions).toEqual(["at_home", "seasonal"]);
    expect(body.cost).toEqual(["Under $10"]);
    expect(body.latitude).toBeNull();
    expect(body.longitude).toBeNull();
    expect(body.localDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("replaces stale Cincinnati coordinates and rounds before all outbound requests", async () => {
    await generateDateIdeas(filters);
    expect(mocks.coords).toHaveBeenCalledWith({ fresh: true, timeout: 12000 });
    expect(mocks.fetch.mock.calls[0][0]).toContain("lat=40.08&lon=-82.81");
    const body = JSON.parse(mocks.fetch.mock.calls[1][1].body);
    expect(body.latitude).toBe(40.08); expect(body.longitude).toBe(-82.81);
  });
  it("preserves precise coordinates when the user allows them", async () => {
    mocks.precision = "precise";
    await generateDateIdeas(filters);
    expect(JSON.parse(mocks.fetch.mock.calls[1][1].body).latitude).toBe(40.08123);
  });
  it("never sends stale coordinates when a fresh position fails", async () => {
    mocks.coords.mockRejectedValue(new Error("denied"));
    await expect(generateDateIdeas(filters)).rejects.toThrow("Couldn't refresh your location");
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it("sends previous suggestions on the next generation for this account", async () => {
    mocks.fetch.mockResolvedValue({ ok: true, json: async () => ({ address: { city: "Columbus", state: "Ohio" }, ideas: [{ venue_name: "COSI" }] }) });
    await generateDateIdeas(filters);
    await generateDateIdeas(filters);
    expect(JSON.parse(mocks.fetch.mock.calls[3][1].body).recentVenues).toEqual(["cosi"]);
  });
  it("does not use another account's recent suggestions", async () => {
    localStorage.setItem("te_recent_venues:other-user", JSON.stringify(["COSI"]));
    await generateDateIdeas(filters);
    expect(JSON.parse(mocks.fetch.mock.calls[1][1].body).recentVenues).toEqual([]);
  });
  it("remembers recent seasonal at-home activities per account on consecutive generations", async () => {
    localStorage.setItem("te_recent_activities:other-user", JSON.stringify(["gingerbread"]));
    mocks.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ ideas: [{ activity_id: "gingerbread", title: "Gingerbread house building at home", venue_name: null }] }),
    });
    await generateDateIdeas({ ...filters, dateOptions: ["at_home", "seasonal"] });
    expect(JSON.parse(mocks.fetch.mock.calls[0][1].body).recentActivities).toEqual([]);
    await generateDateIdeas({ ...filters, dateOptions: ["at_home", "seasonal"] });
    expect(JSON.parse(mocks.fetch.mock.calls[1][1].body).recentActivities).toEqual(["gingerbread"]);
  });
});