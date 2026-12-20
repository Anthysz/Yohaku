// SPDX-License-Identifier: MPL-2.0

import { parseDateTime } from "./datetime.js";
import { CalendarEvent, RestResult } from "./types.js";
import { validateParticipant, validateTimeRange } from "./validation.js";

interface TimedEvent {
  event: CalendarEvent;
  start: number;
  end: number;
}

export function checkRest(
  events: CalendarEvent[],
  minimumRestMinutes: number,
  detailed: true
): RestResult;

export function checkRest(
  events: CalendarEvent[],
  minimumRestMinutes: number,
  detailed?: false
): boolean;

export function checkRest(
  events: CalendarEvent[],
  minimumRestMinutes: number,
  detailed: boolean
): boolean | RestResult;

export function checkRest(
  events: CalendarEvent[],
  minimumRestMinutes: number,
  detailed = false
): boolean | RestResult {
  if (!Number.isFinite(minimumRestMinutes) ||
      minimumRestMinutes < 0) {
    throw new RangeError(
      "minimumRestMinutes must be a finite, non-negative number."
    );
  }
  const errors: RestResult = {
    hasViolation: false,
    violations: []
  };
  const prepared: TimedEvent[] = [];
  const minimumRestMs = minimumRestMinutes * 60_000;
  const latestByPerson = new Map<string, TimedEvent>();
  
  for (const ev of events) {
    if (ev.status === "Cancelled") continue;
    if (!validateTimeRange(ev)) throw new RangeError("Invalid event time range");
    const start = parseDateTime(ev.startsAt);
    const end   = parseDateTime(ev.endsAt);
    if (start === null || end === null) throw new RangeError("Invalid event timestamp");
    for (const evp of ev.participants)
      if (!validateParticipant(evp)) throw new TypeError("Invalid participant.");
    prepared.push({event: ev, start, end})
  }
  prepared.sort((a, b) => a.start - b.start);
  for (const current of prepared) {
    const personIds = new Set(current.event.participants.map(p => p.personId.trim()));
    for (const personId of personIds) {
      const previous = latestByPerson.get(personId);
      if (previous !== undefined) {
        // This person has a previous booking.
        const gapMs = Math.max(0, current.start - previous.end);
        if (gapMs < minimumRestMs) {
          if (!detailed) return true;
          errors.hasViolation = true;
          errors.violations.push({
            code: "INSUFFICIENT_REST",
            personId: personId,
            previousEventId: previous.event.id,
            nextEventId: current.event.id,
            actualRestMinutes: gapMs / 60_000,
            minimumRestMinutes: minimumRestMinutes
          })
        }
      }
  
      // Remember whichever booking ends later.
      if (
        previous === undefined ||
        current.end > previous.end
      ) {
        latestByPerson.set(personId, current);
      }
    }
  }
  return detailed ? errors : errors.hasViolation;
}