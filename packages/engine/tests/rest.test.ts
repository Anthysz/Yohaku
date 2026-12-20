// SPDX-License-Identifier: MPL-2.0

import { describe, it, expect } from "vitest";
import { checkRest } from "../src/rest.js";
import type { CalendarEvent, CalendarStatus, RestResult } from "../src/types.js";

// ---------- helpers ----------

/** "10:30" -> "2026-12-18T10:30:00Z" (or with another offset). */
const at = (hhmm: string, offset = "Z") => `2026-12-18T${hhmm}:00${offset}`;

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
    participants: people.map((personId) => ({ personId, roleId: "r1" })),
    ...overrides
  };
}

function detailed(result: boolean | RestResult): RestResult {
  if (typeof result === "boolean") {
    throw new Error("Expected a detailed result, got a boolean.");
  }
  return result;
}

/** Compact view of the violations: "person: previous -> next (actual min)". */
const summary = (result: boolean | RestResult) =>
  detailed(result).violations.map(
    (v) => `${v.personId}: ${v.previousEventId} -> ${v.nextEventId} (${v.actualRestMinutes})`
  );

// ---------- argument validation ----------

describe("checkRest: minimumRestMinutes", () => {
  it.each([
    ["negative", -1],
    ["NaN", Number.NaN],
    ["Infinity", Number.POSITIVE_INFINITY],
    ["-Infinity", Number.NEGATIVE_INFINITY]
  ])("throws RangeError for %s", (_label, value) => {
    expect(() => checkRest([], value)).toThrow(RangeError);
  });

  it("throws RangeError for a numeric string (no silent coercion)", () => {
    expect(() => checkRest([], "60" as never)).toThrow(RangeError);
  });

  it("is checked before the events, even for an empty list", () => {
    expect(() => checkRest([], -5, true)).toThrow(RangeError);
  });

  it("accepts zero", () => {
    expect(checkRest([ev("a", "10:00", "11:00")], 0)).toBe(false);
  });

  it("accepts a fractional number of minutes", () => {
    expect(() => checkRest([], 0.5)).not.toThrow();
  });
});

// ---------- no violation ----------

describe("checkRest: when there is no violation", () => {
  it("returns false for an empty list", () => {
    expect(checkRest([], 60)).toBe(false);
  });

  it("returns an empty detailed result for an empty list", () => {
    expect(checkRest([], 60, true)).toEqual({ hasViolation: false, violations: [] });
  });

  it("returns false for a single event", () => {
    expect(checkRest([ev("a", "10:00", "11:00")], 60)).toBe(false);
  });

  it("returns false when the gap is larger than the minimum", () => {
    expect(checkRest([ev("a", "10:00", "11:00"), ev("b", "12:30", "13:30")], 60)).toBe(false);
  });

  it("returns false when the gap equals the minimum exactly", () => {
    expect(checkRest([ev("a", "10:00", "11:00"), ev("b", "12:00", "13:00")], 60)).toBe(false);
  });

  it("does not make different people share rest", () => {
    expect(
      checkRest([ev("a", "10:00", "11:00", ["p1"]), ev("b", "11:00", "12:00", ["p2"])], 60)
    ).toBe(false);
  });

  it("ignores events that have no participants", () => {
    expect(
      checkRest([ev("a", "10:00", "11:00", []), ev("b", "11:00", "12:00", [])], 60)
    ).toBe(false);
  });

  it("allows back-to-back events when the minimum is zero", () => {
    expect(checkRest([ev("a", "10:00", "11:00"), ev("b", "11:00", "12:00")], 0)).toBe(false);
  });

  it("allows overlapping events when the minimum is zero (conflicts are checkConflicts' job)", () => {
    expect(checkRest([ev("a", "10:00", "12:00"), ev("b", "11:00", "13:00")], 0)).toBe(false);
  });
});

// ---------- violations ----------

