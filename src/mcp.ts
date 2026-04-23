import readline from "node:readline";
import { filterOutput, parsePreset } from "./presets.js";

interface JsonRpc {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: unknown;
}

export function runMcpServer(): void {
  const lines = readline.createInterface({ input: process.stdin });
  lines.on("line", (line) => {
    const message = parse(line);
    if (!message || message.id == null) return;
    if (message.method === "tools/list") {
      send(message.id, {
        tools: [{
          name: "context_diet_filter",
          description: "Compress noisy output with a deterministic Context Diet preset.",
          inputSchema: {
            type: "object",
            properties: {
              preset: { type: "string", enum: ["test-log", "browser-snapshot", "git-diff", "npm-audit", "stack-trace"] },
              input: { type: "string" }
            },
            required: ["preset", "input"]
          }
        }]
      });
      return;
    }
    if (message.method === "tools/call") {
      const params = message.params as { name?: string; arguments?: { preset?: string; input?: string } };
      if (params.name !== "context_diet_filter") return sendError(message.id, "unknown tool");
      try {
        const result = filterOutput(parsePreset(params.arguments?.preset ?? ""), params.arguments?.input ?? "");
        send(message.id, { content: [{ type: "text", text: result.summary }], structuredContent: result });
      } catch (err) {
        sendError(message.id, err instanceof Error ? err.message : String(err));
      }
      return;
    }
    sendError(message.id, `unsupported method ${message.method}`);
  });
}

function send(id: string | number | null, result: unknown): void {
  process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id, result }) + "\n");
}

function sendError(id: string | number | null, message: string): void {
  process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id, error: { code: -32000, message } }) + "\n");
}

function parse(line: string): JsonRpc | undefined {
  try {
    return JSON.parse(line) as JsonRpc;
  } catch {
    return undefined;
  }
}
