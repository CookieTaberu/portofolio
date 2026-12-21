"use client";

import React from "react";
import { useJpPlatformOptional } from "@/context/JpPlatformContext";

export interface RubyTextProps {
  /** Text supporting inline `{漢字|かんじ}` furigana markup. */
  text: string;
  /** Always show furigana regardless of global toggle. */
  forceFurigana?: boolean;
  /** Explicit override for furigana visibility. */
  showFurigana?: boolean;
  className?: string;
}

const RUBY_TOKEN_REGEX = /\{([^{}|]+)\|([^{}|]+)\}/g;

/** Strip `{漢字|かんじ}` markup down to plain base text `{漢字|かんじ}` → `漢字`. */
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

/**
 * Semantic `<ruby>` renderer for `{漢字|かんじ}` inline markup.
 *
 * Automatically honors `JpPlatformContext.showFurigana` when mounted inside
 * `<JpPlatformProvider>`, or explicit `showFurigana` / `forceFurigana` props.
 */
export function RubyText({
  text,
  forceFurigana = false,
  showFurigana: showFuriganaProp,
  className,
}: RubyTextProps) {
  const platform = useJpPlatformOptional();
  const visible = forceFurigana
    ? true
    : showFuriganaProp !== undefined
      ? showFuriganaProp
      : platform
        ? platform.showFurigana
        : true;

  const content = React.useMemo(() => parseRubyNodes(text, visible), [text, visible]);

  return (
    <span className={className} lang="ja">
      {content}
    </span>
  );
}
