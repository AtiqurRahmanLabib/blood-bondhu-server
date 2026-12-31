import { z } from "zod";

export const chatbotMessageRoleSchema = z.enum(["user", "assistant"]);

export const chatbotHistoryItemSchema = z
  .object({
    role: chatbotMessageRoleSchema,
    content: z.string().trim().min(1).max(1000),
  })
  .strict();

export const chatbotPromptSchema = z
  .object({
    message: z
      .string()
      .trim()
      .min(2, "Please enter at least 2 characters.")
      .max(500, "Message must be 500 characters or fewer."),
    history: z.array(chatbotHistoryItemSchema).max(10).optional().default([]),
  })
  .strict();

export type ChatbotHistoryItem = z.infer<typeof chatbotHistoryItemSchema>;
export type ChatbotPromptInput = z.infer<typeof chatbotPromptSchema>;
