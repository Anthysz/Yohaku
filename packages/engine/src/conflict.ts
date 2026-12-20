// SPDX-License-Identifier: MPL-2.0

import { parseDateTime } from "./datetime.js";
import type { TimeRange, Participant, CalendarEvent, ConflictResult } from "./types.js";
import { validateParticipant } from "./validation.js"

export function getTimeOverlap(
  a: TimeRange,
  b: TimeRange
): TimeRange | null {
  const aStart = parseDateTime(a.startsAt);
  const aEnd = parseDateTime(a.endsAt);
  const bStart = parseDateTime(b.startsAt);
  const bEnd = parseDateTime(b.endsAt);

  if (
    aStart === null || aEnd === null ||
    bStart === null || bEnd === null
  ) throw new RangeError("Invalid timestamp.");

  if (aStart >= aEnd || bStart >= bEnd)
    throw new RangeError("Invalid time range.");

  const start = Math.max(aStart, bStart);
  const end = Math.min(aEnd, bEnd);

  if (start >= end) return null;

  return {
    startsAt: new Date(start).toISOString(),
    endsAt: new Date(end).toISOString()
  };
}

export function hasTimeOverlap(
  a: TimeRange,
  b: TimeRange
): boolean {
  return getTimeOverlap(a, b) !== null;
}

export function getSharedParticipants(
  a: Participant[],
  b: Participant[]
): Participant[] {
  const personIds = new Set<string>();
  const result: Participant[] = [];

  for (const user of a) {
    if (!validateParticipant(user)) throw new TypeError("Invalid participant.");
    personIds.add(user.personId.trim());
  }

  for (const user of b) {
    if (!validateParticipant(user)) throw new TypeError("Invalid participant.");
    if (personIds.delete(user.personId.trim())) result.push(user)
  }
  return result;
}

export function checkConflicts(
  event: CalendarEvent,
  existingEvents: CalendarEvent[],
  detailed: true
): ConflictResult;

export function checkConflicts(
  event: CalendarEvent,
  existingEvents: CalendarEvent[],
  detailed?: false
): boolean;

export function checkConflicts(
  event: CalendarEvent,
  existingEvents: CalendarEvent[],
  detailed: boolean
): boolean | ConflictResult;

export function checkConflicts(
  event: CalendarEvent,
  existingEvents: CalendarEvent[],
  detailed = false
): boolean | ConflictResult {
  const result: ConflictResult = {
    hasConflict: false,
    eventId: event.id,
    conflicts: []
  };

  if (event.status === "Cancelled") return detailed ? result : false;
  for (const ev of existingEvents) {
    if (ev.status === "Cancelled") continue;
    if (ev.id === event.id) continue;

    const overlap = getTimeOverlap(event, ev);
    if (overlap === null) continue;

    const shared = getSharedParticipants(
      event.participants,
      ev.participants
    );
    if (shared.length === 0) continue;
    
    // Everything below here is a confirmed conflict.
    if (!detailed) return true;
    result.hasConflict = true;
    result.conflicts.push({
      code: "PARTICIPANT_TIME_CONFLICT",
      eventId: ev.id,
      eventName: ev.name,
      participantIds: shared.map(p => p.personId.trim()),
      timeRange: {
        startsAt: ev.startsAt,
        endsAt: ev.endsAt
      },
      overlap
    });
  }

  return detailed ? result : result.hasConflict;
}