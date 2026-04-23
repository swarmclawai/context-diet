import type { FilterResult, PresetName } from "./types.js";

export const PRESETS: PresetName[] = ["test-log", "browser-snapshot", "git-diff", "npm-audit", "stack-trace"];

export function filterOutput(preset: PresetName, input: string): FilterResult {
  const summary = applyPreset(preset, input).trimEnd() + "\n";
  const rawBytes = Buffer.byteLength(input);
  const compactBytes = Buffer.byteLength(summary);
  const estimatedRawTokens = estimateTokens(input);
  const estimatedCompactTokens = estimateTokens(summary);
  return {
    preset,
    rawBytes,
    compactBytes,
    estimatedRawTokens,
    estimatedCompactTokens,
    reductionPercent: rawBytes === 0 ? 0 : Math.max(0, Math.round((1 - compactBytes / rawBytes) * 100)),
    summary
  };
}

export function parsePreset(input: string): PresetName {
  if ((PRESETS as string[]).includes(input)) return input as PresetName;
  throw new Error(`preset must be one of: ${PRESETS.join(", ")}`);
}

function applyPreset(preset: PresetName, input: string): string {
  switch (preset) {
    case "test-log":
      return testLog(input);
    case "browser-snapshot":
      return browserSnapshot(input);
    case "git-diff":
      return gitDiff(input);
    case "npm-audit":
      return npmAudit(input);
    case "stack-trace":
      return stackTrace(input);
  }
}

function testLog(input: string): string {
  const lines = input.split(/\r?\n/);
  const important = lines.filter((line) => /(fail|failed|error|exception|expected|received|not ok|✗|×|summary|tests?)/i.test(line));
  return section("Test Log Diet", important.length ? important.slice(-120) : edge(lines));
}

function browserSnapshot(input: string): string {
  const lines = input.split(/\r?\n/);
  const important = lines.filter((line) => /(role=|button|input|textbox|link|heading|alert|error|console|request|response|status|url:|title:)/i.test(line));
  return section("Browser Snapshot Diet", important.length ? important.slice(0, 160) : edge(lines));
}

function gitDiff(input: string): string {
  const lines = input.split(/\r?\n/);
  const files = lines.filter((line) => line.startsWith("diff --git ") || line.startsWith("+++ ") || line.startsWith("--- "));
  const hunks = lines.filter((line) => line.startsWith("@@"));
  const changes = lines.filter((line) => /^[+-][^+-]/.test(line)).slice(0, 160);
  return section("Git Diff Diet", [
    `files: ${files.filter((line) => line.startsWith("diff --git ")).length}`,
    `hunks: ${hunks.length}`,
    ...files.slice(0, 80),
    ...hunks.slice(0, 80),
    ...changes
  ]);
}

function npmAudit(input: string): string {
  const lines = input.split(/\r?\n/);
  const important = lines.filter((line) => /(critical|high|moderate|low|vulnerab|advisory|package|dependency|fix available|npm audit fix)/i.test(line));
  return section("npm Audit Diet", important.length ? important.slice(0, 160) : edge(lines));
}

function stackTrace(input: string): string {
  const lines = input.split(/\r?\n/);
  const important = lines.filter((line) => /(error|exception|caused by|^\s+at\s+|traceback|file ")/i.test(line));
  return section("Stack Trace Diet", important.slice(0, 120));
}

function section(title: string, lines: string[]): string {
  return [`# ${title}`, "", ...dedupe(lines).filter(Boolean)].join("\n");
}

function edge(lines: string[]): string[] {
  if (lines.length <= 80) return lines;
  return [...lines.slice(0, 40), `... ${lines.length - 80} line(s) omitted ...`, ...lines.slice(-40)];
}

function dedupe(lines: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of lines) {
    if (seen.has(line)) continue;
    seen.add(line);
    out.push(line);
  }
  return out;
}

function estimateTokens(input: string): number {
  return Math.ceil(input.length / 4);
}
