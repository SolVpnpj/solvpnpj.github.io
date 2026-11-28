(() => {
  "use strict";
  const doc = document.documentElement;
  const ui = JSON.parse(document.getElementById("ui-text").textContent);
  const themeButtons = Array.from(document.querySelectorAll("[data-theme-choice]"));
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
  const validTheme = v => ["light", "dark"].includes(v) ? v : null;
  let preference = null;
  try { preference = validTheme(localStorage.getItem("sv-theme")); } catch (_) {}
  const applyTheme = () => {
    const mode = preference || (systemDark.matches ? "dark" : "light");
    doc.dataset.theme = mode;
    for (const b of themeButtons) b.setAttribute("aria-pressed", String(b.dataset.themeChoice === mode));
    document.querySelector('meta[name="theme-color"]').content = mode === "light" ? "#fcfbf7" : "#0d1b20";
  };
  applyTheme();
  for (const b of themeButtons) b.addEventListener("click", () => {
    preference = b.dataset.themeChoice;
    applyTheme();
    try { localStorage.setItem("sv-theme", preference); } catch (_) {}
  });
  if (systemDark.addEventListener) systemDark.addEventListener("change", applyTheme);
  else if (systemDark.addListener) systemDark.addListener(applyTheme);
  window.addEventListener("storage", event => {
    if (event.key === "sv-theme" || event.key === null) {
      preference = validTheme(event.newValue);
      applyTheme();
    }
  });

  const language = document.querySelector(".lang-picker");
  const langLinks = Array.from(language.querySelectorAll("a"));
  const langPages = langLinks.map(a => a.getAttribute("href"));
  const syncLangLinks = () => {
    const section = document.getElementById(location.hash.slice(1));
    const fragment = section?.matches(".doc-block, [data-lang-section]") ? "#" + section.id : "";
    langLinks.forEach((a,i) => a.setAttribute("href", langPages[i] + fragment));
  };
  syncLangLinks();
  window.addEventListener("hashchange", syncLangLinks);
  document.addEventListener("click", e => { if (!language.contains(e.target)) language.open = false; });
  language.addEventListener("focusout", e => { if (!language.contains(e.relatedTarget)) language.open = false; });
  language.addEventListener("keydown", e => {
    if (e.key === "Escape" && language.open) {
      e.preventDefault(); language.open = false; language.querySelector("summary").focus();
    }
  });

  const palette = document.getElementById("palette");
  const input = document.getElementById("query");
  const results = document.getElementById("results");
  const count = document.getElementById("search-count");
  const trigger = document.querySelector("[data-search]");
  const entries = JSON.parse(document.getElementById("search-index").textContent);
  const normalize = s => s.toLowerCase().normalize("NFKC").replace(/[\u064b-\u065f\u0670]/g, "")
    .replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/[\u200c\u200d\s]+/g, " ").trim();
  function showResults() {
    const tokens = normalize(input.value).split(" ").filter(Boolean);
    const list = entries.filter(([title, desc]) => tokens.every(word => normalize(`${title} ${desc}`).includes(word)));
    results.replaceChildren(...list.map(([title, desc, href]) => {
      const a = document.createElement("a");
      const name = document.createElement("strong");
      const detail = document.createElement("small");
      a.className = "result"; a.href = href;
      name.textContent = title; detail.textContent = desc;
      a.append(name, detail);
      a.addEventListener("click", () => palette.close());
      return a;
    }));
    count.textContent = list.length ? ui.count.replace("{n}", list.length.toLocaleString(doc.lang)) : ui.noMatches;
  }
  let opener;
  function openSearch() {
    if (palette.open) return;
    opener = document.activeElement;
    input.value = ""; showResults(); palette.showModal(); input.focus();
  }
  if (typeof palette.showModal === "function") {
    trigger.addEventListener("click", openSearch);
    document.addEventListener("keydown", event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault(); openSearch();
      }
    });
  } else {
    trigger.hidden = true;
  }
  palette.querySelector("[data-dismiss]").addEventListener("click", () => palette.close());
  palette.addEventListener("close", () => {
    if (opener && opener !== document.body && opener.isConnected) opener.focus();
  });
  palette.addEventListener("click", event => {
    if (event.target !== palette) return;
    const box = palette.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) palette.close();
  });
  input.addEventListener("input", showResults);
  palette.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      palette.close();
      return;
    }
    const links = Array.from(results.querySelectorAll("a"));
    if (!links.length) return;
    const i = links.indexOf(document.activeElement);
    if (event.key === "Enter" && document.activeElement === input) {
      event.preventDefault(); links[0].click();
    } else if (event.key === "ArrowDown" && (i >= 0 || document.activeElement === input)) {
      event.preventDefault(); links[(i + 1) % links.length].focus();
    } else if (event.key === "ArrowUp" && i >= 0) {
      event.preventDefault(); (i === 0 ? input : links[i - 1]).focus();
    }
  });

  let toastTimer;
  const toast = document.getElementById("toast");
  document.addEventListener("click", async event => {
    const btn = event.target.closest("[data-copy]");
    if (!btn) return;
    const code = btn.parentElement.querySelector("code");
    let ok = false;
    try {
      await navigator.clipboard.writeText(code.textContent);
      ok = true;
    } catch (_) {
      const range = document.createRange();
      range.selectNodeContents(code);
      const sel = window.getSelection();
      sel.removeAllRanges(); sel.addRange(range);
      try { ok = document.execCommand("copy"); } catch (_) {}
      if (ok) sel.removeAllRanges();
    }
    toast.textContent = btn.dataset.copy === "wallet"
      ? (ok ? ui.walletCopied : ui.walletSelected) : (ok ? ui.copied : ui.selected);
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.textContent = ""; }, 2400);
  });
  const updateContents = () => {
    for (const link of document.querySelectorAll(".contents nav a")) {
      if (link.hash === location.hash) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  };
  updateContents();
  window.addEventListener("hashchange", updateContents);
})();
