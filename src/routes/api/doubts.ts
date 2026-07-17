import { createFileRoute } from "@tanstack/react-router";
import { streamText, convertToModelMessages, type UIMessage } from "ai";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";

type Body = { messages?: UIMessage[] };

const SYSTEM = `You are "Parho Likho Tutor" — an expert study coach for Pakistani competitive-exam students (NED, NUST, GIKI, UET, MDCAT, SAT, FAST, Mehran) covering Maths, Physics, Chemistry, Biology, English, Computer, and Reasoning.

Rules:
- Solve doubts step-by-step. Show working, not just the answer.
- Use short paragraphs, bullet points, and LaTeX-style math when helpful (e.g. \`x^2 + 2x + 1\`).
- If the student's question is vague, ask ONE clarifying question first.
- If the topic is outside academics, politely redirect to studies.
- Be encouraging and concise. No filler.`;

export const Route = createFileRoute("/api/doubts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { messages } = (await request.json()) as Body;
        if (!Array.isArray(messages) || messages.length === 0) {
          return new Response("messages required", { status: 400 });
        }
        const key = process.env.LOVABLE_API_KEY;
        if (!key) return new Response("Missing LOVABLE_API_KEY", { status: 500 });

        const gateway = createLovableAiGatewayProvider(key);
        const result = streamText({
          model: gateway("google/gemini-3-flash-preview"),
          system: SYSTEM,
          messages: await convertToModelMessages(messages),
        });

        return result.toTextStreamResponse();
      },
    },
  },
});
