import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkOthers, formatOthers, openRequests, OTHERS_LIMIT, withOthers } from '../src/others.mjs';

const user = (login) => ({ login, __typename: 'User' });
const bot = (login) => ({ login, __typename: 'Bot' });
const comment = (author, at, body, url = `https://github.com/acme/widget/pull/42#c-${at}`) => ({ author, createdAt: at, body, url });
const response = ({ threads = [], reviews = [], comments = [] } = {}) => ({
  data: { repository: { pullRequest: { reviewThreads: { nodes: threads }, latestReviews: { nodes: reviews }, comments: { nodes: comments } } } },
});
const thread = (comments, extra = {}) => ({ isResolved: false, isOutdated: false, path: 'src/upload.ts', line: 41, comments: { nodes: comments }, ...extra });
const WHO = { me: 'me', author: 'alice' };

test('open threads from other reviewers are kept with their replies; resolved, own, author and bot threads are not', () => {
  const { items, dropped } = openRequests(response({
    threads: [
      thread([comment(user('bob'), '2026-01-02T00:00:00Z', 'Retry resends the chunk.'), comment(user('alice'), '2026-01-03T00:00:00Z', 'Will fix.')]),
      thread([comment(user('bob'), '2026-01-01T00:00:00Z', 'Done already?')], { isResolved: true }),
      thread([comment(user('me'), '2026-01-01T00:00:00Z', 'My own point.')]),
      thread([comment(user('alice'), '2026-01-01T00:00:00Z', 'Note to self.')]),
      thread([comment(bot('copilot-pull-request-reviewer'), '2026-01-01T00:00:00Z', 'Consider a null check.')]),
      thread([comment(user('ci[bot]'), '2026-01-01T00:00:00Z', 'Lint.')]),
      thread([comment(null, '2026-01-01T00:00:00Z', 'Ghost.')]),
    ],
  }), WHO);
  assert.equal(dropped, 0);
  assert.equal(items.length, 1);
  assert.equal(items[0].who, 'bob');
  assert.equal(items[0].where, 'src/upload.ts:41');
  assert.deepEqual(items[0].messages.map((m) => [m.who, m.role]), [['bob', 'other reviewer'], ['alice', 'PR author']]);
});

test('an outdated thread is kept and marked', () => {
  const { items } = openRequests(response({ threads: [thread([comment(user('bob'), '2026-01-02T00:00:00Z', 'x')], { isOutdated: true, line: null })] }), WHO);
  assert.equal(items[0].outdated, true);
  assert.equal(items[0].where, 'src/upload.ts');
});

test('latest reviews count only when they request changes or comment with a body', () => {
  const { items } = openRequests(response({
    reviews: [
      { author: user('bob'), state: 'CHANGES_REQUESTED', body: 'Please add a test.', submittedAt: '2026-01-02T00:00:00Z', url: 'u1' },
      { author: user('carol'), state: 'COMMENTED', body: '', submittedAt: '2026-01-02T00:00:00Z', url: 'u2' },
      { author: user('dave'), state: 'APPROVED', body: 'LGTM, one thought.', submittedAt: '2026-01-02T00:00:00Z', url: 'u3' },
      { author: user('erin'), state: 'DISMISSED', body: 'Old.', submittedAt: '2026-01-02T00:00:00Z', url: 'u4' },
      { author: user('me'), state: 'COMMENTED', body: 'Mine.', submittedAt: '2026-01-02T00:00:00Z', url: 'u5' },
    ],
  }), WHO);
  assert.deepEqual(items.map((item) => [item.who, item.where]), [['bob', 'review (changes requested)']]);
});

test('conversation comments from others carry the later replies of the author and the reviewer', () => {
  const { items } = openRequests(response({
    comments: [
      comment(user('alice'), '2026-01-01T00:00:00Z', 'Ready for review.'),
      comment(user('bob'), '2026-01-02T00:00:00Z', 'The migration needs a rollback.'),
      comment(user('alice'), '2026-01-03T00:00:00Z', 'Added one in down.sql.'),
      comment(bot('ci-bot'), '2026-01-03T00:00:00Z', 'Coverage 80%.'),
    ],
  }), WHO);
  assert.equal(items.length, 1);
  assert.equal(items[0].where, 'PR conversation');
  assert.deepEqual(items[0].messages.map((m) => m.body), ['The migration needs a rollback.', 'Added one in down.sql.']);
});

test('bodies are cut, and only the newest items up to the limit are kept', () => {
  const many = Array.from({ length: OTHERS_LIMIT + 2 }, (_, i) => comment(user('bob'), `2026-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`, `ask ${i} ${'x'.repeat(3000)}`));
  const { items, dropped } = openRequests(response({ comments: many }), WHO);
  assert.equal(items.length, OTHERS_LIMIT);
  assert.equal(dropped, 2);
  assert.match(items[0].messages[0].body, /^ask 16 /);
  assert(items[0].messages[0].body.length <= 2000);
});

test('a response without a PR gives no items', () => {
  assert.deepEqual(openRequests({}, WHO), { items: [], dropped: 0 });
  assert.deepEqual(openRequests({ baseRefOid: 'x' }, WHO), { items: [], dropped: 0 });
});

