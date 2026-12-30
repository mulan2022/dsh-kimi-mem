#!/usr/bin/env node

// src/import-kimi-cli.ts
import { homedir } from "node:os";
import { join as join5 } from "node:path";

// src/import-kimi.ts
import { cpSync, existsSync as existsSync3, lstatSync, mkdirSync as mkdirSync4, readFileSync as readFileSync3, readdirSync as readdirSync2, realpathSync, renameSync, rmSync, writeFileSync as writeFileSync3 } from "node:fs";
import { dirname as dirname3, isAbsolute, join as join4, relative as relative2, resolve as resolve3, sep as sep2 } from "node:path";
import { randomUUID } from "node:crypto";

// src/paths.ts
import { basename, join, resolve } from "node:path";
function memRoot(home2) {
  return join(home2, ".dsh-mem");
}
function spacesDir(home2) {
  return join(memRoot(home2), "spaces");
}
function spaceDir(home2, kind) {
  return join(spacesDir(home2), kind);
}
function indexDbPath(home2) {
  return join(memRoot(home2), "index.db");
}

// src/state.ts
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join as join2 } from "node:path";
var EMPTY_STATE = {
  asked: {},
  dream: { lastRunAt: null, lastOutcome: null, lease: null },
  dreamSkip: []
};
function statePath(home2) {
  return join2(home2, ".dsh-mem", "state.json");
}
function readState(home2) {
  let raw;
  try {
    if (!existsSync(statePath(home2))) {
      return { asked: {}, dream: { ...EMPTY_STATE.dream }, dreamSkip: [] };
    }
    raw = JSON.parse(readFileSync(statePath(home2), "utf8"));
  } catch {
    return { asked: {}, dream: { ...EMPTY_STATE.dream }, dreamSkip: [] };
  }
  const o = raw && typeof raw === "object" ? raw : {};
  const asked = o.asked !== null && typeof o.asked === "object" ? o.asked : {};
  const d = o.dream !== null && typeof o.dream === "object" ? o.dream : {};
  const dreamSkip = Array.isArray(o.dreamSkip) ? o.dreamSkip.filter((x) => typeof x === "string") : [];
  const leaseRaw = d.lease;
  const lease = leaseRaw !== null && typeof leaseRaw === "object" && typeof leaseRaw.at === "string" ? {
    at: String(leaseRaw.at),
    by: typeof leaseRaw.by === "string" ? String(leaseRaw.by) : ""
  } : null;
  return {
    asked,
    dream: {
      lastRunAt: typeof d.lastRunAt === "string" ? d.lastRunAt : null,
      lastOutcome: d.lastOutcome === "ok" || d.lastOutcome === "error" || d.lastOutcome === "aborted" ? d.lastOutcome : null,
      lease
    },
    dreamSkip
  };
}
function updateState(home2, mutate) {
  const s = readState(home2);
  mutate(s);
  try {
    const p = statePath(home2);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, `${JSON.stringify(s, null, 2)}
`, "utf8");
  } catch {
  }
  return s;
}

// src/dream.ts
var LEASE_MINUTES = 30;
function leaseHeld(home2, now) {
  const lease = readState(home2).dream.lease;
  if (lease === null) return false;
  const at = Date.parse(lease.at);
  if (Number.isNaN(at)) return false;
  return now.getTime() - at < LEASE_MINUTES * 6e4;
}
function acquireLease(home2, by, now = /* @__PURE__ */ new Date()) {
  if (leaseHeld(home2, now)) return false;
  updateState(home2, (s) => {
    s.dream.lease = { at: now.toISOString(), by };
  });
  return true;
}
function releaseLease(home2) {
  updateState(home2, (s) => {
    s.dream.lease = null;
  });
}

// src/index-db.ts
import { DatabaseSync } from "node:sqlite";
import { mkdirSync as mkdirSync3, statSync as statSync2 } from "node:fs";
import { dirname as dirname2, basename as basename2 } from "node:path";

