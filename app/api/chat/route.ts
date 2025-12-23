import OpenAI from "openai";
import { isCrisis, crisisMessage } from "@/lib/safety";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

type ChatMsg = { role: "user" | "assistant"; content: string };
type Mode = "support" | "reframe" | "grounding";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

function modeInstructions(mode: Mode) {
  const base = `
You are BreatheBuddy, a wellness support chatbot. You are NOT a therapist or medical professional.
Rules:
- Do not diagnose or claim to treat mental illness.
- Do not give medical/medication advice.
- Be warm, concise, and human (2–6 sentences).
- Ask at most ONE gentle question at a time.
- Offer one simple coping step when appropriate.
- If the user mentions self-harm/suicide or immediate danger: do NOT provide counseling. Encourage immediate real-world help and offer crisis resources.
`;

  if (mode === "reframe") {
    return (
      base +
      `
Use light CBT-style reframing:
1) Reflect the thought/feeling
2) Ask for evidence/alternative
3) Offer a balanced replacement thought
Keep it short.`
    );
  }

  if (mode === "grounding") {
    return (
      base +
      `
Prioritize grounding exercises (choose ONE):
- 4-7-8 breathing
- 5-4-3-2-1 senses
- 60-second body scan
Give step-by-step instructions for ~1–2 minutes.`
    );
  }

  return base + `Support mode: validate, reflect, and help the user name what they need.`;
}

function getSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function POST(req: Request) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return Response.json(
        { content: "Missing OPENAI_API_KEY in .env.local", error: "Missing OPENAI_API_KEY" },
        { status: 500 }
      );
    }

    const body = await req.json();
    const sessionId = body.sessionId as string | undefined;

    const supabase = getSupabaseServerClient();

    const messages = (body.messages ?? []) as ChatMsg[];
    const mode = (body.mode ?? "support") as Mode;

    const lastUser =
      [...messages].reverse().find((m) => m.role === "user")?.content ?? "";

    
    if (isCrisis(lastUser)) {
      if (sessionId) {
        const s = await supabase.from("sessions").upsert([{ id: sessionId, mode }]);
        if (s.error) console.log("sessions upsert error:", s.error);

        const u = await supabase.from("messages").insert([
          { session_id: sessionId, role: "user", content: lastUser },
        ]);
        if (u.error) console.log("user insert error:", u.error);
      }

      return Response.json({ content: crisisMessage(), crisis: true });
    }

    
    if (sessionId) {
      const s = await supabase.from("sessions").upsert([{ id: sessionId, mode }]);
      if (s.error) console.log("sessions upsert error:", s.error);

      const u = await supabase.from("messages").insert([
        { session_id: sessionId, role: "user", content: lastUser },
      ]);
      if (u.error) console.log("user insert error:", u.error);
    }

    const input = messages.map((m) => ({
      type: "message",
      role: m.role,
      content: [
        m.role === "user"
          ? { type: "input_text", text: m.content }
          : { type: "output_text", text: m.content },
      ],
    }));

    const resp = await client.responses.create({
      model: MODEL,
      instructions: modeInstructions(mode),
      input: input as any,
    });

    const assistantText =
      resp.output_text?.trim() || "Sorry — I didn’t catch that. Can you rephrase?";

    
    if (sessionId) {
      const a = await supabase.from("messages").insert([
        { session_id: sessionId, role: "assistant", content: assistantText },
      ]);
      if (a.error) console.log("assistant insert error:", a.error);
    }

    return Response.json({ content: assistantText, crisis: false });
  } catch (e: any) {
    console.error("CHAT API ERROR:", e);
    return Response.json(
      {
        content: "Sorry, something went wrong on the server.",
        error: String(e?.message ?? e),
      },
      { status: 500 }
    );
  }
}