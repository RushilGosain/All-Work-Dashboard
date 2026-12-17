import { STATUS, toMs, isWeekend, enrich, applyFilters } from "./js/logic.js";

const $ = (s) => document.querySelector(s);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const date = (iso) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(toMs(iso));
const KEYS = ["q", "client", "brand", "owner", "status", "priority", "type", "flag"];
const LIMIT = 6;
const params = new URLSearchParams(location.search);
const mode = params.get("state");
const filters = Object.fromEntries(KEYS.map((k) => [k, params.get(k) || ""]));
const expanded = new Set();
const openSections = new Set();
let items = [], people = [], clients = [], today = "";

const person = (id) => people.find((p) => p.initials === id) || { initials: id, name: id, role: "Unknown" };

function dueText(i) {
  if (i.overdue) return `${-i.days} day${i.days === -1 ? "" : "s"} late`;
  if (i.open && i.days === 0) return "Today";
  if (i.open && i.days === 1) return "Tomorrow";
  return date(i.due);
}

function row(i) {
  const status = STATUS[i.status] || i.status;
  const details = [["ID", i.id], ["Client", i.client], ["Brand", i.brand], ["Type", i.type], ["Status", status], ["Priority", i.priority], ["Due", `${date(i.due)} (${i.due})`],
    ["Owners", i.owners.map((o) => `${person(o).name}, ${person(o).role}`).join("; ")]];
  return `<details class="row"><summary>
    <span class="title">${esc(i.title)} <small>${esc(i.id)}</small></span>
    <span class="meta">${esc(i.brand)} · ${i.owners.map((o) => esc(person(o).name)).join(", ")}</span>
    <span class="chips">${i.priority === "urgent" && i.open ? '<b class="chip urgent">Urgent</b>' : ""}<b class="chip s-${esc(i.status)}">${esc(status)}</b></span>
    <span class="due ${i.overdue ? "late" : ""}">${dueText(i)}</span>
  </summary><dl>${details.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></details>`;
}

function list(key, rows) {
  const all = expanded.has(key);
  const more = rows.length > LIMIT ? `<button class="more" data-more="${key}">${all ? "Show fewer" : `Show all ${rows.length}`}</button>` : "";
  return (all ? rows : rows.slice(0, LIMIT)).map(row).join("") + more;
}

const group = (key, title, rows) => rows.length ? `<h3>${title} <span>${rows.length}</span></h3>${list(key, rows)}` : "";
const fold = (key, title, rows) => rows.length ? `<details class="fold" data-fold="${key}" ${openSections.has(key) ? "open" : ""}><summary>${title} (${rows.length})</summary>${list(key, rows)}</details>` : "";

function render() {
  const shown = applyFilters(items, filters);
  const by = (b) => shown.filter((i) => i.bucket === b);

  const base = applyFilters(items, filters, "flag");
  $("#headline").innerHTML = [["overdue", "overdue"], ["blocked", "blocked"], ["dueToday", "due today"]]
    .map(([flag, label]) => `<button class="stat ${flag}" data-flag="${flag}" aria-pressed="${filters.flag === flag}"><strong>${base.filter((i) => i[flag]).length}</strong> ${label}</button>`).join("");

  const attention = group("blocked", "Blocked: unblock", by("blocked")) + group("chase", "Late in client review: chase", by("chase")) +
    group("late", "Overdue: check with owner", by("late")) + group("protect", "Urgent and close: protect", by("protect"));
  const count = ["blocked", "chase", "late", "protect"].reduce((n, b) => n + by(b).length, 0);

  let message = "";
  if (!items.length) message = "No work yet. New jobs will appear here.";
  else if (!shown.length) message = 'Nothing matches these filters. <button data-clear>Clear filters</button>';

  $("#now").innerHTML = message ? `<p class="empty">${message}</p>` :
    `<h2>Needs attention <span>${count}</span></h2>${attention || '<p class="empty">Nothing needs attention.</p>'}
     <h2>Due today <span>${by("today").length}</span></h2>${list("today", by("today")) || '<p class="empty">Nothing else due today.</p>'}`;

  const week = by("week");
  const days = [...new Set(week.map((i) => i.due))];
  $("#next").innerHTML = message ? "" : `<h2>Next 7 days <span>${week.length}</span></h2>
    ${days.map((d) => group(`week-${d}`, date(d) + (isWeekend(toMs(d)) ? " (weekend)" : ""), week.filter((i) => i.due === d))).join("") || '<p class="empty">Nothing coming up.</p>'}
    ${fold("later", "Later", by("later"))}${fold("done", "Done", by("done"))}`;

  const pool = applyFilters(items, filters, "owner").filter((i) => i.open);
  const ids = [...new Set([...people.map((p) => p.initials), ...pool.flatMap((i) => i.owners)])];
  const team = ids.map((id) => ({ ...person(id), work: pool.filter((i) => i.owners.includes(id)) })).sort((a, b) => b.work.length - a.work.length);
  $("#team").innerHTML = "<h2>Team</h2>" + team.map((p) => {
    const parts = Object.keys(STATUS).map((s) => [s, p.work.filter((i) => i.status === s).length]).filter(([, n]) => n);
    return `<button class="person" data-owner="${esc(p.initials)}" aria-pressed="${filters.owner === p.initials}">
      <span><strong>${esc(p.name)}</strong> ${esc(p.role)}</span>
      <span>${p.work.length} open, <em>${p.work.filter((i) => i.overdue).length} late</em></span>
      <span class="bar">${parts.map(([s, n]) => `<i class="s-${s}" style="flex:${n}"></i>`).join("")}</span>
      <span class="breakdown">${parts.map(([s, n]) => `${n} ${STATUS[s].toLowerCase()}`).join(", ")}</span></button>`;
  }).join("");
}

