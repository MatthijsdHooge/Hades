import { $, el, get, put, state, pick, catName, markup, controls } from "./common.js";

const T = {
  nl: { title: "Schrijverspagina", skip: "Ga naar de inhoud", conn: "1. Verbind met GitHub", connhelp: "Nodig om rechtstreeks te publiceren. Je token blijft alleen in dit tabblad en wordt gewist als je het sluit.", owner: "GitHub-gebruiker of organisatie", repo: "Repository", branch: "Branch", token: "Toegangstoken", connect: "Verbinden", connected: "Verbonden. Je kunt publiceren.", connfail: "Verbinden is mislukt. Controleer de gegevens en of je token schrijfrechten heeft.", off: "Verbinding verbreken", art: "2. Schrijf", newA: "Nieuw artikel", editing: "Artikel bewerken", cat: "Categorie", nocat: "Geen categorie", nlf: "Nederlandse versie", enf: "Engelse versie", ft: "Titel", fs: "Samenvatting", fb: "Tekst", help: "Lege regel = nieuwe alinea. Begin met ## voor een tussenkop of met - voor een lijst. Link: [tekst](https://adres).", preview: "Voorbeeld", pub: "Publiceren", draft: "Bewaar als concept", del: "Verwijderen", sure: "Klik nog eens om te verwijderen", published: "Gepubliceerd. De website is binnen een paar minuten bijgewerkt.", local: "Toegevoegd. Download nu content.json en upload het naar GitHub.", saved: "Concept bewaard in deze browser", deleted: "Verwijderd", need: "Geef in minstens één taal een titel en een tekst.", conflict: "Iemand anders heeft dit artikel intussen aangepast. Bewaar je tekst als concept, herlaad de pagina en voeg je wijzigingen opnieuw toe.", fail: "Publiceren is mislukt. Je tekst staat nog in het formulier.", dl: "Download content.json", dlhelp: "Zonder token: download het bestand en vervang content.json in de repository.", cats: "Categorieën", catnl: "Naam in het Nederlands", caten: "Naam in het Engels", addcat: "Categorie toevoegen", catneed: "Geef een naam in minstens één taal.", mine: "Gepubliceerde artikels", drafts: "Concepten (alleen in deze browser)", edit: "Bewerk", loadfail: "content.json kon niet geladen worden." },
  en: { title: "Writers page", skip: "Skip to content", conn: "1. Connect to GitHub", connhelp: "Needed to publish directly. Your token stays in this tab only and is erased when you close it.", owner: "GitHub user or organisation", repo: "Repository", branch: "Branch", token: "Access token", connect: "Connect", connected: "Connected. You can publish.", connfail: "Could not connect. Check the details and that your token has write access.", off: "Disconnect", art: "2. Write", newA: "New article", editing: "Edit article", cat: "Category", nocat: "No category", nlf: "Dutch version", enf: "English version", ft: "Title", fs: "Summary", fb: "Text", help: "Blank line = new paragraph. Start with ## for a subheading or with - for a list. Link: [text](https://address).", preview: "Preview", pub: "Publish", draft: "Save as draft", del: "Delete", sure: "Click again to delete", published: "Published. The website updates within a few minutes.", local: "Added. Now download content.json and upload it to GitHub.", saved: "Draft saved in this browser", deleted: "Deleted", need: "Add a title and text in at least one language.", conflict: "Someone else changed this article in the meantime. Save your text as a draft, reload the page and add your changes again.", fail: "Publishing failed. Your text is still in the form.", dl: "Download content.json", dlhelp: "Without a token: download the file and replace content.json in the repository.", cats: "Categories", catnl: "Name in Dutch", caten: "Name in English", addcat: "Add category", catneed: "Add a name in at least one language.", mine: "Published articles", drafts: "Drafts (only in this browser)", edit: "Edit", loadfail: "content.json could not be loaded." }
};
const t = () => T[state.lang];
const session = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v) } catch { return null } };

// owner.github.io/repo/write.html tells us where we are
const host = location.hostname.endsWith(".github.io") ? location.hostname.split(".")[0] : "";
const gh = { owner: get("owner") || host, repo: get("repo") || (host ? location.pathname.split("/").filter(Boolean)[0].replace("write.html", "") || host + ".github.io" : ""), branch: get("branch") || "main", token: session("token") || "" };

let data = { articles: [], categories: [] }, connected = false, unsent = false, message = "";
let form = JSON.parse(get("form") || "null") || blank();
function blank() { return { cat: "", nl: {}, en: {} } }
const drafts = () => JSON.parse(get("drafts") || "{}");

