import { createFileRoute } from "@tanstack/react-router";
import { streamText, convertToModelMessages, type UIMessage } from "ai";
import { createClient } from "@supabase/supabase-js";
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
        // Require an authenticated Supabase session — prevents anonymous abuse of paid AI credits.
        const authHeader = request.headers.get("authorization") ?? "";
        if (!authHeader.startsWith("Bearer ")) {
          return new Response("Unauthorized", { status: 401 });
        }
        const token = authHeader.slice("Bearer ".length).trim();
        if (!token || token.split(".").length !== 3) {
          return new Response("Unauthorized", { status: 401 });
        }
        const SUPABASE_URL = process.env.SUPABASE_URL;
        const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY;
        if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
          return new Response("Server misconfigured", { status: 500 });
        }
        const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
          auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
        });
        const { data: claimData, error: claimErr } = await supabase.auth.getClaims(token);
        if (claimErr || !claimData?.claims?.sub) {
          return new Response("Unauthorized", { status: 401 });
        }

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
