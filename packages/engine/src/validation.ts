// SPDX-License-Identifier: MPL-2.0

import type {
  CalendarEvent,
  Participant,
  TimeRange,
  ValidationError
} from "./types.js";
import { CALENDAR_STATUSES } from "./types.js";
import { parseDateTime } from "./datetime.js";

export function validateTimeRange(
  range: TimeRange,
  detailed: true
): ValidationError[];

export function validateTimeRange(
  range: TimeRange,
  detailed?: false
): boolean;

export function validateTimeRange(
  range: TimeRange,
  detailed: boolean
): boolean | ValidationError[];

export function validateTimeRange(
  range: TimeRange,
  detailed = false
): boolean | ValidationError[] {
  const start = parseDateTime(range.startsAt);
  const end = parseDateTime(range.endsAt);
  if (!detailed)
    return start !== null && end !== null && start < end;
  const errors: ValidationError[] = [];
  if (start === null)
    errors.push({
      path: ["startsAt"],
      code: "INVALID_START_TIME",
      message: "Start time is invalid."
    });
  if (end === null)
    errors.push({
      path: ["endsAt"],
      code: "INVALID_END_TIME",
      message: "End time is invalid."
    });
  if (start !== null && end !== null && start >= end)
    errors.push({
      path: ["endsAt"],
      relatedPath: ["startsAt"],
      code: "INVALID_TIME_RANGE",
      message: "Start must precede end."
    });

  return errors;
}

export function validateParticipant(
  participant: Participant,
  detailed: true
): ValidationError[];

export function validateParticipant(
  participant: Participant,
  detailed?: false
): boolean;

export function validateParticipant(
  participant: Participant,
  detailed: boolean
): boolean | ValidationError[];

export function validateParticipant(
  participant: Participant,
  detailed = false
): boolean | ValidationError[] {
  const personId = participant.personId.trim();
  const roleId   = participant.roleId.trim();
  if (!detailed) return personId !== "" && roleId !== "";
  const errors: ValidationError[] = [];
  if (personId === "")
    errors.push({
      path: ["personId"],
      code: "EMPTY_PERSON_ID",
      message: "Person ID cannot be empty."
    })
  if (roleId === "")
    errors.push({
      path: ["roleId"],
      code: "EMPTY_ROLE_ID",
      message: "Role ID cannot be empty."
    })
  return errors;
}

export function validateSchedule(
  event: CalendarEvent,
  detailed: true
): ValidationError[];

export function validateSchedule(
  event: CalendarEvent,
  detailed?: false
): boolean;

export function validateSchedule(
  event: CalendarEvent,
  detailed: boolean
): boolean | ValidationError[];

export function validateSchedule(
  event: CalendarEvent,
  detailed = false
): boolean | ValidationError[] {
  const errors: ValidationError[] = [];
  
  if (event.id.trim() === "") {
    if (!detailed) return false;
    errors.push({
      code: "EMPTY_EVENT_ID",
      message: "Event ID cannot be empty.",
      path: ["id"]
    })
  }
  if (event.name.trim() === "") {
    if (!detailed) return false;
    errors.push({
      code: "EMPTY_EVENT_NAME",
      message: "Event name cannot be empty.",
      path: ["name"]
    })
  }
  if (!CALENDAR_STATUSES.includes(event.status)) {
    if (!detailed) return false;
    errors.push({
      code: "INVALID_STATUS",
      message: "Event status is invalid.",
      path: ["status"],
      context: { status: event.status }
    });
  }
  if (event.location?.trim() === "") {
    if (!detailed) return false;
  
    errors.push({
      code: "EMPTY_LOCATION",
      message: "Location cannot be blank when provided.",
      path: ["location"]
    });
  }

  const timeResult = validateTimeRange(event, detailed);

  if (Array.isArray(timeResult)) errors.push(...timeResult);
  else if (!timeResult) return false;

  const seen = new Map<string, number>();

  for (const [index, p] of event.participants.entries()) {
    const result = validateParticipant(p, detailed);

    const personId = p.personId.trim();
    const roleId = p.roleId.trim();

    if (Array.isArray(result)) {
      for (const error of result) {
        errors.push({
          ...error,
          path: ["participants", index, ...error.path],
          context: { personId, roleId }
        });
      }
      if (result.length > 0) continue;
    } else if (!result) return false;
    

    const key = JSON.stringify([personId, roleId]);
    const originalIndex = seen.get(key);

    if (originalIndex !== undefined) {
      if (!detailed) return false;
      errors.push({
        code: "DUPLICATE_PARTICIPANT",
        message: "A participant cannot have the same role more than once.",
        path: ["participants", index],
        relatedPath: ["participants", originalIndex],
        context: { personId, roleId }
      });
      continue;
    }
    seen.set(key, index);
  }
  return detailed ? errors : errors.length === 0;
}