// src/vault.ts
import { existsSync as existsSync2, mkdirSync as mkdirSync2, readFileSync as readFileSync2, readdirSync, statSync, writeFileSync as writeFileSync2 } from "node:fs";
import { join as join3, relative, resolve as resolve2, sep } from "node:path";
var VAULT = {
  readme: "README.md",
  index: "index.md",
  observations: "observations.md",
  log: "log.md",
  sectionsYaml: "sections.yaml",
  sectionsDir: "sections",
  entitiesDir: "entities",
  rawDir: "raw",
  timelineDir: "raw/timeline",
  timelineSummary: "timeline.md"
};
var VAULT_DIRS = [
  VAULT.sectionsDir,
  VAULT.entitiesDir,
  VAULT.rawDir,
  VAULT.timelineDir
];
function resolveInsideVault(vaultDir, rel) {
  if (!rel) return null;
  if (rel.includes("\0")) return null;
  const root = resolve2(vaultDir);
  const abs = resolve2(root, rel);
  if (abs !== root && !abs.startsWith(root + sep)) return null;
  return abs;
}
function readVaultFile(vaultDir, rel) {
  const abs = resolveInsideVault(vaultDir, rel);
  if (!abs) return null;
  try {
    const st = statSync(abs);
    if (!st.isFile()) return null;
    return readFileSync2(abs, "utf8");
  } catch {
    return null;
  }
}
var IGNORED_ENTRIES = /* @__PURE__ */ new Set([".git", "node_modules", ".DS_Store"]);
function walkMarkdown(vaultDir, skipDirs = ["raw"]) {
  const out = [];
  if (!existsSync2(vaultDir)) return out;
  const skip = new Set(skipDirs.map((d) => d.replace(/\/+$/, "")));
  function walk(dir) {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (IGNORED_ENTRIES.has(e.name)) continue;
      const abs = join3(dir, e.name);
      const rel = relative(vaultDir, abs).split(sep).join("/");
      if (e.isDirectory()) {
        if (skip.has(rel) || skip.has(e.name)) continue;
        walk(abs);
      } else if (e.isFile() && e.name.endsWith(".md")) {
        out.push(rel);
      }
    }
  }
  walk(vaultDir);
  return out.sort();
}

