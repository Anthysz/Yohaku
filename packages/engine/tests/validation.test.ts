// SPDX-License-Identifier: MPL-2.0

import { describe, expect, it } from "vitest";
import {
  validateParticipant,
  validateSchedule,
  validateTimeRange
} from "../src/validation.js";
import { CALENDAR_STATUSES } from "../src/types.js";
import type {
  CalendarEvent,
  Participant,
  TimeRange,
  ValidationError
} from "../src/types.js";

// ---------- helpers ----------

const START = "2026-12-18T18:30:00.000+09:00"; // = 09:30Z
const END = "2026-12-18T20:00:00.000+09:00"; //   = 11:00Z

function range(overrides: Partial<TimeRange> = {}): TimeRange {
  return { startsAt: START, endsAt: END, ...overrides };
}

function participant(personId = "p1", roleId = "r1"): Participant {
  return { personId, roleId };
}

function event(overrides: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    id: "evt-1",
    name: "Recording session",
    status: "Scheduled",
    startsAt: START,
    endsAt: END,
    participants: [participant()],
    ...overrides
  };
}

/** Narrow a detailed result to its array, or fail the test loudly. */
function errorsOf(result: boolean | ValidationError[]): ValidationError[] {
  if (!Array.isArray(result)) {
    throw new Error("Expected a detailed result (array), got a boolean.");
  }
  return result;
}

const codesOf = (result: boolean | ValidationError[]) =>
  errorsOf(result).map((e) => e.code);

// ---------- validateTimeRange ----------

describe("validateTimeRange", () => {
  describe("boolean mode", () => {
    it("accepts a valid range", () => {
      expect(validateTimeRange(range())).toBe(true);
    });

    it("rejects end before start", () => {
      expect(
        validateTimeRange(range({ startsAt: END, endsAt: START }))
      ).toBe(false);
    });

    it("rejects a zero-length range", () => {
      expect(validateTimeRange(range({ endsAt: START }))).toBe(false);
    });

    it("rejects an invalid start", () => {
      expect(validateTimeRange(range({ startsAt: "nope" }))).toBe(false);
    });

    it("rejects an invalid end", () => {
      expect(validateTimeRange(range({ endsAt: "nope" }))).toBe(false);
    });
  });

  describe("detailed mode", () => {
    it("returns an empty array for a valid range", () => {
      expect(validateTimeRange(range(), true)).toEqual([]);
    });

    it("reports an invalid start with its path", () => {
      const errors = errorsOf(
        validateTimeRange(range({ startsAt: "nope" }), true)
      );
      expect(errors).toHaveLength(1);
      expect(errors[0]).toMatchObject({
        code: "INVALID_START_TIME",
        path: ["startsAt"]
      });
    });

    it("reports an invalid end with its path", () => {
      const errors = errorsOf(
        validateTimeRange(range({ endsAt: "nope" }), true)
      );
      expect(errors).toHaveLength(1);
      expect(errors[0]).toMatchObject({
        code: "INVALID_END_TIME",
        path: ["endsAt"]
      });
    });

    it("reports both when both are invalid, without an ordering error", () => {
      const result = validateTimeRange(
        range({ startsAt: "x", endsAt: "y" }),
        true
      );
      expect(codesOf(result)).toEqual([
        "INVALID_START_TIME",
        "INVALID_END_TIME"
      ]);
    });

    it("reports end-before-start with a relatedPath pointing at the start", () => {
      const errors = errorsOf(
        validateTimeRange(range({ startsAt: END, endsAt: START }), true)
      );
      expect(errors).toEqual([
        expect.objectContaining({
          code: "INVALID_TIME_RANGE",
          path: ["endsAt"],
          relatedPath: ["startsAt"]
        })
      ]);
    });

    it("treats start === end as an invalid range", () => {
      expect(
        codesOf(validateTimeRange(range({ endsAt: START }), true))
      ).toEqual(["INVALID_TIME_RANGE"]);
    });
  });

  describe("timestamp strictness", () => {
    it.each([
      ["a space instead of T", "2026-12-18 18:30:00+09:00"],
      ["a missing offset", "2026-12-18T18:30:00"],
      ["an impossible date (Feb 31)", "2026-02-31T10:00:00Z"],
      ["a non-leap-year Feb 29", "2027-02-29T10:00:00Z"],
      ["hour 24", "2026-12-18T24:00:00Z"],
      ["a month of 13", "2026-13-01T10:00:00Z"],
      ["free text", "tomorrow at 6"],
      ["an empty string", ""]
    ])("rejects %s as a start time", (_label, value) => {
      expect(
        codesOf(validateTimeRange(range({ startsAt: value }), true))
      ).toContain("INVALID_START_TIME");
    });

    it("accepts a real leap day", () => {
      expect(
        validateTimeRange(
          {
            startsAt: "2028-02-29T10:00:00Z",
            endsAt: "2028-02-29T11:00:00Z"
          },
          true
        )
      ).toEqual([]);
    });

    it.each([
      ["with milliseconds", "2026-12-18T10:00:00.123Z"],
      ["without milliseconds", "2026-12-18T10:00:00Z"],
      ["with a positive offset", "2026-12-18T10:00:00+09:00"],
      ["with a negative offset", "2026-12-18T10:00:00-05:00"]
    ])("accepts a start time %s", (_label, value) => {
      expect(
        validateTimeRange({ startsAt: value, endsAt: "2027-01-01T00:00:00Z" })
      ).toBe(true);
    });
  });

  describe("offsets", () => {
    it("compares instants, not strings", () => {
      // 18:30+09:00 is 09:30Z, so 10:00Z is AFTER it.
      // A naive string comparison would get this wrong.
      expect(
        validateTimeRange({
          startsAt: "2026-12-18T18:30:00+09:00",
          endsAt: "2026-12-18T10:00:00Z"
        })
      ).toBe(true);
    });

    it("rejects the same instant written with different offsets", () => {
      expect(
        validateTimeRange({
          startsAt: "2026-12-18T18:30:00+09:00",
          endsAt: "2026-12-18T09:30:00Z"
        })
      ).toBe(false);
    });
  });
});

