import { Router, type NextFunction, type Request, type Response } from "express";
import { validateRequest } from "../../middlewares/validate.middleware.js";
import { AppError } from "../../shared/errors/AppError.js";
import { chatbotMessageController } from "./chatbot.controller.js";
import { chatbotPromptSchema } from "./chatbot.validation.js";

const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 20;
const requestCounts = new Map<string, { count: number; resetAt: number }>();

function chatbotRateLimit(req: Request, _res: Response, next: NextFunction): void {
  const key = req.ip ?? req.socket.remoteAddress ?? "unknown";
  const now = Date.now();
  const entry = requestCounts.get(key);

  if (!entry || now >= entry.resetAt) {
    requestCounts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    next();
    return;
  }

  if (entry.count >= MAX_REQUESTS_PER_WINDOW) {
    next(
      new AppError(
        429,
        "TOO_MANY_REQUESTS",
        "Too many chatbot requests. Please wait a minute before trying again."
      )
    );
    return;
  }

  entry.count += 1;
  next();
}

export const chatbotRouter = Router();

chatbotRouter.post(
  "/",
  chatbotRateLimit,
  validateRequest({ body: chatbotPromptSchema }),
  chatbotMessageController
);