describe("checkRest: when there is a violation", () => {
  const tooClose = [ev("a", "10:00", "11:00"), ev("b", "11:30", "12:30")];

  it("returns true in boolean mode", () => {
    expect(checkRest(tooClose, 60)).toBe(true);
  });

  it("describes the violation in detailed mode", () => {
    expect(checkRest(tooClose, 60, true)).toEqual({
      hasViolation: true,
      violations: [
        {
          code: "INSUFFICIENT_REST",
          personId: "p1",
          previousEventId: "a",
          nextEventId: "b",
          actualRestMinutes: 30,
          minimumRestMinutes: 60
        }
      ]
    });
  });

  it("is a violation one millisecond short, and fine at the exact minimum", () => {
    const a = {
      startsAt: "2026-12-18T10:00:00.000Z",
      endsAt: "2026-12-18T11:00:00.000Z"
    };
    const exact = ev("b", "00:00", "00:00", ["p1"], {
      startsAt: "2026-12-18T12:00:00.000Z",
      endsAt: "2026-12-18T13:00:00.000Z"
    });
    const oneMsShort = ev("b", "00:00", "00:00", ["p1"], {
      startsAt: "2026-12-18T11:59:59.999Z",
      endsAt: "2026-12-18T13:00:00.000Z"
    });
    const first = ev("a", "00:00", "00:00", ["p1"], a);

    expect(checkRest([first, exact], 60)).toBe(false);
    expect(checkRest([first, oneMsShort], 60)).toBe(true);
    expect(detailed(checkRest([first, oneMsShort], 60, true)).violations[0]!.actualRestMinutes)
      .toBeCloseTo(59.99998, 4);
  });

  it("reports zero rest for back-to-back events", () => {
    expect(summary(checkRest([ev("a", "10:00", "11:00"), ev("b", "11:00", "12:00")], 15, true)))
      .toEqual(["p1: a -> b (0)"]);
  });

  it("supports a fractional minimum", () => {
    const first = ev("a", "10:00", "11:00");
    const second = ev("b", "00:00", "00:00", ["p1"], {
      startsAt: "2026-12-18T11:00:20Z",
      endsAt: "2026-12-18T12:00:00Z"
    });
    const result = detailed(checkRest([first, second], 0.5, true));
    expect(result.violations).toHaveLength(1);
    expect(result.violations[0]!.actualRestMinutes).toBeCloseTo(20 / 60, 10);
    expect(result.violations[0]!.minimumRestMinutes).toBe(0.5);
  });

  it("reports every tight pair in a chain, in time order", () => {
    const chain = [
      ev("a", "08:00", "09:00"),
      ev("b", "09:30", "10:30"),
      ev("c", "11:00", "12:00")
    ];
    expect(summary(checkRest(chain, 60, true))).toEqual([
      "p1: a -> b (30)",
      "p1: b -> c (30)"
    ]);
  });

  it("reports only the pair that is too close", () => {
    const events = [
      ev("a", "08:00", "09:00"),
      ev("b", "09:30", "10:00"),
      ev("c", "14:00", "15:00")
    ];
    expect(summary(checkRest(events, 60, true))).toEqual(["p1: a -> b (30)"]);
  });

  it("reports each affected person, in participant order", () => {
    const events = [
      ev("a", "10:00", "11:00", ["p2", "p1"]),
      ev("b", "11:15", "12:00", ["p1", "p2"])
    ];
    expect(summary(checkRest(events, 60, true))).toEqual([
      "p1: a -> b (15)",
      "p2: a -> b (15)"
    ]);
  });

  it("only reports the person who is short of rest", () => {
    const events = [
      ev("a", "10:00", "11:00", ["p1", "p2"]),
      ev("b", "11:15", "12:00", ["p1"]),
      ev("c", "13:00", "14:00", ["p2"])
    ];
    expect(summary(checkRest(events, 60, true))).toEqual(["p1: a -> b (15)"]);
  });

  it("trims person IDs when matching and reporting", () => {
    const events = [
      ev("a", "10:00", "11:00", [" p1 "]),
      ev("b", "11:15", "12:00", ["p1"])
    ];
    expect(summary(checkRest(events, 60, true))).toEqual(["p1: a -> b (15)"]);
  });

  it("counts the same person once when an event lists them in two roles", () => {
    const events = [
      ev("a", "10:00", "11:00", [], {
        participants: [
          { personId: "p1", roleId: "singer" },
          { personId: "p1", roleId: "mc" }
        ]
      }),
      ev("b", "11:15", "12:00")
    ];
    expect(summary(checkRest(events, 60, true))).toEqual(["p1: a -> b (15)"]);
  });

  it("does not report an event against itself when a person has two roles in it", () => {
    const solo = ev("a", "10:00", "11:00", [], {
      participants: [
        { personId: "p1", roleId: "singer" },
        { personId: "p1", roleId: "mc" }
      ]
    });
    expect(checkRest([solo], 60, true)).toEqual({ hasViolation: false, violations: [] });
  });

  it("ignores the role: the same person in different roles still needs rest", () => {
    const events = [
      ev("a", "10:00", "11:00", [], { participants: [{ personId: "p1", roleId: "singer" }] }),
      ev("b", "11:15", "12:00", [], { participants: [{ personId: "p1", roleId: "mc" }] })
    ];
    expect(checkRest(events, 60)).toBe(true);
  });
});