describe("validateTimeRange with mixed zones", () => {
  it("accepts a range whose end reads earlier on the clock but is later in time", () => {
    // 18:00 JST = 09:00Z, 17:30 WIB = 10:30Z
    expect(
      validateTimeRange({
        startsAt: "2026-12-18T18:00:00+09:00",
        endsAt: "2026-12-18T17:30:00+07:00"
      })
    ).toBe(true);
  });

  it("rejects a range whose end reads later on the clock but is earlier in time", () => {
    // 18:00 WIB = 11:00Z, 18:30 JST = 09:30Z
    expect(
      validateTimeRange({
        startsAt: "2026-12-18T18:00:00+07:00",
        endsAt: "2026-12-18T18:30:00+09:00"
      })
    ).toBe(false);
  });
});

// ---------- validateParticipant ----------

describe("validateParticipant", () => {
  it("accepts a valid participant", () => {
    expect(validateParticipant(participant())).toBe(true);
    expect(validateParticipant(participant(), true)).toEqual([]);
  });

  it("rejects an empty person ID", () => {
    expect(validateParticipant(participant("", "r1"))).toBe(false);
  });

  it("rejects an empty role ID", () => {
    expect(validateParticipant(participant("p1", ""))).toBe(false);
  });

  it("treats whitespace-only IDs as empty", () => {
    expect(validateParticipant(participant("   ", "r1"))).toBe(false);
    expect(validateParticipant(participant("p1", "\t\n"))).toBe(false);
  });

  it("reports an empty person ID with its path", () => {
    expect(
      errorsOf(validateParticipant(participant("", "r1"), true))
    ).toEqual([
      expect.objectContaining({ code: "EMPTY_PERSON_ID", path: ["personId"] })
    ]);
  });

  it("reports an empty role ID with its path", () => {
    expect(
      errorsOf(validateParticipant(participant("p1", ""), true))
    ).toEqual([
      expect.objectContaining({ code: "EMPTY_ROLE_ID", path: ["roleId"] })
    ]);
  });

  it("reports both problems when both IDs are empty", () => {
    expect(codesOf(validateParticipant(participant("", ""), true))).toEqual([
      "EMPTY_PERSON_ID",
      "EMPTY_ROLE_ID"
    ]);
  });
});

