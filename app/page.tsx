"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Mode = "support" | "reframe" | "grounding";

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("support");

  const start = () => {
    const id = crypto.randomUUID();
    router.push(`/chat/${id}?mode=${mode}`);
  };

  return (
    <main className="min-h-screen p-6 max-w-xl mx-auto">
      <h1 className="text-3xl font-semibold">BreatheBuddy</h1>
      <p className="mt-2 text-sm opacity-80">
        Wellness support chat. Not medical advice or a substitute for therapy.
      </p>

      <div className="mt-6">
        <div className="text-sm font-medium mb-2">Choose a mode</div>
        <div className="flex gap-2 flex-wrap">
          {(["support","reframe","grounding"] as Mode[]).map(m => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-3 py-2 rounded-lg border ${mode===m ? "bg-black text-white" : ""}`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={start}
        className="mt-8 w-full rounded-xl bg-black text-white py-3 font-medium"
      >
        Start chat
      </button>

      <div className="mt-6 text-sm">
        <div className="font-medium">If you’re in immediate danger:</div>
        <div>Call your local emergency number.</div>
        <div className="mt-2">In Canada: call/text <span className="font-semibold">9-8-8</span>.</div>
      </div>
    </main>
  );
}