export type PresetName = "test-log" | "browser-snapshot" | "git-diff" | "npm-audit" | "stack-trace";

export interface FilterResult {
  preset: PresetName;
  rawBytes: number;
  compactBytes: number;
  estimatedRawTokens: number;
  estimatedCompactTokens: number;
  reductionPercent: number;
  summary: string;
}

export interface RunResult extends FilterResult {
  command: string[];
  exitCode: number | null;
  runDir: string;
  rawPath: string;
  compactPath: string;
}