function fillSelects() {
  const fill = (name, label, options) => {
    const el = $(`[name=${name}]`);
    el.innerHTML = `<option value="">${label}</option>` + options.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join("");
    el.value = filters[name];
    if (el.value !== filters[name]) filters[name] = "";
  };
  const same = (values) => [...new Set(values)].map((v) => [v, v]);
  fill("client", "All clients", same(clients.map((c) => c.name)));
  fill("brand", "All brands", same(clients.filter((c) => !filters.client || c.name === filters.client).flatMap((c) => c.brands)));
  fill("owner", "All owners", people.map((p) => [p.initials, p.name]));
  fill("status", "All statuses", Object.entries(STATUS));
  fill("priority", "All priorities", same(["urgent", "high", "normal", "low"]));
  fill("type", "All types", same(items.map((i) => i.type).sort()));
  $("[name=q]").value = filters.q;
}

function update() {
  const next = new URLSearchParams(mode ? { state: mode } : {});
  KEYS.forEach((k) => filters[k] && next.set(k, filters[k]));
  history.replaceState(null, "", `?${next}`);
  render();
}

document.addEventListener("input", (e) => {
  if (!KEYS.includes(e.target.name)) return;
  filters[e.target.name] = e.target.value;
  if (e.target.name === "client") { filters.brand = ""; fillSelects(); }
  update();
});

document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.tab) {
    document.body.dataset.tab = d.tab;
    document.querySelectorAll("[data-tab]").forEach((t) => t.tagName === "BUTTON" && t.setAttribute("aria-pressed", t === b));
  } else if (d.more) { expanded.has(d.more) ? expanded.delete(d.more) : expanded.add(d.more); render(); }
  else if (d.flag) { filters.flag = filters.flag === d.flag ? "" : d.flag; update(); }
  else if (d.owner) { filters.owner = filters.owner === d.owner ? "" : d.owner; fillSelects(); update(); }
  else if ("clear" in d) { KEYS.forEach((k) => (filters[k] = "")); fillSelects(); update(); }
  else if (b.id === "theme") {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch {}
  }
});

document.addEventListener("toggle", (e) => {
  const key = e.target.dataset?.fold;
  if (key) e.target.open ? openSections.add(key) : openSections.delete(key);
}, true);

async function main() {
  try { document.documentElement.dataset.theme = localStorage.getItem("theme") || ""; } catch {}
  $("#filters").open = innerWidth > 800;
  const load = async (url) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url} returned ${res.status}`);
    return res.json();
  };
  try {
    const [work, directory] = await Promise.all([load("data/work-items.json"), load("data/people-and-clients.json")]);
    ({ today } = work);
    ({ people, clients } = directory);
    let data = work.items;
    if (mode === "empty") data = [];
    if (mode === "overload") data = [1, 2, 3, 4, 5].flatMap((n) => work.items.map((i) => ({ ...i, id: n === 1 ? i.id : `${i.id}-${n}` })));
    items = enrich(data, today);
    $("#today").textContent = date(today);
    fillSelects();
    render();
  } catch (error) {
    $("#now").innerHTML = `<p class="empty">Couldn't load the data. Run a local server and reload. (${esc(error.message)})</p>`;
  }
}

main();