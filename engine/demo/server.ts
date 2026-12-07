/**
 * Local demo server for Tether - lets you run the real engine (contract
 * extraction, hard checks, soft judge) from a browser UI, for showing the
 * project to a guide/committee without needing the VS Code extension.
 *
 * Run: npm run demo   (from engine/), then open http://localhost:4100
 *
 * If ANTHROPIC_API_KEY is set, extraction and the behavior judge call the
 * real Claude API. If it isn't, both fall back to a simple local mock so
 * the full pipeline still runs end to end for a demo.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";

import { buildContract, extractContract } from "../src/contract/extract.js";
import type { Contract, ContractPrimitive } from "../src/contract/schema.js";
import { checkFileScope } from "../src/checker/hard/scope.js";
import { checkApiPreservation, type FileVersions } from "../src/checker/hard/apiPreservation.js";
import { judgeBehaviorPreservation, buildJudgeFinding } from "../src/checker/soft/behaviorJudge.js";
import type { ConformanceFinding } from "../src/types/conformance.js";
import { languageForFile } from "../src/checker/hard/parser.js";
import { matchesAnyGlob } from "../src/checker/hard/glob.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
const PORT = Number(process.env.PORT || 4100);

const API_KEY = process.env.ANTHROPIC_API_KEY;
const client = API_KEY ? new Anthropic({ apiKey: API_KEY }) : undefined;

function mockExtract(sourceRequest: string): Contract {
  const primitives: ContractPrimitive[] = [
    {
      type: "preserve_behavior",
      description: sourceRequest.trim(),
      targets: ["**/*"],
    },
  ];
  return buildContract(sourceRequest, primitives);
}

async function mockJudge(description: string, before: string, after: string, filePath: string): Promise<ConformanceFinding> {
  if (before === after) {
    return buildJudgeFinding("preserve_behavior", filePath, {
      verdict: "conforms",
      confidence: 0.95,
      explanation: "File content is unchanged (mock judge - no ANTHROPIC_API_KEY set).",
    });
  }
  return buildJudgeFinding("preserve_behavior", filePath, {
    verdict: "abstain",
    confidence: 0.3,
    explanation:
      "No ANTHROPIC_API_KEY set, so this is a stand-in verdict, not a real semantic judgement. " +
      "Set the key and restart the server to see the calibrated LLM judge decide conforms/violates here.",
  });
}

interface CheckBody {
  contract: Contract;
  files: { path: string; before: string; after: string }[];
}

async function runCheck(body: CheckBody): Promise<{ contractId: string; findings: ConformanceFinding[]; checkedAt: string; mode: string }> {
  const { contract, files } = body;
  const changedPaths = files.map((f) => f.path);
  const changedFiles: Record<string, FileVersions> = {};
  for (const f of files) changedFiles[f.path] = { before: f.before, after: f.after };

  const findings: ConformanceFinding[] = [
    ...checkFileScope(contract, changedPaths),
    ...checkApiPreservation(contract, changedFiles),
  ];

  const behaviorPrimitives = contract.primitives.filter((p) => p.type === "preserve_behavior");
  if (behaviorPrimitives.length > 0) {
    if (client) {
      findings.push(...(await judgeBehaviorPreservation(client, contract, changedFiles)));
    } else {
      for (const primitive of behaviorPrimitives) {
        for (const f of files) {
          findings.push(await mockJudge(primitive.description, f.before, f.after, f.path));
        }
      }
    }
  }

  return { contractId: contract.id, findings, checkedAt: new Date().toISOString(), mode: client ? "live" : "mock" };
}

// ---------------------------------------------------------------------------
// Live watch mode - points at a real project folder (e.g. a CRM being built
// by a coding agent in another window) and streams a conformance finding to
// the browser dashboard every time a watched file is saved.
// ---------------------------------------------------------------------------

const IGNORED_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", ".turbo", "coverage"]);

interface WatchState {
  dir: string;
  contract: Contract;
  snapshot: Map<string, string>;
  watcher: fs.FSWatcher;
  pending: Map<string, NodeJS.Timeout>;
}

let watchState: WatchState | undefined;
const sseClients = new Set<http.ServerResponse>();

function broadcast(event: Record<string, unknown>): void {
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (const res of sseClients) res.write(payload);
}

function listSupportedFiles(root: string): string[] {
  const out: string[] = [];
  function walk(dir: string): void {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (!IGNORED_DIRS.has(entry.name)) walk(path.join(dir, entry.name));
        continue;
      }
      const full = path.join(dir, entry.name);
      if (languageForFile(full) && out.length < 500) out.push(full);
    }
  }
  walk(root);
  return out;
}

function stopWatch(): void {
  if (!watchState) return;
  watchState.watcher.close();
  for (const t of watchState.pending.values()) clearTimeout(t);
  watchState = undefined;
}

