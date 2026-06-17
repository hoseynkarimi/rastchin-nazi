(function () {
  const PERSIAN_REGEX = /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "IFRAME", "OBJECT", "SVG", "HEAD", "META", "LINK", "BUTTON", "INPUT", "TEXTAREA", "SELECT", "OPTION"]);

  let settings = { enabled: true, font: "Vazirmatn", fixDirection: true, applyFont: true };
  let fontInjected = false;

  function injectFont(fontFamily) {
    if (fontInjected) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fontFamily)}:wght@100..900&display=swap`;
    document.head.appendChild(link);
    fontInjected = true;
  }

  function isPurePersian(element) {
    const text = element.textContent || "";
    let persian = 0, other = 0;
    for (const ch of text) {
      if (ch.trim() === "") continue;
      if (PERSIAN_REGEX.test(ch)) persian++;
      else if (/[a-zA-Z0-9]/.test(ch)) other++;
    }
    if (persian === 0) return false;
    if (other === 0) return true;
    return persian > other * 3;
  }

  function hasPersianText(element) {
    return PERSIAN_REGEX.test(element.textContent || "");
  }

  function isSafeToFix(element) {
    const tag = element.tagName;
    if (element === document.body || element === document.documentElement) return false;
    if (SKIP_TAGS.has(tag)) return false;
    const cs = getComputedStyle(element);
    if (cs.display === "flex" || cs.display === "inline-flex" || cs.display === "grid" || cs.display === "inline-grid") return false;
    if (cs.position === "fixed" || cs.position === "absolute" || cs.position === "sticky") return false;
    if (cs.visibility === "hidden" || cs.display === "none") return false;
    return true;
  }

  function isTextOnlyElement(element) {
    const tag = element.tagName;
    const textOnly = new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "LI", "BLOCKQUOTE", "DD", "DT", "FIGCAPTION", "LABEL", "LEGEND", "PRE", "CAPTION", "TH", "TD", "A", "SPAN", "STRONG", "EM", "B", "I", "U", "SMALL", "SUB", "SUP"]);
    if (textOnly.has(tag)) return true;
    if (tag === "DIV" || tag === "SECTION" || tag === "ARTICLE" || tag === "ASIDE" || tag === "MAIN" || tag === "HEADER" || tag === "FOOTER" || tag === "NAV") {
      if (element.children.length === 0) return true;
      return false;
    }
    return false;
  }

  function fixElement(element) {
    if (!element || element._fixed) return;
    element._fixed = true;

    if (!isSafeToFix(element)) return;
    if (!isTextOnlyElement(element)) return;
    if (isPurePersian(element)) {
      if (settings.applyFont) element.style.fontFamily = `'${settings.font}', sans-serif`;
      if (settings.fixDirection) {
        element.style.direction = "rtl";
        element.style.textAlign = "right";
      }
    } else if (hasPersianText(element)) {
      if (settings.applyFont) element.style.fontFamily = `'${settings.font}', sans-serif`;
    }
  }

  function processNode(root) {
    if (!root || !settings.enabled) return;
    if (settings.applyFont && !fontInjected) injectFont(settings.font);

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (SKIP_TAGS.has(node.parentElement?.tagName)) return NodeFilter.FILTER_REJECT;
        return PERSIAN_REGEX.test(node.textContent) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      },
    });

    const fixed = new Set();
    let textNode;
    while ((textNode = walker.nextNode())) {
      let el = textNode.parentElement;
      while (el && el !== document.body && el !== document.documentElement) {
        if (fixed.has(el)) break;
        if (isTextOnlyElement(el) && hasPersianText(el)) {
          fixElement(el);
          fixed.add(el);
          break;
        }
        el = el.parentElement;
      }
    }
  }

  function clearAll() {
    const all = document.querySelectorAll("[_fixed]");
    for (const el of all) {
      el.style.direction = "";
      el.style.fontFamily = "";
      el.style.textAlign = "";
      delete el._fixed;
    }
  }

  function applySettings(newSettings) {
    settings = newSettings;
    clearAll();
    processNode(document.body || document.documentElement);
  }

  chrome.storage.sync.get(
    { enabled: true, font: "Vazirmatn", fixDirection: true, applyFont: true },
    (result) => {
      settings = result;
      if (settings.enabled && settings.applyFont) injectFont(settings.font);
      processNode(document.body || document.documentElement);
    }
  );

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "settingsUpdated") applySettings(msg.settings);
  });

  const observer = new MutationObserver((mutations) => {
    if (!settings.enabled) return;
    const roots = new Set();
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) roots.add(node);
      }
      if (m.type === "characterData" && m.target.parentElement) roots.add(m.target.parentElement);
    }
    for (const root of roots) processNode(root);
  });

  observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
})();
