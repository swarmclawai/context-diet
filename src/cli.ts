#!/usr/bin/env node
import process from "node:process";
import path from "node:path";
import { Command } from "commander";
import { runMcpServer } from "./mcp.js";
import { PRESETS, filterOutput, parsePreset } from "./presets.js";
import { runWithDiet } from "./runner.js";

const VERSION = "0.1.0";
const OK = 0;
const USER_ERROR = 1;
const INTERNAL_ERROR = 2;

interface Flags {
  json?: boolean;
  quiet?: boolean;
  cwd?: string;
}

main();

function main(): void {
  if (process.argv.includes("--help-agents")) {
    process.stdout.write(JSON.stringify(agentCatalog(), null, 2) + "\n");
    process.exit(OK);
  }
  buildProgram().parseAsync(process.argv).catch((err) => exitInternal(err, {}));
}

function buildProgram(): Command {
  const program = new Command();
  program
    .name("context-diet")
    .description("Deterministic output compressor for agent context.")
    .version(VERSION)
    .option("--json", "emit one-line machine-readable JSON on stdout")
    .option("--quiet", "suppress progress logs on stderr")
    .option("--cwd <path>", "working directory for relative paths");

  program.command("filter")
    .description("filter stdin with a preset")
    .argument("<preset>", `preset: ${PRESETS.join(", ")}`)
    .action(async (presetInput: string, _opts, cmd) => {
      const flags = mergeFlags(cmd);
      try {
        const preset = parsePreset(presetInput);
        const input = await readStdin();
        const result = filterOutput(preset, input);
        if (flags.json) successJson(result);
        else process.stdout.write(result.summary);
        process.exit(OK);
      } catch (err) {
        exitUser("E_INVALID_PRESET", err instanceof Error ? err.message : String(err), flags);
      }
    });

  program.command("run")
    .description("capture raw command output and print a compact summary")
    .option("--preset <preset>", `preset: ${PRESETS.join(", ")}`, "test-log")
    .argument("[command...]", "command after --")
    .allowUnknownOption(true)
    .action(async (command: string[], _opts, cmd) => {
      const flags = mergeFlags(cmd);
      const opts = cmd.opts() as { preset: string };
      try {
        const result = await runWithDiet({ command, cwd: resolveCwd(flags), preset: parsePreset(opts.preset) });
        if (flags.json) successJson(result);
        else {
          process.stdout.write(result.summary);
          if (!flags.quiet) process.stderr.write(`raw ${result.rawPath}\ncompact ${result.compactPath}\n`);
        }
        process.exit(result.exitCode === 0 ? OK : USER_ERROR);
      } catch (err) {
        exitInternal(err, flags);
      }
    });

  program.command("presets")
    .description("list available presets")
    .action((_opts, cmd) => {
      const flags = mergeFlags(cmd);
      if (flags.json) successJson({ presets: PRESETS });
      else process.stdout.write(PRESETS.join("\n") + "\n");
      process.exit(OK);
    });

  program.command("mcp")
    .description("run a tiny MCP stdio server exposing context_diet_filter")
    .action(() => runMcpServer());

  program.command("help-agents")
    .description("print machine-readable command catalog")
    .action(() => {
      process.stdout.write(JSON.stringify(agentCatalog(), null, 2) + "\n");
      process.exit(OK);
    });

  return program;
}

function readStdin(): Promise<string> {
  return new Promise((resolve) => {
    let input = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk) => {
      input += chunk;
    });
    process.stdin.on("end", () => resolve(input));
  });
}

function mergeFlags(cmd: Command): Flags {
  let current: Command | null = cmd;
  const merged: Record<string, unknown> = {};
  while (current) {
    Object.assign(merged, current.opts());
    current = current.parent;
  }
  return merged as Flags;
}

function resolveCwd(flags: Flags): string {
  return path.resolve(flags.cwd ?? process.cwd());
}

function successJson(data: unknown): void {
  process.stdout.write(JSON.stringify({ ok: true, data }) + "\n");
}

function exitUser(code: string, message: string, flags: Flags): void {
  if (flags.json) process.stdout.write(JSON.stringify({ ok: false, error: { code, message } }) + "\n");
  else process.stderr.write(`${code}: ${message}\n`);
  process.exit(USER_ERROR);
}

function exitInternal(err: unknown, flags: Flags): void {
  const message = err instanceof Error ? err.message : String(err);
  if (flags.json) process.stdout.write(JSON.stringify({ ok: false, error: { code: "E_INTERNAL", message } }) + "\n");
  else process.stderr.write(`E_INTERNAL: ${message}\n`);
  process.exit(INTERNAL_ERROR);
}

function agentCatalog(): unknown {
  return {
    name: "context-diet",
    version: VERSION,
    package: "@swarmclawai/context-diet",
    exitCodes: { ok: 0, userError: 1, internalError: 2 },
    jsonEnvelope: { success: { ok: true, data: {} }, failure: { ok: false, error: { code: "E_CODE", message: "message" } } },
    commands: [
      { name: "run", args: ["command..."], flags: ["--preset", "--json"], returns: "RunResult" },
      { name: "filter", args: ["preset"], returns: "FilterResult" },
      { name: "presets", returns: "PresetName[]" },
      { name: "mcp", returns: "stdio MCP server" }
    ]
  };
}