async function handleFileEvent(relPath: string, absPath: string): Promise<void> {
  if (!watchState) return;
  const { contract, snapshot, dir } = watchState;
  let after: string;
  try {
    after = fs.readFileSync(absPath, "utf8");
  } catch {
    // file was deleted/renamed away - drop it from the snapshot and move on
    snapshot.delete(relPath);
    return;
  }
  const before = snapshot.get(relPath) ?? "";
  if (before === after) return; // fs.watch often fires twice per save
  snapshot.set(relPath, after);

  broadcast({ type: "checking", path: relPath });

  const findings: ConformanceFinding[] = [...checkFileScope(contract, [relPath])];
  if (before) {
    findings.push(...checkApiPreservation(contract, { [relPath]: { before, after } }));
  }

  const behaviorPrimitives = contract.primitives.filter(
    (p) => p.type === "preserve_behavior" && matchesAnyGlob(p.targets, relPath)
  );
  if (before && behaviorPrimitives.length > 0) {
    if (client) {
      findings.push(...(await judgeBehaviorPreservation(client, contract, { [relPath]: { before, after } })));
    } else {
      for (const primitive of behaviorPrimitives) {
        findings.push(await mockJudge(primitive.description, before, after, relPath));
      }
    }
  }

  broadcast({ type: "result", path: relPath, findings, checkedAt: new Date().toISOString() });
  void dir;
}

function startWatch(dir: string, contract: Contract): { filesTracked: number } {
  stopWatch();
  const absDir = path.resolve(dir);
  if (!fs.existsSync(absDir) || !fs.statSync(absDir).isDirectory()) {
    throw new Error(`Not a directory: ${absDir}`);
  }
  const files = listSupportedFiles(absDir);
  const snapshot = new Map<string, string>();
  for (const f of files) {
    const rel = path.relative(absDir, f).split(path.sep).join("/");
    try {
      snapshot.set(rel, fs.readFileSync(f, "utf8"));
    } catch {
      // unreadable file, skip
    }
  }

  const pending = new Map<string, NodeJS.Timeout>();
  const watcher = fs.watch(absDir, { recursive: true }, (_event, filename) => {
    if (!filename) return;
    const rel = filename.split(path.sep).join("/");
    const topDir = rel.split("/")[0];
    if (topDir && IGNORED_DIRS.has(topDir)) return;
    const abs = path.join(absDir, filename);

    const existing = pending.get(rel);
    if (existing) clearTimeout(existing);
    pending.set(
      rel,
      setTimeout(() => {
        pending.delete(rel);
        handleFileEvent(rel, abs).catch((err) => broadcast({ type: "error", path: rel, message: (err as Error).message }));
      }, 250)
    );
  });

  watchState = { dir: absDir, contract, snapshot, watcher, pending };
  broadcast({ type: "watch-started", dir: absDir, filesTracked: snapshot.size });
  return { filesTracked: snapshot.size };
}

const MIME: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

function serveStatic(req: http.IncomingMessage, res: http.ServerResponse): void {
  const urlPath = req.url === "/" ? "/index.html" : (req.url ?? "/index.html");
  const filePath = path.join(PUBLIC_DIR, urlPath);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404).end("Not found");
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": MIME[ext] ?? "application/octet-stream" }).end(data);
  });
}

function readJsonBody(req: http.IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && req.url === "/api/status") {
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ mode: client ? "live" : "mock" }));
      return;
    }

    if (req.method === "POST" && req.url === "/api/extract") {
      const { request } = (await readJsonBody(req)) as { request: string };
      const contract = client ? await extractContract(client, request) : mockExtract(request);
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(contract));
      return;
    }

    if (req.method === "POST" && req.url === "/api/check") {
      const body = (await readJsonBody(req)) as CheckBody;
      const result = await runCheck(body);
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(result));
      return;
    }

    if (req.method === "GET" && req.url === "/api/events") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });
      res.write(`data: ${JSON.stringify({ type: "connected", watching: watchState?.dir })}\n\n`);
      sseClients.add(res);
      req.on("close", () => sseClients.delete(res));
      return;
    }

    if (req.method === "POST" && req.url === "/api/watch/start") {
      const { dir, contract } = (await readJsonBody(req)) as { dir: string; contract: Contract };
      try {
        const result = startWatch(dir, contract);
        res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(result));
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json" }).end(JSON.stringify({ error: (err as Error).message }));
      }
      return;
    }

    if (req.method === "POST" && req.url === "/api/watch/stop") {
      stopWatch();
      broadcast({ type: "watch-stopped" });
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ ok: true }));
      return;
    }

    if (req.method === "GET" && req.url === "/api/watch/status") {
      res.writeHead(200, { "Content-Type": "application/json" }).end(
        JSON.stringify(watchState ? { watching: true, dir: watchState.dir, filesTracked: watchState.snapshot.size } : { watching: false })
      );
      return;
    }

    if (req.method === "GET") {
      serveStatic(req, res);
      return;
    }

    res.writeHead(404).end("Not found");
  } catch (err) {
    console.error(err);
    res.writeHead(500, { "Content-Type": "application/json" }).end(JSON.stringify({ error: (err as Error).message }));
  }
});

server.listen(PORT, () => {
  console.log(`Tether demo running at http://localhost:${PORT}`);
  console.log(client ? "Mode: LIVE (ANTHROPIC_API_KEY detected)" : "Mode: MOCK (no ANTHROPIC_API_KEY - set it for real extraction/judging)");
});
