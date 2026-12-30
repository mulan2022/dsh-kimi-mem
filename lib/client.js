window.__ModuleLoader__.load({
  id: "dsh-mem",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client.ts
var client_exports = {};
__export(client_exports, {
  apply: () => apply,
  dreamMenuPlan: () => dreamMenuPlan,
  inject: () => inject,
  injectDreamItems: () => injectDreamItems,
  name: () => name,
  readSessionIdFromRow: () => readSessionIdFromRow,
  renderFileBody: () => renderFileBody,
  sessionIdFromTarget: () => sessionIdFromTarget
});
module.exports = __toCommonJS(client_exports);

// src/client-dream-menu.ts
var ITEM_ATTR = "data-dshmem-dream-item";
var SID_ATTR = "data-dshmem-session-id";
var ROW_ACTIONS_SEL = '[class*="_rowActions"]';
var SESSION_ROW_SEL = '[role="treeitem"][class*="_sessionRow"]';
var MENU_OPEN_ROW_SEL = '[role="treeitem"][class*="_sessionRow"][class*="_menuOpen"]';
var MENU_SEL = '[role="menu"]';
var MENU_ITEM_SEL = '[role="menuitem"]';
var MENU_WINDOW_MS = 1500;
var FIBER_KEY_RE = /^__reactFiber\$/;
var ICON_RUN = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 3 14h7l-1 8 10-12h-7z"/></svg>';
var ICON_SKIP = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
var ICON_UNSKIP = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
function dreamMenuPlan(skipped) {
  return [
    { key: "run", label: "\u73B0\u5728\u6574\u7406\u8BB0\u5FC6", icon: ICON_RUN },
    {
      key: "toggle",
      label: skipped ? "\u53D6\u6D88\u8DF3\u8FC7\u6574\u7406\u8BB0\u5FC6" : "\u8DF3\u8FC7\u6574\u7406\u8BB0\u5FC6",
      icon: skipped ? ICON_UNSKIP : ICON_SKIP
    }
  ];
}
function readSessionIdFromRow(row) {
  if (row === null || typeof row !== "object") return null;
  const rec = row;
  let fiber = null;
  for (const key of Object.keys(rec)) {
    if (FIBER_KEY_RE.test(key)) {
      fiber = rec[key];
      break;
    }
  }
  let cur = fiber;
  for (let depth = 0; depth < 8 && cur !== null && cur !== void 0; depth += 1) {
    if (typeof cur.key === "string" && cur.key.length > 0) return cur.key;
    cur = cur.return ?? null;
  }
  return null;
}
function sessionIdFromTarget(target) {
  const el2 = target;
  if (el2 === null || el2 === void 0 || typeof el2.closest !== "function") return null;
  if (el2.closest(ROW_ACTIONS_SEL) === null) return null;
  const row = el2.closest(SESSION_ROW_SEL);
  if (row === null) return null;
  return readSessionIdFromRow(row);
}
function retitleLeaf(root, text) {
  let leaf = null;
  const walk = (el2) => {
    let hasElementChild = false;
    const kids = el2.children;
    for (let i = 0; i < kids.length; i += 1) {
      hasElementChild = true;
      walk(kids[i]);
    }
    if (!hasElementChild && (el2.textContent ?? "").trim().length > 0) leaf = el2;
  };
  walk(root);
  if (leaf === null) return false;
  leaf.textContent = text;
  return true;
}
function setIcon(item, svg) {
  const icon = item.querySelector("svg");
  if (icon !== null) icon.outerHTML = svg;
}
function injectDreamItems(menu, sessionId, host) {
  const existing = menu.querySelectorAll(`[${ITEM_ATTR}]`);
  let alreadyInjected = false;
  for (let i = 0; i < existing.length; i += 1) {
    const el2 = existing[i];
    if (el2.getAttribute(SID_ATTR) === sessionId) alreadyInjected = true;
    else el2.remove();
  }
  if (alreadyInjected) return true;
  const template = menu.querySelector(MENU_ITEM_SEL);
  if (template === null) return false;
  const skipped = host.isSkipped(sessionId);
  for (const plan of dreamMenuPlan(skipped)) {
    const item = template.cloneNode(true);
    item.removeAttribute("id");
    const withId = item.querySelectorAll("[id]");
    for (let i = 0; i < withId.length; i += 1) withId[i].removeAttribute("id");
    item.setAttribute("role", "menuitem");
    item.setAttribute(ITEM_ATTR, plan.key);
    item.setAttribute(SID_ATTR, sessionId);
    if (!retitleLeaf(item, plan.label)) return false;
    setIcon(item, plan.icon);
    item.addEventListener(
      "click",
      (e) => {
        const ev = e;
        ev.stopPropagation?.();
        ev.preventDefault?.();
        if (plan.key === "run") {
          host.run(sessionId);
          return;
        }
        const next = !host.isSkipped(sessionId);
        host.toggle(sessionId, next, () => {
        });
        const now = dreamMenuPlan(next);
        retitleLeaf(item, now[1].label);
        setIcon(item, now[1].icon);
      },
      true
    );
    item.addEventListener("pointerdown", (e) => {
      e.stopPropagation?.();
    });
    menu.appendChild(item);
  }
  return true;
}
function installDreamMenu(ctx, deps = {}) {
  const doc = deps.doc ?? globalThis.document;
  const doFetch = deps.fetchImpl ?? globalThis.fetch;
  const base = deps.base ?? "/dsh-mem/dream";
  if (doc === void 0) return () => void 0;
  const body = doc.body;
  if (body === void 0 || body === null) return () => void 0;
  const skipped = /* @__PURE__ */ new Set();
  let pendingSid = null;
  let pendingAt = 0;
  let debounce = 0;
  let observer = null;
  const readSkipped = (sid) => skipped.has(sid);
  const toggle = (sessionId, next, rollback) => {
    if (next) skipped.add(sessionId);
    else skipped.delete(sessionId);
    if (doFetch === void 0) return;
    void (async () => {
      try {
        const resp = await doFetch(base, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: next ? "skip" : "unskip", sessionId })
        });
        if (!resp.ok) throw new Error(String(resp.ok));
      } catch {
        if (next) skipped.delete(sessionId);
        else skipped.add(sessionId);
        rollback();
        ctx.logger?.warn(`dsh-mem: \u8DF3\u8FC7\u6574\u7406\u5199\u5E93\u5931\u8D25\uFF0C\u5DF2\u56DE\u6EDA\uFF08${sessionId.slice(0, 8)}\uFF09`);
      }
    })();
  };
  const run = (sessionId) => {
    if (doFetch === void 0) return;
    void (async () => {
      try {
        await doFetch(base, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "run", sessionId })
        });
      } catch {
        ctx.logger?.warn(`dsh-mem: \u300C\u73B0\u5728\u6574\u7406\u300D\u8BF7\u6C42\u5931\u8D25\uFF08${sessionId.slice(0, 8)}\uFF09`);
      }
    })();
  };
  const host = { isSkipped: readSkipped, toggle, run };
  const resolveMenuSessionId = () => {
    const withinWindow = pendingSid !== null && Date.now() - pendingAt <= MENU_WINDOW_MS;
    const openRow = doc.querySelector(
      MENU_OPEN_ROW_SEL
    );
    if (openRow === null) return null;
    const sid = readSessionIdFromRow(openRow);
    return sid ?? (withinWindow ? pendingSid : null);
  };
  const syncOpenMenus = () => {
    const sid = resolveMenuSessionId();
    if (sid === null) return;
    const menus = doc.querySelectorAll(
      MENU_SEL
    );
    for (let i = 0; i < menus.length; i += 1) {
      const menu = menus[i];
      const old = menu.querySelectorAll(`[${ITEM_ATTR}]`);
      for (let j = 0; j < old.length; j += 1) old[j].remove();
      injectDreamItems(menu, sid, host);
    }
  };
  const onPointerDown = (e) => {
    const sid = sessionIdFromTarget(e.target);
    if (sid === null) return;
    pendingSid = sid;
    pendingAt = Date.now();
  };
  const refresh = () => {
    if (doFetch === void 0) return;
    void (async () => {
      try {
        const resp = await doFetch(base, { cache: "no-store" });
        if (!resp.ok) return;
        const data = await resp.json();
        skipped.clear();
        if (Array.isArray(data.skipped)) {
          for (const id of data.skipped) if (typeof id === "string") skipped.add(id);
        }
      } catch {
      }
    })();
  };
  const MutationObserverCtor = globalThis.MutationObserver;
  if (MutationObserverCtor !== void 0) {
    observer = new MutationObserverCtor(() => {
      if (debounce) clearTimeout(debounce);
      debounce = setTimeout(syncOpenMenus, 120);
    });
    observer.observe(body, { childList: true, subtree: true });
  }
  doc.addEventListener(
    "pointerdown",
    onPointerDown,
    true
  );
  refresh();
  return () => {
    observer?.disconnect();
    if (debounce) clearTimeout(debounce);
    doc.removeEventListener(
      "pointerdown",
      onPointerDown,
      true
    );
    const leftovers = doc.querySelectorAll(
      `[${ITEM_ATTR}]`
    );
    for (let i = 0; i < leftovers.length; i += 1) leftovers[i].remove();
  };
}

