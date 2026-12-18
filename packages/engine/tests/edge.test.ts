// SPDX-License-Identifier: MPL-2.0

import { describe, it, expect } from "vitest";
import { checkConflicts, getTimeOverlap } from "../src/conflict.js";
import { normalizeDateTime } from "../src/datetime.js";
import type { CalendarEvent } from "../src/types.js";

function ev(
  id: string,
  startsAt: string,
  endsAt: string,
  people: string[] = ["p1"],
  overrides: Partial<CalendarEvent> = {}
): CalendarEvent {
  return {
    id,
    name: `Event ${id}`,
    status: "Scheduled",
    startsAt,
    endsAt,
    participants: people.map((personId) => ({ personId, roleId: "r1" })),
    ...overrides
  };
}

describe("overnight events", () => {
  it("finds the overlap of two ranges that both cross midnight", () => {
    expect(
      getTimeOverlap(
        { startsAt: "2026-12-18T23:00:00Z", endsAt: "2026-12-19T01:00:00Z" },
        { startsAt: "2026-12-19T00:30:00Z", endsAt: "2026-12-19T02:00:00Z" }
      )
    ).toEqual({
      startsAt: "2026-12-19T00:30:00.000Z",
      endsAt: "2026-12-19T01:00:00.000Z"
    });
  });

  it("finds the overlap when only one range crosses midnight", () => {
    expect(
      getTimeOverlap(
        { startsAt: "2026-12-18T22:00:00Z", endsAt: "2026-12-19T02:00:00Z" },
        { startsAt: "2026-12-18T23:30:00Z", endsAt: "2026-12-18T23:45:00Z" }
      )
    ).toEqual({
      startsAt: "2026-12-18T23:30:00.000Z",
      endsAt: "2026-12-18T23:45:00.000Z"
    });
  });

  it("treats 23:59:59.999 and 00:00:00.000 as touching, not overlapping", () => {
    expect(
      getTimeOverlap(
        { startsAt: "2026-12-18T20:00:00Z", endsAt: "2026-12-19T00:00:00Z" },
        { startsAt: "2026-12-19T00:00:00Z", endsAt: "2026-12-19T04:00:00Z" }
      )
    ).toBeNull();
  });

  it("detects a conflict across a year boundary", () => {
    const result = checkConflicts(
      ev("new", "2026-12-31T23:00:00Z", "2027-01-01T01:00:00Z"),
      [ev("old", "2027-01-01T00:00:00Z", "2027-01-01T02:00:00Z")]
    );
    expect(result).toBe(true);
  });

  it("detects a conflict across a leap day", () => {
    expect(
      checkConflicts(
        ev("new", "2028-02-28T23:00:00Z", "2028-02-29T01:00:00Z"),
        [ev("old", "2028-02-29T00:00:00Z", "2028-03-01T00:00:00Z")]
      )
    ).toBe(true);
  });
});

describe("checkConflicts regressions", () => {
  const candidate = ev("new", "2026-12-18T10:00:00Z", "2026-12-18T12:00:00Z");

  it("keeps searching after a non-conflicting event (boolean mode)", () => {
    const existing = [
      ev("a", "2026-12-18T08:00:00Z", "2026-12-18T09:00:00Z"),
      ev("b", "2026-12-18T11:00:00Z", "2026-12-18T13:00:00Z")
    ];
    expect(checkConflicts(candidate, existing)).toBe(true);
  });

  it("keeps searching after an event with a different person", () => {
    const existing = [
      ev("a", "2026-12-18T10:00:00Z", "2026-12-18T12:00:00Z", ["someone-else"]),
      ev("b", "2026-12-18T11:00:00Z", "2026-12-18T13:00:00Z", ["p1"])
    ];
    expect(checkConflicts(candidate, existing)).toBe(true);
  });

  it("keeps searching after a cancelled event", () => {
    const existing = [
      ev("a", "2026-12-18T10:00:00Z", "2026-12-18T12:00:00Z", ["p1"], { status: "Cancelled" }),
      ev("b", "2026-12-18T11:00:00Z", "2026-12-18T13:00:00Z")
    ];
    expect(checkConflicts(candidate, existing)).toBe(true);
  });

  it("keeps searching after the event's own stored version", () => {
    const existing = [
      ev("new", "2026-12-18T10:00:00Z", "2026-12-18T12:00:00Z"),
      ev("b", "2026-12-18T11:00:00Z", "2026-12-18T13:00:00Z")
    ];
    expect(checkConflicts(candidate, existing)).toBe(true);
  });

  it("finds a conflict in the last position of a long list", () => {
    const existing = Array.from({ length: 500 }, (_, i) =>
      ev(`far-${i}`, "2026-12-20T10:00:00Z", "2026-12-20T11:00:00Z")
    );
    existing.push(ev("last", "2026-12-18T11:00:00Z", "2026-12-18T11:30:00Z"));
    expect(checkConflicts(candidate, existing)).toBe(true);
  });

  it("reports nothing for a long list with no conflicts", () => {
    const existing = Array.from({ length: 500 }, (_, i) =>
      ev(`far-${i}`, "2026-12-20T10:00:00Z", "2026-12-20T11:00:00Z")
    );
    expect(checkConflicts(candidate, existing)).toBe(false);
  });
});

describe("UTC year bounds use the instant, not the local year", () => {
  it("rejects a leading-zero local year even if the UTC instant would be year 1000", () => {
    // 0999-12-31T23:59:59-01:00 is the instant 1000-01-01T00:59:59Z, which would be
    // in range. The format rule (^[1-9]\d{3}) rejects the string first, and this
    // test pins that decision.
    expect(normalizeDateTime("0999-12-31T23:59:59-01:00")).toBeNull();
  });

  it("accepts local year 1000 only when the UTC instant is still in year 1000", () => {
    expect(normalizeDateTime("1000-01-01T09:00:00+09:00")).toBe("1000-01-01T00:00:00.000Z");
    expect(normalizeDateTime("1000-01-01T08:59:59+09:00")).toBeNull();
  });

  it("rejects year 9999 locally when the instant lands in year 10000", () => {
    expect(normalizeDateTime("9999-12-31T23:59:59-01:00")).toBeNull();
  });
});
