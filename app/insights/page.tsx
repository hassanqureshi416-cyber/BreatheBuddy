import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SearchParams = { sessionId?: string };

export default async function InsightsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { sessionId } = await searchParams;

  if (!sessionId) {
    return (
      <main className="min-h-screen p-6 max-w-xl mx-auto">
        <h1 className="text-2xl font-semibold">Insights</h1>
        <p className="mt-2">Missing sessionId.</p>
        <Link className="underline mt-3 inline-block" href="/">
          Back home
        </Link>
      </main>
    );
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const [{ data: moods }, { data: msgs }, { data: session }] = await Promise.all([
    supabase
      .from("mood_logs")
      .select("mood,note,created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: false }),
    supabase
      .from("messages")
      .select("role,created_at")
      .eq("session_id", sessionId),
    supabase.from("sessions").select("mode,created_at").eq("id", sessionId).maybeSingle(),
  ]);

  const moodList = moods ?? [];
  const msgList = msgs ?? [];

  const latestMood = moodList[0]?.mood ?? null;
  const avgMood =
    moodList.length > 0
      ? moodList.reduce((sum, m) => sum + (m.mood ?? 0), 0) / moodList.length
      : null;

  const userCount = msgList.filter((m) => m.role === "user").length;
  const assistantCount = msgList.filter((m) => m.role === "assistant").length;

  return (
    <main className="min-h-screen p-6 max-w-xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Insights</h1>
        <Link className="underline" href={`/chat/${sessionId}${session?.mode ? `?mode=${session.mode}` : ""}`}>
          Back to chat
        </Link>
      </div>

      <div className="mt-4 space-y-2">
        <div className="rounded-2xl border bg-white/80 p-4">
          <div className="text-sm opacity-70">Session</div>
          <div className="mt-1 text-sm">
            <div><span className="opacity-70">ID:</span> {sessionId}</div>
            <div><span className="opacity-70">Mode:</span> {session?.mode ?? "unknown"}</div>
          </div>
        </div>

        <div className="rounded-2xl border bg-white/80 p-4">
          <div className="text-sm opacity-70">Chat</div>
          <div className="mt-1 text-sm">
            <div><span className="opacity-70">User messages:</span> {userCount}</div>
            <div><span className="opacity-70">Assistant messages:</span> {assistantCount}</div>
            <div><span className="opacity-70">Total:</span> {msgList.length}</div>
          </div>
        </div>

        <div className="rounded-2xl border bg-white/80 p-4">
          <div className="text-sm opacity-70">Mood</div>
          <div className="mt-1 text-sm">
            <div><span className="opacity-70">Latest mood:</span> {latestMood ?? "—"}</div>
            <div><span className="opacity-70">Average mood:</span> {avgMood ? avgMood.toFixed(2) : "—"}</div>
            <div><span className="opacity-70">Check-ins:</span> {moodList.length}</div>
          </div>
        </div>

        <div className="rounded-2xl border bg-white/80 p-4">
          <div className="text-sm opacity-70">Recent mood check-ins</div>
          <div className="mt-2 space-y-2">
            {moodList.slice(0, 10).map((m, i) => (
              <div key={i} className="text-sm flex items-center justify-between">
                <div>
                  <span className="font-medium">Mood {m.mood}</span>
                  {m.note ? <span className="opacity-70"> — {m.note}</span> : null}
                </div>
                <div className="opacity-60 text-xs">
                  {m.created_at ? new Date(m.created_at).toLocaleString() : ""}
                </div>
              </div>
            ))}
            {moodList.length === 0 ? <div className="text-sm opacity-70">No mood check-ins yet.</div> : null}
          </div>
        </div>
      </div>
    </main>
  );
}