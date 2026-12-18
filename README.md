# Pairtrail

**Find the test, migration, or doc you might have missed before you commit.**

Pairtrail reads local Git history and shows which files usually change together. Stage your edits and it filters out everything already in the index. No install, network requests, or API keys.

## Try it in 30 seconds

Requires Git and Node.js 20 or newer. No npm install step.

```sh
git clone --depth 1 --single-branch --branch pairtrail https://github.com/JaswanthCodeHub/JaswanthCodeHub.git pairtrail
cd pairtrail
node pairtrail.mjs --demo --file src/cart.ts
```

```text
Pairtrail / Demo / 24 commits / 7 files / 0 large commits skipped
92%  11/12  "src/cart.ts" → "tests/cart.spec.ts"
50%  6/12  "src/cart.ts" → "src/tax.ts"
33%  4/12  "src/cart.ts" → "docs/checkout.md"
25%  3/12  "src/cart.ts" → "api/orders.ts"
```

In the synthetic demo, 11 of 12 changes to the cart included a test update. If you edited the cart today, start by checking that test.

Open [demo.html](demo.html) locally to filter and sort the sample data. To regenerate it under a new name, run `node pairtrail.mjs --demo --html sample.html`.

## Review your own changes

Replace `../my-app` with the path to a Git checkout with commit history.

| Goal | Command |
| --- | --- |
| Find companions missing from staged changes | `node pairtrail.mjs ../my-app --staged` |
| Inspect a file from the repository root | `node pairtrail.mjs ../my-app --file src/cart.ts` |
| Explore a larger history in a browser | `node pairtrail.mjs ../my-app --limit 1000 --html review.html` |
| Export all qualifying pairs | `node pairtrail.mjs ../my-app --min 2 --json` |

The terminal shows the top 15 results. HTML and JSON include all matches. HTML output uses a new filename in your current directory. Reports include file paths, so review them before sharing. Pairtrail never stages files or changes history.

## How to read the score

- Count the latest 500 non-merge commits reachable from HEAD. Skip empty changes and commits touching more than 40 paths.
- For each pair, divide shared commits by commits touching the first file, including solo edits. By default a pair needs three shared commits.
- With no focus, show each pair once with the less frequently touched file first. With `--file` or `--staged`, the selected file comes first. Staged mode excludes pairs where both files are staged.
- Sort by percentage, then shared count. A 3/3 match ranks above 90/100. Use **Most shared commits** in the report to prioritize more evidence.

Historical patterns can reflect formatting, generated files, or team habits. Use them as review prompts. Renames count as separate paths. Shallow clones have less evidence. Untracked and unstaged files are outside the staged set. Use UTF-8 paths and forward slashes. Reduce `--limit` if Git output exceeds 64 MiB or the pair map reaches 500,000 entries.

## Contribute

Run `node --test` from the project directory. Tests use a disposable Git repository. Keep changes dependency-free and add a regression test for new behavior. For a bug report, include Node and Git versions, a synthetic example, and expected output. Keep private repository paths out of public issues.

Good first contributions include an opt-in path exclusion filter and a minimum sample size for the first file. Target the **pairtrail** branch for pull requests.

[MIT license](LICENSE) · Maintained by [JaswanthCodeHub](https://github.com/JaswanthCodeHub)
