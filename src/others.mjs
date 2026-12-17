// Other reviewers' open requests: what people other than you and the PR
// author asked for on the PR, kept apart from our own findings. Code picks the
// open comments; one check session says whether each is still open and how
// much it matters; code decides what reaches the digest and the verdict.
import { shortTitle } from './follow-up.mjs';
import { verdictFromText, verdictLine } from './verdict.mjs';

// Newest first; older comments past this are counted, not checked.
export const OTHERS_LIMIT = 15;
// Requests listed in the digest; the rest are counted.
export const OTHERS_SHOWN = 5;
const BODY_LIMIT = 2000;
const LATER_REPLIES = 5;

export const human = (author) => Boolean(author?.login) && author.__typename !== 'Bot' && !/\[bot\]$/.test(author.login);
const REVIEW_STATES = { CHANGES_REQUESTED: 'review (changes requested)', COMMENTED: 'review (comment)' };

// The PR's review threads, latest reviews and conversation comments (one
// GraphQL response), reduced to the open requests of other people. A thread
// counts when nobody resolved it and someone other than you and the author
// started it; it comes whole, so the author's reply can answer it.
export function openRequests(response, { me, author }) {
  const pr = response?.data?.repository?.pullRequest;
  if (!pr) return { items: [], dropped: 0 };
  const role = (login) => (login === author ? 'PR author' : login === me ? 'you (the reviewer)' : 'other reviewer');
  const message = (who, at, body) => ({ who, role: role(who), at, body: String(body ?? '').trim().slice(0, BODY_LIMIT) });
  const other = (node) => human(node?.author) && node.author.login !== me && node.author.login !== author && String(node.body ?? '').trim();
  const conversation = (pr.comments?.nodes ?? []).filter((c) => human(c?.author));
  // What the author or you wrote after a conversation comment or review.
  const later = (at) => conversation.filter((c) => [me, author].includes(c.author.login) && c.createdAt > at)
    .slice(0, LATER_REPLIES).map((c) => message(c.author.login, c.createdAt, c.body));

  const threads = (pr.reviewThreads?.nodes ?? []).filter((t) => !t?.isResolved && other(t?.comments?.nodes?.[0])).map((t) => {
    const [first] = t.comments.nodes;
    return {
      kind: 'thread', who: first.author.login, at: first.createdAt, url: first.url,
      where: `${t.path ?? 'file'}${t.line ? `:${t.line}` : ''}`, outdated: Boolean(t.isOutdated),
      messages: t.comments.nodes.filter((c) => human(c?.author)).map((c) => message(c.author.login, c.createdAt, c.body)),
    };
  });
  const reviews = (pr.latestReviews?.nodes ?? []).filter((r) => REVIEW_STATES[r?.state] && other(r)).map((r) => ({
    kind: 'review', who: r.author.login, at: r.submittedAt, url: r.url, where: REVIEW_STATES[r.state], outdated: false,
    messages: [message(r.author.login, r.submittedAt, r.body), ...later(r.submittedAt)],
  }));
  const comments = conversation.filter(other).map((c) => ({
    kind: 'comment', who: c.author.login, at: c.createdAt, url: c.url, where: 'PR conversation', outdated: false,
    messages: [message(c.author.login, c.createdAt, c.body), ...later(c.createdAt)],
  }));
  const all = [...threads, ...reviews, ...comments].sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return { items: all.slice(0, OTHERS_LIMIT), dropped: Math.max(0, all.length - OTHERS_LIMIT) };
}

// --- The check's answer -------------------------------------------------------

export const OTHER_STATUSES = ['Not a request', 'Fixed', 'Answered', 'Still open', 'Question'];
const RATED = ['Must fix', 'Should fix', 'Minor'];
const needsPriority = (result) => result.status === 'Still open' || (result.status === 'Answered' && result.answer === 'disputed');

// One status per comment, in order. Returns an error message, or null.
export function checkOthers(results, count) {
  if (!Array.isArray(results) || results.length !== count) return `returned ${Array.isArray(results) ? results.length : 'no'} statuses for ${count} comments`;
  for (const result of results) {
    if (!OTHER_STATUSES.includes(result?.status)) return 'returned an unknown status';
    if (result.status === 'Answered' && !['accepted', 'disputed'].includes(result.answer)) return 'returned an Answered status without "accepted" or "disputed"';
    if (needsPriority(result) && !RATED.includes(result.priority)) return 'returned an open request without a priority';
    if (typeof result.evidence !== 'string' || !result.evidence.trim()) return 'returned a status without evidence';
  }
  return null;
}

// --- The digest ---------------------------------------------------------------

