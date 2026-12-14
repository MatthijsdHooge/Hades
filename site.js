import { $, el, state, pick, catName, fmt, markup, controls } from "./common.js";

const T = {
 nl:{loading:"Artikels laden…",loadfail:"De artikels konden niet geladen worden. Probeer de pagina opnieuw te laden.",skip:"Ga naar de inhoud",home:"Artikelen",write:"Schrijven",access:"Toegankelijkheid",nav:"Hoofdmenu",tools:"Taal en weergave",dark:"Donkere modus",smaller:"Tekst kleiner",bigger:"Tekst groter",
  intro:"Hier vind je artikels over hoe je spyware en bloatware verwijdert, hoe je veilige apps kiest en meer.",latest:"Nieuwste artikels",all:"Alles",catn:"Categorieën",cat:"Categorie",nocat:"Geen categorie",cats:"Categorieën beheren",addcat:"Categorie toevoegen",catnl:"Naam in het Nederlands",caten:"Naam in het Engels",catadded:"Categorie toegevoegd",catneed:"Geef een naam in minstens één taal.",empty:"Nog geen artikels in deze categorie.",search:"Zoek in de artikels",none:"Geen artikels gevonden.",count:n=>n+" artikels",by:"Bijgewerkt op",read:"Lees voor",stop:"Stop voorlezen",back:"Alle artikels",only:"Dit artikel is nog niet in het Nederlands beschikbaar.",missing:"Dit artikel bestaat niet.",
  foot:"© 2026 Cyber Secure. Alle rechten voorbehouden.",
  newA:"Nieuw artikel",edit:"Bewerk",editing:"Artikel bewerken",nlf:"Nederlandse versie",enf:"Engelse versie",ft:"Titel",fs:"Samenvatting",fb:"Tekst",help:"Lege regel = nieuwe alinea. Begin een regel met ## voor een tussenkop of met - voor een lijst. Link: [tekst](https://adres).",
  pub:"Publiceren",draft:"Bewaar als concept",del:"Verwijderen",sure:"Klik nog eens om te verwijderen",published:"Gepubliceerd",saved:"Concept bewaard",deleted:"Verwijderd",need:"Geef in minstens één taal een titel en een tekst.",fail:"Opslaan is mislukt. Je tekst staat nog in het formulier. Probeer opnieuw.",mine:"Je artikels",isDraft:"concept",ro:"Alleen de eigenaar van deze site kan artikels schrijven.",nodb:"Opslaan is hier niet beschikbaar. Open de site terwijl je bent aangemeld.",
  a11y:["## Gemaakt voor iedereen","Deze site werkt met een schermlezer en volledig met het toetsenbord.","- Met Tab spring je van link naar knop. Met Enter activeer je.\n- De eerste link op elke pagina springt naar de inhoud.\n- Koppen zijn in de juiste volgorde, zodat je schermlezer erdoor kan bladeren.\n- A− en A+ passen de tekstgrootte aan.\n- De donkere modus en de lichte modus hebben een hoog contrast.\n- Het lettertype Atkinson Hyperlegible is ontworpen voor mensen met een beperkt zicht.","Werkt iets niet goed? Laat het de auteur van de site weten."]},
 en:{loading:"Loading articles…",loadfail:"The articles could not be loaded. Try reloading the page.",skip:"Skip to content",home:"Articles",write:"Write",access:"Accessibility",nav:"Main menu",tools:"Language and display",dark:"Dark mode",smaller:"Smaller text",bigger:"Larger text",
  intro:"Here you will find articles on how to remove spyware and bloatware, how to choose safe apps, and more.",latest:"Latest articles",all:"All",catn:"Categories",cat:"Category",nocat:"No category",cats:"Manage categories",addcat:"Add category",catnl:"Name in Dutch",caten:"Name in English",catadded:"Category added",catneed:"Add a name in at least one language.",empty:"No articles in this category yet.",search:"Search the articles",none:"No articles found.",count:n=>n+" articles",by:"Updated",read:"Read aloud",stop:"Stop reading",back:"All articles",only:"This article is not available in English yet.",missing:"This article does not exist.",
  foot:"© 2026 Cyber Secure. All rights reserved.",
  newA:"New article",edit:"Edit",editing:"Edit article",nlf:"Dutch version",enf:"English version",ft:"Title",fs:"Summary",fb:"Text",help:"Blank line = new paragraph. Start a line with ## for a subheading or with - for a list. Link: [text](https://address).",
  pub:"Publish",draft:"Save as draft",del:"Delete",sure:"Click again to delete",published:"Published",saved:"Draft saved",deleted:"Deleted",need:"Add a title and text in at least one language.",fail:"Saving failed. Your text is still in the form. Try again.",mine:"Your articles",isDraft:"draft",ro:"Only the owner of this site can write articles.",nodb:"Saving is not available here. Open the site while signed in.",
  a11y:["## Made for everyone","This site works with a screen reader and fully with a keyboard.","- Press Tab to move between links and buttons. Press Enter to activate.\n- The first link on every page skips to the content.\n- Headings are in order, so your screen reader can browse by heading.\n- A− and A+ change the text size.\n- Dark mode and light mode both use high contrast.\n- The Atkinson Hyperlegible typeface was designed for people with low vision.","Something not working well? Tell the author of the site."]}
};
let data = { articles: [], categories: [] }, query = "", status = "loading";
const t = () => T[state.lang];
const published = () => [...data.articles].sort((a, b) => (b.order || 0) - (a.order || 0));
const categories = () => [...data.categories].sort((a, b) => a.order - b.order);
const catOf = a => categories().find(c => c.id === a.cat);

