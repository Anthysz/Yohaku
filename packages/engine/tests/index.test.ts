// SPDX-License-Identifier: MPL-2.0

import { describe, it, expect, expectTypeOf } from "vitest";
import * as engine from "../src/index.js";
import type {
  ConflictResult,
  RestResult,
  ValidationError
} from "../src/index.js";

describe("public API", () => {
  it("exports exactly the documented runtime values", () => {
    expect(Object.keys(engine).sort()).toEqual([
      "CALENDAR_STATUSES",
      "CONFLICT_CODES",
      "VALIDATION_ERROR_CODES",
      "checkConflicts",
      "checkRest",
      "getSharedParticipants",
      "getTimeOverlap",
      "hasTimeOverlap",
      "normalizeDateTime",
      "validateParticipant",
      "validateSchedule",
      "validateTimeRange"
    ]);
  });

  it("exports functions that are callable", () => {
    for (const name of [
      "checkConflicts",
      "checkRest",
      "getSharedParticipants",
      "getTimeOverlap",
      "hasTimeOverlap",
      "normalizeDateTime",
      "validateParticipant",
      "validateSchedule",
      "validateTimeRange"
    ] as const) {
      expect(typeof engine[name]).toBe("function");
    }
  });

  it("keeps parseDateTime internal (current decision)", () => {
    expect("parseDateTime" in engine).toBe(false);
  });

  it("exposes the status and code lists", () => {
    expect(engine.CALENDAR_STATUSES).toEqual([
      "Scheduled",
      "Ongoing",
      "Completed",
      "Cancelled"
    ]);
    expect(engine.CONFLICT_CODES).toContain("PARTICIPANT_TIME_CONFLICT");
    expect(engine.VALIDATION_ERROR_CODES).toContain("DUPLICATE_PARTICIPANT");
  });

  it("works end to end through the public entry point only", () => {
    const base = {
      status: "Scheduled" as const,
      participants: [{ personId: "joucho", roleId: "singer" }]
    };
    const recording = {
      ...base,
      id: "recording",
      name: "Recording",
      startsAt: "2026-12-18T10:00:00Z",
      endsAt: "2026-12-18T12:00:00Z"
    };
    const rehearsal = {
      ...base,
      id: "rehearsal",
      name: "Rehearsal",
      startsAt: "2026-12-18T20:30:00+09:00", // 11:30Z
      endsAt: "2026-12-18T22:00:00+09:00" //    13:00Z
    };

    expect(engine.validateSchedule(recording)).toBe(true);
    expect(engine.validateSchedule(rehearsal)).toBe(true);

    const result = engine.checkConflicts(rehearsal, [recording], true);
    expect(result).toMatchObject({
      hasConflict: true,
      conflicts: [
        {
          code: "PARTICIPANT_TIME_CONFLICT",
          eventId: "recording",
          participantIds: ["joucho"],
          overlap: {
            startsAt: "2026-12-18T11:30:00.000Z",
            endsAt: "2026-12-18T12:00:00.000Z"
          }
        }
      ]
    });
  });

  it("checks rest between bookings through the public entry point only", () => {
    const base = {
      status: "Scheduled" as const,
      participants: [{ personId: "joucho", roleId: "singer" }]
    };
    const rehearsal = {
      ...base,
      id: "rehearsal",
      name: "Rehearsal",
      startsAt: "2026-12-18T11:30:00Z",
      endsAt: "2026-12-18T13:00:00Z"
    };
    const interview = {
      ...base,
      id: "interview",
      name: "Interview",
      startsAt: "2026-12-18T22:20:00+09:00", // 13:20Z, 20 minutes later
      endsAt: "2026-12-18T23:00:00+09:00"
    };

    expect(engine.checkRest([rehearsal, interview], 15)).toBe(false);
    expect(engine.checkRest([rehearsal, interview], 30)).toBe(true);
    expect(engine.checkRest([rehearsal, interview], 30, true)).toEqual({
      hasViolation: true,
      violations: [
        {
          code: "INSUFFICIENT_REST",
          personId: "joucho",
          previousEventId: "rehearsal",
          nextEventId: "interview",
          actualRestMinutes: 20,
          minimumRestMinutes: 30
        }
      ]
    });
  });
});

// The calls run for real (with valid data), and `pnpm run typecheck` checks the types,
// so a removed or reordered overload fails the typecheck instead of breaking callers.
describe("public API: return types follow the detailed flag", () => {
  const person: engine.Participant = { personId: "p1", roleId: "r1" };
  const range: engine.TimeRange = {
    startsAt: "2026-12-18T10:00:00Z",
    endsAt: "2026-12-18T11:00:00Z"
  };
  const event: engine.CalendarEvent = {
    ...range,
    id: "e1",
    name: "Event",
    status: "Scheduled",
    participants: [person]
  };

  it("validateSchedule", () => {
    expectTypeOf(engine.validateSchedule(event)).toEqualTypeOf<boolean>();
    expectTypeOf(engine.validateSchedule(event, false)).toEqualTypeOf<boolean>();
    expectTypeOf(engine.validateSchedule(event, true)).toEqualTypeOf<ValidationError[]>();
  });

  it("validateTimeRange and validateParticipant", () => {
    expectTypeOf(engine.validateTimeRange(range)).toEqualTypeOf<boolean>();
    expectTypeOf(engine.validateTimeRange(range, true)).toEqualTypeOf<ValidationError[]>();
    expectTypeOf(engine.validateParticipant(person)).toEqualTypeOf<boolean>();
    expectTypeOf(engine.validateParticipant(person, true)).toEqualTypeOf<ValidationError[]>();
  });

  it("checkConflicts", () => {
    expectTypeOf(engine.checkConflicts(event, [])).toEqualTypeOf<boolean>();
    expectTypeOf(engine.checkConflicts(event, [], true)).toEqualTypeOf<ConflictResult>();
  });

  it("checkRest", () => {
    expectTypeOf(engine.checkRest([], 60)).toEqualTypeOf<boolean>();
    expectTypeOf(engine.checkRest([], 60, true)).toEqualTypeOf<RestResult>();
  });

  it("a plain boolean variable gets the union", () => {
    const flag = Math.random() > 2; // typed as boolean, not a literal
    expectTypeOf(engine.checkRest([], 60, flag)).toEqualTypeOf<boolean | RestResult>();
    expectTypeOf(engine.checkConflicts(event, [], flag)).toEqualTypeOf<boolean | ConflictResult>();
    expectTypeOf(engine.validateSchedule(event, flag)).toEqualTypeOf<boolean | ValidationError[]>();
  });
});