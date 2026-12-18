// SPDX-License-Identifier: MPL-2.0

const ISO_DATETIME =
  /^[1-9]\d{3}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d{1,3})?(Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/;

export function parseDateTime(value: string): number | null {
  if (!ISO_DATETIME.test(value)) return null;

  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) return null;
  
  const utcYear = new Date(timestamp).getUTCFullYear();
  if (utcYear < 1000 || utcYear > 9999) return null;

  const [year, month, day] = value
    .slice(0, 10)
    .split("-")
    .map(Number);

  const daysInMonth = new Date(
    Date.UTC(year, month, 0)
  ).getUTCDate();

  if (day > daysInMonth) return null;
  return timestamp;
}

export function normalizeDateTime(value: string): string | null {
  const timestamp = parseDateTime(value);
  if (timestamp === null) return null;
  return new Date(timestamp).toISOString();
}