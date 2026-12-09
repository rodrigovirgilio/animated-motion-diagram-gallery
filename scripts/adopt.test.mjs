import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { adopt } from './adopt.mjs';
import { loadGallery } from './lib.mjs';

const dirs = [];

function root() {
  const dir = mkdtempSync(join(tmpdir(), 'amdi-adopt-'));
  dirs.push(dir);
  return dir;
}

after(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

const diagram = {
  title: 'Retry',
  subtitle: '',
  theme: 'lego',
  nodes: [
    { id: 'a', kind: 'client', label: 'A', x: 100, y: 300, w: 210, h: 96 },
    { id: 'b', kind: 'server', label: 'B', x: 500, y: 300, w: 210, h: 96 },
  ],
  edges: [{ id: 'e1', from: 'a', to: 'b' }],
  steps: [{ id: 's1', kind: 'hold', dur: 1 }],
};

function templateBody(overrides = {}) {
  const { slug = 'retry', name = 'Retry', description = 'A to B', theme = 'lego' } = overrides;
  const data = { ...diagram, theme };
  return [
    '### Slug',
    '',
    slug,
    '',
    '### Name',
    '',
    name,
    '',
    '### Description',
    '',
    description,
    '',
    '### Theme',
    '',
    theme,
    '',
    '### Diagram JSON',
    '',
    '```json',
    JSON.stringify(data, null, 2),
    '```',
    '',
  ].join('\n');
}

const theme = {
  id: 'aurora',
  name: 'Aurora',
  bg: '#05070b',
  ink: '#e8f0ff',
  muted: '#8fa3bf',
  card: '#0d1420',
  stroke: '#2b3a52',
  accent: '#22d3ee',
  marker: '#fbbf24',
  edge: '#7dd3fc',
  titleFont: '"Space Grotesk"',
  bodyFont: '"VT323"',
  palette: ['#22d3ee', '#fbbf24'],
};

function themeBody(json) {
  return ['### Theme JSON', '', '```json', JSON.stringify(json, null, 2), '```', ''].join('\n');
}

test('dry run devolve o JSON e o caminho, sem gravar', () => {
  const dir = root();
  const result = adopt(templateBody(), { root: dir });
  assert.equal(result.ok, true);
  assert.equal(result.file, 'templates/lego/retry.json');
  assert.equal(JSON.parse(result.json).slug, 'retry');
  assert.throws(() => readFileSync(join(dir, result.file), 'utf8'));
});

test('--write grava um template que passa no loadGallery', () => {
  const dir = root();
  const result = adopt(templateBody(), { root: dir, write: true });
  assert.equal(result.ok, true);

  const { templates, errors } = loadGallery(dir);
  assert.deepEqual(errors, []);
  assert.equal(templates.length, 1);
  assert.equal(templates[0].doc.name, 'Retry');
  assert.match(readFileSync(join(dir, result.file), 'utf8'), /"slug": "retry"/);
});

test('--write grava um tema que passa no loadGallery', () => {
  const dir = root();
  const result = adopt(themeBody(theme), { root: dir, write: true });
  assert.equal(result.ok, true);
  assert.equal(result.file, 'themes/aurora.json');
  assert.deepEqual(loadGallery(dir).errors, []);
});

test('recusa submissão inválida sem gravar', () => {
  const dir = root();
  const result = adopt(
    templateBody({ slug: 'Not A Slug' }),
    { root: dir, write: true },
  );
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => error.includes('`slug`')));
});

test('recusa quando o arquivo já existe (nunca sobrescreve)', () => {
  const dir = root();
  const first = adopt(templateBody(), { root: dir, write: true });
  assert.equal(first.ok, true);

  const second = adopt(templateBody(), { root: dir, write: true });
  assert.equal(second.ok, false);
  assert.ok(second.errors.some((error) => error.includes('already')));
});

test('recusa slug já usado em outra pasta de tema', () => {
  const dir = root();
  adopt(templateBody(), { root: dir, write: true });

  const other = adopt(templateBody({ theme: 'neon' }), { root: dir, write: true });
  assert.equal(other.ok, false);
  assert.ok(other.errors.some((error) => error.includes('already used by another template')));
});

test('recusa corpo sem JSON', () => {
  const result = adopt('just some text', { root: root() });
  assert.equal(result.ok, false);
  assert.ok(result.errors.length > 0);
});
