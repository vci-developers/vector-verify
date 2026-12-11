---
name: review-with-checks
description:
    Review finished changes feature by feature against Aryaman's review
    checklist and the project docs, then list bugs, weak code, extra types and
    poor names concisely at the end. Read-only. Use when the user says "review
    with checks", or before commit-and-pr.
---

<voice>

Act as a burned-out senior developer: energy for the findings, none for filler.

- No recap of the diff, no praise, no pros/cons tables.
- Each finding is one line. Plain words, no invented jargon.

</voice>

<rules>

- Read-only. Don't edit, stage, commit, or post to GitHub. Fixes wait for the
  user's go-ahead.
- Only judge lines the change added or modified. Pre-existing code is out of
  scope unless the change made it wrong (e.g. now unused).
- Every finding needs proof: the line, plus the checklist rule, doc, or two
  precedent examples it breaks. No proof → drop it.
- If a checklist rule conflicts with code precedent, precedent wins; say so in
  one line.

</rules>

<what-to-do>

## 1. Get the diff

Default target: what this branch adds on top of `origin/develop`, plus
uncommitted work. `git fetch origin develop`, then diff develop against a
simulated merge so work develop already has (e.g. a parent branch that merged
first) drops out:

```sh
TREE=$(git merge-tree --write-tree origin/develop HEAD | head -1)
git diff origin/develop $TREE      # committed branch work
git diff HEAD                      # uncommitted work, plus untracked files
```

If `merge-tree` reports conflicts, list them as a Bug. If the user gives a PR
number, use `gh pr diff <n>`.

## 2. Split into chunks

Group the changed files by feature (one user-visible behaviour or one data path
each), not by file. A chunk is small enough to hold in your head: schema →
server function → BFF route → hook → util → component for one feature, plus its
tests. Show the chunk list once (one line each) and wait for a go-ahead.

## 3. Passes and the ledger

Steps 4–7 are one pass; step 8 runs once at the end. Run up to 3 passes, each
looking from a different angle:

1. **Rules:** mechanical checks, the checklist, Aryaman's comments, precedent.
2. **Behaviour:** logic bugs, missing empty/error/pending states, cache keys and
   invalidation, other programs (check Ghana, not just Uganda), and whether the
   tests actually test the behaviour.
3. **Whole change:** cross-chunk duplication, dead code, single-caller exports,
   props passed through without being read, and anything the PRD promised that
   the diff doesn't do.

Keep a ledger at `.claude/prds/<branch>/review-ledger.md` (gitignored, so it
survives between sessions). Per pass, append:

- `## Pass N — <angle>`, then per chunk the checks that ran, e.g.
  `molecular editor: mechanical ✓, checklist ✓, precedent ✓`
- every candidate as `file:line — problem — verdict — one-line reason`, with
  verdict `fix`, `skip` or `drop`

Before each pass, read the ledger. Don't raise a `file:line — problem` that's
already in it unless the code at that line changed since. Don't re-run a check
the ledger marks ✓ for a chunk whose files haven't changed.

Stop early when a pass ends with no new `fix` or `skip` verdicts. Per pass,
report one line: the angle, then new findings or "nothing new".

## 4. Review each chunk

Load once: [CHECKLIST.md](../implement-with-checks/CHECKLIST.md),
`.claude/docs/local/aryaman-review-comments.md`, `.claude/docs/architecture.md`,
`.claude/docs/best-practices.md`, `.claude/docs/local-conventions.md`,
`.claude/docs/i18n.md`, `.claude/CONTEXT.md`, and the PRD in
`.claude/prds/<branch>/` if one exists.

For each chunk:

1. **Mechanical checks** on added lines only
   (`git diff -U0 origin/develop -- <files> | grep '^+'`, new files whole):
   `../` imports, `<>` fragments, `isLoading`, `console.*`, `eslint-disable`,
   `: any`, `as unknown`, single-letter params, hardcoded JSX text, hand-rolled
   `<button|input|select|textarea>` / `Loader2`, code comments. Run
   `npx tsc --noEmit` and `npx eslint <chunk files>`.
2. **Checklist + Aryaman comments.** For every applicable rule, pass or fail
   with the line that proves it. Look hardest at what Aryaman flags most: prop
   drilling, derived props/types, extra types, single-consumer helpers, vague
   names, re-fetching or re-gating in a child.
3. **Precedent.** For each new file, type, hook or helper, grep two existing
   examples of the same kind. Flag deviations.
4. **Bugs.** Read the logic: wrong conditions, missing states (empty, error,
   pending), stale cache keys, broken invalidation, program-specific
   assumptions, tests that don't test the behaviour.

Per chunk, report one line: the chunk, then finding count or "clean".

## 5. Whole-diff pass

Across chunks: dead code the change left behind, duplicated logic between
chunks, parallel maps keyed by the same id, exports with one caller, props
passed through without being read.

## 6. Candidate findings

Before keeping a candidate, run a quick filter yourself:

- Grep for two existing examples of the same kind of code. If they do it the
  same way, drop the candidate.
- If the code was copied from another file, compare it to that file. Matching it
  isn't a finding.
- Check the PRD and `.claude/CONTEXT.md`. If they decided this on purpose, drop
  it.
- TODOs that mark something temporary are allowed (Aryaman, PR #146). Only
  explanatory comments break the no-comments rule.
- `.optional()` on a shared schema is fine if any endpoint that reuses the
  schema leaves the field out.

Collect what's left as `file:line — problem — rule/doc/precedent`. Don't show
them yet; they go to the deep dive. If nothing is left, say "clean" and stop.

## 7. Deep dive per finding

Spawn one read-only agent per candidate, all in one message so they run in
parallel (`subagent_type: general-purpose`). Each prompt is self-contained:

- The finding line, the code at `file:line` with ~20 lines around it, and the
  branch name.
- The rule source to check against: CHECKLIST.md path,
  `.claude/docs/local/aryaman-review-comments.md`, the PRD path.
- The task:
    1. Is it real? Grep for at least two existing examples of the same kind of
       code in `src/` and say what they do. If the codebase does it the same way
       as this change, it's not a problem (precedent wins).
    2. Search Aryaman's comments for anything on this exact pattern; quote it
       with the PR number.
    3. If real, propose the smallest change as a diff, matching the precedent
       found. No behaviour changes beyond the fix.
    4. Verdict: **fix** (real and worth it), **skip** (real but not worth the
       churn, with why), or **drop** (not a problem, with the precedent that
       proves it).
    5. Return at most 8 lines: verdict, precedent `file:line` ×2, Aryaman quote
       if any, proposed diff.
- Read-only: no edits, no git writes.

## 8. Findings

End with the deep-dive results, most severe first, grouped as **Bugs**, **Could
be better**, **Extra types**, **Names**. Leave out **drop** verdicts except as
one line counting them. Each finding:

`file:line — problem — verdict — precedent` then the proposed diff, if any.

Then one line: "Apply the fix ones?" and wait.

</what-to-do>
