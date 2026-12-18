// SPDX-License-Identifier: MPL-2.0

import { describe, it, expect } from "vitest";
import { checkConflicts } from "../src/conflict.js";
import type { CalendarEvent, CalendarStatus, ConflictResult } from "../src/types.js";

/**
 * Compares checkConflicts against a deliberately simple "brute force" version
 * on thousands of random events. If the real code and the simple version ever
 * disagree, the failing seed is printed so the case can be replayed.
 */

// Small seeded PRNG (mulberry32) so failures are reproducible.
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

const BASE = Date.UTC(2026, 11, 18, 0, 0); // 2026-12-18T00:00Z
const MINUTE = 60_000;
const OFFSETS = [0, 540, 420, 480, 330, 345, -300, -720, 840]; // minutes
const STATUSES: CalendarStatus[] = ["Scheduled", "Ongoing", "Completed", "Cancelled"];
const PEOPLE = ["p1", "p2", "p3", "p4"];

const pad = (n: number, w = 2) => String(n).padStart(w, "0");

/** minute (since BASE) + offset in minutes -> "YYYY-MM-DDTHH:mm:00+HH:MM" */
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
  start: number; // minutes since BASE
  end: number;
}

function randomEvent(next: () => number, id: string): Raw {
  const start = Math.floor(next() * 600) - 100; // -100 .. 499, spans midnight
  const length = 1 + Math.floor(next() * 180);
  const end = start + length;
  const startOffset = OFFSETS[Math.floor(next() * OFFSETS.length)]!;
  const endOffset = OFFSETS[Math.floor(next() * OFFSETS.length)]!;
  const count = Math.floor(next() * 3); // 0..2 participants
  const people = new Set<string>();
  while (people.size < count) people.add(PEOPLE[Math.floor(next() * PEOPLE.length)]!);
  const status = STATUSES[Math.floor(next() * STATUSES.length)]!;
  return {
    start,
    end,
    event: {
      id,
      name: `Event ${id}`,
      status,
      startsAt: render(start, startOffset),
      endsAt: render(end, endOffset),
      participants: [...people].map((personId, i) => ({
        personId,
        roleId: i % 2 === 0 ? "singer" : "mc"
      }))
    }
  };
}

/** The slow, obviously-correct version: minute-by-minute sets. */
function oracle(target: Raw, others: Raw[]) {
  if (target.event.status === "Cancelled") return [];
  const minutes = (r: Raw) => {
    const s = new Set<number>();
    for (let m = r.start; m < r.end; m++) s.add(m);
    return s;
  };
  const mine = minutes(target);
  const myPeople = new Set(target.event.participants.map((p) => p.personId));
  const result: { eventId: string; people: string[]; overlap: [number, number] }[] = [];

  for (const other of others) {
    if (other.event.status === "Cancelled") continue;
    if (other.event.id === target.event.id) continue;
    const shared = [
      ...new Set(
        other.event.participants.map((p) => p.personId).filter((id) => myPeople.has(id))
      )
    ];
    if (shared.length === 0) continue;
    const common = [...minutes(other)].filter((m) => mine.has(m)).sort((a, b) => a - b);
    if (common.length === 0) continue;
    result.push({
      eventId: other.event.id,
      people: shared.sort(),
      overlap: [common[0]!, common[common.length - 1]! + 1]
    });
  }
  return result;
}

describe("checkConflicts vs. a brute-force oracle", () => {
  const SEEDS = 40;
  const EVENTS_PER_SEED = 25;

  for (let seed = 1; seed <= SEEDS; seed++) {
    it(`seed ${seed}`, () => {
      const next = rng(seed);
      const all = Array.from({ length: EVENTS_PER_SEED }, (_, i) => randomEvent(next, `e${i}`));
      for (const target of all.slice(0, 5)) {
        const others = all.filter((r) => r !== target);
        const expected = oracle(target, others);

        const bool = checkConflicts(target.event, others.map((r) => r.event));
        expect(bool, `boolean mode, seed ${seed}, target ${target.event.id}`).toBe(expected.length > 0);

        const detailed = checkConflicts(
          target.event,
          others.map((r) => r.event),
          true
        ) as ConflictResult;

        expect(detailed.hasConflict).toBe(expected.length > 0);
        expect(detailed.conflicts.map((c) => c.eventId)).toEqual(expected.map((e) => e.eventId));

        detailed.conflicts.forEach((c, i) => {
          const want = expected[i]!;
          expect([...c.participantIds].sort()).toEqual(want.people);
          expect(Date.parse(c.overlap.startsAt)).toBe(BASE + want.overlap[0] * MINUTE);
          expect(Date.parse(c.overlap.endsAt)).toBe(BASE + want.overlap[1] * MINUTE);
        });
      }
    });
  }
});
