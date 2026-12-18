// SPDX-License-Identifier: MPL-2.0

import { describe, it, expect } from "vitest";

import {
  getTimeOverlap,
  hasTimeOverlap,
  getSharedParticipants,
  checkConflicts
} from "../src/conflict.js";

import type {
  CalendarEvent,
  Participant,
  TimeRange
} from "../src/types.js";

it("throws on invalid timestamps", () => {
  const a = {
    startsAt: "banana",
    endsAt: "2026-12-18T12:00:00Z"
  };

  const b = {
    startsAt: "2026-12-18T10:00:00Z",
    endsAt: "2026-12-18T11:00:00Z"
  };

  expect(() => getTimeOverlap(a, b)).toThrow(RangeError);
});