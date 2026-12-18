// SPDX-License-Identifier: MPL-2.0

import { describe, it, expect } from "vitest";
import {
  checkConflicts,
  getSharedParticipants,
  getTimeOverlap,
  hasTimeOverlap
} from "../src/conflict.js";
import type {
  CalendarEvent,
  ConflictResult,
  Participant,
  TimeRange
} from "../src/types.js";

// ---------- helpers ----------

/** "10:30" -> "2026-12-18T10:30:00Z" (or with another offset). */
const at = (hhmm: string, offset = "Z") => `2026-12-18T${hhmm}:00${offset}`;

/** "10:30" -> "2026-12-18T10:30:00.000Z", the shape toISOString() returns. */
const iso = (hhmm: string) => `2026-12-18T${hhmm}:00.000Z`;

function range(start: string, end: string): TimeRange {
  return { startsAt: at(start), endsAt: at(end) };
}

function person(personId: string, roleId = "r1"): Participant {
  return { personId, roleId };
}

function ev(
  id: string,
  start: string,
  end: string,
  people: string[] = ["p1"],
  overrides: Partial<CalendarEvent> = {}
): CalendarEvent {
  return {
    id,
    name: `Event ${id}`,
    status: "Scheduled",
    startsAt: at(start),
    endsAt: at(end),
    participants: people.map((personId) => person(personId)),
    ...overrides
  };
}

function detailed(result: boolean | ConflictResult): ConflictResult {
  if (typeof result === "boolean") {
    throw new Error("Expected a detailed result, got a boolean.");
  }
  return result;
}

// ---------- getTimeOverlap ----------

describe("getTimeOverlap", () => {
  it("returns the intersection of two partially overlapping ranges", () => {
    expect(getTimeOverlap(range("10:00", "12:00"), range("11:30", "13:00"))).toEqual({
      startsAt: iso("11:30"),
      endsAt: iso("12:00")
    });
  });

  it("is symmetric", () => {
    const a = range("10:00", "12:00");
    const b = range("11:30", "13:00");
    expect(getTimeOverlap(a, b)).toEqual(getTimeOverlap(b, a));
  });

  it("returns the inner range when one contains the other", () => {
    expect(getTimeOverlap(range("09:00", "17:00"), range("12:00", "13:00"))).toEqual({
      startsAt: iso("12:00"),
      endsAt: iso("13:00")
    });
  });

  it("returns the whole range when both are identical", () => {
    expect(getTimeOverlap(range("10:00", "11:00"), range("10:00", "11:00"))).toEqual({
      startsAt: iso("10:00"),
      endsAt: iso("11:00")
    });
  });

  it("returns null when ranges only touch (half-open intervals)", () => {
    expect(getTimeOverlap(range("10:00", "11:00"), range("11:00", "12:00"))).toBeNull();
    expect(getTimeOverlap(range("11:00", "12:00"), range("10:00", "11:00"))).toBeNull();
  });

  it("returns null for clearly separate ranges", () => {
    expect(getTimeOverlap(range("08:00", "09:00"), range("15:00", "16:00"))).toBeNull();
  });

  it("detects a one-millisecond overlap", () => {
    const a = { startsAt: "2026-12-18T09:00:00.000Z", endsAt: "2026-12-18T10:00:00.001Z" };
    const b = { startsAt: "2026-12-18T10:00:00.000Z", endsAt: "2026-12-18T11:00:00.000Z" };
    expect(getTimeOverlap(a, b)).toEqual({
      startsAt: "2026-12-18T10:00:00.000Z",
      endsAt: "2026-12-18T10:00:00.001Z"
    });
  });

  describe("across time zones", () => {
    it("compares instants, not clock readings", () => {
      // A: 09:00Z-11:00Z   B: 10:00Z-12:00Z
      const a = { startsAt: at("18:00", "+09:00"), endsAt: at("20:00", "+09:00") };
      const b = { startsAt: at("17:00", "+07:00"), endsAt: at("19:00", "+07:00") };
      expect(getTimeOverlap(a, b)).toEqual({
        startsAt: iso("10:00"),
        endsAt: iso("11:00")
      });
    });

    it("treats ranges that touch at the same instant as non-overlapping", () => {
      // A ends 09:00Z, B starts 09:00Z
      const a = { startsAt: at("17:00", "+09:00"), endsAt: at("18:00", "+09:00") };
      const b = range("09:00", "10:00");
      expect(getTimeOverlap(a, b)).toBeNull();
    });

    it("always returns UTC strings", () => {
      const a = { startsAt: at("18:00", "+09:00"), endsAt: at("20:00", "+09:00") };
      const result = getTimeOverlap(a, a)!;
      expect(result.startsAt.endsWith("Z")).toBe(true);
      expect(result.endsAt.endsWith("Z")).toBe(true);
    });
  });

  describe("invalid input", () => {
    it("throws RangeError for an invalid timestamp in a", () => {
      expect(() =>
        getTimeOverlap({ startsAt: "nope", endsAt: at("11:00") }, range("10:00", "11:00"))
      ).toThrow(RangeError);
    });

    it("throws RangeError for an invalid timestamp in b", () => {
      expect(() =>
        getTimeOverlap(range("10:00", "11:00"), { startsAt: at("10:00"), endsAt: "2026-02-31T10:00:00Z" })
      ).toThrow(RangeError);
    });

    it("throws RangeError when a range ends before it starts", () => {
      expect(() => getTimeOverlap(range("12:00", "10:00"), range("10:00", "11:00"))).toThrow(RangeError);
      expect(() => getTimeOverlap(range("10:00", "11:00"), range("12:00", "10:00"))).toThrow(RangeError);
    });

    it("throws RangeError for a zero-length range", () => {
      expect(() => getTimeOverlap(range("10:00", "10:00"), range("09:00", "11:00"))).toThrow(RangeError);
    });
  });
});

