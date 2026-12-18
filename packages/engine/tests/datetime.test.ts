// SPDX-License-Identifier: MPL-2.0

import { describe, it, expect } from "vitest";
import { normalizeDateTime, parseDateTime } from "../src/datetime.js";

describe("parseDateTime", () => {
  it("returns epoch milliseconds for a valid timestamp", () => {
    expect(parseDateTime("1970-01-01T00:00:00Z")).toBe(0);
    expect(parseDateTime("1970-01-01T00:00:01Z")).toBe(1000);
    expect(parseDateTime("1970-01-01T00:00:00.250Z")).toBe(250);
  });

  it("applies the offset to the instant", () => {
    expect(parseDateTime("2026-12-18T18:00:00+09:00")).toBe(
      parseDateTime("2026-12-18T09:00:00Z")
    );
  });

  it("returns null for invalid input", () => {
    expect(parseDateTime("")).toBeNull();
    expect(parseDateTime("banana")).toBeNull();
  });

  it("returns numbers that can be compared directly", () => {
    const a = parseDateTime("2026-12-18T10:00:00Z")!;
    const b = parseDateTime("2026-12-18T10:00:01Z")!;
    expect(a).toBeLessThan(b);
  });
});

describe("parseDateTime: strict format", () => {
  it.each([
    ["lowercase t", "2026-12-18t10:00:00Z"],
    ["lowercase z", "2026-12-18T10:00:00z"],
    ["a space instead of T", "2026-12-18 10:00:00Z"],
    ["leading whitespace", " 2026-12-18T10:00:00Z"],
    ["trailing whitespace", "2026-12-18T10:00:00Z "],
    ["a trailing newline", "2026-12-18T10:00:00Z\n"],
    ["month 00", "2026-00-10T10:00:00Z"],
    ["month 13", "2026-13-10T10:00:00Z"],
    ["day 00", "2026-12-00T10:00:00Z"],
    ["day 32", "2026-12-32T10:00:00Z"],
    ["April 31", "2026-04-31T10:00:00Z"],
    ["hour 24", "2026-12-18T24:00:00Z"],
    ["minute 60", "2026-12-18T10:60:00Z"],
    ["second 60", "2026-12-18T10:00:60Z"],
    ["more than 3 fractional digits", "2026-12-18T10:00:00.1234Z"],
    ["a dot with no fraction", "2026-12-18T10:00:00.Z"],
    ["an offset without a colon", "2026-12-18T10:00:00+0900"],
    ["an offset hour of 24", "2026-12-18T10:00:00+24:00"],
    ["an offset minute of 60", "2026-12-18T10:00:00+09:60"],
    ["a date-only string", "2026-12-18"],
    ["a time-only string", "10:00:00Z"]
  ])("rejects %s", (_label, value) => {
    expect(parseDateTime(value)).toBeNull();
  });
});

describe("parseDateTime: calendar edges", () => {
  it.each([
    ["2024-02-29T00:00:00Z", true],  // leap year
    ["2000-02-29T00:00:00Z", true],  // divisible by 400
    ["2100-02-29T00:00:00Z", false], // divisible by 100, not 400
    ["2023-02-29T00:00:00Z", false],
    ["2026-04-30T00:00:00Z", true],
    ["2026-04-31T00:00:00Z", false],
    ["2026-12-31T23:59:59Z", true]
  ])("%s -> valid: %s", (value, valid) => {
    expect(parseDateTime(value) !== null).toBe(valid);
  });

  it("checks the UTC year bounds, not the local year", () => {
    expect(parseDateTime("9999-12-31T23:59:59Z")).not.toBeNull();
    expect(parseDateTime("9999-12-31T23:59:59-01:00")).toBeNull(); // UTC is year 10000
    expect(parseDateTime("1000-01-01T00:00:00Z")).not.toBeNull();
    expect(parseDateTime("1000-01-01T00:00:00+09:00")).toBeNull(); // UTC is year 999
  });
});

describe("normalizeDateTime: extras", () => {
  it("treats Z and +00:00 as the same instant", () => {
    expect(normalizeDateTime("2026-12-18T10:00:00+00:00")).toBe(
      normalizeDateTime("2026-12-18T10:00:00Z")
    );
  });

  it("always returns UTC with milliseconds", () => {
    expect(normalizeDateTime("2026-12-18T10:00:00Z")).toBe("2026-12-18T10:00:00.000Z");
    expect(normalizeDateTime("2026-12-18T10:00:00.5Z")).toBe("2026-12-18T10:00:00.500Z");
  });

  it("is idempotent", () => {
    const once = normalizeDateTime("2026-12-18T18:00:00+09:00")!;
    expect(normalizeDateTime(once)).toBe(once);
  });
});