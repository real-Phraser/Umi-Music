import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

export default function App() {
  const [status, setStatus] = useState("Connecting to Rust...");

  useEffect(() => {
    invoke<string>("ping")
      .then((msg) => setStatus(msg))
      .catch((err) => setStatus(`Error: ${String(err)}`));
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center gap-3 p-6">
      <h1 className="text-2xl font-bold">Umi Music</h1>
      <p className="text-sm text-zinc-400">
        Step 1: Base Tauri v2 + React + Tailwind v4
      </p>
      <div className="px-4 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-emerald-400 text-sm">
        {status}
      </div>
    </div>
  );
}