// ---------- hasTimeOverlap ----------

describe("hasTimeOverlap", () => {
  it("returns true when ranges overlap", () => {
    expect(hasTimeOverlap(range("10:00", "12:00"), range("11:00", "13:00"))).toBe(true);
  });

  it("returns false when ranges only touch", () => {
    expect(hasTimeOverlap(range("10:00", "11:00"), range("11:00", "12:00"))).toBe(false);
  });

  it("propagates the RangeError for invalid input", () => {
    expect(() => hasTimeOverlap(range("12:00", "10:00"), range("10:00", "11:00"))).toThrow(RangeError);
  });
});

// ---------- getSharedParticipants ----------

describe("getSharedParticipants", () => {
  it("returns the person who appears in both lists", () => {
    expect(getSharedParticipants([person("p1"), person("p2")], [person("p2"), person("p3")])).toEqual([
      person("p2")
    ]);
  });

  it("returns an empty array when nobody is shared", () => {
    expect(getSharedParticipants([person("p1")], [person("p2")])).toEqual([]);
  });

  it("returns an empty array when either list is empty", () => {
    expect(getSharedParticipants([], [person("p1")])).toEqual([]);
    expect(getSharedParticipants([person("p1")], [])).toEqual([]);
    expect(getSharedParticipants([], [])).toEqual([]);
  });

  it("matches the same person across different roles and returns b's entry", () => {
    expect(getSharedParticipants([person("p1", "singer")], [person("p1", "mc")])).toEqual([
      person("p1", "mc")
    ]);
  });

  it("returns a person only once when b lists them in two roles", () => {
    const result = getSharedParticipants(
      [person("p1")],
      [person("p1", "singer"), person("p1", "mc")]
    );
    expect(result).toEqual([person("p1", "singer")]);
  });

  it("returns a person only once when a lists them in two roles", () => {
    const result = getSharedParticipants(
      [person("p1", "singer"), person("p1", "mc")],
      [person("p1")]
    );
    expect(result).toHaveLength(1);
  });

  it("returns results in b's order", () => {
    const result = getSharedParticipants(
      [person("p1"), person("p2"), person("p3")],
      [person("p3"), person("p1")]
    );
    expect(result.map((p) => p.personId)).toEqual(["p3", "p1"]);
  });

  it("is case-sensitive", () => {
    expect(getSharedParticipants([person("P1")], [person("p1")])).toEqual([]);
  });

  describe("whitespace (current behaviour)", () => {
    it("matches ids after trimming", () => {
      expect(getSharedParticipants([person(" p1 ")], [person("p1")])).toHaveLength(1);
    });

    it("returns b's entry untrimmed", () => {
      expect(getSharedParticipants([person("p1")], [person(" p1 ")])).toEqual([person(" p1 ")]);
    });
  });

  describe("invalid participants", () => {
    it("throws TypeError for an empty personId in a", () => {
      expect(() => getSharedParticipants([person("")], [person("p1")])).toThrow(TypeError);
    });

    it("throws TypeError for a blank roleId in b", () => {
      expect(() => getSharedParticipants([person("p1")], [person("p1", "  ")])).toThrow(TypeError);
    });

    it("validates a even when b is empty", () => {
      expect(() => getSharedParticipants([person("")], [])).toThrow(TypeError);
    });
  });

  it("does not mutate its inputs", () => {
    const a = [person("p1"), person("p2")];
    const b = [person("p2"), person("p3")];
    const aCopy = structuredClone(a);
    const bCopy = structuredClone(b);
    getSharedParticipants(a, b);
    expect(a).toEqual(aCopy);
    expect(b).toEqual(bCopy);
  });
});