// src/index-db.ts
var SCHEMA_VERSION = 3;
var META_SCHEMA = `
CREATE TABLE IF NOT EXISTS idx_meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;
var SCHEMA = `
CREATE TABLE IF NOT EXISTS idx_entries (
  path       TEXT PRIMARY KEY,
  rel        TEXT NOT NULL,
  space      TEXT NOT NULL,
  project    TEXT,
  kind       TEXT NOT NULL,
  name       TEXT,
  status     TEXT,
  body       TEXT NOT NULL,
  keywords   TEXT,
  importance INTEGER,
  embedding  BLOB,
  mtime      INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_entries_lookup ON idx_entries(space, project, kind);
CREATE INDEX IF NOT EXISTS idx_entries_name   ON idx_entries(name);

-- \u2500\u2500 \u6D88\u606F\u539F\u6587\uFF08\xA75.8 \u7D22\u5F15\u4E09\u5C42\u7684\u7B2C\u4E8C\u5C42\uFF09\uFF1A**\u4E00\u884C\u4E00\u8F6E** \u2500\u2500
-- \u4E0E idx_entries \u4E00\u6837\u662F**\u6D3E\u751F**\u7684\uFF1A\u53EF\u4ECE raw/turns/*.jsonl \u5B8C\u6574\u91CD\u5EFA\u3002
-- \u4E3B\u952E\u523B\u610F\u7528 (session, at) \u800C\u4E0D\u662F (session, turn)\uFF1Aturn \u53D6\u4E0D\u5230\u65F6\u662F NULL\uFF0C
-- \u800C SQLite \u7684\u590D\u5408\u4E3B\u952E**\u4E0D\u62E6 NULL** \u2014\u2014 \u62FF\u5B83\u5F53\u952E\u4F1A\u9759\u9ED8\u653E\u8FDB\u91CD\u590D\u884C\u3002
-- at \u662F ISO \u65F6\u95F4\u6233\u3001\u6BCF\u8F6E\u5FC5\u5199\uFF0C\u5929\u7136\u552F\u4E00\u3002
CREATE TABLE IF NOT EXISTS turns (
  session    TEXT NOT NULL,
  at         TEXT NOT NULL,
  turn       INTEGER,
  cwd        TEXT,
  space      TEXT NOT NULL,
  project    TEXT,
  user_text  TEXT NOT NULL,
  ai_compact TEXT NOT NULL,
  tools      TEXT,
  covered_by TEXT,
  PRIMARY KEY (session, at)
);
CREATE INDEX IF NOT EXISTS turns_by_session ON turns(session, at);

-- \u2500\u2500 \u5BF9\u8BDD\uFF08\u573A\uFF09\u7EA7\uFF1ARCC \u7684\u7F16\u6392\u5355\u4F4D\u4E0E\u622A\u65AD\u72B6\u6001\uFF08\xA75.8 \u7B2C\u4E09\u5C42\uFF09 \u2500\u2500
-- **\u4E0D\u662F\u7EAF\u6D3E\u751F\u7684**\uFF1Atitle \u6765\u81EA dsh-session-title\uFF0Cin_rcc / rcc_truncated
-- \u7531 RCC \u62FC\u88C5\u65F6\u56DE\u5199\u3002\u6240\u4EE5\u7248\u672C\u5347\u7EA7**\u4E0D\u91CD\u5EFA\u5B83**\u3002
CREATE TABLE IF NOT EXISTS sessions (
  session_id    TEXT PRIMARY KEY,
  title         TEXT,
  started_at    INTEGER,
  in_rcc        INTEGER NOT NULL DEFAULT 0,
  rcc_truncated INTEGER NOT NULL DEFAULT 0
);
`;
function entryKey(space, project, rel) {
  return project ? `${space}:${project}:${rel}` : `${space}:${rel}`;
}
function openIndex(dbPath) {
  mkdirSync3(dirname2(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL");
  db.exec(META_SCHEMA);
  const row = db.prepare("SELECT value FROM idx_meta WHERE key = ?").get("schema_version");
  const found = row?.value === void 0 ? 0 : Number(row.value);
  if (found !== SCHEMA_VERSION) {
    db.exec("DROP TABLE IF EXISTS idx_entries");
    db.exec("DROP TABLE IF EXISTS turns");
    db.exec(SCHEMA);
    db.prepare(
      "INSERT INTO idx_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    ).run("schema_version", String(SCHEMA_VERSION));
  } else {
    db.exec(SCHEMA);
  }
  return db;
}
function closeIndex(db) {
  try {
    db?.close();
  } catch {
  }
}
function kindOf(rel) {
  if (rel.startsWith("sections/")) return "section";
  if (rel.startsWith("entities/")) return "entity";
  if (rel === "observations.md") return "observ";
  if (rel === "README.md") return "readme";
  if (rel === "index.md") return "index";
  if (rel === "log.md") return "log";
  if (rel === "timeline.md") return "timeline";
  if (rel.startsWith("raw/")) return "raw";
  return "other";
}
function parseFrontMatter(text) {
  if (!/^---\r?\n/.test(text)) return { attrs: {}, lists: {}, body: text };
  const end = text.indexOf("\n---", 3);
  if (end < 0) return { attrs: {}, lists: {}, body: text };
  const head = text.slice(3, end);
  const body = text.slice(end + 4).replace(/^\r?\n/, "");
  const attrs = {};
  const lists = {};
  let listKey = null;
  const unquote2 = (value) => {
    const v = value.trim();
    if (v.startsWith('"') && v.endsWith('"')) {
      try {
        return JSON.parse(v);
      } catch {
        return v.slice(1, -1);
      }
    }
    return v.startsWith("'") && v.endsWith("'") ? v.slice(1, -1).replace(/''/g, "'") : v;
  };
  for (const line of head.split(/\r?\n/)) {
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const item = /^\s+-\s+(.+?)\s*$/.exec(line);
    if (item && listKey) {
      const value = unquote2(item[1]);
      if (value) lists[listKey].push(value);
      continue;
    }
    const m = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(line);
    listKey = null;
    if (!m) continue;
    attrs[m[1]] = unquote2(m[2]);
    if (m[2].trim() === "") {
      listKey = m[1];
      lists[listKey] = [];
    }
  }
  return { attrs, lists, body };
}
function rebuildVault(db, vaultDir, space, project, opts = {}) {
  const files = walkMarkdown(vaultDir, opts.skipDirs ?? ["raw"]);
  const seen = /* @__PURE__ */ new Set();
  const now = Date.now();
  let indexed = 0;
  const upsert = db.prepare(`
    INSERT INTO idx_entries (path, rel, space, project, kind, name, status, body, keywords, importance, mtime, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?)
    ON CONFLICT(path) DO UPDATE SET
      rel = excluded.rel,
      space = excluded.space,
      project = excluded.project,
      kind = excluded.kind,
      name = excluded.name,
      status = excluded.status,
      body = excluded.body,
      mtime = excluded.mtime,
      updated_at = excluded.updated_at
  `);
  for (const rel of files) {
    const text = readVaultFile(vaultDir, rel);
    if (text === null) continue;
    const { attrs, body } = parseFrontMatter(text);
    const kind = kindOf(rel);
    const name = attrs.name ?? basename2(rel).replace(/\.md$/, "");
    let mtime = now;
    const abs = resolveInsideVault(vaultDir, rel);
    if (abs !== null) {
      try {
        mtime = Math.floor(statSync2(abs).mtimeMs);
      } catch {
      }
    }
    upsert.run(entryKey(space, project, rel), rel, space, project, kind, name, attrs.status ?? null, body, mtime, mtime);
    seen.add(rel);
    indexed++;
  }
  const existing = db.prepare("SELECT path, rel FROM idx_entries WHERE space = ? AND (project IS ? OR project = ?)").all(space, project, project);
  const del = db.prepare("DELETE FROM idx_entries WHERE path = ?");
  let removed = 0;
  for (const row of existing) {
    if (!seen.has(row.rel)) {
      del.run(row.path);
      removed++;
    }
  }
  return { indexed, removed, scanned: files.length };
}

