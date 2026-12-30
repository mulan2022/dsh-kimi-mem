// Offline integration test. Use the installed DSH session and Messages serializer.
// No real home, provider credentials, model calls or transcripts.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { zstdCompressSync } from 'node:zlib';
import { sessionFormatCatalog as codec } from '@deepseek-ai/dsh-session-format-catalog';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Session, splitSession } from './host-session.mjs';
import { createUserMessage, createAssistantMessage } from '@deepseek-ai/dsh-llm';
import { DeepSeekAdapter } from '@deepseek-ai/dsh-llm-deepseek';

const home = mkdtempSync(join(tmpdir(), 'dsh-continuity-'));
process.env.DSH_HOME = home;
const plugin = await import('../lib/index.js');
const effects = [];
const tools = new Map();
const sections = [];
const listeners = {};
const project = join(home, 'project');
mkdirSync(join(project, '.git'), { recursive: true });
const preset = session => session.header.agentPreset ?? (session.header.cwd === project ? 'standard' : 'kimi-chat');
const ctx = {
  logger: { info() {}, warn: console.warn, error: console.error },
  tools: { register(tool) { tools.set(tool.name, tool); } },
  systemPrompt: { section(section) { sections.push(section); } },
  get(name) {
    if (name === 'agentPresets' && splitSession) return { presetForSession: preset };
    if (name === 'sessionProjections' && !splitSession) return { stateOf: preset };
  },
  on(name, fn) { (listeners[name] ??= []).push(fn); },
  effect(fn) { effects.push(fn()); },
};

const provider = 'deepseek', model = 'offline';
const adapter = new DeepSeekAdapter({
  options: () => ({
    baseURL: 'http://127.0.0.1:1', models: [{ id: model }], maxTokens: 1024,
    defaults: { thinking: 'disabled' }, streamIdleTimeoutMs: 5000,
    filePolicy: { uploadConcurrency: 1 },
  }),
  resolveAuth: async () => ({ headers: {} }),
  prepareExtensions: async () => ({ fields: {} }),
  resolveUserId: () => 'offline',
});

async function serialize(session) {
  const saved = globalThis.fetch;
  let payload;
  try {
    globalThis.fetch = async (_url, init) => {
      payload = JSON.parse(init.body);
      throw new Error('offline capture');
    };
    const stream = adapter.stream({
      provider, model, sessionId: session.id,
      system: sections.map(s => s.text).join('\n'),
      messages: session.deriveMessages(), tools: [...tools.values()],
    });
    try { await stream.next(); } catch (error) { if (!payload) throw error; }
    assert.ok(payload?.messages.length && payload.system && payload.tools.length);
    return payload;
  } finally { globalThis.fetch = saved; }
}

async function ask(session, turn, question) {
  session.append('turn/start', { turn });
  const message = createUserMessage({ source: { kind: 'user' }, content: [{ type: 'text', text: question }] });
  const decision = await listeners['agent/pre-step'][0]({ agent: { session } },
    async () => ({ kind: 'enter', messages: [message] }));
  for (const m of decision.messages) session.append('user/message', m, { surfaceOp: 'append' });
  return decision.messages;
}

async function finish(session, turn, answer) {
  const message = createAssistantMessage({
    source: { provider, model }, content: [{ type: 'text', text: answer }],
  });
  session.append('assistant/message', { turn, step: 1, message, stream: [] }, { surfaceOp: 'append' });
  for (const handler of listeners['agent/turn-stopping']) await handler({ agent: { session } });
}

function assertPrefix(before, after) {
  assert.ok(after.messages.length > before.messages.length);
  const prefix = { ...after, messages: after.messages.slice(0, before.messages.length) };
  assert.equal(JSON.stringify(prefix), JSON.stringify(before), 'system, tools and previous messages must stay identical');
}
const recall = messages => messages.find(m => m.source?.form === 'recall')?.content[0].text ?? '';
const resume = session => Session.fromRestore(session.id, JSON.parse(JSON.stringify(session.ownEvents())), session.header, 0, 'detached');