// ---------- checkConflicts ----------

describe("checkConflicts: the milestone scenario", () => {
  const recording = ev("recording", "10:00", "12:00", ["joucho"]);
  const rehearsal = ev("rehearsal", "11:30", "13:00", ["joucho"]);
  const meeting = ev("meeting", "11:30", "13:00", ["ciel"]);

  it("finds Joucho's 30-minute conflict", () => {
    const result = detailed(checkConflicts(rehearsal, [recording, meeting], true));

    expect(result.hasConflict).toBe(true);
    expect(result.eventId).toBe("rehearsal");
    expect(result.conflicts).toHaveLength(1);
    expect(result.conflicts[0]).toMatchObject({
      code: "PARTICIPANT_TIME_CONFLICT",
      eventId: "recording",
      participantIds: ["joucho"],
      overlap: { startsAt: iso("11:30"), endsAt: iso("12:00") }
    });

    const { startsAt, endsAt } = result.conflicts[0]!.overlap;
    expect(Date.parse(endsAt) - Date.parse(startsAt)).toBe(30 * 60 * 1000);
  });

  it("finds no conflict for CIEL's meeting", () => {
    expect(checkConflicts(meeting, [recording, rehearsal])).toBe(false);
  });

  it("does not flag the meeting just because the time overlaps", () => {
    expect(checkConflicts(meeting, [rehearsal])).toBe(false);
  });
});

