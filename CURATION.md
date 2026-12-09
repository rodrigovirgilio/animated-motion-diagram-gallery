# Curation

Everything that reaches the app gallery goes through two gates: **automated
validation** and **human review**. This document is the reviewer's checklist and
the queue's state machine.

## Queue

| Where | State | Who moves it |
| --- | --- | --- |
| Issue | `needs-changes` | Triage workflow (automatic, with the exact errors) |
| Issue | `ready` | Triage workflow (valid JSON, unique id/slug) |
| Issue | adopted | Maintainer runs `scripts/adopt.mjs` and opens a PR |
| Pull request | `curation` | Curation workflow labels content PRs and requests review |
| Pull request | merged | Maintainer, after review + green `validate` |
| `main` | published | Publish workflow upserts Supabase |

A valid issue is **not** published automatically: the maintainer still reviews
quality, originality and legibility before adopting it. An issue that proposes
an id/slug that already exists is labelled `needs-changes` instead of silently
overwriting a published file.

## Automated checks

`npm run check` (CI and the triage workflow share the same code) enforces:

- folder/file conventions and matching `slug`, `theme` and `data.theme`;
- 2–80 nodes, at most 120 edges, 1–120 steps, 0–40 notes, 0–20 groups;
- known node kinds, unique ids, every edge/step/group reference exists;
- step duration 0.1–30 s and optional camera inside the 1600×900 stage;
- theme palette, required colors and a single font family per field;
- the curation budget below.

## Curation budget

The app downloads **every** template JSON to draw the gallery thumbnails, so a
single heavy file slows the gallery down for everyone.

| Item | Limit |
| --- | --- |
| Template file (pretty-printed JSON) | 128 KB |
| Theme file | 16 KB |
| Node image (`data:image/png\|jpeg\|webp;base64,…`) | 48 KB each |
| Images per template | 2, 80 KB in total |
| Audio | **not allowed** (silent gallery; tracks can be ~2 MB) |
| Notes | 40, text ≤ 400 chars, width 180–560 |
| Groups | 20, label ≤ 80, padding 8–80 |

Images must be inline data URLs. External URLs, SVGs and tokens/keys are
rejected — the renderer never fetches anything.

## Reviewer checklist

1. **Validate**: `npm run check` is green and the PR only touches its own files
   plus `manifest.json`.
2. **Open it**: download the JSON, use **Open** in the app and play the steps.
   Check legibility at 100% and in the gallery thumbnail (the thumbnail ignores
   the camera and shows the whole diagram).
3. **Content**: the name and description match the diagram; English by default;
   no personal data, secrets or copyrighted artwork; the theme has readable
   contrast (the app's WCAG AA gate covers the UI, not community themes).
4. **Assets**: images are used, under budget and free to redistribute; no audio.
5. **Adopt or reject**: adopt with the commands below, or label
   `needs-changes` and paste the exact errors.

## Adopting a valid issue

```bash
# preview the exact file that will be written
gh issue view 12 --json body --jq .body | node scripts/adopt.mjs

# write it, regenerate the manifest and open the PR
gh issue view 12 --json body --jq .body | node scripts/adopt.mjs --write
npm run manifest
git switch -c gallery/my-template
git add -A && git commit -m "feat: add my template"
gh pr create --fill
```

Reference the issue (`Closes #12`) so it closes on merge. `adopt.mjs` refuses
invalid submissions and never overwrites an existing file.

## Merge policy

- Only the maintainer merges to `main`; everyone else uses a fork + PR.
- `validate` is required. Squash merge. No force-push, no direct push.
- Removing a file and merging prunes the corresponding Supabase row.
- Content that fails review stays in the issue queue with `needs-changes`; it
  is never merged "to fix later".

## Português

- **Fila**: issue válida recebe `ready`; PR de conteúdo recebe `curation` e
  pedido de revisão. Só o mantenedor adota (script `adopt.mjs`), revisa e faz
  merge.
- **Orçamento**: template ≤ 128 KB, tema ≤ 16 KB, até 2 imagens de 48 KB
  (80 KB no total), sem áudio, 40 notas e 20 grupos.
- **Checklist**: abrir o JSON no app, conferir legibilidade, originalidade,
  privacidade e contraste do tema antes do merge.
