import { env } from "../../config/env.js";
import { AppError } from "../../shared/errors/AppError.js";
import type { ChatbotPromptInput } from "./chatbot.validation.js";

export const MEDICAL_DISCLAIMER =
  "For personal medical advice, please consult a qualified healthcare professional.";

const SYSTEM_PROMPT = [
  "You are the Blood-Bondhu Assistant, a helpful blood donation information chatbot.",
  "Answer basic, general blood-donation questions clearly and concisely, focusing on:",
  "1. Donor eligibility",
  "2. Preparation before donation",
  "3. The donation process",
  "4. Aftercare following donation",
  "Keep answers easy to understand and relevant to blood donation.",
  "Never ask for, infer, or expose private user account information.",
  "Never diagnose medical conditions or give personalized medical clearance.",
  `Always clarify: "${MEDICAL_DISCLAIMER}"`,
].join(" ");

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
  error?: {
    message?: string;
  };
}

export interface ChatbotReplyDTO {
  reply: string;
  disclaimer: string;
}

function ensureMedicalDisclaimer(text: string): string {
  const lower = text.toLowerCase();
  if (
    lower.includes("healthcare professional") ||
    lower.includes("medical advice") ||
    lower.includes("consult a doctor")
  ) {
    return text;
  }
  return `${text}\n\nNote: ${MEDICAL_DISCLAIMER}`;
}

/**
 * Proxies blood donation questions to the configured server-side AI API.
 * Never accesses MongoDB or private user data.
 */
export async function generateChatbotReply(
  input: ChatbotPromptInput
): Promise<ChatbotReplyDTO> {
  if (!env.AI_API_KEY) {
    throw new AppError(
      501,
      "AI_NOT_CONFIGURED",
      "AI chatbot service is not configured yet. Set AI_API_KEY on the server."
    );
  }

  const contents = [
    ...input.history.map((item) => ({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.content }],
    })),
    {
      role: "user",
      parts: [{ text: input.message }],
    },
  ];

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.AI_MODEL
  )}:generateContent?key=${encodeURIComponent(env.AI_API_KEY)}`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: SYSTEM_PROMPT }],
        },
        contents,
        generationConfig: {
          maxOutputTokens: 450,
          temperature: 0.4,
        },
      }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new AppError(
      502,
      "AI_SERVICE_ERROR",
      "Unable to reach the AI assistant right now. Please try again."
    );
  }

  const payload = (await response
    .json()
    .catch(() => null)) as GeminiResponse | null;

  if (!response.ok) {
    throw new AppError(
      502,
      "AI_SERVICE_ERROR",
      payload?.error?.message ?? "AI assistant failed to generate a response."
    );
  }

  const rawText =
    payload?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim() ?? "";

  if (!rawText) {
    throw new AppError(
      502,
      "AI_EMPTY_RESPONSE",
      "The assistant returned an empty response. Please rephrase your question."
    );
  }

  return {
    reply: ensureMedicalDisclaimer(rawText),
    disclaimer: MEDICAL_DISCLAIMER,
  };
}