describe("checkConflicts: when there is a conflict", () => {
  it("returns true in boolean mode", () => {
    expect(checkConflicts(ev("new", "10:00", "11:00"), [ev("old", "10:30", "11:30")])).toBe(true);
  });

  it("detects a conflict through different roles", () => {
    const a = ev("a", "10:00", "11:00", [], { participants: [person("p1", "singer")] });
    const b = ev("b", "10:30", "11:30", [], { participants: [person("p1", "mc")] });
    expect(checkConflicts(a, [b])).toBe(true);
  });

  it("detects containment", () => {
    expect(checkConflicts(ev("new", "12:00", "13:00"), [ev("old", "09:00", "17:00")])).toBe(true);
  });

  it("detects identical time slots", () => {
    expect(checkConflicts(ev("new", "10:00", "11:00"), [ev("old", "10:00", "11:00")])).toBe(true);
  });

  it("detects a conflict across time zones", () => {
    // new: 09:00Z-10:00Z   old: 09:30Z-10:30Z
    const newEvent = ev("new", "00:00", "00:00", ["p1"], {
      startsAt: at("18:00", "+09:00"),
      endsAt: at("19:00", "+09:00")
    });
    const old = ev("old", "09:30", "10:30");
    expect(checkConflicts(newEvent, [old])).toBe(true);
  });

  for (const status of ["Scheduled", "Ongoing", "Completed"] as const) {
    it(`counts an existing ${status} event (current behaviour)`, () => {
      expect(
        checkConflicts(ev("new", "10:00", "11:00"), [ev("old", "10:30", "11:30", ["p1"], { status })])
      ).toBe(true);
    });
  }
});

describe("checkConflicts: when there is no conflict", () => {
  it("returns false when there are no existing events", () => {
    expect(checkConflicts(ev("new", "10:00", "11:00"), [])).toBe(false);
  });

  it("returns false when the times overlap but nobody is shared", () => {
    expect(checkConflicts(ev("new", "10:00", "11:00", ["p1"]), [ev("old", "10:30", "11:30", ["p2"])])).toBe(false);
  });

  it("returns false when a person is shared but the times do not overlap", () => {
    expect(checkConflicts(ev("new", "10:00", "11:00"), [ev("old", "13:00", "14:00")])).toBe(false);
  });

  it("returns false for back-to-back events with the same person", () => {
    expect(checkConflicts(ev("new", "11:00", "12:00"), [ev("old", "10:00", "11:00")])).toBe(false);
    expect(checkConflicts(ev("new", "10:00", "11:00"), [ev("old", "11:00", "12:00")])).toBe(false);
  });

  it("treats back-to-back events as touching even across time zones", () => {
    const newEvent = ev("new", "00:00", "00:00", ["p1"], {
      startsAt: at("19:00", "+09:00"), // 10:00Z
      endsAt: at("20:00", "+09:00")
    });
    expect(checkConflicts(newEvent, [ev("old", "09:00", "10:00")])).toBe(false);
  });

  it("returns false when the new event has no participants", () => {
    const newEvent = ev("new", "10:00", "11:00", []);
    expect(checkConflicts(newEvent, [ev("old", "10:00", "11:00")])).toBe(false);
  });

  it("returns false when the existing event has no participants", () => {
    expect(checkConflicts(ev("new", "10:00", "11:00"), [ev("old", "10:00", "11:00", [])])).toBe(false);
  });

  it("does not match person IDs that differ only by case", () => {
    expect(checkConflicts(ev("new", "10:00", "11:00", ["P1"]), [ev("old", "10:00", "11:00", ["p1"])])).toBe(false);
  });
});

describe("checkConflicts: cancelled events and edits", () => {
  it("ignores existing cancelled events", () => {
    const old = ev("old", "10:00", "11:00", ["p1"], { status: "Cancelled" });
    expect(checkConflicts(ev("new", "10:00", "11:00"), [old])).toBe(false);
  });

  it("never reports a conflict for a cancelled new event", () => {
    const cancelled = ev("new", "10:00", "11:00", ["p1"], { status: "Cancelled" });
    expect(checkConflicts(cancelled, [ev("old", "10:00", "11:00")])).toBe(false);
  });

  it("returns an empty detailed result for a cancelled new event", () => {
    const cancelled = ev("new", "10:00", "11:00", ["p1"], { status: "Cancelled" });
    expect(detailed(checkConflicts(cancelled, [ev("old", "10:00", "11:00")], true))).toEqual({
      hasConflict: false,
      eventId: "new",
      conflicts: []
    });
  });

  it("skips the event itself so edits don't conflict with their old version", () => {
    const edited = ev("same", "10:00", "11:00");
    const stored = ev("same", "10:30", "11:30");
    expect(checkConflicts(edited, [stored])).toBe(false);
  });

  it("still finds other conflicts while skipping its own ID", () => {
    const edited = ev("same", "10:00", "11:00");
    const result = detailed(
      checkConflicts(edited, [ev("same", "10:30", "11:30"), ev("other", "10:30", "11:30")], true)
    );
    expect(result.conflicts.map((c) => c.eventId)).toEqual(["other"]);
  });
});

