(() => {
  "use strict";
  const doc = document.documentElement;
  const fa = doc.lang === "fa";
  const t = (persian, english) => fa ? persian : english;
  const theme = document.querySelector("[data-theme-toggle]");
  const setTheme = light => {
    doc.dataset.theme = light ? "light" : "dark";
    const label = light ? t("رفتن به تم تیره", "Use dark theme") : t("رفتن به تم روشن", "Use light theme");
    theme.setAttribute("aria-label", label);
    theme.title = label;
    document.querySelector('meta[name="theme-color"]').content = light ? "#edf3f3" : "#0a111b";
  };
  setTheme(doc.dataset.theme === "light");
  theme.addEventListener("click", () => {
    setTheme(doc.dataset.theme !== "light");
    try { localStorage.setItem("sv-theme", doc.dataset.theme); } catch (_) {}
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
    count.textContent = list.length
      ? t(`${list.length.toLocaleString("fa-IR")} نتیجه`, `${list.length} ${list.length === 1 ? "result" : "results"}`)
      : t("نتیجه‌ای پیدا نشد. عبارت کوتاه‌تری امتحان کن.", "No matches. Try a shorter search.");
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
    toast.textContent = ok ? t("هش کپی شد.", "Hash copied.") : t("هش انتخاب شد؛ آن را کپی کن.", "Hash selected. Copy the selected text.");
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
