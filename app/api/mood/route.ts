import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

function getSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const sessionId = body.sessionId as string | undefined;
    const mood = body.mood as number | undefined;
    const note = (body.note as string | null | undefined) ?? null;

    if (!sessionId) {
      return Response.json({ error: "Missing sessionId" }, { status: 400 });
    }
    if (!mood || mood < 1 || mood > 5) {
      return Response.json({ error: "Mood must be 1–5" }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();

    // Ensure session exists (best-effort)
    await supabase.from("sessions").upsert([{ id: sessionId, mode: "support" }]);

    const r = await supabase.from("mood_logs").insert([
      { session_id: sessionId, mood, note },
    ]);

    if (r.error) {
      console.log("mood insert error:", r.error);
      return Response.json({ error: r.error.message }, { status: 500 });
    }

    return Response.json({ ok: true });
  } catch (e: any) {
    console.error("MOOD API ERROR:", e);
    return Response.json({ error: String(e?.message ?? e) }, { status: 500 });
  }
}