const DEFAULTS = {
  enabled: true,
  font: "Vazirmatn",
  fixDirection: true,
  applyFont: true,
};

const els = {
  enabled: document.getElementById("enabled"),
  font: document.getElementById("font"),
  fixDirection: document.getElementById("fixDirection"),
  applyFont: document.getElementById("applyFont"),
  badge: document.querySelector(".badge"),
};

async function loadSettings() {
  const result = await chrome.storage.sync.get(DEFAULTS);
  els.enabled.checked = result.enabled;
  els.font.value = result.font;
  els.fixDirection.checked = result.fixDirection;
  els.applyFont.checked = result.applyFont;
  updateBadge(result.enabled);
}

async function saveSettings() {
  const settings = {
    enabled: els.enabled.checked,
    font: els.font.value,
    fixDirection: els.fixDirection.checked,
    applyFont: els.applyFont.checked,
  };
  await chrome.storage.sync.set(settings);
  updateBadge(settings.enabled);

  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tabs[0]?.id) {
    chrome.tabs.sendMessage(tabs[0].id, { type: "settingsUpdated", settings });
  }
}

function updateBadge(enabled) {
  els.badge.textContent = enabled ? "فعال" : "غیرفعال";
  els.badge.style.color = enabled ? "#a6e3a1" : "#f38ba8";
}

els.enabled.addEventListener("change", saveSettings);
els.font.addEventListener("change", saveSettings);
els.fixDirection.addEventListener("change", saveSettings);
els.applyFont.addEventListener("change", saveSettings);

loadSettings();