describe("checkRest: overlapping events (current behaviour)", () => {
  it("reports overlaps as zero rest when the minimum is above zero", () => {
    expect(summary(checkRest([ev("a", "10:00", "12:00"), ev("b", "11:00", "13:00")], 30, true)))
      .toEqual(["p1: a -> b (0)"]);
  });

  it("never reports negative rest", () => {
    const result = detailed(checkRest([ev("a", "10:00", "14:00"), ev("b", "11:00", "12:00")], 30, true));
    for (const v of result.violations) expect(v.actualRestMinutes).toBeGreaterThanOrEqual(0);
  });
});

describe("checkRest: which earlier event counts as the previous one", () => {
  it("measures rest from the earlier event that ends last, not the one that started last", () => {
    // b sits inside a. c is 30 minutes after a ends, but 8.5 hours after b ends.
    const events = [
      ev("a", "10:00", "20:00"),
      ev("b", "11:00", "12:00"),
      ev("c", "20:30", "21:30")
    ];
    const result = detailed(checkRest(events, 60, true));
    const forC = result.violations.filter((v) => v.nextEventId === "c");
    expect(forC).toEqual([
      expect.objectContaining({ previousEventId: "a", actualRestMinutes: 30 })
    ]);
  });

  it("keeps the first event when two earlier events end at the same time (current behaviour)", () => {
    const events = [
      ev("a", "10:00", "12:00"),
      ev("b", "11:00", "12:00"),
      ev("c", "12:30", "13:00")
    ];
    const forC = detailed(checkRest(events, 60, true)).violations.filter(
      (v) => v.nextEventId === "c"
    );
    expect(forC[0]!.previousEventId).toBe("a");
  });

  it("switches to a later-ending event once one appears", () => {
    const events = [
      ev("a", "10:00", "11:00"),
      ev("b", "13:00", "14:00"),
      ev("c", "14:30", "15:00")
    ];
    const forC = detailed(checkRest(events, 60, true)).violations.filter(
      (v) => v.nextEventId === "c"
    );
    expect(forC[0]).toMatchObject({ previousEventId: "b", actualRestMinutes: 30 });
  });
});

// ---------- time zones ----------

