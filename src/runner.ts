import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { filterOutput } from "./presets.js";
import type { PresetName, RunResult } from "./types.js";

export async function runWithDiet(options: { command: string[]; cwd?: string; preset?: PresetName }): Promise<RunResult> {
  if (options.command.length === 0) throw new Error("run requires a command after --");
  const cwd = path.resolve(options.cwd ?? process.cwd());
  const runDir = path.join(cwd, ".context-diet", "runs", `${new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14)}-${Math.random().toString(16).slice(2, 8)}`);
  fs.mkdirSync(runDir, { recursive: true });
  const execution = await execute(options.command, cwd);
  const raw = execution.stdout + execution.stderr;
  const rawPath = path.join(runDir, "raw.txt");
  const compactPath = path.join(runDir, "summary.md");
  fs.writeFileSync(rawPath, raw);
  const filtered = filterOutput(options.preset ?? "test-log", raw);
  fs.writeFileSync(compactPath, filtered.summary);
  const result: RunResult = {
    ...filtered,
    command: options.command,
    exitCode: execution.exitCode,
    runDir,
    rawPath,
    compactPath
  };
  fs.writeFileSync(path.join(runDir, "run.json"), JSON.stringify(result, null, 2) + "\n");
  return result;
}

function execute(command: string[], cwd: string): Promise<{ stdout: string; stderr: string; exitCode: number | null }> {
  return new Promise((resolve) => {
    const child = spawn(command[0]!, command.slice(1), { cwd, env: process.env });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });
    child.on("exit", (exitCode) => resolve({ stdout, stderr, exitCode }));
  });
}