describe("checkConflicts: detailed result", () => {
  it("returns hasConflict false and no conflicts when clean", () => {
    expect(detailed(checkConflicts(ev("new", "10:00", "11:00"), [], true))).toEqual({
      hasConflict: false,
      eventId: "new",
      conflicts: []
    });
  });

  it("uses the new event's ID at the top and the existing event's ID per conflict", () => {
    const result = detailed(checkConflicts(ev("new", "10:00", "11:00"), [ev("old", "10:30", "11:30")], true));
    expect(result.eventId).toBe("new");
    expect(result.conflicts[0]!.eventId).toBe("old");
    expect(result.conflicts[0]!.eventName).toBe("Event old");
  });

  it("lists every conflicting event, in the order of existingEvents", () => {
    const result = detailed(
      checkConflicts(
        ev("new", "10:00", "12:00"),
        [ev("c", "11:00", "13:00"), ev("a", "09:00", "10:30"), ev("b", "10:15", "10:45")],
        true
      )
    );
    expect(result.conflicts.map((c) => c.eventId)).toEqual(["c", "a", "b"]);
  });

  it("lists every shared person for a conflict, trimmed and without duplicates", () => {
    const newEvent = ev("new", "10:00", "11:00", ["p1", "p2", "p3"]);
    const old = ev("old", "10:00", "11:00", [], {
      participants: [person("p3"), person(" p1 ", "mc"), person("p1", "singer"), person("p9")]
    });
    const result = detailed(checkConflicts(newEvent, [old], true));
    expect(result.conflicts[0]!.participantIds).toEqual(["p3", "p1"]);
  });

  it("gives each conflict its own shared people", () => {
    const newEvent = ev("new", "10:00", "12:00", ["p1", "p2"]);
    const result = detailed(
      checkConflicts(newEvent, [ev("x", "10:00", "11:00", ["p1"]), ev("y", "11:00", "12:00", ["p2"])], true)
    );
    expect(result.conflicts.map((c) => c.participantIds)).toEqual([["p1"], ["p2"]]);
  });

  it("reports the existing event's own times and the overlap in UTC (current behaviour)", () => {
    const old = ev("old", "00:00", "00:00", ["p1"], {
      startsAt: at("19:00", "+09:00"), // 10:00Z
      endsAt: at("21:00", "+09:00") // 12:00Z
    });
    const result = detailed(checkConflicts(ev("new", "11:00", "13:00"), [old], true));
    expect(result.conflicts[0]!.timeRange).toEqual({
      startsAt: "2026-12-18T19:00:00+09:00", // untouched
      endsAt: "2026-12-18T21:00:00+09:00"
    });
    expect(result.conflicts[0]!.overlap).toEqual({
      startsAt: iso("11:00"), // normalized
      endsAt: iso("12:00")
    });
  });
});

describe("checkConflicts: boolean and detailed modes agree", () => {
  const newEvent = ev("new", "10:00", "11:00", ["p1"]);
  const cases: [string, CalendarEvent[]][] = [
    ["no existing events", []],
    ["a clean calendar", [ev("a", "12:00", "13:00"), ev("b", "10:00", "11:00", ["p2"])]],
    ["a single conflict", [ev("a", "10:30", "11:30")]],
    ["several conflicts", [ev("a", "10:30", "11:30"), ev("b", "09:00", "10:30")]],
    ["only cancelled overlaps", [ev("a", "10:00", "11:00", ["p1"], { status: "Cancelled" })]]
  ];

  it.each(cases)("%s", (_label, existing) => {
    const boolean = checkConflicts(newEvent, existing);
    const result = detailed(checkConflicts(newEvent, existing, true));
    expect(boolean).toBe(result.hasConflict);
    expect(result.hasConflict).toBe(result.conflicts.length > 0);
  });
});