describe("checkRest: time zones", () => {
  it("measures the gap between instants, not clock readings", () => {
    // a: 18:00-19:00 JST = 09:00Z-10:00Z.  b: 17:30-18:30 WIB = 10:30Z-11:30Z.
    const a = ev("a", "00:00", "00:00", ["p1"], {
      startsAt: at("18:00", "+09:00"),
      endsAt: at("19:00", "+09:00")
    });
    const b = ev("b", "00:00", "00:00", ["p1"], {
      startsAt: at("17:30", "+07:00"),
      endsAt: at("18:30", "+07:00")
    });
    expect(summary(checkRest([a, b], 60, true))).toEqual(["p1: a -> b (30)"]);
  });

  it("orders events by instant even when the clock readings say otherwise", () => {
    // b reads 07:00 but is later in time (07:00 -05:00 = 12:00Z) than a (10:00Z).
    const a = ev("a", "10:00", "11:00");
    const b = ev("b", "00:00", "00:00", ["p1"], {
      startsAt: at("07:00", "-05:00"),
      endsAt: at("08:00", "-05:00")
    });
    expect(checkRest([a, b], 30)).toBe(false); // gap is 60 minutes
    expect(summary(checkRest([a, b], 90, true))).toEqual(["p1: a -> b (60)"]);
  });
});

// ---------- cancelled events and statuses ----------

describe("checkRest: statuses", () => {
  it("ignores cancelled events when measuring rest", () => {
    // a -> c is 60 minutes. If the cancelled b counted, b -> c would be only 10.
    const events = [
      ev("a", "10:00", "11:00"),
      ev("b", "11:10", "11:50", ["p1"], { status: "Cancelled" }),
      ev("c", "12:00", "13:00")
    ];
    expect(checkRest(events, 30)).toBe(false);
  });

  it("measures across a cancelled event to the real neighbours", () => {
    const events = [
      ev("a", "10:00", "11:00"),
      ev("b", "13:00", "14:00", ["p1"], { status: "Cancelled" }),
      ev("c", "11:20", "12:00")
    ];
    expect(summary(checkRest(events, 30, true))).toEqual(["p1: a -> c (20)"]);
  });

  it("returns no violation when every event is cancelled", () => {
    const events = [
      ev("a", "10:00", "11:00", ["p1"], { status: "Cancelled" }),
      ev("b", "11:00", "12:00", ["p1"], { status: "Cancelled" })
    ];
    expect(checkRest(events, 60)).toBe(false);
  });

  it("does not validate cancelled events", () => {
    const broken = ev("x", "10:00", "11:00", ["p1"], {
      status: "Cancelled",
      startsAt: "nope",
      participants: [{ personId: "", roleId: "" }]
    });
    expect(() => checkRest([broken, ev("a", "12:00", "13:00")], 60)).not.toThrow();
  });

  it.each(["Scheduled", "Ongoing", "Completed"] as CalendarStatus[])(
    "counts %s events (current behaviour)",
    (status) => {
      const events = [
        ev("a", "10:00", "11:00", ["p1"], { status }),
        ev("b", "11:15", "12:00", ["p1"], { status })
      ];
      expect(checkRest(events, 60)).toBe(true);
    }
  );
});

// ---------- invalid data ----------

describe("checkRest: invalid data", () => {
  const good = ev("good", "10:00", "11:00");

  it("throws RangeError for an invalid timestamp", () => {
    expect(() => checkRest([good, ev("bad", "10:00", "11:00", ["p1"], { startsAt: "nope" })], 60))
      .toThrow(RangeError);
  });

  it("throws RangeError when an event ends before it starts", () => {
    expect(() => checkRest([good, ev("bad", "12:00", "10:00")], 60)).toThrow(RangeError);
  });

  it("throws RangeError for a zero-length event", () => {
    expect(() => checkRest([good, ev("bad", "12:00", "12:00")], 60)).toThrow(RangeError);
  });

  it("throws TypeError for an invalid participant", () => {
    const bad = ev("bad", "12:00", "13:00", [], { participants: [{ personId: "", roleId: "r1" }] });
    expect(() => checkRest([good, bad], 60)).toThrow(TypeError);
  });

  it("validates every event before reporting, so the result never depends on the mode", () => {
    // a and b already violate, but the invalid third event must still throw
    // in boolean mode as well as in detailed mode.
    const events = [
      ev("a", "10:00", "11:00"),
      ev("b", "11:10", "12:00"),
      ev("bad", "12:00", "10:00")
    ];
    expect(() => checkRest(events, 60)).toThrow(RangeError);
    expect(() => checkRest(events, 60, true)).toThrow(RangeError);
  });
});

