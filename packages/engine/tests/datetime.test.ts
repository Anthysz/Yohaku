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

  it("checks year bounds after UTC conversion", () => {
    expect(parseDateTime("9999-12-31T23:59:59Z")).not.toBeNull();
    expect(parseDateTime("9999-12-31T23:59:59-01:00")).toBeNull(); // UTC is year 10000
    expect(parseDateTime("1000-01-01T00:00:00Z")).not.toBeNull();
    expect(parseDateTime("1000-01-01T00:00:00+09:00")).toBeNull(); // UTC is year 999
  });
});

describe("normalizeDateTime", () => {
  it("returns null for an impossible date", () => {
    expect(normalizeDateTime("2026-02-29T12:00:00Z")).toBeNull();
  });

  it("normalizes epoch zero", () => {
    expect(normalizeDateTime("1970-01-01T00:00:00Z")).toBe("1970-01-01T00:00:00.000Z");
  });
  it("treats Z and +00:00 as the same instant", () => {
    expect(normalizeDateTime("2026-12-18T10:00:00+00:00")).toBe(
      normalizeDateTime("2026-12-18T10:00:00Z")
    );
  });

  it("always returns UTC with milliseconds", () => {
    expect(normalizeDateTime("2026-12-18T10:00:00Z")).toBe("2026-12-18T10:00:00.000Z");
    expect(normalizeDateTime("2026-12-18T10:00:00.5Z")).toBe("2026-12-18T10:00:00.500Z");
  });

});

describe("timezone conversion to UTC", () => {
  describe("named real-world offsets", () => {
    it.each([
      ["UTC (Z)",                 "2026-12-18T18:00:00Z",       "2026-12-18T18:00:00.000Z"],
      ["UTC (+00:00)",            "2026-12-18T18:00:00+00:00",  "2026-12-18T18:00:00.000Z"],
      ["JST / WIT +09:00",        "2026-12-18T18:00:00+09:00",  "2026-12-18T09:00:00.000Z"],
      ["WIB +07:00",              "2026-12-18T18:00:00+07:00",  "2026-12-18T11:00:00.000Z"],
      ["WITA +08:00",             "2026-12-18T18:00:00+08:00",  "2026-12-18T10:00:00.000Z"],
      ["India +05:30",            "2026-12-18T12:00:00+05:30",  "2026-12-18T06:30:00.000Z"],
      ["Nepal +05:45",            "2026-12-18T12:00:00+05:45",  "2026-12-18T06:15:00.000Z"],
      ["US Eastern -05:00",       "2026-12-18T12:00:00-05:00",  "2026-12-18T17:00:00.000Z"]
    ])("%s", (_label, input, expected) => {
      expect(normalizeDateTime(input)).toBe(expected);
    });
  });

  describe("extreme offsets", () => {
    it.each([
      ["Kiritimati +14:00 (crosses to previous day)", "2026-12-18T05:00:00+14:00", "2026-12-17T15:00:00.000Z"],
      ["Offset +12:45 (crosses to previous day)",    "2026-12-18T12:00:00+12:45", "2026-12-17T23:15:00.000Z"],
      ["Baker Island -12:00 (crosses to next day)",   "2026-12-18T20:00:00-12:00", "2026-12-19T08:00:00.000Z"],
      ["US Pacific -08:00 (crosses to next day)",     "2026-12-18T20:00:00-08:00", "2026-12-19T04:00:00.000Z"]
    ])("%s", (_label, input, expected) => {
      expect(normalizeDateTime(input)).toBe(expected);
    });
  });

  describe("date rollover", () => {
    it.each([
      ["forward over midnight",   "2026-12-18T23:30:00-05:00", "2026-12-19T04:30:00.000Z"],
      ["backward over midnight",  "2026-12-18T01:00:00+09:00", "2026-12-17T16:00:00.000Z"],
      ["forward over new year",   "2026-12-31T20:00:00-08:00", "2027-01-01T04:00:00.000Z"],
      ["backward over new year",  "2027-01-01T03:00:00+09:00", "2026-12-31T18:00:00.000Z"],
      ["backward over a month end (non-leap Feb)", "2026-03-01T02:00:00+09:00", "2026-02-28T17:00:00.000Z"],
      ["backward onto a leap day",                 "2028-03-01T02:00:00+09:00", "2028-02-29T17:00:00.000Z"],
      ["forward off a leap day",                   "2028-02-29T20:00:00-08:00", "2028-03-01T04:00:00.000Z"]
    ])("%s", (_label, input, expected) => {
      expect(normalizeDateTime(input)).toBe(expected);
    });
  });

  describe("sub-second precision", () => {
    it("keeps milliseconds when converting", () => {
      expect(normalizeDateTime("2026-12-18T18:00:00.123+09:00")).toBe(
        "2026-12-18T09:00:00.123Z"
      );
    });

    it("pads short fractions", () => {
      expect(normalizeDateTime("2026-12-18T18:00:00.5+09:00")).toBe(
        "2026-12-18T09:00:00.500Z"
      );
    });
  });

  describe("epoch arithmetic", () => {
    it("treats 09:00 at +09:00 on 1970-01-01 as epoch zero", () => {
      expect(parseDateTime("1970-01-01T09:00:00+09:00")).toBe(0);
    });

    it("moves the instant later for negative offsets", () => {
      // 00:00 at -09:00 is 09:00Z, i.e. 9 hours after the epoch
      expect(parseDateTime("1970-01-01T00:00:00-09:00")).toBe(9 * 3_600_000);
    });
  });
});

