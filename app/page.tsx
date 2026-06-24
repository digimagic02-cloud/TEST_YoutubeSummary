"use client";

import { useState, useEffect } from "react";

export default function Home() {
  const [url, setUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("gemini_api_key");
    if (saved) setApiKey(saved);
  }, []);

  function saveApiKey(value: string) {
    setApiKey(value);
    localStorage.setItem("gemini_api_key", value);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSummary("");

    if (!apiKey.trim()) {
      setError("Gemini API 키를 입력해 주세요.");
      return;
    }
    if (!url.trim()) {
      setError("유튜브 URL을 입력해 주세요.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, apiKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "요약 생성에 실패했습니다.");
      } else {
        setSummary(data.summary);
      }
    } catch {
      setError("요청 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col flex-1 items-center bg-zinc-50 font-sans dark:bg-black min-h-screen">
      <main className="flex flex-1 w-full max-w-2xl flex-col py-16 px-6">
        <h1 className="text-3xl font-semibold text-black dark:text-zinc-50 mb-2">
          유튜브 영상 책 요약
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400 mb-8">
          유튜브 URL을 입력하면 영상 스크립트를 바탕으로 책처럼 14,000자 이내로 정리해 드립니다.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mb-8">
          <label className="flex flex-col gap-1 text-sm text-zinc-700 dark:text-zinc-300">
            Gemini API 키
            <input
              type="password"
              value={apiKey}
              onChange={(e) => saveApiKey(e.target.value)}
              placeholder="AIza..."
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2 text-black dark:text-white"
            />
            <span className="text-xs text-zinc-500">
              브라우저에만 저장되며 서버에 보관되지 않습니다.
            </span>
          </label>

          <label className="flex flex-col gap-1 text-sm text-zinc-700 dark:text-zinc-300">
            유튜브 URL
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2 text-black dark:text-white"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="rounded-full bg-foreground px-5 py-3 text-background font-medium hover:bg-[#383838] dark:hover:bg-[#ccc] disabled:opacity-50"
          >
            {loading ? "요약 생성 중..." : "요약하기"}
          </button>
        </form>

        {error && (
          <div className="rounded-lg bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 px-4 py-3 mb-6">
            {error}
          </div>
        )}

        {summary && (
          <article className="whitespace-pre-wrap rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-6 py-6 text-black dark:text-zinc-100">
            <p className="text-xs text-zinc-500 mb-4">{summary.length}자</p>
            {summary}
          </article>
        )}
      </main>
    </div>
  );
}
