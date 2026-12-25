// Translates a page in place. The page itself is the English text; <lang>.json maps
// each English block to its translation. A block with no entry stays in English, so
// after changing an English sentence, update its entry in every json file.
(() => {
  const LANGS = { en: "English", vi: "Tiếng Việt", ja: "日本語", ko: "한국어", es: "Español", pt: "Português", fr: "Français", de: "Deutsch", id: "Bahasa Indonesia", th: "ไทย" };
  const BLOCKS = "h1,h2,p,th,td,li,summary,button,nav a,.mail a,small";
  const base = document.currentScript.src.replace(/[^/]*$/, "");
  const root = document.documentElement;
  const asked = new URLSearchParams(location.search).get("lang");
  let saved = null;
  try { saved = localStorage.getItem("lang"); } catch (e) {}
  const pick = [asked, saved, ...(navigator.languages || [navigator.language])]
    .map((l) => (l || "").slice(0, 2).toLowerCase()).find((l) => Object.hasOwn(LANGS, l)) || "en";
  const remember = (l) => { try { localStorage.setItem("lang", l); } catch (e) {} };
  if (asked) remember(pick);

  let words = {};
  window.tr = (s) => (Object.hasOwn(words, s) ? words[s] : s);
  const load = (l) => (l === "en" ? Promise.resolve({}) : fetch(base + l + ".json").then((r) => { if (!r.ok) throw r; return r.json(); }));

  // Avoid a flash of English, but never keep the page hidden for long
  const reveal = () => { root.style.visibility = ""; };
  if (pick !== "en") { root.style.visibility = "hidden"; setTimeout(reveal, 1500); }
  const first = load(pick).catch(() => null);

  document.addEventListener("DOMContentLoaded", async () => {
    const title = document.title;
    const blocks = [...document.querySelectorAll(BLOCKS)]
      .filter((e) => ![...e.children].some((c) => c.matches("p,ol,ul,li")))
      .map((e) => [e, e.innerHTML.trim()]);
    const labels = [...document.querySelectorAll("[data-l]")].map((e) => [e, e.dataset.l]);

    const bar = document.createElement("div");
    bar.style.cssText = "display:flex;justify-content:flex-end;padding:8px max(5vw,16px)";
    const box = document.createElement("select");
    box.style.cssText = "font:700 16px Nunito,system-ui,sans-serif;color:inherit;background:Canvas;color:CanvasText;border:2px solid currentColor;border-radius:12px;padding:6px 10px;min-height:44px";
    for (const l in LANGS) box.add(new Option(LANGS[l], l));
    bar.append(box);
    if (document.querySelector(".cover")) document.body.prepend(bar);
    else { bar.style.justifyContent = "center"; document.querySelector("main").append(bar); }

    const date = document.querySelector(".date");
    const note = document.createElement("p");
    if (date) date.after(note);

    const show = (l, w) => {
      words = w;
      root.lang = box.value = l;
      document.title = tr(title);
      box.setAttribute("aria-label", tr("Language"));
      for (const [e, s] of blocks) e.innerHTML = tr(s);
      for (const [e, s] of labels) e.dataset.l = tr(s);
      note.hidden = l === "en";
      note.textContent = tr("This translation is for your convenience. If it differs, the English version applies.");
    };
    const w = await first;
    show(w ? pick : "en", w || {});
    reveal();
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();

    box.onchange = async () => {
      const l = box.value;
      try { show(l, await load(l)); } catch (e) { box.value = root.lang; return; }
      remember(l);
      history.replaceState(null, "", "?lang=" + l + location.hash);
    };
  });
})();