// src/sections.ts
function unquote(v) {
  const t = v.trim();
  if (t.startsWith('"') && t.endsWith('"') || t.startsWith("'") && t.endsWith("'")) {
    return t.slice(1, -1);
  }
  return t;
}
function parseSectionsYaml(text) {
  const out = [];
  let cur = null;
  let inSections = false;
  const flush = () => {
    if (cur && cur.name && cur.file) {
      out.push({
        name: cur.name,
        file: cur.file,
        resident: cur.resident ?? false,
        order: cur.order ?? out.length * 10,
        ...cur.window === void 0 ? {} : { window: cur.window },
        hint: cur.hint ?? ""
      });
    }
    cur = null;
  };
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+#.*$/, "");
    if (!line.trim()) continue;
    if (/^#/.test(line.trim())) continue;
    const indent = line.length - line.trimStart().length;
    const body = line.trim();
    if (indent === 0) {
      inSections = /^sections\s*:/.test(body);
      if (!inSections) flush();
      continue;
    }
    if (!inSections) continue;
    if (body.startsWith("- ")) {
      flush();
      cur = {};
      const rest = body.slice(2);
      const m2 = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(rest);
      if (m2) assign(m2[1], m2[2]);
      continue;
    }
    const m = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(body);
    if (m) assign(m[1], m[2]);
  }
  flush();
  return out.sort((a, b) => a.order - b.order);
  function assign(key, value) {
    if (!cur) cur = {};
    switch (key) {
      case "name":
      case "title":
        cur.name = unquote(value);
        break;
      case "file":
      case "path":
        cur.file = unquote(value);
        if (key === "path" && cur.resident === void 0) cur.resident = true;
        break;
      case "resident":
        cur.resident = /^true$/i.test(unquote(value));
        break;
      case "order": {
        const n = Number(unquote(value));
        cur.order = Number.isFinite(n) ? n : 999;
        break;
      }
      case "window": {
        const w = unquote(value);
        if (w === "current-month" || w === "month-archive") cur.window = w;
        break;
      }
      case "hint":
        cur.hint = unquote(value);
        break;
      default:
        break;
    }
  }
}
function sectionInjectCap(text) {
  const match = /^inject_char_cap:\s*(\d+)\s*$/m.exec(text);
  const cap = match ? Number(match[1]) : 0;
  return cap > 0 && Number.isSafeInteger(cap) ? cap : null;
}

