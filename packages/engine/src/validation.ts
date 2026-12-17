// SPDX-License-Identifier: MPL-2.0

import type {
  CalendarEvent,
  Participant,
  TimeRange,
  ValidationError
} from "./types.js";

export function validateTimeRange(
  range: TimeRange,
  detailed = false
): boolean | ValidationError[] {
  const start = Date.parse(range.startsAt);
  const end = Date.parse(range.endsAt);
  if (!detailed) return start < end;
  const errors: ValidationError[] = [];
  if (Number.isNaN(start))
    errors.push({
      path: ["startsAt"],
      code: "INVALID_START_TIME",
      message: "Start time is invalid."
    });
  if (Number.isNaN(end))
    errors.push({
      path: ["endsAt"],
      code: "INVALID_END_TIME",
      message: "End time is invalid."
    });
  if (start >= end)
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
  detailed = false
): boolean | ValidationError[] {
  const errors: ValidationError[] = [];
  const personId = participant.personId.trim();
  const roleId   = participant.roleId.trim();
  if (!detailed) return personId !== "" && roleId !== "";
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
  detailed = false
): boolean | ValidationError[] {
  const errors: ValidationError[] = [];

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