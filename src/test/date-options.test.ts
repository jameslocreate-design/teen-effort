import { describe, expect, it } from "vitest";
import { currentSeason, trustedLocalDate, matchingActivities, selectVariedActivities, recentActivityIds, materializeActivity, DATE_ACTIVITIES, dateTags } from "../../supabase/functions/_shared/date-options";
import { isSafe } from "../../supabase/functions/_shared/content-safety";

describe("current seasonal dates", () => {
  it.each([ ["2026-12-01", "winter"], ["2027-02-28", "winter"], ["2027-03-01", "spring"], ["2027-05-31", "spring"], ["2027-06-01", "summer"], ["2027-08-31", "summer"], ["2027-09-01", "fall"], ["2027-11-30", "fall"] ])("uses %s as %s", (date, season) => expect(currentSeason(date)).toBe(season));
  it("does not allow a stale client date to force a different season", () => {
    expect(trustedLocalDate("2026-09-01", new Date("2026-12-01T04:18:00Z"))).toBe("2026-12-01");
    expect(trustedLocalDate("2026-11-30", new Date("2026-12-01T04:18:00Z"))).toBe("2026-11-30");
  });
  it("seasonal winter includes home and outside choices but excludes year-round dates", () => {
    const ideas = matchingActivities({ dateOptions: ["seasonal"] }, "winter");
    expect(ideas.map(i => i.id)).toContain("gingerbread");
    expect(ideas.map(i => i.id)).toContain("lights");
    expect(ideas.map(i => i.id)).not.toContain("games");
    expect(ideas.every(i => i.season === "winter")).toBe(true);
  });
  it("fall includes pumpkin carving and pumpkin buying", () => {
    expect(matchingActivities({ dateOptions: ["seasonal"] }, "fall").map(i => i.id)).toEqual(expect.arrayContaining(["pumpkin", "pumpkinbuy"]));
  });
});

describe("combinable date filters", () => {
  it("At Home has no travel, venue, or ticket even with Seasonal", () => {
    const ideas = matchingActivities({ dateOptions: ["at_home", "seasonal"] }, "winter");
    expect(ideas.map(i => i.id)).toEqual(expect.arrayContaining(["gingerbread", "ornaments", "pajamas"]));
    expect(ideas.map(i => i.id)).not.toContain("lights");
    for (const idea of ideas) {
      const result = materializeActivity(idea, "Columbus, Ohio");
      expect(result.at_home).toBe(true);
      expect(result.venue_name).toBeNull();
      expect(result.distance_miles).toBe("0 miles");
      expect(result.description).not.toMatch(/drive|driving|travel|ticket|shop|buying|visit/i);
    }
  });
  it("At Home combines with Under $10 and creative vibe", () => {
    const ideas = matchingActivities({ dateOptions: ["at_home"], cost: ["Under $10"], activity: ["Creative & artistic"] }, "winter");
    expect(ideas.length).toBeGreaterThan(0);
    expect(ideas.every(i => i.at_home && i.cost < 10 && i.styles.includes("Creative & artistic"))).toBe(true);
  });
  it("respects free, outdoor, playful, and time selections together", () => {
    const ideas = matchingActivities({ dateOptions: ["at_home", "seasonal"], cost: ["Free"], location: ["Indoor"], mood: ["playful"], timeRange: "1 hour" }, "winter");
    expect(ideas.map(i => i.id)).toContain("ornaments");
    expect(ideas.every(i => i.cost === 0 && i.minutes <= 60 && i.setting === "Indoor")).toBe(true);
  });
  it("does not relax an impossible combination", () => {
    expect(matchingActivities({ dateOptions: ["at_home", "seasonal"], activity: ["Eating out"], cost: ["Free"] }, "winter")).toEqual([]);
    expect(matchingActivities({ dateOptions: ["at_home"], funActivity: ["Bowling"] }, "winter")).toEqual([]);
  });
  it("every catalog activity is wholesome for ages 13+", () => {
    for (const idea of DATE_ACTIVITIES) expect(isSafe(materializeActivity(idea, "Columbus, Ohio"))).toBe(true);
  });
  it("avoids repeating seasonal at-home ideas across consecutive generations in every season", () => {
    for (const season of ["winter", "spring", "summer", "fall"] as const) {
      const eligible = matchingActivities({ dateOptions: ["at_home", "seasonal"] }, season);
      expect(eligible.length).toBeGreaterThanOrEqual(12);
      let history: string[] = [];
      const seen = new Set<string>();
      for (let round = 0; round < 4; round++) {
        const batch = selectVariedActivities(eligible, history, () => 0.25);
        expect(batch).toHaveLength(3);
        for (const idea of batch) {
          expect(seen.has(idea.id)).toBe(false);
          seen.add(idea.id);
        }
        history = recentActivityIds([...batch.map(i => i.id), ...history]);
      }
      const fifth = selectVariedActivities(eligible, history, () => 0.25);
      expect(fifth.map(i => i.id).every(id => !history.slice(0, 3).includes(id))).toBe(true);
    }
  });
  it("tags legacy dates conservatively without classifying venue movie nights as home", () => {
    expect(dateTags("Movie night at home")).toEqual({ at_home: true, season: "year_round" });
    expect(dateTags("Gingerbread house building at home")).toEqual({ at_home: true, season: "winter" });
    expect(dateTags("Movie night at the theater", "", true).at_home).toBe(false);
  });
});