// ---------- ordering and purity ----------

describe("checkRest: input order", () => {
  const chain = [
    ev("a", "08:00", "09:00"),
    ev("b", "09:30", "10:30"),
    ev("c", "11:00", "12:00"),
    ev("d", "15:00", "16:00")
  ];
  const expected = ["p1: a -> b (30)", "p1: b -> c (30)"];

  it("gives the same violations for any input order", () => {
    const orders = [
      chain,
      [...chain].reverse(),
      [chain[2]!, chain[0]!, chain[3]!, chain[1]!],
      [chain[1]!, chain[3]!, chain[2]!, chain[0]!]
    ];
    for (const events of orders) {
      expect(summary(checkRest(events, 60, true))).toEqual(expected);
    }
  });

  it("lists violations in time order, not input order", () => {
    const reversed = [...chain].reverse();
    expect(summary(checkRest(reversed, 60, true))).toEqual(expected);
  });

  it("names the previous event by input order when two events start together (current behaviour)", () => {
    const x = ev("x", "10:00", "11:00");
    const y = ev("y", "10:00", "11:00");
    expect(summary(checkRest([x, y], 30, true))).toEqual(["p1: x -> y (0)"]);
    expect(summary(checkRest([y, x], 30, true))).toEqual(["p1: y -> x (0)"]);
  });
});

describe("checkRest: purity", () => {
  it("does not mutate or reorder the input", () => {
    const events = [ev("c", "11:00", "12:00"), ev("a", "08:00", "09:00"), ev("b", "09:30", "10:30")];
    const copy = structuredClone(events);
    checkRest(events, 60, true);
    checkRest(events, 60);
    expect(events).toEqual(copy);
  });

  it("gives the same answer when called twice", () => {
    const events = [ev("a", "08:00", "09:00"), ev("b", "09:30", "10:30")];
    expect(checkRest(events, 60, true)).toEqual(checkRest(events, 60, true));
  });

  it("returns a fresh result object each call", () => {
    const events = [ev("a", "08:00", "09:00"), ev("b", "09:30", "10:30")];
    const first = detailed(checkRest(events, 60, true));
    const second = detailed(checkRest(events, 60, true));
    expect(first).not.toBe(second);
    first.violations.length = 0;
    expect(detailed(checkRest(events, 60, true)).violations).toHaveLength(1);
  });
});

describe("checkRest: boolean and detailed modes agree", () => {
  const cases: [string, CalendarEvent[], number][] = [
    ["no events", [], 60],
    ["clean", [ev("a", "08:00", "09:00"), ev("b", "12:00", "13:00")], 60],
    ["one violation", [ev("a", "08:00", "09:00"), ev("b", "09:10", "10:00")], 60],
    ["many violations", [ev("a", "08:00", "09:00"), ev("b", "09:10", "10:00"), ev("c", "10:10", "11:00")], 60],
    ["minimum zero", [ev("a", "08:00", "09:00"), ev("b", "09:00", "10:00")], 0]
  ];

  it.each(cases)("%s", (_label, events, minimum) => {
    const boolean = checkRest(events, minimum);
    const result = detailed(checkRest(events, minimum, true));
    expect(boolean).toBe(result.hasViolation);
    expect(result.hasViolation).toBe(result.violations.length > 0);
  });
});

