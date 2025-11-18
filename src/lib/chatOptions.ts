
import type { } from "react";

function normalizeLabel(s: string): string {
  return s.replace(/^\s*[-•*\u2022]?\s*/, "").replace(/^\s*[A-Za-z]\)|^\s*\d+[\).\]]\s*/, "").trim();
}

function splitCommaOr(s: string): string[] {
  // Split by commas and " or " / " and "
  const parts = s
    .split(/,|\bor\b|\band\b/gi)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts;
}

export function extractOptions(text: string): string[] {
  if (!text || typeof text !== "string") return [];

  const t = text.trim();

  // 1) Pattern: "Would you like X, Y or Z?"
  const likeMatch = t.match(/would\s+you\s+(?:like|prefer|want)\s+([^?.!]+)[?.!]/i);
  if (likeMatch && likeMatch[1]) {
    const items = splitCommaOr(likeMatch[1]).map(normalizeLabel).filter((x) => x.length >= 2 && x.length <= 72);
    if (items.length >= 2) return dedupe(items);
  }

  // 2) Lines that look like options:
  //    - "- Option", "• Option", "* Option"
  //    - "1) Option", "1. Option", "a) Option"
  const lines = t.split(/\r?\n/).map((l) => l.trim());
  const optionLines: string[] = [];
  for (const line of lines) {
    if (
      /^[-•*\u2022]\s+/.test(line) ||
      /^[A-Za-z]\)\s+/.test(line) ||
      /^\d+[\).\]]\s+/.test(line)
    ) {
      optionLines.push(normalizeLabel(line));
    }
  }
  if (optionLines.length >= 2) {
    const cleaned = optionLines.map((x) => x.trim()).filter((x) => x.length >= 2 && x.length <= 120);
    if (cleaned.length >= 2) return dedupe(cleaned);
  }

  // 3) Pattern: "Options: X, Y, Z"
  const optionsMatch = t.match(/(?:options?|choices?|pick|choose)\s*:\s*([^?.!]+)/i);
  if (optionsMatch && optionsMatch[1]) {
    const items = splitCommaOr(optionsMatch[1]).map(normalizeLabel).filter((x) => x.length >= 2 && x.length <= 72);
    if (items.length >= 2) return dedupe(items);
  }

  return [];
}

function dedupe(arr: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of arr) {
    const key = s.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(s);
    }
  }
  return out;
}
  