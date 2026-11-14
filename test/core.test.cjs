const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { normalizeEvent, inside, sameToken } = require('../src/core.cjs');
test('agent event normalization rejects unknown state and bounds untrusted text', () => {
  assert.throws(() => normalizeEvent({ status: 'execute' }));
  const event = normalizeEvent({ id: 'session', status: 'working', title: 'x'.repeat(1000), demo: true });
  assert.equal(event.title.length, 200);
  assert.equal(event.demo, false);
  assert.equal(event.id, 'session');
});
test('project containment rejects traversal and sibling-prefix paths', () => {
  const root = path.resolve('project');
  assert.equal(inside(root, path.join(root, 'src', 'app.ts')), true);
  assert.equal(inside(root, path.resolve(root, '..', 'secrets')), false);
  assert.equal(inside(root, root + '-other'), false);
});
test('event authentication requires an exact nonempty token', () => {
  assert.equal(sameToken('Bearer abc', 'Bearer abc'), true);
  assert.equal(sameToken('Bearer abc', 'Bearer abd'), false);
  assert.equal(sameToken('', ''), false);
  assert.equal(sameToken(undefined, 'Bearer abc'), false);
});
