export const STATUS = { todo: "To do", in_progress: "In progress", client_review: "Client review", blocked: "Blocked", done: "Done" };
const DAY = 864e5;
const RANK = { urgent: 0, high: 1, normal: 2, low: 3 };
export const toMs = (iso) => Date.parse(`${iso}T00:00:00Z`);
export const isWeekend = (ms) => [0, 6].includes(new Date(ms).getUTCDay());

function daysToNextWorkday(today) {
  let n = 1;
  while (isWeekend(toMs(today) + n * DAY)) n++;
  return n;
}

export function enrich(items, today) {
  const soon = daysToNextWorkday(today);
  return items.map((item) => {
    const days = Math.round((toMs(item.due) - toMs(today)) / DAY);
    const open = item.status !== "done";
    const overdue = open && days < 0;
    const blocked = item.status === "blocked";
    let bucket = "later";
    if (!open) bucket = "done";
    else if (blocked) bucket = "blocked";
    else if (overdue) bucket = item.status === "client_review" ? "chase" : "late";
    else if (item.priority === "urgent" && days <= soon) bucket = "protect";
    else if (days === 0) bucket = "today";
    else if (days <= 7) bucket = "week";
    return { ...item, days, open, overdue, blocked, dueToday: open && days === 0, bucket };
  }).sort((a, b) => a.days - b.days || RANK[a.priority] - RANK[b.priority]);
}

export function applyFilters(items, f, skip) {
  const q = (f.q || "").trim().toLowerCase();
  return items.filter((i) =>
    (!q || [i.id, i.title, i.client, i.brand].join(" ").toLowerCase().includes(q)) &&
    ["client", "brand", "status", "priority", "type"].every((k) => !f[k] || i[k] === f[k]) &&
    (skip === "owner" || !f.owner || i.owners.includes(f.owner)) &&
    (skip === "flag" || !f.flag || i[f.flag]));
}