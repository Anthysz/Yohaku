// SPDX-License-Identifier: MPL-2.0

import { describe, it, expect } from "vitest";
import { normalizeDateTime } from "../src/datetime.js";

describe("normalizeDateTime", () => {
  it("converts JST to UTC", () => {
    const input = "2026-12-18T18:00:00+09:00";
    const result = normalizeDateTime(input);
    expect(result).toBe("2026-12-18T09:00:00.000Z");
  });
  it("converts WIB to UTC", () => {
    const input = "2026-12-18T18:00:00+07:00";
    const result = normalizeDateTime(input);
    expect(result).toBe("2026-12-18T11:00:00.000Z");
  });
  it("rejects banana", () => {
    expect(normalizeDateTime("banana")).toBeNull();
  });
  it("rejects February 30", () => {
    expect(normalizeDateTime("2024-02-30T12:00:00Z")).toBeNull();
  });
  it("accepts February 29, 2024", () => {
    expect(normalizeDateTime("2024-02-29T12:00:00Z")).toBe("2024-02-29T12:00:00.000Z");
  });
  it("rejects missing timezone", () => {
    expect(normalizeDateTime("2024-02-29T12:00:00")).toBeNull();
  });
  it("rejects year 999", () => {
    expect(normalizeDateTime("0999-12-31T23:59:59Z")).toBeNull();
  });
  it("rejects year 10000", () => {
    expect(normalizeDateTime("10000-01-01T00:00:00Z")).toBeNull();
  });
  it("accepts unix epoch", () => {
    expect(normalizeDateTime("1970-01-01T00:00:00Z")).toBe("1970-01-01T00:00:00.000Z");
  });
  it("rejects February 29 in a non-leap year", () => {
    expect(normalizeDateTime("2026-02-29T12:00:00Z")).toBeNull();
  });
  it("handles timezone conversion across midnight", () => {
    expect(normalizeDateTime("2026-12-18T01:00:00+09:00")).toBe("2026-12-17T16:00:00.000Z");
  });
});