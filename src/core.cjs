'use strict';
const crypto = require('node:crypto');
const path = require('node:path');
function normalizeEvent(input) {
  if (!input || typeof input !== 'object') throw new Error('Expected an event object.');
  const states = new Set(['working', 'waiting', 'done', 'error','idle','closed']);
  if (!states.has(input.status)) throw new Error('Status must be working, waiting, done or error.');
  const clean = (v, max) => String(v || '').slice(0, max);
  return { id: clean(input.id, 100) || crypto.randomUUID(), agent: clean(input.agent, 60) || 'Agent',
    status: input.status, title: clean(input.title, 200) || 'Agent activity', detail: clean(input.detail, 6000),
    file: clean(input.file, 500),sessionId:clean(input.sessionId,140),rootId:clean(input.rootId,140),project:clean(input.project,100),cwd:clean(input.cwd,500),hook:clean(input.hook,60),countsTask:input.countsTask!==false,time: Date.now(), demo: false };
}
function inside(root, candidate) {
  const rel = path.relative(root, candidate);
  return rel === '' || (!rel.startsWith('..' + path.sep) && rel !== '..' && !path.isAbsolute(rel));
}
function sameToken(a, b) {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
}
function clamp(v, min, max) { return Math.max(min, Math.min(max, Number(v) || min)); }
module.exports = { normalizeEvent, inside, sameToken, clamp };
