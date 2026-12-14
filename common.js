// Shared by the website (index.html) and the writers page (write.html)
export const $ = id => document.getElementById(id);
export const get = k => { try { return localStorage.getItem(k) } catch { return null } };
export const put = (k, v) => { try { localStorage.setItem(k, v) } catch {} };
export const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === "text") e.textContent = v; else if (k.startsWith("on")) e[k] = v; else e.setAttribute(k, v) } e.append(...kids); return e };

export const state = { lang: get("lang") || (navigator.language.startsWith("en") ? "en" : "nl") };
const other = l => l === "nl" ? "en" : "nl";
export const pick = a => { const l = state.lang, o = a[l]; if (o && o.title && o.body) return [o, l]; return [a[other(l)] || { title: "", summary: "", body: "" }, other(l)] };
export const catName = c => c[state.lang] || c.nl || c.en;
export const fmt = d => { try { return new Intl.DateTimeFormat(state.lang === "nl" ? "nl-BE" : "en-GB", { dateStyle: "long" }).format(new Date(d)) } catch { return d } };

// Article text is only ever added as text, never as HTML
function inline(parent, s) {
  const re = /\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g; let last = 0, m;
  while ((m = re.exec(s))) { parent.append(s.slice(last, m.index), el("a", { href: m[2], target: "_blank", rel: "noopener noreferrer", text: m[1] })); last = re.lastIndex }
  parent.append(s.slice(last));
}
export function markup(src) {
  const box = el("div"); let list = null, para = null;
  for (const raw of String(src).split("\n")) {
    const line = raw.trim();
    if (!line) { list = para = null; continue }
    if (line.startsWith("## ")) { list = para = null; box.append(el("h2", { text: line.slice(3) })) }
    else if (line.startsWith("- ")) { para = null; if (!list) box.append(list = el("ul")); const li = el("li"); inline(li, line.slice(2)); list.append(li) }
    else { list = null; if (!para) box.append(para = el("p")); else para.append(" "); inline(para, line) }
  }
  return box;
}

// Language, dark mode and text size controls
export function controls(onChange) {
  let size = +get("size") || 112.5;
  const resize = d => { size = Math.min(200, Math.max(100, size + d)); document.documentElement.style.setProperty("--size", size + "%"); put("size", size) };
  const isDark = () => document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : matchMedia("(prefers-color-scheme:dark)").matches;
  const sync = () => {
    const nl = state.lang === "nl";
    document.documentElement.lang = state.lang;
    $("nl").setAttribute("aria-pressed", nl); $("en").setAttribute("aria-pressed", !nl);
    $("tools").setAttribute("aria-label", nl ? "Taal en weergave" : "Language and display");
    $("theme").setAttribute("aria-label", nl ? "Donkere modus" : "Dark mode");
    $("theme").setAttribute("aria-pressed", isDark());
    $("smaller").setAttribute("aria-label", nl ? "Tekst kleiner" : "Smaller text");
    $("bigger").setAttribute("aria-label", nl ? "Tekst groter" : "Larger text");
  };
  if (get("theme")) document.documentElement.dataset.theme = get("theme");
  for (const l of ["nl", "en"]) $(l).onclick = () => { state.lang = l; put("lang", l); sync(); onChange() };
  $("theme").onclick = () => { const next = isDark() ? "light" : "dark"; document.documentElement.dataset.theme = next; put("theme", next); sync() };
  $("smaller").onclick = () => resize(-12.5); $("bigger").onclick = () => resize(12.5);
  $("skip").onclick = e => { e.preventDefault(); $("content").focus() };
  resize(0); sync();
}