// ---------- validateSchedule ----------

describe("validateSchedule", () => {
  describe("valid events", () => {
    it("accepts a fully valid event", () => {
      expect(validateSchedule(event())).toBe(true);
      expect(validateSchedule(event(), true)).toEqual([]);
    });

    it.each([...CALENDAR_STATUSES])("accepts status %s", (status) => {
      expect(validateSchedule(event({ status }))).toBe(true);
    });

    it("accepts an event with no location", () => {
      expect(validateSchedule(event({ location: undefined }))).toBe(true);
    });

    it("accepts an event with a real location", () => {
      expect(validateSchedule(event({ location: "Studio A" }))).toBe(true);
    });

    it("accepts an event with no participants (current behaviour)", () => {
      expect(validateSchedule(event({ participants: [] }))).toBe(true);
    });

    it("accepts the same person in two different roles", () => {
      expect(
        validateSchedule(
          event({
            participants: [participant("p1", "singer"), participant("p1", "mc")]
          })
        )
      ).toBe(true);
    });

    it("accepts different people in the same role", () => {
      expect(
        validateSchedule(
          event({
            participants: [participant("p1", "singer"), participant("p2", "singer")]
          })
        )
      ).toBe(true);
    });
  });

  describe("event fields", () => {
    it("rejects an empty or whitespace-only ID", () => {
      expect(validateSchedule(event({ id: "" }))).toBe(false);
      expect(validateSchedule(event({ id: "  " }))).toBe(false);
      expect(codesOf(validateSchedule(event({ id: " " }), true))).toEqual([
        "EMPTY_EVENT_ID"
      ]);
    });

    it("rejects an empty or whitespace-only name", () => {
      expect(validateSchedule(event({ name: "" }))).toBe(false);
      expect(codesOf(validateSchedule(event({ name: "  " }), true))).toEqual([
        "EMPTY_EVENT_NAME"
      ]);
    });

    it("rejects an unknown status and includes it in the context", () => {
      const bad = event({ status: "Postponed" as never });
      expect(validateSchedule(bad)).toBe(false);
      expect(errorsOf(validateSchedule(bad, true))).toEqual([
        expect.objectContaining({
          code: "INVALID_STATUS",
          path: ["status"],
          context: { status: "Postponed" }
        })
      ]);
    });

    it("rejects a status with the wrong casing", () => {
      expect(validateSchedule(event({ status: "scheduled" as never }))).toBe(
        false
      );
    });

    it("rejects a blank location when one is provided", () => {
      expect(validateSchedule(event({ location: "   " }))).toBe(false);
      expect(
        codesOf(validateSchedule(event({ location: "" }), true))
      ).toEqual(["EMPTY_LOCATION"]);
    });

    it("does not care about the description", () => {
      expect(validateSchedule(event({ description: "" }))).toBe(true);
    });
  });

  describe("time range", () => {
    it("surfaces time errors from the event itself", () => {
      const bad = event({ startsAt: END, endsAt: START });
      expect(validateSchedule(bad)).toBe(false);
      expect(codesOf(validateSchedule(bad, true))).toEqual([
        "INVALID_TIME_RANGE"
      ]);
    });

    it("surfaces invalid timestamps", () => {
      expect(
        codesOf(validateSchedule(event({ startsAt: "nope" }), true))
      ).toEqual(["INVALID_START_TIME"]);
    });
  });

  describe("participants", () => {
    it("prefixes participant error paths with their array index", () => {
      const errors = errorsOf(
        validateSchedule(
          event({ participants: [participant(), participant("", "r1")] }),
          true
        )
      );
      expect(errors).toEqual([
        expect.objectContaining({
          code: "EMPTY_PERSON_ID",
          path: ["participants", 1, "personId"]
        })
      ]);
    });

    it("attaches personId and roleId as context on participant errors", () => {
      const errors = errorsOf(
        validateSchedule(
          event({ participants: [participant(" ", " r1 ")] }),
          true
        )
      );
      expect(errors[0]?.context).toEqual({ personId: "", roleId: "r1" });
    });

    it("rejects an exact duplicate and points at the first occurrence", () => {
      const dup = event({
        participants: [
          participant("p1", "singer"),
          participant("p2", "singer"),
          participant("p1", "singer")
        ]
      });
      expect(validateSchedule(dup)).toBe(false);
      expect(errorsOf(validateSchedule(dup, true))).toEqual([
        expect.objectContaining({
          code: "DUPLICATE_PARTICIPANT",
          path: ["participants", 2],
          relatedPath: ["participants", 0],
          context: { personId: "p1", roleId: "singer" }
        })
      ]);
    });

    it("detects duplicates after trimming", () => {
      expect(
        codesOf(
          validateSchedule(
            event({
              participants: [participant("p1", "r1"), participant(" p1 ", " r1")]
            }),
            true
          )
        )
      ).toEqual(["DUPLICATE_PARTICIPANT"]);
    });

    it("reports every repeat against the first occurrence", () => {
      const errors = errorsOf(
        validateSchedule(
          event({
            participants: [
              participant("p1", "r1"),
              participant("p1", "r1"),
              participant("p1", "r1")
            ]
          }),
          true
        )
      );
      expect(errors.map((e) => e.relatedPath)).toEqual([
        ["participants", 0],
        ["participants", 0]
      ]);
    });

    it("does not also report an invalid participant as a duplicate", () => {
      const errors = errorsOf(
        validateSchedule(
          event({ participants: [participant("", "r1"), participant("", "r1")] }),
          true
        )
      );
      expect(errors.map((e) => e.code)).toEqual([
        "EMPTY_PERSON_ID",
        "EMPTY_PERSON_ID"
      ]);
    });

    it("treats person IDs as case-sensitive (current behaviour)", () => {
      expect(
        validateSchedule(
          event({
            participants: [participant("P1", "r1"), participant("p1", "r1")]
          })
        )
      ).toBe(true);
    });
  });

  describe("detailed mode", () => {
    it("collects every problem in one pass", () => {
      const bad = event({
        id: "",
        name: "",
        status: "Postponed" as never,
        location: " ",
        startsAt: "nope",
        participants: [participant("", "")]
      });
      expect(codesOf(validateSchedule(bad, true))).toEqual([
        "EMPTY_EVENT_ID",
        "EMPTY_EVENT_NAME",
        "INVALID_STATUS",
        "EMPTY_LOCATION",
        "INVALID_START_TIME",
        "EMPTY_PERSON_ID",
        "EMPTY_ROLE_ID"
      ]);
    });
  });

  describe("boolean and detailed modes agree", () => {
    const cases: [string, CalendarEvent][] = [
      ["valid", event()],
      ["empty id", event({ id: "" })],
      ["empty name", event({ name: " " })],
      ["bad status", event({ status: "x" as never })],
      ["blank location", event({ location: "" })],
      ["bad times", event({ startsAt: END, endsAt: START })],
      ["bad participant", event({ participants: [participant("", "r")] })],
      [
        "duplicate participant",
        event({ participants: [participant(), participant()] })
      ],
      ["many problems", event({ id: "", name: "", startsAt: "x" })]
    ];

    it.each(cases)("%s", (_label, e) => {
      const isValid = validateSchedule(e);
      const errors = errorsOf(validateSchedule(e, true));
      expect(isValid).toBe(errors.length === 0);
    });
  });
});