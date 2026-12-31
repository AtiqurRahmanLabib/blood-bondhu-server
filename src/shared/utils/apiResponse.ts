import type { Response } from "express";

export interface ApiSuccessBody<T> {
  success: true;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
}

export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  message: string,
  data: T,
  meta?: Record<string, unknown>
): Response<ApiSuccessBody<T>> {
  const payload: ApiSuccessBody<T> = meta
    ? { success: true, message, data, meta }
    : { success: true, message, data };

  return res.status(statusCode).json(payload);
}
