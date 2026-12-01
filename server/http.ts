import { Types } from "mongoose";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function requiredText(value: unknown, label: string, max = 200): string {
  if (typeof value !== "string" || !value.trim())
    throw new HttpError(400, `${label} is required`);
  if (value.trim().length > max)
    throw new HttpError(400, `${label} must be ${max} characters or fewer`);
  return value.trim();
}

export function optionalText(value: unknown, label: string, max = 500): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new HttpError(400, `${label} must be text`);
  if (value.trim().length > max)
    throw new HttpError(400, `${label} must be ${max} characters or fewer`);
  return value.trim();
}

export function integer(value: unknown, label: string, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max)
    throw new HttpError(400, `${label} must be a whole number from ${min} to ${max}`);
  return n;
}

export function dateValue(value: unknown, label: string): Date {
  const date = new Date(String(value));
  if (!value || Number.isNaN(date.getTime()))
    throw new HttpError(400, `${label} must be a valid date`);
  return date;
}

export function limitParam(value: unknown, fallback = 10, max = 50): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? Math.min(n, max) : fallback;
}

/** A 24-character Mongo id from a path parameter, or a 404. */
export function objectIdParam(value: unknown, label = "Item"): string {
  const id = String(value);
  if (!/^[a-f0-9]{24}$/i.test(id) || !Types.ObjectId.isValid(id)) throw new HttpError(404, `${label} not found`);
  return id;
}

export function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
