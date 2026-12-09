/**
 * Adota uma submissão aprovada na fila de curadoria.
 *
 * Lê o corpo de uma issue (o mesmo formato que o `triage-issue.mjs` valida),
 * reconstrói o arquivo exato e, com `--write`, grava em
 * `templates/<tema>/<slug>.json` ou `themes/<id>.json`.
 *
 * A validação é a mesma do CI e do triage, então o que o mantenedor adota já
 * nasce válido — e uma submissão que colide com um arquivo existente é
 * recusada (nunca sobrescreve conteúdo publicado por acidente).
 *
 * Uso:
 *   gh issue view 12 --json body --jq .body | node scripts/adopt.mjs
 *   gh issue view 12 --json body --jq .body | node scripts/adopt.mjs --write
 *   npm run manifest
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { submission } from './triage-issue.mjs';

export function adopt(body, { root = process.cwd(), write = false } = {}) {
  const result = submission(body, root);
  if (!result.doc || result.errors.length) {
    return {
      ok: false,
      file: result.file,
      json: '',
      errors: result.errors.length ? result.errors : ['No JSON submission found in the body.'],
    };
  }

  const json = `${JSON.stringify(result.doc, null, 2)}\n`;
  const full = join(root, result.file);
  if (write) {
    if (existsSync(full)) {
      return { ok: false, file: result.file, json, errors: [`${result.file}: file already exists`] };
    }
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, json, 'utf8');
  }
  return { ok: true, file: result.file, json, errors: [] };
}

function main() {
  const write = process.argv.slice(2).includes('--write');
  const result = adopt(readFileSync(0, 'utf8'), { write });

  if (!result.ok) {
    console.error('✗ Submission cannot be adopted:\n');
    for (const error of result.errors) console.error(`  - ${error}`);
    process.exit(1);
  }

  if (write) {
    console.log(`✓ wrote ${result.file}`);
    console.log('Next: npm run manifest && git add . && git commit');
  } else {
    console.log(result.json);
    console.error(`(dry run — use --write to create ${result.file})`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