// Shown to the author: open or disputed requests worth a Should fix or more,
// and open questions. Minor points and nits are the commenter's to chase.
const severityOf = (item) => (item.status === 'Question' ? 'Question' : needsPriority(item) && item.priority !== 'Minor' ? item.priority : null);
const ORDER = ['Must fix', 'Should fix', 'Question'];
const ICON = { 'Must fix': '🔴', 'Should fix': '🟡', Question: '❓' };
const VERDICT_LINE = /^\s*\*\*Verdict:\*\*[^\n]*(?:\n|$)/;

// A question keeps its question mark; shortTitle drops it.
const titleOf = (item) => {
  const text = String(item.summary || String(item.messages?.[0]?.body ?? '').split('\n')[0] || 'Comment').trim();
  const title = shortTitle(text);
  return text.endsWith('?') && !title.endsWith('…') ? `${title}?` : title;
};

function entry(item) {
  const link = item.url ? `[comment](${item.url})` : '';
  if (item.sameAs) return `- \`@${item.who}\` raised the same point as “${shortTitle(item.sameAs)}”.${link ? ` ${link}` : ''}`;
  const severity = severityOf(item);
  const title = severity === 'Question' ? titleOf(item) : `**${titleOf(item)}**`;
  const head = [`- ${ICON[severity]} ${title}`, `\`@${item.who}\``, link].filter(Boolean).join(' · ');
  return item.remaining?.trim() ? `${head}\n  ${item.remaining.trim()}` : head;
}

// The comments the digest shows, for the step's finish line.
export const othersToRaise = (items = []) => items.filter(severityOf);

// Adds "Open from other reviewers" before <details>, and lets a still-open
// must-fix from someone else stop a Ship: ⚠️ and Comment only, since they
// already asked for the change. Their should-fix items and questions don't
// count toward our Ship limit.
export function withOthers(digest, items = []) {
  const shown = items.filter(severityOf).sort((a, b) => ORDER.indexOf(severityOf(a)) - ORDER.indexOf(severityOf(b)));
  if (!shown.length) return digest;
  let text = String(digest ?? '');
  const must = shown.filter((item) => severityOf(item) === 'Must fix').length;
  const old = VERDICT_LINE.exec(text)?.[0];
  if (must && old) {
    const level = verdictFromText(text)?.level ?? 'ship';
    const next = level === 'ship' ? 'changes' : level;
    let rest = old.replace(/^\s*\*\*Verdict:\*\*\s*\S+\s+[^.]*\.\s*/, '').trim();
    if (next !== 'ship') rest = rest.replace(/, none blocking\.$/, '.');
    const note = must === 1 ? '1 open must-fix from another reviewer.' : `${must} open must-fix from other reviewers.`;
    rest = !rest || rest === 'No issues found.' ? note : `${rest} Plus ${note}`;
    text = text.replace(VERDICT_LINE, `${verdictLine(next, rest)}\n`);
  }
  const more = shown.length - OTHERS_SHOWN;
  const section = ['### Open from other reviewers', ...shown.slice(0, OTHERS_SHOWN).map(entry)].join('\n')
    + (more > 0 ? `\n\n${more} more open request${more === 1 ? '' : 's'} from other reviewers ${more === 1 ? 'is' : 'are'} on the PR.` : '');
  const details = /^<details\b/m.exec(text);
  if (!details) return `${text.trimEnd()}\n\n${section}`;
  return `${text.slice(0, details.index).trimEnd()}\n\n${section}\n\n${text.slice(details.index)}`;
}

// The saved stage: every comment checked, with its status and evidence.
export function formatOthers(items, dropped = 0) {
  if (!items.length) return '# Other reviewers\' comments\n\nNo open requests from other reviewers.';
  return ['# Other reviewers\' comments', ...items.map((item, i) => [
    `### ${i + 1}. ${titleOf(item)} (${item.status}${item.status === 'Answered' ? `, ${item.answer}` : ''})`,
    `- From: ${item.who}, ${item.where}${item.outdated ? ' (outdated)' : ''}`,
    item.url ? `- Link: ${item.url}` : null,
    `- Priority: ${item.priority ?? '-'}`,
    item.sameAs ? `- Same as our finding: ${item.sameAs}` : null,
    `- Evidence: ${item.evidence}`,
    item.remaining ? `- Remaining: ${item.remaining}` : null,
  ].filter(Boolean).join('\n')), dropped ? `${dropped} older comment${dropped === 1 ? ' was' : 's were'} not checked (limit ${OTHERS_LIMIT}).` : null]
    .filter(Boolean).join('\n\n');
}