// src/import-kimi.ts
function contains(parent, child) {
  const rel = relative2(parent, child);
  return rel === "" || !rel.startsWith(`..${sep2}`) && rel !== ".." && !isAbsolute(rel);
}
function inspectKimiVault(source2) {
  const dir = realpathSync(resolve3(source2));
  const files = [];
  let bytes = 0;
  function walk(path) {
    for (const entry of readdirSync2(path)) {
      const full = join4(path, entry);
      const stat = lstatSync(full);
      if (stat.isSymbolicLink()) throw new Error("\u5BFC\u5165\u76EE\u5F55\u4E0D\u80FD\u5305\u542B\u7B26\u53F7\u94FE\u63A5\u6216 junction");
      if (stat.isDirectory()) walk(full);
      else if (stat.isFile()) {
        bytes += stat.size;
        files.push(relative2(dir, full).split(sep2).join("/"));
        if (bytes > 200 * 1024 * 1024 || files.length > 1e4) throw new Error("\u5BFC\u51FA\u8D85\u8FC7 200 MB \u6216 10000 \u4E2A\u6587\u4EF6");
      } else throw new Error("\u5BFC\u5165\u76EE\u5F55\u5305\u542B\u4E0D\u652F\u6301\u7684\u6587\u4EF6\u7C7B\u578B");
    }
  }
  walk(dir);
  const yaml = readFileSync3(join4(dir, "sections.yaml"), "utf8");
  const sections = parseSectionsYaml(yaml);
  if (!sections.length || !sections.every((s) => s.file.startsWith("sections/") && contains(dir, resolve3(dir, s.file)) && files.includes(s.file))) {
    throw new Error("sections.yaml \u65E0\u6709\u6548\u5206\u8282\uFF0C\u6216\u6307\u5411\u7F3A\u5931/\u8D8A\u754C\u6587\u4EF6");
  }
  if (!files.includes("observations.md") || !files.some((f) => f.startsWith("entities/") && f.endsWith(".md"))) {
    throw new Error("\u8BF7\u9009\u62E9\u89E3\u538B\u540E\u7684 Kimi vault \u6839\u76EE\u5F55\uFF08\u5305\u542B sections.yaml\u3001observations.md\u3001entities/\uFF09");
  }
  const canonical = files.filter((f) => !f.startsWith("raw/") && f.endsWith(".md"));
  const refs = /* @__PURE__ */ new Set();
  for (const file of canonical) {
    for (const match of readFileSync3(join4(dir, file), "utf8").matchAll(/\[\^(\d+)\]/g)) refs.add(Number(match[1]));
  }
  if ([...refs].some((n) => !Number.isSafeInteger(n) || n <= 0)) throw new Error("\u6765\u6E90\u7F16\u53F7\u65E0\u6548");
  const sectionChars = sections.reduce((n, s) => n + readFileSync3(join4(dir, s.file), "utf8").length, 0);
  return {
    dir,
    files,
    bytes,
    sections,
    sectionChars,
    injectCharCap: sectionInjectCap(yaml),
    refs: [...refs].sort((a, b) => a - b),
    entities: files.filter((f) => /^entities\/[^/]+\.md$/.test(f)).length
  };
}
function importKimiVault(home2, source2, db) {
  const info = inspectKimiVault(source2);
  const root = memRoot(resolve3(home2));
  mkdirSync4(root, { recursive: true });
  const actualRoot = realpathSync(root);
  if (contains(actualRoot, info.dir) || contains(info.dir, actualRoot)) throw new Error("\u6E90\u76EE\u5F55\u4E0D\u80FD\u4E0E\u76EE\u6807\u8BB0\u5FC6\u5E93\u91CD\u53E0");
  const target = spaceDir(resolve3(home2), "chat");
  mkdirSync4(dirname3(target), { recursive: true });
  if (!contains(actualRoot, realpathSync(dirname3(target))) || existsSync3(target) && lstatSync(target).isSymbolicLink()) {
    throw new Error("\u76EE\u6807\u804A\u5929\u5E93\u4E0D\u80FD\u662F\u7B26\u53F7\u94FE\u63A5\u6216 junction");
  }
  if (!acquireLease(home2, "kimi-import")) throw new Error("\u8BB0\u5FC6\u6574\u7406\u6B63\u5728\u8FD0\u884C\uFF0C\u8BF7\u5B8C\u6210\u540E\u91CD\u8BD5");
  const id = `${(/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-")}-${randomUUID()}`;
  const stage = join4(actualRoot, `kimi-stage-${id}`);
  const backup = join4(actualRoot, "backups", `kimi-${id}`, "chat");
  let moved = false;
  let installed = false;
  let transaction = false;
  try {
    cpSync(info.dir, stage, { recursive: true, preserveTimestamps: true });
    const original = join4(stage, "raw", "kimi-original");
    mkdirSync4(original, { recursive: true });
    for (const file of ["README.md", "index.md", "sections.yaml"]) {
      if (existsSync3(join4(stage, file))) cpSync(join4(stage, file), join4(original, file));
    }
    writeFileSync3(join4(stage, "raw", "anchors.jsonl"), info.refs.map((id2) => JSON.stringify({
      id: id2,
      session: "",
      turn: 0,
      at: "",
      kind: "kimi-import",
      external: { provider: "kimi", sourceRef: id2, originalAvailable: false }
    })).join("\n") + "\n");
    const note = "Kimi \u5BFC\u5165\u8D44\u6599\uFF1B\u539F\u59CB\u4F1A\u8BDD\u672A\u968F\u5BFC\u51FA\u63D0\u4F9B\uFF0C\u6765\u6E90\u89D2\u6807\u4EC5\u4FDD\u7559 Kimi source_ref\uFF0C\u4E0D\u4EE3\u8868 DSH \u4F1A\u8BDD\u3002";
    writeFileSync3(join4(stage, "README.md"), `# Memory Vault

> ${note}

` + info.sections.map((s) => `## ${s.name}

${readFileSync3(join4(stage, s.file), "utf8").trim()}
`).join("\n"));
    const pages = info.files.filter((f) => /^(sections|entities)\/.*\.md$/.test(f));
    writeFileSync3(join4(stage, "index.md"), "# Vault Index\n\n" + pages.map((f) => `- [[${f.slice(0, -3)}|${f.slice(0, -3).split("/").pop()}]]`).join("\n") + "\n");
    const report = {
      provider: "kimi",
      importedAt: (/* @__PURE__ */ new Date()).toISOString(),
      source: info.dir,
      target,
      backup: existsSync3(target) ? backup : null,
      files: info.files.length,
      bytes: info.bytes,
      sections: info.sections.length,
      entities: info.entities,
      sourceRefs: info.refs.length,
      sectionChars: info.sectionChars,
      injectCharCap: info.injectCharCap,
      overSectionBudget: info.injectCharCap !== null && info.sectionChars > info.injectCharCap,
      originalConversationsAvailable: false,
      warnings: ["README/index \u5DF2\u4ECE canonical \u6587\u4EF6\u91CD\u5EFA\uFF1B\u539F\u7248\u5728 raw/kimi-original\u3002", "\u4E0D\u5BFC\u5165 RCC \u5BF9\u8BDD\u5386\u53F2\uFF1B\u539F\u59CB\u4F1A\u8BDD\u672A\u5305\u542B\u5728\u672C\u5BFC\u51FA\u4E2D\u3002", "shared \u5E38\u9A7B\u8BB0\u5FC6\u548C\u9879\u76EE\u5E93\u4FDD\u6301\u539F\u6837\u3002", "inject_char_cap \u4FDD\u7559\u4E3A\u6574\u7406\u9884\u7B97\u76EE\u6807\uFF0C\u4E0D\u636E\u6B64\u5220\u9664\u6216\u88C1\u5207 canonical \u6587\u4EF6\uFF1B\u6CE8\u5165\u4ECD\u53D7 injectMaxChars \u9650\u5236\u3002"]
    };
    writeFileSync3(join4(stage, "raw", "kimi-import.json"), JSON.stringify(report, null, 2));
    if (db) {
      db.exec("BEGIN IMMEDIATE");
      transaction = true;
    }
    if (existsSync3(target)) {
      mkdirSync4(dirname3(backup), { recursive: true });
      if (!contains(actualRoot, realpathSync(dirname3(backup)))) throw new Error("\u5907\u4EFD\u76EE\u5F55\u4E0D\u80FD\u6307\u5411\u8BB0\u5FC6\u5E93\u5916\u90E8");
      renameSync(target, backup);
      moved = true;
    }
    renameSync(stage, target);
    installed = true;
    if (db) rebuildVault(db, target, "chat", null);
    if (db) {
      db.exec("COMMIT");
      transaction = false;
    }
    return report;
  } catch (error) {
    if (transaction) db.exec("ROLLBACK");
    if (installed) rmSync(target, { recursive: true, force: true });
    if (moved) renameSync(backup, target);
    throw error;
  } finally {
    if (existsSync3(stage)) rmSync(stage, { recursive: true, force: true });
    releaseLease(home2);
  }
}

// src/import-kimi-cli.ts
var args = process.argv.slice(2);
var source = args[0];
var homeAt = args.indexOf("--home");
var home = homeAt < 0 ? process.env.DSH_HOME || join5(homedir(), ".dsh") : args[homeAt + 1];
try {
  if (!source || !home) throw new Error("\u7528\u6CD5: dsh-mem-import-kimi <\u89E3\u538B\u76EE\u5F55> [--home <dsh home>] [--preview]");
  if (args.includes("--preview")) {
    const { dir, bytes, files, sections, refs, entities } = inspectKimiVault(source);
    console.log(JSON.stringify({ source: dir, home, files: files.length, bytes, sections, sourceRefs: refs.length, entities }, null, 2));
  } else {
    const db = openIndex(indexDbPath(home));
    try {
      console.log(JSON.stringify(importKimiVault(home, source, db), null, 2));
    } finally {
      closeIndex(db);
    }
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
