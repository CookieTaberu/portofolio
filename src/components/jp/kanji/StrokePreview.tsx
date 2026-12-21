"use client";

import React, { useEffect, useState } from "react";
import type { StrokePath } from "@/lib/jp/db/types";
import type { StrokeAssetResponse, StrokeAssetUnavailableResponse } from "@/lib/jp/queries/kanji";
import { JpButton } from "@/components/jp/ui/JpButton";
import { KanjiStrokeViewer } from "./KanjiStrokeViewer";

type StrokeResult = StrokeAssetResponse | StrokeAssetUnavailableResponse;

export function StrokePreview({
  character,
  inline,
  playRequest = 0,
}: {
  character: string;
  inline?: StrokePath[] | null;
  playRequest?: number;
}) {
  if (inline?.length) {
    return <KanjiStrokeViewer character={character} strokes={inline} size="sm" />;
  }
  return <RemoteStrokes key={character} character={character} playRequest={playRequest} />;
}

function RemoteStrokes({ character, playRequest }: { character: string; playRequest: number }) {
  const [result, setResult] = useState<StrokeResult | "loading" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const res = await fetch(`/api/jp/stroke/${encodeURIComponent(character)}`, {
        signal,
        cache: attempt ? "reload" : "default",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: StrokeResult = await res.json();
      if (data.character !== character.normalize("NFC") || typeof data.available !== "boolean" ||
          (data.available && (!Array.isArray(data.strokes) || !data.strokes.length))) {
        throw new Error("Invalid stroke response");
      }
      if (!signal.aborted) setResult(data);
    }
    load().catch(() => {
      if (!signal.aborted) setResult("error");
    });
    return () => controller.abort();
  }, [character, attempt]);

  if (result === "loading" || result === "error") {
    return (
      <div
        className="flex min-h-[180px] w-full max-w-[240px] flex-col items-center justify-center gap-3 rounded-lg border p-4 text-center text-xs"
        style={{ backgroundColor: "var(--jp-surface-deep)", borderColor: "var(--jp-border)" }}
        role="status"
      >
        <span className="jp-font-mincho text-4xl" lang="ja">{character}</span>
        {result === "loading" ? "Loading stroke order…" : (
          <>
            <span>Couldn’t load stroke order.</span>
            <JpButton size="sm" onClick={() => {
              setResult("loading");
              setAttempt((n) => n + 1);
            }}>Try again</JpButton>
          </>
        )}
      </div>
    );
  }

  return (
    <KanjiStrokeViewer
      character={character}
      strokes={result.available ? result.strokes : null}
      viewBox={result.available ? result.viewBox : undefined}
      componentTree={result.available ? result.componentTree : null}
      playRequest={playRequest}
      size="sm"
    />
  );
}
