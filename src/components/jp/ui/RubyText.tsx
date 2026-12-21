"use client";

import React from "react";
import { useStudySettings } from "@/context/StudySettingsContext";

export interface RubyTextProps {
  text: string;
  forceFurigana?: boolean;
  className?: string;
}

const RUBY_TOKEN_REGEX = /\{([^{}|]+)\|([^{}|]+)\}/g;

export function stripRuby(text: string): string {
  return text.replace(RUBY_TOKEN_REGEX, "$1");
}

function parseRubyNodes(text: string, showFurigana: boolean): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  const regex = new RegExp(RUBY_TOKEN_REGEX.source, "g");
  let match: RegExpExecArray | null;
  let keyIndex = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const base = match[1];
    const reading = match[2];
    if (showFurigana) {
      nodes.push(
        <ruby key={`ruby-${keyIndex++}`}>
          {base}
          <rp>(</rp>
          <rt>{reading}</rt>
          <rp>)</rp>
        </ruby>
      );
    } else {
      nodes.push(base);
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function RubyText({
  text,
  forceFurigana = false,
  className,
}: RubyTextProps) {
  const { showFurigana } = useStudySettings();
  const visible = forceFurigana || showFurigana;
  const content = React.useMemo(() => parseRubyNodes(text, visible), [text, visible]);

  return (
    <span className={className} lang="ja">
      {content}
    </span>
  );
}
