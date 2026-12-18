// SPDX-License-Identifier: MPL-2.0

import { describe, it, expect } from "vitest";
import * as engine from "../src/index.js";

describe("public API", () => {
  it("exports exactly the documented runtime values", () => {
    expect(Object.keys(engine).sort()).toEqual([
      "CALENDAR_STATUSES",
      "CONFLICT_CODES",
      "VALIDATION_ERROR_CODES",
      "checkConflicts",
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
});
