// SPDX-License-Identifier: MPL-2.0

export const CALENDAR_STATUSES = [
  "Scheduled",
  "Ongoing",
  "Completed",
  "Cancelled"
] as const;

export type CalendarStatus = (typeof CALENDAR_STATUSES)[number];

export const VALIDATION_ERROR_CODES = [
  // Time
  "INVALID_START_TIME",
  "INVALID_END_TIME",
  "INVALID_TIME_RANGE",

  // Participants
  "EMPTY_PERSON_ID",
  "EMPTY_ROLE_ID",
  "DUPLICATE_PARTICIPANT",

  // Events
  "EMPTY_EVENT_ID",
  "EMPTY_EVENT_NAME",
  "EMPTY_LOCATION",
  "INVALID_STATUS"
] as const;

export type ValidationErrorCode = (typeof VALIDATION_ERROR_CODES)[number];
export interface ValidationError {
  code: ValidationErrorCode;
  message: string;
  path: (string | number)[];
  relatedPath?: (string | number)[];
  context?: Record<string, unknown>;
}

export interface TimeRange {
  startsAt: string;
  endsAt: string;
}

export interface Participant {
  personId: string;
  roleId: string;
}

export interface CalendarEvent extends TimeRange {
  id: string;
  name: string;
  description?: string;
  location?: string;
  status: CalendarStatus;
  participants: Participant[];
}

export interface ConflictResult {
  hasConflict: boolean;
  conflictingEvents: CalendarEvent[];
  conflictingParticipants: Participant[];
  reason?: string;
}