describe("same instant, different zones", () => {
  const sameInstant = [
    "2026-12-18T09:00:00Z",
    "2026-12-18T18:00:00+09:00",
    "2026-12-18T16:00:00+07:00",
    "2026-12-18T17:00:00+08:00",
    "2026-12-18T14:30:00+05:30",
    "2026-12-18T04:00:00-05:00"
  ];

  it("all parse to the same number", () => {
    const values = sameInstant.map(parseDateTime);
    expect(new Set(values).size).toBe(1);
    expect(values[0]).not.toBeNull();
  });

  it("all normalize to the same string", () => {
    const values = sameInstant.map(normalizeDateTime);
    expect(new Set(values)).toEqual(new Set(["2026-12-18T09:00:00.000Z"]));
  });

  it("is idempotent: normalizing the output changes nothing", () => {
    for (const input of sameInstant) {
      const once = normalizeDateTime(input);
      if (once === null) throw new Error(`Unexpected null for ${input}`);
      expect.assert(once !== null);
      expect(normalizeDateTime(once)).toBe(once);
    }
  });
});

describe("ordering across zones", () => {
  it("compares instants, not wall-clock readings", () => {
    const jst = parseDateTime("2026-12-18T18:00:00+09:00")!; // 09:00Z
    const wib = parseDateTime("2026-12-18T17:00:00+07:00")!; // 10:00Z
    // The wall clock says 18:00 > 17:00, but the instant says JST is earlier.
    expect(jst).toBeLessThan(wib);
    expect(wib - jst).toBe(3_600_000);
  });

  it("computes durations correctly across zones", () => {
    const start = parseDateTime("2026-12-18T18:00:00+09:00")!; // 09:00Z
    const end = parseDateTime("2026-12-18T11:00:00Z")!;
    expect(end - start).toBe(2 * 3_600_000);
  });
});

describe("requires Z or a numeric UTC offset", () => {
  it.each([
    ["an IANA name in brackets", "2026-12-18T18:00:00[Asia/Tokyo]"],
    ["an IANA name with an offset", "2026-12-18T18:00:00+09:00[Asia/Tokyo]"],
    ["an abbreviation", "2026-12-18T18:00:00 JST"],
    ["an abbreviation with no space", "2026-12-18T18:00:00JST"],
    ["GMT with an offset", "2026-12-18T18:00:00GMT+9"],
    ["a one-digit offset", "2026-12-18T18:00:00+9:00"],
    ["an hours-only offset", "2026-12-18T18:00:00+09"]
  ])("rejects %s", (_label, input) => {
    expect(normalizeDateTime(input)).toBeNull();
  });
});

describe("offsets beyond the real world (current behaviour)", () => {
  it("accepts +23:59 even though no zone uses it", () => {
    expect(normalizeDateTime("2026-12-18T12:00:00+23:59")).toBe(
      "2026-12-17T12:01:00.000Z"
    );
  });
});