async function api(path, options = {}) {
  const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(gh.owner)}/${encodeURIComponent(gh.repo)}${path}`, { ...options, cache: "no-store", headers: { Authorization: "Bearer " + gh.token, Accept: "application/vnd.github+json" } });
  if (!res.ok) throw Object.assign(new Error("GitHub " + res.status), { status: res.status });
  return res.json();
}
const decode = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), c => c.charCodeAt(0)));
const encode = text => { let s = ""; for (const b of new TextEncoder().encode(text)) s += String.fromCharCode(b); return btoa(s) };
async function remote() {
  const file = await api(`/contents/content.json?ref=${encodeURIComponent(gh.branch)}`);
  const content = file.content || (await api("/git/blobs/" + file.sha)).content; // files over 1 MB
  return { sha: file.sha, data: JSON.parse(decode(content)) };
}
// Always apply one change to the newest file, so writers do not overwrite each other
async function commit(change, note) {
  if (!connected) { change(data); unsent = true; return false }
  for (let attempt = 0; ; attempt++) {
    const latest = await remote();
    change(latest.data);
    try {
      await api("/contents/content.json", { method: "PUT", body: JSON.stringify({ message: note, branch: gh.branch, sha: latest.sha, content: encode(JSON.stringify(latest.data, null, 2) + "\n") }) });
      data = latest.data; return true;
    } catch (e) { if (e.status !== 409 || attempt) throw e }
  }
}

const slug = s => (s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "artikel") + "-" + Date.now().toString(36);
const say = m => { $("status").textContent = ""; setTimeout(() => $("status").textContent = m, 50) };
const input = (id, value, props = {}) => { const i = el("input", { id, type: "text", autocomplete: "off", ...props }); i.value = value || ""; return i };
const labelled = (label, node) => [el("label", { for: node.id, text: label }), node];
const button = (text, onclick, cls = "") => el("button", { type: "button", text, onclick, class: cls });
const confirmButton = (label, name, action) => { let sure = false; const b = button(label, () => { if (!sure) { sure = true; b.textContent = t().sure; b.setAttribute("aria-label", t().sure + ": " + name); return } action() }, "danger"); b.setAttribute("aria-label", label + ": " + name); return b };
const keep = () => put("form", JSON.stringify(form));
const open = a => { form = structuredClone(a); keep(); render(); $("content").focus(); scrollTo(0, 0) };

function connection() {
  const x = t(), box = el("form", { novalidate: "" }), err = el("p", { class: "error", role: "alert" });
  if (connected) return el("div", {}, el("p", { text: x.connected + " (" + gh.owner + "/" + gh.repo + ")" }), button(x.off, () => { connected = false; gh.token = ""; session("token", ""); render() }));
  const f = { owner: input("owner", gh.owner), repo: input("repo", gh.repo), branch: input("branch", gh.branch), token: input("token", gh.token, { type: "password" }) };
  box.append(el("p", { text: x.connhelp }), ...Object.entries(f).flatMap(([k, n]) => labelled(x[k], n)), err, el("div", { class: "row" }, el("button", { type: "submit", text: x.connect })));
  box.onsubmit = async e => {
    e.preventDefault();
    for (const k in f) { gh[k] = f[k].value.trim(); if (k !== "token") put(k, gh[k]) }
    try { data = (await remote()).data; connected = true; session("token", gh.token); render() }
    catch { err.textContent = x.connfail }
  };
  return box;
}

function editor() {
  const x = t(), err = el("p", { class: "error", role: "alert", text: message }), preview = el("div", { class: "read" });
  const sel = el("select", { id: "cat" }, el("option", { value: "", text: x.nocat }), ...data.categories.map(c => el("option", { value: c.id, text: catName(c) })));
  sel.value = form.cat || ""; sel.onchange = () => { form.cat = sel.value; keep() };
  const field = (l, k, label, tag) => { const n = el(tag, { id: k + "-" + l, lang: l, ...(tag === "input" ? { type: "text" } : {}) }); n.value = form[l]?.[k] || ""; n.oninput = () => { (form[l] ||= {})[k] = n.value; keep() }; return labelled(label, n) };
  const set = (l, legend) => el("fieldset", {}, el("legend", { text: legend }), ...field(l, "title", x.ft, "input"), ...field(l, "summary", x.fs, "input"), ...field(l, "body", x.fb, "textarea"));
  const valid = () => ["nl", "en"].some(l => form[l]?.title?.trim() && form[l]?.body?.trim());
  const identify = () => { form.id ||= slug(form.nl?.title || form.en?.title || ""); form.order ||= Date.now() };
  const forget = id => { const d = drafts(); delete d[id]; put("drafts", JSON.stringify(d)) };
  const done = m => { message = ""; form = blank(); keep(); render(); say(m) };

  async function publish(e) {
    e.preventDefault();
    if (!valid()) { err.textContent = x.need; return }
    identify();
    const item = { ...form, date: new Date().toISOString().slice(0, 10), updated: new Date().toISOString() };
    let clash = false;
    submit.disabled = true;
    try {
      const sent = await commit(d => {
        const i = d.articles.findIndex(a => a.id === item.id);
        if (i >= 0 && d.articles[i].updated !== form.updated) { clash = true; throw new Error("changed") }
        if (i >= 0) d.articles[i] = item; else d.articles.push(item);
      }, "Article: " + (item.en?.title || item.nl?.title));
      forget(item.id); done(sent ? x.published : x.local);
    } catch { err.textContent = clash ? x.conflict : x.fail; submit.disabled = false }
  }
  const submit = el("button", { type: "submit", class: "primary", text: x.pub });
  const saveDraft = () => { if (!valid()) { err.textContent = x.need; return } identify(); put("drafts", JSON.stringify({ ...drafts(), [form.id]: form })); keep(); render(); say(x.saved) };
  const show = () => { const [o, l] = pick(form); preview.setAttribute("lang", l); preview.replaceChildren(el("h2", { text: o.title || "" }), markup(o.body || "")) };
  const remove = async () => {
    const id = form.id;
    try { if (data.articles.some(a => a.id === id)) await commit(d => { d.articles = d.articles.filter(a => a.id !== id) }, "Delete article: " + id); forget(id); done(x.deleted) }
    catch { err.textContent = x.fail }
  };
  const node = el("form", { novalidate: "" }, el("p", { text: x.help }), ...labelled(x.cat, sel), set("nl", x.nlf), set("en", x.enf), err,
    el("div", { class: "row" }, submit, button(x.draft, saveDraft), button(x.preview, show), button(x.newA, () => open(blank())), ...(form.id ? [confirmButton(x.del, pick(form)[0].title, remove)] : [])), preview);
  node.onsubmit = publish;
  return node;
}

function categoryManager() {
  const x = t(), err = el("p", { class: "error", role: "alert" });
  const nl = input("cat-nl", "", { lang: "nl" }), en = input("cat-en", "", { lang: "en" });
  const run = async (change, note) => { try { await commit(change, note); render() } catch { err.textContent = x.fail } };
  const rows = el("ul", { class: "plain" }, ...data.categories.map(c => el("li", {}, el("span", { text: catName(c) }),
    confirmButton(x.del, catName(c), () => run(d => { d.categories = d.categories.filter(k => k.id !== c.id) }, "Delete category: " + c.id)))));
  const add = el("form", { novalidate: "" }, ...labelled(x.catnl, nl), ...labelled(x.caten, en), err, el("div", { class: "row" }, el("button", { type: "submit", text: x.addcat })));
  add.onsubmit = e => {
    e.preventDefault();
    const a = nl.value.trim(), b = en.value.trim();
    if (!a && !b) { err.textContent = x.catneed; return }
    const c = { id: slug(a || b), order: Date.now(), nl: a || b, en: b || a };
    run(d => { d.categories.push(c) }, "Category: " + c.en);
  };
  return el("div", {}, rows, add);
}

function lists() {
  const x = t(), row = a => el("li", {}, el("span", { text: pick(a)[0].title }), el("button", { type: "button", text: x.edit, "aria-label": x.edit + ": " + pick(a)[0].title, onclick: () => open(a) }));
  const d = Object.values(drafts());
  return [...(d.length ? [el("h2", { text: x.drafts }), el("ul", { class: "plain" }, ...d.map(row))] : []),
    el("h2", { text: x.mine }), el("ul", { class: "plain" }, ...[...data.articles].sort((a, b) => b.order - a.order).map(row))];
}

function download() {
  const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" })), download: "content.json" });
  a.click(); URL.revokeObjectURL(a.href); unsent = false;
}

function render() {
  const x = t();
  $("skip").textContent = x.skip; document.title = x.title + " | Cyber Secure";
  $("content").replaceChildren(el("h1", { text: x.title }),
    el("h2", { text: x.conn }), connection(),
    el("h2", { text: form.id ? x.editing : x.art }), editor(),
    ...(connected ? [] : [el("p", { text: x.dlhelp }), button(x.dl, download)]),
    el("h2", { text: x.cats }), categoryManager(), ...lists());
}

addEventListener("beforeunload", e => { if (unsent) e.preventDefault() });
controls(() => render());
try {
  if (gh.token) { try { data = (await remote()).data; connected = true } catch {} }
  if (!connected) { const res = await fetch("content.json", { cache: "no-cache" }); if (!res.ok) throw 0; data = await res.json() }
  render();
} catch { $("content").replaceChildren(el("p", { class: "error", role: "alert", text: t().loadfail })) }
