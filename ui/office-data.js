import { localeTag } from "./i18n.js";
const fields = ["input", "output", "total"];
const counters = new Map();
export const formatNumber = value => {
  const tag = localeTag();
  if (!counters.has(tag)) counters.set(tag, new Intl.NumberFormat(tag));
  return counters.get(tag).format(value);
};
export const emptyTokens = () => ({ input: 0, output: 0, total: 0, responses: 0 });

export function localDay(timestamp = Date.now()) {
  const date = new Date(timestamp);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(value => String(value).padStart(2, "0")).join("-");
}

export function logDay(days, { date, agentId, status, usage }) {
  const key = localDay(date);
  const day = days[key] ||= { done: 0, error: 0, tokens: {} };
  if (status === "done" || status === "error") day[status]++;
  if (usage && fields.every(field => Number.isSafeInteger(usage[field]) && usage[field] >= 0)) {
    const tokens = day.tokens[agentId] ||= emptyTokens();
    for (const field of fields) tokens[field] += usage[field];
    tokens.responses++;
  }
}

export function restoreUsage(days, jobs) {
  // The previous version retained just the 31 latest days. Existing days
  // already include jobs from the history, including any since archived.
  const oldest = Object.keys(days).sort()[0];
  const seen = new Set();
  for (const job of jobs) {
    if (!job.id || seen.has(job.id) || !["done", "error"].includes(job.status)) continue;
    const date = job.completedAt || job.date;
    if (!date || (oldest && localDay(date) >= oldest)) continue;
    seen.add(job.id);
    logDay(days, { ...job, date });
  }
}

export function dayTokens(day, agent) {
  const totals = emptyTokens();
  for (const [key, usage] of Object.entries(day?.tokens || {})) {
    if (agent && key !== agent) continue;
    for (const field of [...fields, "responses"]) totals[field] += usage[field];
  }
  return totals;
}

export function tokenLine(usage) {
  return `${formatNumber(usage.total)} toplam · ${formatNumber(usage.input)} giriş · ${formatNumber(usage.output)} çıkış`;
}

export const usagePeriods = ["day", "week", "month", "all"];

export function periodTokens(days, agentId, period, now = new Date()) {
  const start = new Date(now);
  if (period === "month") start.setDate(1);
  if (period === "week") start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  const from = period === "all" ? "" : localDay(start);
  const until = localDay(now);
  const totals = emptyTokens();
  for (const [date, day] of Object.entries(days)) {
    if (date < from || date > until) continue;
    const usage = day.tokens?.[agentId];
    if (!usage) continue;
    for (const field of [...fields, "responses"]) totals[field] += usage[field];
  }
  return totals;
}