// ---------- randomized comparison with a slow, simple version ----------

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BASE = Date.UTC(2026, 11, 18, 0, 0);
const MINUTE = 60_000;
const OFFSETS = [0, 540, 420, 480, 330, 345, -300, -720, 840];
const STATUSES: CalendarStatus[] = ["Scheduled", "Ongoing", "Completed", "Cancelled"];
const PEOPLE = ["p1", "p2", "p3"];
const MINIMUMS = [0, 15, 30, 60, 90];
const pad = (n: number, w = 2) => String(n).padStart(w, "0");

function render(minute: number, offsetMin: number): string {
  const local = new Date(BASE + (minute + offsetMin) * MINUTE);
  const sign = offsetMin < 0 ? "-" : "+";
  const abs = Math.abs(offsetMin);
  return (
    `${pad(local.getUTCFullYear(), 4)}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}` +
    `T${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}:00` +
    `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
  );
}

interface Raw {
  event: CalendarEvent;
  start: number;
  end: number;
  index: number;
}

function randomEvent(next: () => number, index: number): Raw {
  const start = Math.floor(next() * 900) - 100;
  const end = start + 1 + Math.floor(next() * 120);
  const startOffset = OFFSETS[Math.floor(next() * OFFSETS.length)]!;
  const endOffset = OFFSETS[Math.floor(next() * OFFSETS.length)]!;
  const count = Math.floor(next() * 3);
  const people = new Set<string>();
  while (people.size < count) people.add(PEOPLE[Math.floor(next() * PEOPLE.length)]!);
  return {
    index,
    start,
    end,
    event: {
      id: `e${index}`,
      name: `Event ${index}`,
      status: STATUSES[Math.floor(next() * STATUSES.length)]!,
      startsAt: render(start, startOffset),
      endsAt: render(end, endOffset),
      participants: [...people].map((personId) => ({ personId, roleId: "r1" }))
    }
  };
}

/** For each person: look at every earlier event (in start order, ties by input order)
 *  and take the one that ends last (the first one wins a tie). */
function slowCheckRest(all: Raw[], minimum: number): string[] {
  const live = all
    .filter((r) => r.event.status !== "Cancelled")
    .sort((a, b) => a.start - b.start || a.index - b.index);
  const found: string[] = [];
  live.forEach((current, i) => {
    const people = [...new Set(current.event.participants.map((p) => p.personId))];
    for (const person of people) {
      let previous: Raw | undefined;
      for (let j = 0; j < i; j++) {
        const candidate = live[j]!;
        if (!candidate.event.participants.some((p) => p.personId === person)) continue;
        if (previous === undefined || candidate.end > previous.end) previous = candidate;
      }
      if (previous === undefined) continue;
      const gap = Math.max(0, current.start - previous.end);
      if (gap < minimum) {
        found.push(`${person}|${previous.event.id}|${current.event.id}|${gap}`);
      }
    }
  });
  return found.sort();
}

describe("checkRest vs. a slow, simple version", () => {
  for (let seed = 1; seed <= 40; seed++) {
    it(`seed ${seed}`, () => {
      const next = rng(seed);
      const all = Array.from({ length: 20 }, (_, i) => randomEvent(next, i));
      const minimum = MINIMUMS[seed % MINIMUMS.length]!;
      const events = all.map((r) => r.event);

      const expected = slowCheckRest(all, minimum);
      const result = detailed(checkRest(events, minimum, true));
      const actual = result.violations
        .map((v) => `${v.personId}|${v.previousEventId}|${v.nextEventId}|${v.actualRestMinutes}`)
        .sort();

      expect(actual, `seed ${seed}, minimum ${minimum}`).toEqual(expected);
      expect(checkRest(events, minimum), `boolean mode, seed ${seed}`).toBe(expected.length > 0);
      expect(result.hasViolation).toBe(expected.length > 0);
    });
  }
});