// src/settings-page.ts
var React = __toESM(require("react"), 1);
var CSS_ID = "dsh-mem-settings-css";
var SECTION_ID = "dsh-mem";
var CSS = `
.dshmem_page{color:var(--dsw-alias-label-primary);display:flex;flex-direction:column;gap:10px;max-width:860px;padding:4px 0}
.dshmem_title{font-size:14px;font-weight:600;margin:0}
.dshmem_bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dshmem_tab{background:transparent;border:1px solid var(--dsw-alias-border-l3);border-radius:6px;color:var(--dsw-alias-label-secondary);cursor:pointer;font-size:11.5px;padding:3px 9px}
.dshmem_tab:hover{border-color:var(--dsw-alias-border-l2);color:inherit}
.dshmem_tab_on{background:color-mix(in srgb,currentColor 8%,transparent);border-color:var(--dsw-alias-border-l2);color:inherit;font-weight:600}
.dshmem_card{background:color-mix(in srgb,currentColor 3%,transparent);border:1px solid var(--dsw-alias-border-l3);border-radius:10px;display:flex;gap:0;min-height:420px;overflow:hidden}
.dshmem_tree{flex:0 0 200px;border-right:1px solid var(--dsw-alias-border-l3);overflow:auto;padding:8px 4px}
.dshmem_body{flex:1;min-width:0;overflow:auto;padding:12px 14px}
.dshmem_row{align-items:center;border-radius:6px;cursor:pointer;display:flex;gap:6px;font-size:12px;line-height:20px;padding:2px 8px;white-space:nowrap}
.dshmem_row:hover{background:color-mix(in srgb,currentColor 6%,transparent)}
.dshmem_row_on{background:color-mix(in srgb,currentColor 10%,transparent);font-weight:600}
.dshmem_dir{color:var(--dsw-alias-label-secondary)}
.dshmem_caret{color:var(--dsw-alias-label-caption);flex:none;font-size:10px;width:10px}
.dshmem_md{font-size:12px;line-height:1.7}
/* \u524D\u7F00 .dshmem_page \u63D0\u9AD8\u7279\u5F02\u6027\uFF0C\u538B\u8FC7\u5916\u58F3\u81EA\u5E26\u7684\u6807\u9898\u6837\u5F0F */
.dshmem_page .dshmem_md h1{font-size:14px;font-weight:600;margin:12px 0 6px}
.dshmem_page .dshmem_md h2{font-size:13px;font-weight:600;margin:10px 0 5px}
.dshmem_page .dshmem_md h3{font-size:12.5px;font-weight:600;margin:8px 0 4px}
.dshmem_md p{margin:5px 0}
.dshmem_md li{margin:2px 0}
.dshmem_md code{background:color-mix(in srgb,currentColor 8%,transparent);border-radius:4px;font-family:ui-monospace,monospace;font-size:11px;padding:1px 4px}
.dshmem_md pre{background:color-mix(in srgb,currentColor 6%,transparent);border-radius:8px;font-family:ui-monospace,monospace;font-size:11px;overflow:auto;padding:10px}
.dshmem_md blockquote{border-left:2px solid var(--dsw-alias-border-l3);color:var(--dsw-alias-label-secondary);margin:5px 0;padding-left:10px}
.dshmem_md hr{border:0;border-top:1px solid var(--dsw-alias-border-l3);margin:10px 0}
/* [[\u5B9E\u4F53]] \u94FE\u63A5\uFF1A\u70B9\u8FDB\u53BB\u5C31\u662F\u90A3\u4E00\u9875\uFF08\u6CE8\u610F\u672C\u6CE8\u91CA\u5728 JS \u6A21\u677F\u5B57\u7B26\u4E32\u91CC\uFF0C\u4E0D\u80FD\u7528\u53CD\u5F15\u53F7\uFF09 */
.dshmem_link{border-bottom:1px dashed color-mix(in srgb,#60a5fa 45%,transparent);color:#60a5fa;cursor:pointer}
.dshmem_link:hover{border-bottom-style:solid;color:#93c5fd}
/* \u975E markdown \u6587\u4EF6\uFF08.yaml / .json / \u2026\uFF09\u6309\u3010\u7EAF\u6587\u672C\u3011\u6E32\u67D3\u3002
   \u5426\u5219 YAML \u7684 "# \u6CE8\u91CA" \u4F1A\u88AB markdown \u5F53\u6210\u6807\u9898\uFF0C\u6574\u4E2A\u6587\u4EF6\u88AB\u6E32\u67D3\u6210\u5DE8\u5927\u5B57\u53F7\u3002 */
.dshmem_plain{color:var(--dsw-alias-label-secondary);font-family:ui-monospace,monospace;font-size:11px;line-height:1.6;margin:0;overflow:auto;white-space:pre-wrap;word-break:break-word}
.dshmem_err{color:#f43f5e;font-size:12px;margin:0}
.dshmem_muted{color:var(--dsw-alias-label-caption);font-size:12px}
.dshmem_path{color:var(--dsw-alias-label-caption);font-family:ui-monospace,monospace;font-size:11px;margin:0 0 8px}
/* \u5E38\u9A7B\u8BB0\u5FC6\u9762\u677F */
.dshmem_ins_hint{color:var(--dsw-alias-label-caption);font-size:11.5px;line-height:1.6;margin:0 0 8px}
.dshmem_ins_add{display:flex;gap:6px;margin-bottom:10px}
.dshmem_ins_input{background:transparent;border:1px solid var(--dsw-alias-border-l3);border-radius:6px;color:inherit;flex:1;font-size:12px;min-width:0;padding:5px 9px}
.dshmem_ins_input:focus{border-color:var(--dsw-alias-border-l2);outline:none}
.dshmem_ins_btn{background:transparent;border:1px solid var(--dsw-alias-border-l3);border-radius:6px;color:var(--dsw-alias-label-secondary);cursor:pointer;font-size:12px;padding:5px 12px;white-space:nowrap}
.dshmem_ins_btn:hover:not(:disabled){border-color:var(--dsw-alias-border-l2);color:inherit}
.dshmem_ins_btn:disabled{cursor:not-allowed;opacity:.45}
.dshmem_ins_list{display:flex;flex-direction:column;gap:4px;list-style:none;margin:0;padding:0}
.dshmem_ins_item{align-items:flex-start;background:color-mix(in srgb,currentColor 4%,transparent);border:1px solid var(--dsw-alias-border-l3);border-radius:6px;display:flex;font-size:12px;gap:8px;line-height:1.6;padding:7px 9px}
.dshmem_ins_idx{color:var(--dsw-alias-label-caption);flex:none;font-size:11px;min-width:16px;text-align:right}
.dshmem_ins_text{flex:1;min-width:0;word-break:break-word}
.dshmem_ins_del{background:transparent;border:0;color:var(--dsw-alias-label-caption);cursor:pointer;flex:none;font-size:14px;line-height:1;padding:0 2px}
.dshmem_ins_del:hover{color:#f43f5e}
.dshmem_ins_count{color:var(--dsw-alias-label-caption);font-size:11.5px;margin:0 0 6px}
.dshmem_ins_warn{color:#f59e0b;font-size:11.5px;margin:0 0 6px}
/* Import is a compact disclosure, independent of the two-column vault browser. */
.dshmem_import{background:color-mix(in srgb,currentColor 2%,transparent);border:1px solid var(--dsw-alias-border-l3,#e1e4e8);border-radius:12px;min-width:0}
.dshmem_import>summary{align-items:center;cursor:pointer;display:flex;gap:12px;list-style:none;padding:15px 18px;user-select:none}
.dshmem_import>summary::-webkit-details-marker{display:none}
.dshmem_import_icon{align-items:center;background:color-mix(in srgb,#4f6bed 9%,transparent);border-radius:9px;color:#637be4;display:flex;flex:none;height:36px;justify-content:center;width:36px}
.dshmem_import_heading{display:flex;flex:1;flex-direction:column;gap:3px;min-width:0}
.dshmem_import_title{color:var(--dsw-alias-label-primary,inherit);font-size:13px;font-weight:600;line-height:20px}
.dshmem_import_subtitle{color:var(--dsw-alias-label-caption,#7c818b);font-size:11.5px;line-height:18px}
.dshmem_import_chevron{color:var(--dsw-alias-label-caption,#7c818b);flex:none;transition:transform .15s ease}
.dshmem_import[open] .dshmem_import_chevron{transform:rotate(180deg)}
.dshmem_import_form{border-top:1px solid var(--dsw-alias-border-l3,#e1e4e8);display:flex;flex-direction:column;gap:10px;padding:16px 18px 18px}
.dshmem_import_label{color:var(--dsw-alias-label-secondary,#59616e);font-size:12px;font-weight:500;line-height:18px}
.dshmem_import_controls{align-items:stretch;display:flex;gap:8px;min-width:0}
.dshmem_import_input{appearance:none;background:var(--dsw-alias-background-primary,transparent);border:1px solid var(--dsw-alias-border-l3,#d9dde4);border-radius:8px;box-sizing:border-box;color:inherit;flex:1;font-family:inherit;font-size:12px;line-height:20px;min-width:0;padding:9px 11px;transition:border-color .15s,box-shadow .15s}
.dshmem_import_input::placeholder{color:var(--dsw-alias-label-caption,#9298a2)}
.dshmem_import_input:focus{border-color:#6b81e9;box-shadow:0 0 0 3px #637be41a;outline:none}
.dshmem_import_input[aria-invalid=true]{border-color:#df6571}
.dshmem_import_button{align-items:center;appearance:none;background:#526cda;border:1px solid transparent;border-radius:8px;color:#fff;cursor:pointer;display:flex;flex:none;font-family:inherit;font-size:12px;font-weight:500;gap:6px;justify-content:center;line-height:20px;padding:9px 15px;transition:background .15s;white-space:nowrap}
.dshmem_import_button:hover:not(:disabled){background:#445dc3}
.dshmem_import_button:disabled{background:color-mix(in srgb,#526cda 35%,transparent);cursor:not-allowed}
.dshmem_import_button:focus-visible,.dshmem_import>summary:focus-visible{outline:2px solid #6b81e9;outline-offset:3px}
.dshmem_import_note{color:var(--dsw-alias-label-caption,#7c818b);font-size:11.5px;line-height:1.7;margin:0}
.dshmem_import_status{border:1px solid transparent;border-radius:8px;font-size:12px;line-height:1.7;overflow-wrap:anywhere;padding:10px 12px}
.dshmem_import_status p{font:inherit;margin:0}
.dshmem_import_status p+p{font-size:11px;margin-top:3px;opacity:.85}
.dshmem_import_status_loading{background:#637be40d;color:var(--dsw-alias-label-secondary,#59616e)}
.dshmem_import_status_success{background:#22a06b0d;border-color:#22a06b26;color:#279367}
.dshmem_import_status_error{background:#df65710d;border-color:#df657126;color:#cc5360}
@media(max-width:560px){.dshmem_import>summary{padding:13px 14px}.dshmem_import_form{padding:14px}.dshmem_import_controls{flex-direction:column}.dshmem_import_button{align-self:flex-end}.dshmem_import_subtitle{font-size:11px}}
`;
var el = React.createElement;
async function getJson(url) {
  const r = await fetch(url, { cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
  return await r.json();
}
function inline(text, keyBase, onEntity) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\[\[[^\]]+\]\])/g;
  let last = 0;
  let m;
  let i = 0;
  while (m = re.exec(text)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("[[")) {
      const [name2, label] = tok.slice(2, -2).split("|").map((s) => s.trim());
      out.push(
        el(
          "a",
          {
            key: `${keyBase}-e${i++}`,
            className: "dshmem_link",
            title: `\u6253\u5F00\u5B9E\u4F53\uFF1A${name2}`,
            onClick: onEntity ? () => onEntity(name2) : void 0
          },
          label || name2
        )
      );
    } else if (tok.startsWith("**")) {
      out.push(el("strong", { key: `${keyBase}-b${i++}` }, tok.slice(2, -2)));
    } else {
      out.push(el("code", { key: `${keyBase}-c${i++}` }, tok.slice(1, -1)));
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
function renderMarkdown(text, onEntity) {
  const lines = text.split(/\r?\n/);
  const out = [];
  let list = [];
  let code = null;
  const flushList = () => {
    if (!list.length) return;
    out.push(
      el(
        "ul",
        { key: `ul${out.length}` },
        ...list.map((t, i) => el("li", { key: i }, ...inline(t, `li${out.length}-${i}`, onEntity)))
      )
    );
    list = [];
  };
  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      if (code === null) {
        flushList();
        code = [];
      } else {
        out.push(el("pre", { key: `pre${out.length}` }, code.join("\n")));
        code = null;
      }
      continue;
    }
    if (code !== null) {
      code.push(line);
      continue;
    }
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) {
      flushList();
      out.push(el(`h${h[1].length}`, { key: `h${out.length}` }, ...inline(h[2], `h${out.length}`, onEntity)));
      continue;
    }
    if (/^(-{3,}|\*{3,})\s*$/.test(line.trim())) {
      flushList();
      out.push(el("hr", { key: `hr${out.length}` }));
      continue;
    }
    if (/^>\s?/.test(line)) {
      flushList();
      out.push(
        el(
          "blockquote",
          { key: `bq${out.length}` },
          ...inline(line.replace(/^>\s?/, ""), `bq${out.length}`, onEntity)
        )
      );
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      list.push(line.replace(/^\s*[-*]\s+/, ""));
      continue;
    }
    if (!line.trim()) {
      flushList();
      continue;
    }
    flushList();
    out.push(el("p", { key: `p${out.length}` }, ...inline(line, `p${out.length}`, onEntity)));
  }
  flushList();
  if (code !== null) out.push(el("pre", { key: `pre${out.length}` }, code.join("\n")));
  return out;
}
function renderFileBody(rel, text, onEntity) {
  if (/\.(md|markdown)$/i.test(rel)) {
    return el("div", { className: "dshmem_md" }, ...renderMarkdown(text, onEntity));
  }
  return el("pre", { className: "dshmem_plain" }, text);
}
function InstructionsPanel() {
  const [file, setFile] = React.useState(null);
  const [msg, setMsg] = React.useState(null);
  React.useEffect(() => {
    getJson("/dsh-mem/instructions").then(setFile).catch((e) => setMsg({ kind: "err", text: String(e.message ?? e) }));
  }, []);
  const items = file?.items ?? [];
  const max = file?.max ?? 50;
  return el(
    "div",
    null,
    el(
      "p",
      { className: "dshmem_ins_hint" },
      "\u4F60\u660E\u786E\u8981\u6C42 AI \u59CB\u7EC8\u8BB0\u4F4F\u7684\u6761\u76EE\u3002\u5B83\u4EEC\u6BCF\u6B21\u4F1A\u8BDD\u90FD\u4F1A\u6CE8\u5165\u4E0A\u4E0B\u6587\uFF0C\u5E76\u4E14\u4E0D\u53C2\u4E0E\u81EA\u52A8\u6574\u7406\u2014\u2014\u81EA\u52A8\u6574\u7406\u6E05\u5E93\u65F6\u7EDD\u4E0D\u4F1A\u52A8\u8FD9\u91CC\u3002"
    ),
    el(
      "p",
      { className: "dshmem_ins_hint" },
      "\u672C\u9875\u53EA\u8BFB\uFF1A\u5E38\u9A7B\u8BB0\u5FC6\u53EA\u80FD\u7531 AI \u901A\u8FC7\u5DE5\u5177\u4FEE\u6539\uFF0C\u4E0D\u63A5\u53D7\u624B\u52A8\u589E\u5220\u3002\u8981\u6DFB\u52A0\u5C31\u76F4\u63A5\u5BF9 AI \u8BF4\u300C\u8BB0\u4F4F\u2026\u2026\u300D\uFF0C\u8981\u5220\u9664\u5C31\u8BF4\u300C\u5FD8\u6389\u2026\u2026\u300D\u3002"
    ),
    msg !== null ? el("p", { className: "dshmem_err" }, msg.text) : null,
    el("p", { className: "dshmem_ins_count" }, `\u5DF2\u4FDD\u5B58 ${items.length} / ${max} \u6761`),
    items.length === 0 ? el("p", { className: "dshmem_muted" }, "\u8FD8\u6CA1\u6709\u5E38\u9A7B\u8BB0\u5FC6\u3002\u5BF9 AI \u8BF4\u300C\u8BB0\u4F4F\u2026\u2026\u300D\u5373\u53EF\u6DFB\u52A0\u3002") : el(
      "ul",
      { className: "dshmem_ins_list" },
      ...items.map(
        (it) => el(
          "li",
          { key: `${it.index}-${it.text}`, className: "dshmem_ins_item" },
          el("span", { className: "dshmem_ins_idx" }, String(it.index)),
          el("span", { className: "dshmem_ins_text" }, it.text)
        )
      )
    )
  );
}
function WorkspacesPanel() {
  const [view, setView] = React.useState(null);
  const [err, setErr] = React.useState(null);
  React.useEffect(() => {
    getJson("/dsh-mem/workspaces").then((d) => d.ok === false ? setErr(String(d.error ?? "\u8BFB\u53D6\u5931\u8D25")) : setView(d)).catch((e) => setErr(String(e.message ?? e)));
  }, []);
  if (err !== null) return el("p", { className: "dshmem_err" }, err);
  if (view === null) return el("p", { className: "dshmem_muted" }, "\u6B63\u5728\u8BFB\u53D6\u2026");
  const keys = Object.keys(view.spaces ?? {}).sort();
  const partitions = view.partitions ?? [];
  return el(
    "div",
    { className: "dshmem_page" },
    el("h4", null, "\u5DE5\u4F5C\u533A\u7C7B\u578B"),
    el(
      "p",
      { className: "dshmem_muted" },
      "\u4E00\u4E2A\u5DE5\u4F5C\u76EE\u5F55\u7684\u8BB0\u5FC6\u8FDB\u54EA\u4E2A\u7A7A\u95F4\uFF0C\u7531\u300C\u767B\u8BB0\u8868 > \u4ED3\u5E93\u6807\u8BB0\uFF08\u9ED8\u8BA4 .git\uFF09> default\u300D\u51B3\u5B9A\u3002\u767B\u8BB0\u67D0\u4E2A\u76EE\u5F55\uFF0C\u5B83\u7684\u6240\u6709\u5B50\u76EE\u5F55\u90FD\u7B97\u5728\u5185\u3002"
    ),
    el("p", { className: "dshmem_path" }, `default: ${view.default ?? "?"}`),
    view.registryPath ? el("p", { className: "dshmem_path" }, view.registryPath) : null,
    keys.length === 0 ? el("p", { className: "dshmem_muted" }, "\u8FD8\u6CA1\u6709\u767B\u8BB0\u4EFB\u4F55\u5DE5\u4F5C\u533A\u3002") : el("ul", null, ...keys.map((k) => el("li", { key: k }, `${k} \u2192 ${view.spaces?.[k] ?? ""}`))),
    el("h4", null, "\u5DF2\u5B58\u5728\u7684\u9879\u76EE\u5206\u533A"),
    partitions.length === 0 ? el("p", { className: "dshmem_muted" }, "\u8FD8\u6CA1\u6709\u9879\u76EE\u5206\u533A\u3002") : el(
      "ul",
      null,
      ...partitions.map(
        (p) => el(
          "li",
          { key: p.key },
          `${p.name}${p.path ? `\uFF08${p.path}\uFF09` : ""} \xB7 ${p.entries} \u6761\u8BB0\u5FC6\u3001${p.timelineCount} \u6761\u65F6\u95F4\u7EBF`
        )
      )
    ),
    el(
      "p",
      { className: "dshmem_muted" },
      "\u6539\u7C7B\u578B\uFF1A\u8BA9 AI \u7528 mem_space \u767B\u8BB0\uFF08\u4F8B\u5982\u300C\u628A\u8FD9\u4E2A\u76EE\u5F55\u767B\u8BB0\u6210\u9879\u76EE\u300D\uFF09\uFF0C\u6216\u76F4\u63A5\u6539\u4E0A\u9762\u90A3\u4E2A\u6587\u4EF6\u3002UI \u523B\u610F\u4E0D\u63D0\u4F9B\u6539\u52A8\u5165\u53E3 \u2014\u2014 \u4E0E\u5E38\u9A7B\u8BB0\u5FC6\u540C\u4E00\u6761\u539F\u5219\u3002"
    )
  );
}
function KimiImportPanel({ onImported }) {
  const [source, setSource] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [status, setStatus] = React.useState(null);
  const run = async () => {
    setBusy(true);
    setStatus({ kind: "loading", text: "\u6B63\u5728\u5907\u4EFD\u65E7\u5E93\u5E76\u5BFC\u5165\uFF0C\u8BF7\u7A0D\u5019\u2026" });
    try {
      const response = await fetch("/dsh-mem/import-kimi", { method: "POST", headers: {
        "content-type": "application/json",
        "x-dsh-mem-import": "overwrite-chat"
      }, body: JSON.stringify({ source }) });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "\u5BFC\u5165\u5931\u8D25");
      setStatus({
        kind: "success",
        text: `\u5BFC\u5165\u5B8C\u6210\uFF0C\u5DF2\u8F7D\u5165 ${data.report?.entities ?? 0} \u4E2A\u5B9E\u4F53\u3002\u65B0\u5EFA\u804A\u5929\u4F1A\u8BDD\u5373\u53EF\u4F7F\u7528\u3002`,
        detail: data.report?.backup ? `\u65E7\u5E93\u5907\u4EFD\uFF1A${data.report.backup}` : "\u6B64\u524D\u6CA1\u6709\u804A\u5929\u5E93\uFF0C\u65E0\u9700\u5907\u4EFD\u3002"
      });
      onImported();
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : String(error) });
    } finally {
      setBusy(false);
    }
  };
  return el(
    "details",
    { className: "dshmem_import" },
    el(
      "summary",
      null,
      el(
        "span",
        { className: "dshmem_import_icon", "aria-hidden": true },
        el(
          "svg",
          { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" },
          el("path", { d: "M12 3v12m-4-4 4 4 4-4M5 15v5h14v-5" })
        )
      ),
      el(
        "span",
        { className: "dshmem_import_heading" },
        el("span", { className: "dshmem_import_title" }, "\u5BFC\u5165 Kimi \u8BB0\u5FC6\u5E93"),
        el("span", { className: "dshmem_import_subtitle" }, "\u8FC1\u79FB\u804A\u5929\u8BB0\u5FC6\uFF0C\u539F\u804A\u5929\u5E93\u81EA\u52A8\u5907\u4EFD")
      ),
      el(
        "svg",
        { className: "dshmem_import_chevron", width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, "aria-hidden": true },
        el("path", { d: "m7 10 5 5 5-5" })
      )
    ),
    el(
      "form",
      { className: "dshmem_import_form", onSubmit: (event) => {
        event.preventDefault();
        if (!busy && source.trim()) void run();
      }, "aria-busy": busy },
      el("label", { className: "dshmem_import_label", htmlFor: "dshmem-kimi-source" }, "\u8BB0\u5FC6\u5E93\u6587\u4EF6\u5939"),
      el(
        "div",
        { className: "dshmem_import_controls" },
        el("input", {
          id: "dshmem-kimi-source",
          className: "dshmem_import_input",
          value: source,
          placeholder: "\u586B\u5199\u89E3\u538B\u540E\u7684 kimi_memory_vault \u6587\u4EF6\u5939\u8DEF\u5F84",
          disabled: busy,
          "aria-invalid": status?.kind === "error",
          autoComplete: "off",
          spellCheck: false,
          onChange: (event) => {
            setSource(event.target.value);
            if (status?.kind === "error") setStatus(null);
          }
        }),
        el("button", { className: "dshmem_import_button", type: "submit", disabled: busy || !source.trim() }, busy ? "\u6B63\u5728\u5BFC\u5165\u2026" : "\u5907\u4EFD\u5E76\u5BFC\u5165")
      ),
      el("p", { className: "dshmem_import_note" }, "\u53EA\u8986\u76D6\u804A\u5929\u8BB0\u5FC6\uFF0C\u5E38\u9A7B\u8BB0\u5FC6\u4E0E\u9879\u76EE\u8BB0\u5FC6\u4FDD\u6301\u539F\u6837\u3002\u8BF7\u5148\u89E3\u538B\u5BFC\u51FA\u6587\u4EF6\uFF0C\u518D\u586B\u5199 DSH \u6240\u5728\u7535\u8111\u4E0A\u7684\u6587\u4EF6\u5939\u8DEF\u5F84\u3002"),
      status ? el(
        "div",
        { className: `dshmem_import_status dshmem_import_status_${status.kind}`, role: status.kind === "error" ? "alert" : "status", "aria-live": "polite" },
        el("p", null, status.text),
        status.detail ? el("p", null, status.detail) : null
      ) : null
    )
  );
}
function MemorySpaceSection() {
  const [overview, setOverview] = React.useState(null);
  const [space, setSpace] = React.useState("instructions");
  const [revision, setRevision] = React.useState(0);
  const [tree, setTree] = React.useState([]);
  const [open, setOpen] = React.useState({ sections: true, entities: true });
  const [file, setFile] = React.useState(null);
  const [err, setErr] = React.useState(null);
  const [entityMap, setEntityMap] = React.useState({});
  React.useEffect(() => {
    getJson("/dsh-mem/overview").then(setOverview).catch((e) => setErr(String(e.message ?? e)));
  }, []);
  React.useEffect(() => {
    if (space === "instructions") return;
    setFile(null);
    getJson(`/dsh-mem/tree?space=${encodeURIComponent(space)}`).then((d) => setTree(d.tree)).catch((e) => setErr(String(e.message ?? e)));
    getJson(
      `/dsh-mem/entities?space=${encodeURIComponent(space)}`
    ).then((d) => {
      const map = {};
      for (const e of d.entities ?? []) {
        map[e.name] = e.path;
        for (const a of e.aliases ?? []) map[a] = e.path;
      }
      setEntityMap(map);
    }).catch(() => setEntityMap({}));
  }, [space, revision]);
  const openFile = React.useCallback(
    (rel) => {
      getJson(
        `/dsh-mem/file?space=${encodeURIComponent(space)}&rel=${encodeURIComponent(rel)}`
      ).then((d) => setFile({ rel: d.rel, text: d.text })).catch((e) => setErr(String(e.message ?? e)));
    },
    [space]
  );
  const openEntity = React.useCallback(
    (name2) => {
      const rel = entityMap[name2] ?? (name2.includes("/") ? /\.[a-z0-9]+$/i.test(name2) ? name2 : `${name2}.md` : `entities/${name2}.md`);
      openFile(rel);
    },
    [entityMap, openFile]
  );
  const tabs = [
    { id: "instructions", label: "\u5E38\u9A7B\u8BB0\u5FC6" },
    { id: "chat", label: "\u804A\u5929\u8BB0\u5FC6" },
    { id: "project", label: "\u9879\u76EE\u8BB0\u5FC6" }
  ];
  const renderNodes = (nodes, depth) => nodes.flatMap((n) => {
    const pad = 8 + depth * 12;
    if (n.type === "dir") {
      const isOpen = open[n.path] ?? false;
      const row = el(
        "div",
        {
          key: n.path,
          className: "dshmem_row dshmem_dir",
          style: { paddingLeft: `${pad}px` },
          onClick: () => setOpen((prev) => ({ ...prev, [n.path]: !isOpen }))
        },
        el("span", { className: "dshmem_caret" }, isOpen ? "\u25BE" : "\u25B8"),
        el("span", null, `${n.name}/`)
      );
      return isOpen ? [row, ...renderNodes(n.children ?? [], depth + 1)] : [row];
    }
    const on = file?.rel === n.path;
    return [
      el(
        "div",
        {
          key: n.path,
          className: `dshmem_row${on ? " dshmem_row_on" : ""}`,
          style: { paddingLeft: `${pad + 10}px` },
          onClick: () => openFile(n.path)
        },
        el("span", null, n.name)
      )
    ];
  });
  return el(
    "div",
    { className: "dshmem_page" },
    el("h2", { className: "dshmem_title" }, "\u8BB0\u5FC6\u7A7A\u95F4"),
    err !== null ? el("p", { className: "dshmem_err" }, err) : null,
    overview ? el(
      "div",
      { className: "dshmem_bar" },
      ...tabs.map(
        (t) => el(
          "button",
          {
            key: t.id,
            className: `dshmem_tab${space === t.id ? " dshmem_tab_on" : ""}`,
            onClick: () => setSpace(t.id)
          },
          t.label
        )
      ),
      el("span", { className: "dshmem_muted" }, `\u7D22\u5F15 ${overview.indexEntries} \u6761`)
    ) : el("p", { className: "dshmem_muted" }, "\u6B63\u5728\u8BFB\u53D6\u2026"),
    space === "chat" ? el(KimiImportPanel, { onImported: () => {
      setFile(null);
      setRevision((n) => n + 1);
      getJson("/dsh-mem/overview").then(setOverview).catch((e) => setErr(String(e)));
    } }) : null,
    space === "instructions" ? el("div", { className: "dshmem_card" }, el("div", { className: "dshmem_body" }, el(InstructionsPanel, null))) : el(
      "div",
      { className: "dshmem_card" },
      el("div", { className: "dshmem_tree" }, ...renderNodes(tree, 0)),
      el(
        "div",
        { className: "dshmem_body" },
        file ? el(
          "div",
          null,
          el("p", { className: "dshmem_path" }, file.rel),
          renderFileBody(file.rel, file.text, openEntity)
        ) : el("p", { className: "dshmem_muted" }, "\u4ECE\u5DE6\u4FA7\u9009\u4E00\u4E2A\u6587\u4EF6\u3002")
      )
    ),
    // 工作区类型：放在项目记忆这一页的**折叠块**里，不另开一个设置段。
    // 它决定"哪些目录算项目"，与这一页直接相关，放这儿最贴题。
    space === "project" ? el(
      "details",
      { className: "dshmem_card" },
      el("summary", { className: "dshmem_muted" }, "\u5DE5\u4F5C\u533A\u7C7B\u578B\uFF08\u54EA\u4E9B\u76EE\u5F55\u7B97\u9879\u76EE\uFF09"),
      el(WorkspacesPanel, null)
    ) : null
  );
}
function applySettingsPage(ctx) {
  if (typeof document !== "undefined" && document.querySelector(`style[data-plugin-css="${CSS_ID}"]`) === null) {
    const tag = document.createElement("style");
    tag.dataset.plugin = "dsh-mem";
    tag.dataset.pluginCss = CSS_ID;
    tag.textContent = CSS;
    document.head.appendChild(tag);
  }
  const disposers = [];
  const register = (id, order, label, component) => {
    try {
      const d = ctx.slots.inject(
        "settings.section",
        () => ctx.slots.register(
          { name: "settings.section", id, order, label: () => label, inject: () => ({}) },
          component
        )
      );
      if (typeof d === "function") disposers.push(d);
      ctx.logger?.info(`[dsh-mem] \u8BBE\u7F6E\u6BB5\u300C${label}\u300D\u5DF2\u6CE8\u518C`);
    } catch (e) {
      ctx.logger?.warn(`[dsh-mem] \u8BBE\u7F6E\u6BB5\u300C${label}\u300D\u6CE8\u518C\u5931\u8D25: ${e instanceof Error ? e.message : String(e)}`);
    }
  };
  register(SECTION_ID, 36, "\u8BB0\u5FC6\u7A7A\u95F4", MemorySpaceSection);
  return () => {
    for (const d of disposers.splice(0)) {
      try {
        d();
      } catch {
      }
    }
  };
}

// src/client.ts
var name = "dsh-mem";
var inject = ["slots"];
function apply(ctx) {
  const disposers = [];
  try {
    disposers.push(applySettingsPage(ctx));
    ctx.logger?.info("[dsh-mem] client plugin loaded");
  } catch (e) {
    ctx.logger?.warn(`[dsh-mem] client plugin \u521D\u59CB\u5316\u5931\u8D25: ${e instanceof Error ? e.message : String(e)}`);
  }
  try {
    disposers.push(installDreamMenu(ctx));
  } catch (e) {
    ctx.logger?.warn(
      `[dsh-mem] \u4F1A\u8BDD\u83DC\u5355\u6CE8\u5165\u5931\u8D25: ${e instanceof Error ? e.message : String(e)}`
    );
  }
  return () => {
    for (const d of disposers.splice(0)) {
      try {
        d();
      } catch {
      }
    }
  };
}
    return module.exports;
  }
});
