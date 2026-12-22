import assert from 'node:assert/strict';
import test from 'node:test';
import { check, checkContext, definition } from '../scripts/check-scaffold.mjs';

test('project context stays bounded', () => {
  const config = { tool_output: { max_bytes: 40960, max_lines: 1500 } };
  assert.throws(() => checkContext({ ...config, instructions: ['docs/development.md'] }, 'rules'), /on demand/);
  assert.throws(() => checkContext(config, 'é'.repeat(3000)), /root AGENTS/);
  assert.throws(() => checkContext({}, 'rules'), /tool_output/);
});

test('repository definitions and workflow references are valid', async () => {
  await check();
});

test('definitions reject malformed metadata and empty prompts', () => {
  for (const text of ['no frontmatter', '---\nname: missing-description\n---\nBody',
    '---\ndescription: example\n---\n   ', '---\ndescription: [broken\n---\nBody']) {
    assert.throws(() => definition(text, 'fixture'));
  }
  assert.equal(definition('---\r\ndescription: Works\r\n---\r\nPrompt', 'fixture').description, 'Works');
});
