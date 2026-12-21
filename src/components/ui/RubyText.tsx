import { Fragment, type ReactNode } from "react";

const RUBY_PATTERN = /\{([^|{}]+)\|([^|{}]+)\}/g;

export function stripRuby(text: string): string {
  return text.replace(RUBY_PATTERN, "$1");
}

export interface RubyTextProps {
  text: string;
}

export function RubyText({ text }: RubyTextProps) {
  if (!text.includes("{")) {
    return <>{text}</>;
  }

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const regex = new RegExp(RUBY_PATTERN.source, "g");

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    nodes.push(
      <ruby key={`${match.index}-${match[1]}`}>
        {match[1]}
        <rp>(</rp>
        <rt>{match[2]}</rt>
        <rp>)</rp>
      </ruby>
    );
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return (
    <>
      {nodes.map((node, i) => (
        <Fragment key={i}>{node}</Fragment>
      ))}
    </>
  );
}
