# Changelog

This project follows [semantic versioning](https://semver.org/). A pipeline or terminal-output change bumps the minor version.

## 0.19.0 (2026-12-03)

- **Your PRs show what needs an answer:** a bright yellow `⚑` and `2 to answer` mark your own PRs with comments you haven't dealt with, whether or not the commenter approved, and those PRs come first in Your PRs. An inline thread counts until you reply in it, it's resolved or you commit; conversation comments and review texts count until you comment or commit later. Bots, approvals without text and merges of the base branch don't count. It costs one read-only call per own PR and no model. If that call fails, the row says `comments not checked`.
- **`o` opens the highlighted PR in your browser:** the list stays open.

## 0.18.0 (2026-11-26)

- **Other reviewers' comments are checked:** every review now also reads what other people asked for on the PR: unresolved threads, *Changes requested* and *Comment* reviews and conversation comments, with their replies. Bots, approvals, resolved threads and the PR author's own comments are left out. One session on the check model, run only when something is left, marks each fixed, answered, still open or not a real request, and rates the open ones with verify's Must fix and Should fix rules. Open requests and questions appear under "Open from other reviewers"; nits don't. A still-open Must fix from someone else turns ✅ into ⚠️ and Comment only. Everything checked is saved in `…-others.md`.
- **A failed review stops the run in the terminal view:** before, a failure in the side-by-side Reviews let Verify start without that review, and it crashed with `The "data" argument must be of type string…`. The error was also never raised. Now the other reviews finish, the later steps are skipped, and the review's own error is reported.
- **A design choice the PR shows openly isn't a Must fix:** when the PR body or its commits describe a layout, location or approach that differs from the work item, verify asks whether the work-item owner agreed (Question) instead of confirming a Must fix that undoes it.
- **code-review headings may carry a suffix:** `## Spec (AB#123)` now counts as the Spec section. A finished code-review was rejected for that alone.

## 0.17.0 (2026-11-25)

- **Verify checks that the input reaches the code:** when a finding says a specific input breaks something, verify now starts its trace at the line that loads or passes that input (the path, config key or call), not at a file, function or key with the same name. Without that line the finding is rejected or made a Question. A run once confirmed a false Must fix because two files in different folders shared a name, and only the one that was fine went through the check.
- **Follow-ups rate what remains of a partial fix:** a Partly fixed point gets a new priority for what's left, with the same definitions verify uses, never higher than before. A remainder rated Minor folds into "1 minor point left from the last review" and doesn't count against the verdict, so a few small leftovers no longer push a fixed PR past the 3 Should fix limit.
- **A guardrail isn't a security check:** whether a check is a protection, so that a deliberate way past it is a Must fix, now follows what the PR, its docs or its code say the check is for. A way past a guardrail for cooperative users or agents, or past a check only its input's authors can fool, is Should fix at most, and Minor when it needs a crafted input or follows a recovery step the PR documents.
- **Verify sees CI:** the PR context now lists each CI check with its result, so verify no longer asks whether CI is green when a finished check already says so.
- **Unchecked runtime claims are Questions:** a finding that depends on how a platform, shell or tool behaves when it runs is Confirmed only when the code, its docs or a test on that platform settles it. A skipped test doesn't count.
- **Wording of messages to agents:** the rule for unclear documents now covers messages and instructions the code shows a person or agent. When the text already covers the case and only the order is in question, it's Minor at most. A fix that contradicts itself is rewritten into one fix.
- **Doc gaps and clear refusals are Minor:** missing or stale docs, gaps in the PR description, a file that doesn't follow the repository's template, and a check that refuses with a message the person can act on are now Minor at most, unless following them leads to a wrong action the code doesn't stop. They used to come out Should fix, and a few together could push an otherwise fine PR past the limit of 3.
- **A failed post no longer ends the run:** when GitHub refuses the review ("GraphQL: Something went wrong" during an outage), you see "Not posted: …" and the first menu again, so you can post again or keep it local without a new run. If GitHub saved the review despite the error, it counts as posted and isn't sent twice.

## 0.16.0 (2026-11-25)

- **Up to 3 Should fix items recommend Approve:** the verdict says "✅ Ship. 2 should-fix, none blocking." and Approve is preselected, so the author reads and fixes them after the approval. 4 or more still give ⚠️ Changes recommended and Comment only, since many together can add up. A Must fix still gives 🔴 and Request changes. Follow-ups count open and new Should fix items the same way.

## 0.15.0 (2026-11-25)

- **Aliases for repositories:** give each repository a short name for the PR list's repository column, in **Repositories** in `reviewpr settings` (or `c` in the picker), or as `{ "repo": "acme/widget-fe", "alias": "fe" }` in `repositories`. Repositories whose names differ only at the end, such as `…-fe` and `…-be`, no longer look the same once cut. An alias is 1 to 14 characters, shown as typed, and refused when another repository already uses it. Watch's open app labels its notices with the alias too; desktop notifications and the log keep the full `owner/repo`.
- **Other trackers' numbers no longer fail as PRs:** a bare `#N` in a PR body that GitHub doesn't know, such as `Feature #123456` from Azure DevOps, is dropped quietly. It used to show `✖ checking referenced … (HTTP 404)` and reach the reviewer as an unknown item. An `owner/repo#N` or github.com link that isn't found is still reported.

## 0.14.0 (2026-11-25)

- **Several repositories:** list them in `config.json` as `"repositories": ["acme/widget", "acme/gadget"]`. The picker shows all their PRs in one list, in the same groups and order, so the most urgent comes first whichever repository it's in, and a column names each PR's repository (its name, or `owner/repo` when two names clash, at most 14 characters). With one repository nothing looks different. `defaultRepository` still works as a list of one.
- **Watch checks every listed repository:** each is primed and remembered on its own, notifications and log lines name their repository, and the open app's status line labels merges with it (`widget: ✔ #61 merged …`).
- **One repository that can't be read doesn't stop the rest:** the picker names it in the header (`⚠ api: couldn't read (…)`) and lists the others; watch logs it and keeps notifying for the others. Only when none can be read does it fail as before.
- **The README says when a running watch needs a restart:** the background check picks up new code and `config.json` by itself; `intervalMinutes` and a new Node version need `reviewpr watch --install` again, and an open `reviewpr watch` needs `q` and a restart. The install message says the same.

## 0.13.0 (2026-11-24)

- **Choose where the models come from:** `reviewpr settings`, or `c` in the picker (also in `reviewpr watch`), sets the provider, **Copilot** or **Claude Code**, and its model. One choice sets both the main and the check model. The setting is saved in `config.json` (`provider`, and `claude.model`/`claude.checkModel` for Claude Code), and the picker and every run show it. Configs without `provider` run on Copilot exactly as before.
- **Claude Code runs every agent as `claude -p`** with your own Claude login, under the same read-only rules, skill and model checks as Copilot. Your Claude settings, `CLAUDE.md`, memory, hooks, plugins and MCP servers are turned off for those runs only, and nothing in `~/.claude` is configured. Its runs show tokens, not AI credits.
- **Open questions alone recommend approving again:** with no Must or Should fix left, a review or follow-up whose only open points are questions says "✅ Ship. 2 questions, none blocking." (or "2 still open, none blocking.") and preselects Approve. This replaces 0.12.0's 💬 Not approved yet for that case. Choosing Comment only still gives 💬 Not approved yet, and choosing Comment only or Request changes drops "none blocking".
- **Re-review after an approval covers only the new commits:** when new commits come in after your approval (often a push that dismissed it), Enter on the Approved, new commits row runs a follow-up that scans only the new commits, plus any points the approval left open. With nothing new it says "✅ Ship. Nothing new." and preselects Approve; new problems appear under "New since the approval". Before, an approval always got a full review. A rewritten history still falls back to a full review, and the picker row says so.
- **Verify is stricter about what to raise and how high:** it confirms only the part of a finding the PR doesn't already state, rejects "unclear wording" findings when the sentence already covers the case, and caps some priorities. A cost or scale concern with no failure shown, a failure that needs an unusual trigger, and a too-new tool version are Minor at most, unless something is lost, posted, approved or merged wrongly. A failure that only stops the tool with a message you can act on is Should fix at most.
- **The bell when a run is done:** an interactive review or summary rings the terminal bell once when it's done or fails, so you can work elsewhere meanwhile. It rings only in a terminal and not for runs under 30 seconds. Turn it off with **Bell** in `reviewpr settings` or `"notify": false` in `config.json`.
- **Setup problems say how to fix them:** before any clone, a run checks that the provider's CLI is installed and, for Claude Code, signed in. A missing `gh`, `copilot`, `claude` or sign-in now says what's missing and the command that fixes it, instead of `spawn … ENOENT`. Settings won't offer a CLI that isn't installed, or Claude Code on Windows, and warns when the chosen one isn't signed in.
- **The README's Quick start is shorter:** what you need, install, use and common fixes. Watch details, troubleshooting and Windows notes moved to the reference part.

## 0.12.0 (2026-11-24)

- **An open question isn't an approval:** with a Question open and no Must or Should fix, the verdict is 💬 Not approved yet and posting preselects Comment only, in full and follow-up reviews. Before, it said ✅ Ship and preselected Approve. Choosing Approve still works and posts "✅ Ship. 2 questions, none blocking."; Request changes posts ⚠️ Changes recommended.

## 0.11.3 (2026-11-24)

- **Reviews never ping anyone:** an `@user` or `@org/team` a model writes into a digest is put in backticks before it's saved, so posting it notifies nobody. Code, email addresses and links are left as they are.

## 0.11.2 (2026-11-24)

- **A dismissed review still counts as yours:** when a push dismisses your approval (or someone dismisses your review), reviewing again says "Full review: your last review was an approval." instead of running as a first review, and a dismissed Request changes gets its follow-up. The picker shows the PR under Approved, new commits or Fixes pushed, and watch notifies about its updates and merge. GitHub reports such a review only as dismissed, so its posted verdict line says what it was.

## 0.11.1 (2026-11-24)

- **Windows support for reviews and summaries:** an npm-installed `copilot` (`copilot.cmd`) is started through Node without a shell, so prompts pass safely; `az.cmd` runs through the shell only with plain arguments. Agents get the PowerShell tool instead of bash, under the same read-only git rules. The temporary clone allows long paths, Edit falls back to Notepad, and cleanup retries when a file is briefly locked. Nothing changes on macOS. Watch stays macOS only.

## 0.11.0 (2026-11-23)

- **Summarise a PR before reviewing it:** after you pick a PR (in `reviewpr` and `reviewpr watch`), a menu offers **Review it** (the default, so Enter twice works as before), **Summarise it first**, or **Back to the list**. The summary is a short, plain description of what the PR does, written by one check-model session from the description and the code: one standalone sentence, a few "What changes" bullets, and "Worth knowing" points such as where the description and the code disagree. It's saved as `<id>-summary.md` and never posted. Afterwards: Review it now, Back to the list, or Done.
- **`--summary`:** summarise a PR from the command line; not in a terminal, it prints the summary to stdout.
- **`f` in the picker** still starts a full review straight away, without the menu.

## 0.10.0 (2026-11-23)

- **Rebases don't look like fixes:** after your review, a PR that was only rebased or had the base branch merged in, with its own changes exactly as reviewed, moves to "No new changes since your review" (`rebased only`, `merged main only`) instead of Fixes pushed, and watch doesn't notify. A follow-up on it checks your points against the replies instead of falling back to a full review.
- **The follow-up scan covers every changed file,** workflows and configuration included, and checks that no other change undoes a fix.
- **Follow-up digests stay short:** resolved points are one line each (✅ fixed, 💬 answered) with no explanation, titles are cut at 80 characters, and the re-review notice is two lines.
- **Follow-up reviews:** reviewing a PR again after your Request changes or Comment checks each earlier finding (fixed, partly fixed, answered, still open) and scans only the new commits, instead of a full review. Replies are read and judged against the code. The comment opens with a re-review notice telling the author what was and wasn't reviewed, and the footer names the review it followed, so follow-ups chain.
- **Clear fallbacks:** after a rebase or force-push, an approval, a hand-written review or one without findings, it runs a full review and says why: in the terminal before any model runs, on the picker's Fixes pushed row, and to the author under the verdict.
- **`--full` and `f`:** force a full review from the command line or the picker.
- **Watch notifications read like a picker row:** the title is what happened (`⟳ #61 fixes pushed`), then the PR title, then who and how much (`by octo-dev · 2 new commits · acme/widget`). Merges name who merged and who opened the PR.
- **Watch notifications survive a blocked terminal-notifier:** when macOS refuses terminal-notifier, watch shows a plain osascript notification ending with "run reviewpr" instead of dropping it, and logs that it used the fallback.
- **`watch --install` tests notifications:** it sends a test notification and reports the mode: clickable, plain, or not working.
- **⚠️ recommends Comment only:** with Should fix as the worst finding, posting preselects Comment only, not Request changes. Only a Must fix recommends Request changes.
- **Work-item scope:** for a PR that only says "Related to" (or "Part of", "Refs") its work item, verify judges only the criteria the PR claims or changes behaviour for, and rejects the rest as outside its stated scope.
- **The PR's own docs count as stated:** behaviour that documentation added or changed by the PR describes as intended (a limitation, a failure mode, a recovery step) is rejected as already stated, like the PR body.
- **How a change was made isn't evidence:** a claim such as "edited by hand" is rejected unless the resulting content is wrong.
- **Tier A overflow is checked lightly:** tier A findings past the 6 rigorous slots take the 12 light slots first, ahead of tier B, instead of being left Unchecked. The total checked stays the same.
- **Must fix needs a likely case:** gaps seen only on misuse, already caught by another check the PR adds, in rare environments, in guards against mistakes, or in docs and PR-description fields are Should fix.
- **Questions don't assert:** verify no longer backs a Question with language or runtime internals it can't show in the repository, and rejects a Question the PR body already asks for.

## 0.9.0 (2026-11-23)

- **`reviewpr watch`:** macOS notifications for the events listed in `config.json` (`new`, `fixes-after-changes`, `reviewed-updated`, `merged-reviewed`, `merged`, `review-requested`, `my-pr-reviewed`, `my-pr-conflicts`, or `all`, the default). It polls with read-only `gh` calls and uses no model.
- **Background mode:** `watch --install` adds a launchd agent that runs `watch --once` every `intervalMinutes`; `--uninstall` removes it.
- **Picker rows:** the age is a column right after the PR number (`● #68  10m  octo-dev  feat: …`), and details follow the titles instead of the terminal's right edge. Rows are at most 100 columns wide. Within a group, rows are sorted by that age, youngest first.
- **Terminal mode:** `watch` keeps the picker open and refreshes it in place. Enter reviews in the same terminal and returns to the list, and `r` checks immediately. Merges and events on your own PRs show on a status line.

## 0.8.1 (2026-11-23)

- **Your PRs in the picker:** your own open PRs, drafts included, are listed under ◆ Your PRs for a self-review, labelled with other people's reviews and merge conflicts.
- **Self-review verdict:** posting on your own PR (comment only) keeps the verdict as a recommendation, marked `Self-review:`, instead of rewriting it to "Not approved yet".

## 0.8.0 (2026-11-23)

- **Weakened protections:** a trade-off the PR states that removes or weakens a protection (code-owner review, access control, a merge or release gate) is no longer rejected as already stated. Verify asks whether the owners have agreed.
- **One change, one finding:** findings about the same change at the same location are merged, even when reviews frame them differently (a risk, a scope gap).

## 0.7.0 (2026-11-23)

- **New since you looked:** ● New and ↑ Updated mean opened or updated since you last opened the picker for that repository (24 hours on a first visit). The header shows `last looked 2d ago`.
- **Age colours:** the label is green under a day, yellow from a week and red from two weeks. Stale PRs are no longer dimmed, so they stand out. Group headings take their state's colour.
- **Approved, new commits** is its own group below Updated.

## 0.6.0 (2026-11-23)

- **Referenced PRs:** preparation records the PR's draft state and the current state of up to 5 PRs or issues its body names (open, closed, merged when), with read-only `gh api` calls.
- **Conditions in the PR body:** "stays a draft until #163 merges" counts as already stated only while #163 is unmerged. Once it has merged, a finding about the promised step is judged on its own.
- **Rules in documents:** for a finding about a rule in a document or config file, verify reads the whole section and the rules around it that could override it before confirming.
- **Self-check:** before confirming, verify reads its own evidence against the finding. A finding whose evidence shows the case is already prevented is Rejected; a misleading example on its own is at most Minor.

## 0.5.0 (2026-11-23)

- **PR picker states:** each PR shows an icon, a colour and a label, grouped most urgent first: ⟳ Fixes pushed ("3 new commits · 2h"), ★ Asked for you, ● New (opened in 24 h), ↑ Updated (24 h, or approved with new commits), then Waiting, with ◌ for 14+ days idle. Colour is never the only signal.
- **Skip:** `s` hides a PR until its author pushes a new commit, and `a` shows skipped PRs. Skips are kept locally in the git-ignored `state/picker.json`.
- **Re-requested reviews** are listed even when you reviewed the current head.
- **Query limit:** new commits are counted with one compare call per PR that changed since your review. Asking `gh pr list` for all PRs' commits exceeded GitHub's GraphQL node limit.

## 0.4.1 (2026-11-23)

- **Details summary:** the `<details>` summary is counted in code from verify's findings, including Should fix items and Questions folded there when the visible slots are full ("1 question and 5 minor items"), so it always matches the verdict line.

## 0.4.0 (2026-11-23)

- **Empty groups:** a digest group that only says `None.` (for example `### Must fix` with nothing under it) is removed from the comment.
- **Traced examples:** verify walks a finding's claimed input through each function before confirming it, and corrects or rejects examples that don't hold.
- **Already stated in the PR:** a gap, limitation or deferral the PR body already states is rejected, and so is a question asking for proof of a check the PR says it ran (the same check only). Verify quotes the PR when it does this.
- **Verdict line:** minor items are counted only in the `<details>` summary, so the two numbers can't disagree; with only minor items it says "Only minor items." Approving over open items posts "✅ Ship. 1 should-fix, 1 question, none blocking." without an edit.
- **More minor findings checked:** tier B holds up to 12 findings instead of 8.

## 0.3.0 (2026-11-22)

- **Digest cleanup:** notes the model writes about itself (saving files, the sandbox, posting) are removed from the comment, with a warning saying what was cut.
- **Run from anywhere:** the CLI now starts when run through a symlink, such as `~/.local/bin/reviewpr`; before, it exited without doing anything. The README shows how to set it up.
- **Bypass rule:** a deliberate way past a new check is a Must fix only when the check is a protection (access, untrusted input, private data, merge or deploy gates). A new way around a best-effort heuristic is Should fix at most, and Minor when its limits are already documented.

## 0.2.0 (2026-11-22)

- **Live timer:** running steps show a timer that ticks every second.
- **Live usage:** model steps show tokens and AI credits growing live, read from Copilot's session log at no extra cost.
- **Summary table:** a million tokens or more show as `1.6M`.
- **Node version:** the CLI restarts itself on the `.nvmrc` Node when started with an older one, for this project only.

## 0.1.0 (2026-11-22)

First versioned release.

- **Pipeline:** two reviewers (`ponytail-review`, `code-review`), then verify in two sessions (list and tier, then one focused check), then the digest.
- **Verdict:** the verdict line and the recommended review type are decided in code from verify's priorities: 🔴 Fix before merge, ⚠️ Changes recommended, ✅ Ship.
- **Posting:** keep local by default, or post one review after two explicit terminal choices. The choice overrides a contradicting verdict line.
- **PR picker:** run without a URL to pick an open PR from `defaultRepository` that still needs your review.
- **Clickable links:** `path:line` references become GitHub links, into Files changed when the line is in the diff.
- **Cost display:** tokens and AI credits per step and per run.
- **Terminal output:** listr2 in a terminal, plain `[progress]` lines otherwise. Colours come from picocolors and spinner frames from cli-spinners.
- **Packaging:** `package.json` with exact-pinned dependencies and a lockfile; Node 26 via `.nvmrc`.