function chrome() {
  const x = t(), route = location.hash.slice(1) || "home", lang = state.lang;
  $("skip").textContent = x.skip; $("foot").textContent = x.foot;
  $("nav").setAttribute("aria-label", x.nav);
  const onHome = route === "home" || route.startsWith("cat-");
  $("hero").hidden = !onHome; $("brand").hidden = onHome; $("tagline").textContent = x.intro;
  $("q").placeholder = x.search; $("q").setAttribute("aria-label", x.search);
  $("catnav").setAttribute("aria-label", x.catn);
  const link = (h, label) => el("a", { href: "#" + h, text: label, ...(route === h ? { "aria-current": "page" } : {}) });
  $("catlist").replaceChildren(...[["home", x.all], ...categories().map(c => ["cat-" + c.id, catName(c)])].map(([h, l]) => el("li", {}, link(h, l))));
  $("nav").replaceChildren(link("home", x.home), link("accessibility", x.access));
}

let fillList = () => {};
function home(main, cat) {
  const lang = state.lang, x = t(), list = el("ul",{class:"index"}), count = el("p",{class:"meta",role:"status"});
  const c = categories().find(c => c.id === cat);
  const fill = () => {
    const hits = published().filter(a => { const [o] = pick(a); return (!cat || catOf(a)?.id === cat) && (o.title+" "+o.summary+" "+o.body).toLowerCase().includes(query.toLowerCase()) });
    count.textContent = hits.length ? x.count(hits.length) : (query ? x.none : x.empty);
    list.replaceChildren(...hits.map(a => { const [o,l] = pick(a), k = catOf(a); return el("li",{lang:l}, ...(k?[el("p",{class:"tag",lang,text:catName(k)})]:[]), el("h3",{}, el("a",{href:"#article-"+a.id,text:o.title})), el("p",{text:o.summary||""}), el("p",{class:"meta",lang,text:x.by+" "+fmt(a.date)})) }));
  };
  main.append(el("h2",{text:c ? catName(c) : x.latest}), count, list);
  fillList = fill;
  fill();
}

function article(main, id) {
  const lang = state.lang, x = t(), a = published().find(a => a.id === id);
  main.append(el("p",{}, el("a",{href:"#home",text:"← " + x.back})));
  if (!a) { main.append(el("h1",{text:x.missing})); return }
  const [o,l] = pick(a);
  if (l !== lang) main.append(el("p",{class:"meta",text:x.only}));
  const k = catOf(a);
  if (k) main.append(el("p",{class:"tag"}, el("a",{href:"#cat-"+k.id,text:catName(k)})));
  const art = el("article",{lang:l,class:"read"}, el("h1",{text:o.title}), el("p",{class:"meta",lang,text:x.by+" "+fmt(a.date)}), markup(o.body));
  main.append(art);
  if ("speechSynthesis" in window) {
    const b = el("button",{type:"button",text:x.read,onclick:() => {
      if (speechSynthesis.speaking) { speechSynthesis.cancel(); b.textContent = x.read; return }
      const parts = [...art.querySelectorAll("h1,h2,p:not(.meta),li")].map(n => n.textContent);
      parts.forEach((p,i) => { const u = new SpeechSynthesisUtterance(p); u.lang = l === "nl" ? "nl-BE" : "en-GB"; if (i === parts.length-1) u.onend = () => b.textContent = x.read; speechSynthesis.speak(u) });
      b.textContent = x.stop;
    }});
    art.querySelector(".meta").after(el("p",{lang}, b));
  }
}

function render(focus) {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  chrome();
  const main = $("content"), route = location.hash.slice(1) || "home", x = t();
  main.replaceChildren();
  fillList = () => {};
  if (route === "accessibility") main.append(el("h1", { text: x.access }), markup(x.a11y.join("\n\n")));
  else if (status !== "ready") main.append(el("p", { role: "status", text: status === "loading" ? x.loading : x.loadfail }));
  else if (route.startsWith("article-")) article(main, route.slice(8));
  else home(main, route.startsWith("cat-") ? route.slice(4) : "");
  const head = main.querySelector("h1") || (route.startsWith("cat-") && main.querySelector("h2"));
  document.title = head ? head.textContent + " | Cyber Secure" : "Cyber Secure";
  if (focus) { main.focus(); scrollTo(0, 0) }
}

const onList = () => { const r = location.hash.slice(1) || "home"; return r === "home" || r.startsWith("cat-") };
$("q").oninput = e => { query = e.target.value; if (onList()) fillList() };
$("find").onsubmit = e => { e.preventDefault(); if (onList()) $("content").focus(); else location.hash = "home" };
addEventListener("hashchange", () => render(true));
controls(() => render());
render();

try {
  const res = await fetch("content.json", { cache: "no-cache" });
  if (!res.ok) throw new Error();
  data = await res.json(); status = "ready";
} catch { status = "failed" }
render();
