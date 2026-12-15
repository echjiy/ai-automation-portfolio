// Small wrapper around the Claude API.
// LIVE mode calls Claude; DEMO mode lets the app run with no API key (each caller supplies a fallback).
import Anthropic from "@anthropic-ai/sdk";

export const LIVE = process.env.AI_MODE
  ? process.env.AI_MODE === "live"
  : Boolean(process.env.ANTHROPIC_API_KEY);

const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";
let client;

/**
 * Ask Claude for JSON that matches `schema` (structured outputs).
 * `content` is a string or an array of content blocks (text, image, document).
 */
export async function askJSON({ system, content, schema, effort = "low" }) {
  client ??= new Anthropic();
  const res = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    // If Claude declines on safety grounds, the API retries on a suitable fallback model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort, format: { type: "json_schema", schema } },
    system,
    messages: [{ role: "user", content }],
  });

  if (res.stop_reason === "refusal") throw new Error("Claude declined this request.");
  if (res.stop_reason === "max_tokens") throw new Error("Claude's answer was cut off.");

  const text = res.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("");
  return JSON.parse(text);
}