try {
  for (const [raw, head, tail] of [
    [{}, 0, 12], [{ rccHeadTurns: 5 }, 5, 0], [{ rccTailTurns: 4 }, 12, 4],
    [{ rccHeadTurns: 12, rccTailTurns: 0 }, 12, 0], [{ rccHeadTurns: 0, rccTailTurns: 0 }, 0, 0],
  ]) {
    const cfg = plugin.resolveConfig(plugin.Config(raw));
    assert.deepEqual([cfg.rccHeadTurns, cfg.rccTailTurns], [head, tail]);
  }
  await plugin.apply(ctx, plugin.Config({ home, enabled: true, rccSessions: 1, dream: false }));
  const a = Session.create('window-a');
  const b = Session.create('window-b', undefined, { ...Session.create('window-b').header, cwd: project, agentPreset: 'kimi-chat' });
  assert.equal(recall(await ask(a, 1, '旧的蓝莓计划')), '');
  const firstA = await serialize(a);
  await finish(a, 1, '留作以后核对');
  for (let i = 2; i <= 13; i++) {
    await ask(a, i, '散步路线编号-' + i);
    await finish(a, i, i === 13 ? '山茶花开了' : '好');
  }
  const p = Session.create('project-only', undefined, { ...Session.create('project-only').header, cwd: project });
  assert.equal(recall(await ask(p, 1, '项目专属暗号')), '');
  await finish(p, 1, '项目专属回答');
  const bStart = await ask(b, 1, '上次散步到哪里了');
  const quotes = recall(bStart);
  assert.match(quotes, /散步路线编号-2\b/);
  assert.match(quotes, /散步路线编号-13/);
  assert.doesNotMatch(quotes, /旧的蓝莓计划/);
  assert.doesNotMatch(recall(bStart), /项目专属|山茶花/);
  const firstB = await serialize(b);
  const search = (query, session = b) => tools.get('mem_search').execute(
    { query, scope: 'conversations' }, { agent: { session } });
  const fetchHit = (params, session = b) => tools.get('mem_fetch').execute(params, { agent: { session } });
  const data = result => JSON.parse(result.text.split('\n')[1]);
  const [hit] = data(await search('山茶花开了'));
  assert.equal(hit.role, 'assistant');
  const target = { session_id: hit.session_id, message_id: hit.message_id };
  const found = await fetchHit({ ...target, before: 1, after: 0 });
  assert.deepEqual(data(found).messages.map(m => [m.role, m.text]),
    [['user', '散步路线编号-13'], ['assistant', '山茶花开了']]);
  assert.equal(data(await search('蓝莓计划'))[0].role, 'user');
  assert.equal((await search('项目专属')).count, 0);
  assert.equal((await search('山茶花', p)).ok, false);
  assert.equal((await fetchHit(target, p)).ok, false);
  assert.equal((await fetchHit({ ...target, session_id: p.id })).ok, false);
  assert.equal((await fetchHit({ ...target, offset: 999 })).ok, false);
  assert.equal((await fetchHit({ ...target, before: 11 })).ok, false);
  assert.equal((await fetchHit({ ...target, after: -1 })).ok, false);
  const sub = { header: { id: 'dream', origin: 'subagent' } };
  assert.equal((await fetchHit(target, sub)).ok, false);
  const docResult = await tools.get('mem_search').execute({ query: '山茶花开了' }, { agent: { session: b } });
  assert.doesNotMatch(docResult.text, /山茶花开了/);
  assert.deepEqual(await fetchHit({ ...target, before: 1, after: 0 }), found, 'stable across index rebuild');
  await finish(b, 1, '走到了湖边');
  const nextA = await ask(a, 14, '新增的橘子计划');
  assert.equal(recall(nextA), '', 'initially empty recall stays empty');
  assertPrefix(firstA, await serialize(a));
  await finish(a, 14, '橘子树下见');
  const c = Session.create('window-c');
  assert.match(recall(await ask(c, 1, '继续')), /新增的橘子计划/, 'last active session wins');
  const nextB = await ask(b, 2, '橘子计划进展如何');
  assert.equal(nextB.length, 1, 'new source turn must not enter an existing snapshot');
  const secondB = await serialize(b);
  assertPrefix(firstB, secondB);
  assert.doesNotMatch(JSON.stringify(secondB), /新增的橘子计划/);
  await finish(b, 2, '再核对下');
  const restored = resume(b);
  const patch = await ask(restored, 3, '之前的蓝莓计划');
  assert.equal(recall(patch), '');
  assert.ok(patch.some(m => m.source.rccPatchKey === 'window-a#1'));
  assertPrefix(secondB, await serialize(restored));
  // The installed DSH codec produces a session switched to chat before its first turn.
  const archive = join(home, 'sessions', 'workspace', 'saved');
  mkdirSync(archive, { recursive: true });
  const saved = Session.create('saved');
  const header = codec.encodeCurrentHeader({ ...saved.header, cwd: project, agentPreset: 'standard', delegationDepth: 0 }, 0);
  const events = [header];
  saved.append('agent-preset/selected', { agentPreset: 'chat' });
  for (const [turn, text] of [[1, '聊天里的日志'], [2, '第二轮聊天']]) {
    saved.append('turn/start', { turn });
    saved.append('user/message', createUserMessage({ source: { kind: 'user' }, content: [{ type: 'text', text }] }), { surfaceOp: 'append' });
  }
  events.push(...saved.ownEvents().map(e => codec.encodeCurrentEvent(e)));
  const lines = events.map(e => JSON.stringify(e) + '\n');
  writeFileSync(join(archive, 'session.v3.jsonl'), JSON.stringify({ ...header, version: 3 }) + '\n');
  writeFileSync(join(archive, 'session.v' + header.version + '.jsonl.zstd'),
    Buffer.concat(lines.map(line => zstdCompressSync(Buffer.from(line)))));
  assert.equal(plugin.backfillRawTurns(home).added, 2);
  assert.deepEqual(plugin.readTurns(home, saved.id).map(t => t.space), ['chat', 'chat']);
  assert.equal(plugin.backfillRawTurns(home).added, 0);
  console.log('History: DSH v' + header.version + ' multi-frame log, mode selection and idempotent backfill passed.');
  console.log('Continuity: latest chat, isolated projects, last 12, transcript search/fetch, empty snapshot, replay and serialized request prefixes passed.');
} finally {
  for (const dispose of effects.reverse()) await dispose?.();
  rmSync(home, { recursive: true, force: true });
}
