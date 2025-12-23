"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams, useParams } from "next/navigation";

type Role = "user" | "assistant";
type Msg = { role: Role; content: string };
type Mode = "support" | "reframe" | "grounding";

export default function ChatPage() {
  const searchParams = useSearchParams();
  const mode = (searchParams.get("mode") as Mode) || "support";

  const params = useParams<{ sessionId: string }>();
  const sessionIdRaw = params?.sessionId;
  const sessionId =
    typeof sessionIdRaw === "string"
      ? sessionIdRaw
      : Array.isArray(sessionIdRaw)
      ? sessionIdRaw[0]
      : "";

  const storageKey = useMemo(() => `BreatheBuddy:${sessionId}`, [sessionId]);

  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content: "Hi, what’s going on today? (You can share as much or as little as you want.)",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [moodSaving, setMoodSaving] = useState(false);
  const [moodSaved, setMoodSaved] = useState<number | null>(null);

  // ✅ prevents overwriting saved chat when the page remounts
  const [hydrated, setHydrated] = useState(false);

  // Load from localStorage once per sessionId
  useEffect(() => {
    if (!sessionId) return;

    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setMessages(JSON.parse(saved));
    } catch {}

    setHydrated(true);
  }, [storageKey, sessionId]);

  // Save to localStorage only AFTER hydration
  useEffect(() => {
    if (!sessionId) return;
    if (!hydrated) return;

    localStorage.setItem(storageKey, JSON.stringify(messages));
  }, [messages, storageKey, sessionId, hydrated]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;

    const next = [...messages, { role: "user", content: text } as Msg];
    setMessages(next);
    setInput("");
    setLoading(true);

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, messages: next, mode }),
    });

    let data: any = {};
    try {
      data = await res.json();
    } catch {}

    if (!res.ok) {
      setMessages([
        ...next,
        {
          role: "assistant",
          content: "Sorry, BreatheBuddy had trouble responding. Please try again.",
        },
      ]);
      setLoading(false);
      return;
    }

    setMessages([...next, { role: "assistant", content: data.content }]);
    setLoading(false);
  }

  async function saveMood(level: number) {
    if (!sessionId || moodSaving) return;

    setMoodSaving(true);
    setMoodSaved(null);

    const res = await fetch("/api/mood", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, mood: level }),
    });

    if (res.ok) setMoodSaved(level);
    setMoodSaving(false);
  }

  return (
    <main className="min-h-screen p-6 max-w-xl mx-auto flex flex-col">
      <div className="flex items-center justify-between">
        <div className="text-sm opacity-70">
          Mode: <span className="font-medium">{mode}</span>
        </div>

        <div className="flex items-center gap-4">
          <Link className="text-sm underline opacity-80" href={`/insights?sessionId=${sessionId}`}>
            Insights
          </Link>

          <Link className="text-sm underline opacity-80" href="/">
            Exit
          </Link>
        </div>
      </div>

      {/* Mood check-in */}
      <div className="mt-4 rounded-2xl border bg-white/70 p-4">
        <div className="text-sm font-medium">Quick mood check-in (1–5)</div>
        <div className="mt-2 flex gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              onClick={() => saveMood(n)}
              disabled={moodSaving}
              className={`rounded-xl border px-3 py-2 text-sm allow-images ${
                moodSaved === n ? "bg-black text-white" : "bg-white"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
        <div className="mt-2 text-xs opacity-70">
          {moodSaving ? "Saving…" : moodSaved ? `Saved mood: ${moodSaved}` : "Optional, but helpful for insights."}
        </div>
      </div>

      <div className="mt-4 flex-1 space-y-3 overflow-auto">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2 border ${
                m.role === "user" ? "bg-black text-white" : "bg-white"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
        {loading && <div className="text-sm opacity-70">Typing…</div>}
      </div>

      <div className="mt-4 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => (e.key === "Enter" ? send() : null)}
          className="flex-1 rounded-xl border px-3 py-2"
          placeholder="Type here…"
        />
        <button onClick={send} className="rounded-xl bg-black text-white px-4">
          Send
        </button>
      </div>

      <button
        className="mt-3 text-sm underline opacity-80"
        onClick={() =>
          alert("If you're in immediate danger, call emergency services. In Canada: call/text 9-8-8.")
        }
      >
        Get help now
      </button>
    </main>
  );
}