describe("checkConflicts: invalid data (current behaviour)", () => {
  it("throws RangeError for an existing event with an invalid timestamp", () => {
    const bad = ev("bad", "10:00", "11:00", ["p1"], { startsAt: "nope" });
    expect(() => checkConflicts(ev("new", "10:00", "11:00"), [bad])).toThrow(RangeError);
  });

  it("throws RangeError for an existing event whose end precedes its start", () => {
    expect(() => checkConflicts(ev("new", "10:00", "11:00"), [ev("bad", "12:00", "10:00")])).toThrow(RangeError);
  });

  it("throws RangeError when the new event has an invalid timestamp", () => {
    const bad = ev("new", "10:00", "11:00", ["p1"], { endsAt: "nope" });
    expect(() => checkConflicts(bad, [ev("old", "10:00", "11:00")])).toThrow(RangeError);
  });

  it("does not look at the new event's times when there is nothing to compare", () => {
    const bad = ev("new", "10:00", "11:00", ["p1"], { startsAt: "nope" });
    expect(checkConflicts(bad, [])).toBe(false);
  });

  it("skips cancelled events before looking at their times", () => {
    const bad = ev("bad", "10:00", "11:00", ["p1"], { startsAt: "nope", status: "Cancelled" });
    expect(checkConflicts(ev("new", "10:00", "11:00"), [bad])).toBe(false);
  });

  it("does not look at a cancelled new event's times", () => {
    const bad = ev("new", "10:00", "11:00", ["p1"], { startsAt: "nope", status: "Cancelled" });
    expect(checkConflicts(bad, [ev("old", "10:00", "11:00")])).toBe(false);
  });

  it("throws TypeError for an invalid participant in an overlapping event", () => {
    const bad = ev("bad", "10:00", "11:00", [], { participants: [person("")] });
    expect(() => checkConflicts(ev("new", "10:00", "11:00"), [bad])).toThrow(TypeError);
  });

  it("does not look at participants of events that don't overlap in time", () => {
    const bad = ev("bad", "13:00", "14:00", [], { participants: [person("")] });
    expect(checkConflicts(ev("new", "10:00", "11:00"), [bad])).toBe(false);
  });

  it("boolean mode stops at the first conflict, so later bad data is never seen", () => {
    const events = [ev("hit", "10:00", "11:00"), ev("bad", "12:00", "10:00")];
    expect(checkConflicts(ev("new", "10:00", "11:00"), events)).toBe(true);
  });

  it("detailed mode visits every event, so the same bad data throws", () => {
    const events = [ev("hit", "10:00", "11:00"), ev("bad", "12:00", "10:00")];
    expect(() => checkConflicts(ev("new", "10:00", "11:00"), events, true)).toThrow(RangeError);
  });
});

describe("checkConflicts: purity", () => {
  it("does not mutate the new event or the existing list", () => {
    const newEvent = ev("new", "10:00", "12:00", ["p1", "p2"]);
    const existing = [ev("a", "11:00", "13:00", ["p2"]), ev("b", "09:00", "10:30", ["p1"])];
    const newCopy = structuredClone(newEvent);
    const existingCopy = structuredClone(existing);

    checkConflicts(newEvent, existing, true);
    checkConflicts(newEvent, existing);

    expect(newEvent).toEqual(newCopy);
    expect(existing).toEqual(existingCopy);
  });

  it("gives the same answer when called twice", () => {
    const newEvent = ev("new", "10:00", "12:00");
    const existing = [ev("a", "11:00", "13:00")];
    expect(checkConflicts(newEvent, existing, true)).toEqual(checkConflicts(newEvent, existing, true));
  });
});