test('the check answer needs one valid status per item', () => {
  const ok = { status: 'Still open', answer: '-', priority: 'Should fix', same: null, summary: 's', evidence: 'a.js:1', remaining: 'r' };
  assert.equal(checkOthers([ok], 1), null);
  assert.match(checkOthers([ok], 2), /1 statuses for 2/);
  assert.match(checkOthers([{ ...ok, status: 'Maybe' }], 1), /unknown status/);
  assert.match(checkOthers([{ ...ok, status: 'Answered', answer: '-' }], 1), /accepted/);
  assert.match(checkOthers([{ ...ok, priority: '-' }], 1), /priority/);
  assert.match(checkOthers([{ ...ok, status: 'Answered', answer: 'disputed', priority: '-' }], 1), /priority/);
  assert.match(checkOthers([{ ...ok, evidence: '' }], 1), /evidence/);
  assert.equal(checkOthers([{ ...ok, status: 'Fixed', priority: '-' }], 1), null);
});

const item = (status, extra = {}) => ({
  who: 'bob', url: 'https://github.com/acme/widget/pull/42#r1', where: 'src/upload.ts:41', at: '2026-01-02T00:00:00Z',
  status, answer: '-', priority: '-', summary: 'Retry resends a stored chunk', remaining: 'The retry still posts the whole chunk.', evidence: 'upload.ts:41', ...extra,
});

test('a still-open must-fix from another reviewer turns Ship into Changes recommended, Comment only', () => {
  const digest = '**Verdict:** ✅ Ship. 1 should-fix, none blocking.\n\n### Should fix\n1. 🟡 **Backoff unbounded**\n\n<details><summary>1 minor item</summary>\n\n- x\n</details>';
  const out = withOthers(digest, [item('Still open', { priority: 'Must fix' })]);
  assert.match(out, /^\*\*Verdict:\*\* ⚠️ Changes recommended\. 1 should-fix\. Plus 1 open must-fix from another reviewer\.\n/);
  // The section sits before <details>, as a bullet, so a follow-up never reads it as our finding.
  assert.match(out, /\n### Open from other reviewers\n- 🔴 \*\*Retry resends a stored chunk\*\* · `@bob` · \[comment\]\(https:\/\/github\.com\/acme\/widget\/pull\/42#r1\)\n {2}The retry still posts the whole chunk\.\n\n<details>/);
});

test('with nothing of our own, the line names only the other reviewer\'s must-fix', () => {
  const out = withOthers('**Verdict:** ✅ Ship. No issues found.', [item('Still open', { priority: 'Must fix' }), item('Still open', { priority: 'Must fix', who: 'carol' })]);
  assert.match(out, /^\*\*Verdict:\*\* ⚠️ Changes recommended\. 2 open must-fix from other reviewers\.\n/);
});

test('their should-fix items and questions are listed but leave the verdict alone', () => {
  const digest = '**Verdict:** ✅ Ship. 3 should-fix, none blocking.';
  const out = withOthers(digest, [item('Still open', { priority: 'Should fix' }), item('Question', { summary: 'Is the cap intended?' }), item('Answered', { answer: 'disputed', priority: 'Should fix', who: 'carol' })]);
  assert.match(out, /^\*\*Verdict:\*\* ✅ Ship\. 3 should-fix, none blocking\.\n/);
  assert.match(out, /- 🟡 \*\*Retry resends/);
  assert.match(out, /- ❓ Is the cap intended\? · `@bob`/);
  assert.match(out, /`@carol`/);
});

test('minor, fixed, accepted and non-requests are left out; with nothing to show the digest is unchanged', () => {
  const digest = '**Verdict:** ✅ Ship. No issues found.';
  const out = withOthers(digest, [item('Still open', { priority: 'Minor' }), item('Fixed'), item('Answered', { answer: 'accepted' }), item('Not a request')]);
  assert.equal(out, digest);
  assert.equal(withOthers(digest, []), digest);
});

test('a request our review already raised is one short line, and a must-fix still counts', () => {
  const out = withOthers('**Verdict:** 🔴 Fix before merge. 1 must-fix.\n\n### Must fix\n1. 🔴 **Retry resends**', [item('Still open', { priority: 'Must fix', sameAs: 'Retry resends a chunk the server stored' })]);
  assert.match(out, /^\*\*Verdict:\*\* 🔴 Fix before merge\. 1 must-fix\. Plus 1 open must-fix from another reviewer\.\n/);
  assert.match(out, /\n- `@bob` raised the same point as “Retry resends a chunk the server stored”\. \[comment\]\(https:\/\/github\.com\/acme\/widget\/pull\/42#r1\)$/);
});

test('at most five requests are listed; the rest are counted', () => {
  const out = withOthers('**Verdict:** ✅ Ship. No issues found.', Array.from({ length: 7 }, () => item('Still open', { priority: 'Should fix' })));
  assert.equal((out.match(/^- 🟡/gm) ?? []).length, 5);
  assert.match(out, /\n2 more open requests from other reviewers are on the PR\.$/);
});

test('the saved file lists every comment with its status and evidence', () => {
  const text = formatOthers([item('Fixed'), item('Still open', { priority: 'Should fix', sameAs: 'Backoff' })], 3);
  assert.match(text, /^# Other reviewers' comments\n/);
  assert.match(text, /### 1\. Retry resends a stored chunk \(Fixed\)\n- From: bob, src\/upload\.ts:41\n/);
  assert.match(text, /- Same as our finding: Backoff/);
  assert.match(text, /3 older comments were not checked/);
  assert.equal(formatOthers([], 0), '# Other reviewers\' comments\n\nNo open requests from other reviewers.');
});
