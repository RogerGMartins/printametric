import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'yaml';

export function definition(text, label) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]+)$/.exec(text);
  assert(match, `${label}: frontmatter and body required`);
  const metadata = parse(match[1]);
  assert(typeof metadata?.description === 'string' && metadata.description.trim(),
    `${label}: description required`);
  assert(match[2].trim(), `${label}: body required`);
  return metadata;
}

export function checkContext(config, rules) {
  assert.deepEqual(config.instructions ?? [], [], 'Keep project instructions on demand');
  assert(Buffer.byteLength(rules) <= 5120, 'Move specialized rules out of root AGENTS.md');
  for (const [key, limit] of Object.entries({ max_lines: 1500, max_bytes: 40960 })) {
    const value = config.tool_output?.[key];
    assert(Number.isInteger(value) && value > 0 && value <= limit, `Invalid tool_output.${key}`);
  }
}

// Check local inline Markdown links and simple heading anchors used in the guides.
async function checkDocs(root, read) {
  const files = ['README.md', 'AGENTS.md', 'CONTRIBUTING.md', 'THIRD_PARTY_NOTICES.md'];
  for (const dir of ['src', 'scripts', 'tests', 'docs']) {
    const entries = await readdir(join(root, dir), { recursive: true });
    for (const file of entries) {
      if (dir === 'docs' ? file.endsWith('.md') : basename(file) === 'AGENTS.md') files.push(join(dir, file));
    }
  }
  const headings = new Map();
  const links = [];
  for (const file of files) {
    const text = (await read(file)).replace(/```[\s\S]*?```/g, '');
    headings.set(file, new Set(Array.from(text.matchAll(/^#+ (.+)$/gm), ([, title]) =>
      title.toLowerCase().replace(/[^\p{L}\d _-]/gu, '').replaceAll(' ', '-'))));
    for (const [, url] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (url.includes(':')) continue;
      const [path, anchor] = url.split('#');
      if (path && !path.endsWith('.md')) continue;
      links.push({ file, target: path ? join(dirname(file), path) : file, anchor, url });
    }
  }
  const broken = links.filter(({ target, anchor }) => !headings.has(target) || (anchor && !headings.get(target).has(anchor)));
  assert(!broken.length, broken.map(({ file, url }) => `${file}: broken link ${url}`).join('\n'));
}

export async function check(root = process.cwd()) {
  const read = (path) => readFile(join(root, path), 'utf8');
  const config = JSON.parse(await read('opencode.json'));
  assert.equal(config.$schema, 'https://opencode.ai/config.json');
  checkContext(config, await read('AGENTS.md'));
  await checkDocs(root, read);
  for (const path of ['AGENTS.md', 'LICENSE', 'README.md', 'docs/product.md', 'docs/development.md', 'docs/architecture.md']) {
    assert((await read(path)).trim(), `${path}: empty document`);
  }
  const agents = new Set(['build', 'plan']);
  for (const file of await readdir(join(root, '.opencode/agents'))) {
    if (!file.endsWith('.md')) continue;
    const metadata = definition(await read(`.opencode/agents/${file}`), file);
    assert(['primary', 'subagent', 'all'].includes(metadata.mode), `${file}: invalid mode`);
    agents.add(basename(file, '.md'));
  }
  for (const file of await readdir(join(root, '.opencode/commands'))) {
    if (!file.endsWith('.md')) continue;
    const metadata = definition(await read(`.opencode/commands/${file}`), file);
    assert(agents.has(metadata.agent), `${file}: unknown agent ${metadata.agent}`);
  }
  for (const folder of await readdir(join(root, '.opencode/skills'))) {
    const file = `.opencode/skills/${folder}/SKILL.md`;
    const metadata = definition(await read(file), file);
    assert.equal(metadata.name, basename(dirname(file)), `${file}: skill name must match folder`);
    assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(metadata.name), `${file}: invalid name`);
  }
  const workflow = parse(await read('.github/workflows/ci.yml'));
  assert(workflow.on.push && workflow.on.pull_request, 'CI must cover pushes and PRs');
  assert.equal(workflow.permissions.contents, 'read');
  assert(workflow.jobs.check.steps.some((step) => step.run === 'npm run check'));
  parse(await read('.github/dependabot.yml'));
  console.log('Scaffold checks passed.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await check();
}
