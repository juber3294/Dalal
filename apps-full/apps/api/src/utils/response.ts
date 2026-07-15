import type { Response } from "express";

export function ok<T>(res: Response, data: T, message = "Success") {
  return res.json({ success: true, message, data });
}

export function created<T>(res: Response, data: T, message = "Created") {
  return res.status(201).json({ success: true, message, data });
}

export function fail(message: string, errors: unknown[] = []) {
  return { success: false, message, errors };
}
