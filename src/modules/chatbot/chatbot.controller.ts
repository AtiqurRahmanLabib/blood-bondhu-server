import type { Request, Response } from "express";
import { sendSuccess } from "../../shared/utils/apiResponse.js";
import { asyncHandler } from "../../shared/utils/asyncHandler.js";
import { generateChatbotReply } from "./chatbot.service.js";
import type { ChatbotPromptInput } from "./chatbot.validation.js";

export const chatbotMessageController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await generateChatbotReply(req.body as ChatbotPromptInput);
    sendSuccess(res, 200, "Assistant response generated", result);
  }
);
