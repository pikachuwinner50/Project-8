const STORAGE_KEY = "PokedexProgress";
const CUSTOM_REGIONS_KEY = "CustomPokedex";

const regions = [
  { id: "kanto", name: "Kanto", game: "RED · BLUE · YELLOW", symbol: "K", items: ["Boulder", "Cascade", "Thunder", "Rainbow", "Soul", "Marsh", "Volcano", "Earth"] },
  { id: "johto", name: "Johto", game: "GOLD · SILVER · CRYSTAL", symbol: "J", items: ["Zephyr", "Hive", "Plain", "Fog", "Storm", "Mineral", "Glacier", "Rising"] },
  { id: "hoenn", name: "Hoenn", game: "RUBY · SAPPHIRE · EMERALD", symbol: "H", items: ["Stone", "Knuckle", "Dynamo", "Heat", "Balance", "Feather", "Mind", "Rain"] },
  { id: "sinnoh", name: "Sinnoh", game: "DIAMOND · PEARL · PLATINUM", symbol: "S", items: ["Coal", "Forest", "Cobble", "Fen", "Relic", "Mine", "Icicle", "Beacon"] },
  { id: "unova", name: "Unova", game: "BLACK · WHITE", symbol: "U", items: ["Trio", "Basic", "Insect", "Bolt", "Quake", "Jet", "Freeze", "Legend"] },
  { id: "kalos", name: "Kalos", game: "X · Y", symbol: "Y", items: ["Bug", "Cliff", "Rumble", "Plant", "Voltage", "Fairy", "Psychic", "Iceberg"] },
  { id: "alola", name: "Alola", game: "SUN · MOON · ULTRA", symbol: "A", itemLabel: "trial stamps", items: ["Melemele", "Akala", "Ula'ula", "Poni", "Grand", "Island Challenge", "Champion"] },
  { id: "galar", name: "Galar", game: "SWORD · SHIELD", symbol: "G", items: ["Grass", "Water", "Fire", "Fighting / Ghost", "Fairy", "Rock / Ice", "Dark", "Dragon"] },
  { id: "paldea", name: "Paldea", game: "SCARLET · VIOLET", symbol: "P", items: ["Bug", "Grass", "Electric", "Water", "Normal", "Ghost", "Psychic", "Ice"] }
];

function loadCustomRegions() {
  try {
    const saved = JSON.parse(localStorage.getItem(CUSTOM_REGIONS_KEY) || "[]");

    if (!Array.isArray(saved)) return [];

    return saved
      .filter(region =>
        region &&
        typeof region.id === "string" &&
        typeof region.name === "string"
      )
      .map(region => ({
        id: region.id,
        name: region.name,
        game: "CUSTOM REGION",
        symbol: region.name.trim().charAt(0).toUpperCase() || "?",
        itemLabel: "badges",
        items: [],
        isCustom: true
      }));
  } catch (error) {
    console.error("Could not load custom regions.", error);
    return [];
  }
}

const customRegions = loadCustomRegions();

function getAllRegions() {
  return [...regions, ...customRegions];
}

function defaultItems(region) {
  return region.items.map((name, index) => ({
    id: `${region.id}-${index + 1}`,
    name: region.id === "alola" ? `${name} Trial` : `${name} Badge`,
    earned: false,
    custom: false
  }));
}

function loadProgress() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch (error) {
    console.warn("Saved Badge Quest data could not be read; starting with the default badge boards.", error);
    saved = {};
  }

  const progress = {};
for (const region of getAllRegions()) {
      const storedItems = saved && Array.isArray(saved[region.id]) ? saved[region.id] : null;
    progress[region.id] = storedItems
      ? storedItems
          .filter(item => item && typeof item.id === "string" && typeof item.name === "string")
          .map(item => ({ id: item.id, name: item.name, earned: item.earned === true, custom: item.custom === true }))
      : defaultItems(region);
  }
  return progress;
}

let progress = loadProgress();

function saveProgress(messageElement) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    if (messageElement) messageElement.textContent = "";
    return true;
  } catch (error) {
    console.error("Pokedex could not save progress to localStorage.", error);
    if (messageElement) messageElement.textContent = "SAVE FAILED — CHECK POKEDEX SETTINGS";
    return false;
  }
}

function renderHome() {
  const grid = document.querySelector("#region-grid");
  if (!grid) return;

  let earnedTotal = 0;
  let badgeTotal = 0;

  grid.innerHTML = getAllRegions().map((region, index) => {
    const items = progress[region.id];
    const earned = items.filter(item => item.earned).length;
    const itemLabel = region.itemLabel || "badges";
    const href = region.isCustom
      ? `custom.html?region=${encodeURIComponent(region.id)}`
      : `${region.id}.html`;

    earnedTotal += earned;
    badgeTotal += items.length;

    return `
      <a class="region-card" href="${href}" aria-label="Open ${escapeHTML(region.name)} badge board">
        <div>
          <div class="region-card-top">
            <span class="region-kicker">REGION ${String(index + 1).padStart(2, "0")}</span>
            <span class="region-symbol" aria-hidden="true">${escapeHTML(region.symbol)}</span>
          </div>
          <h3>${escapeHTML(region.name)}</h3>
          <p class="region-subtitle">${escapeHTML(region.game)}</p>
        </div>
        <div class="region-card-bottom">
          <span class="region-count"><strong>${earned}</strong> / ${items.length} ${itemLabel}</span>
          <span class="region-arrow" aria-hidden="true">↗</span>
        </div>
      </a>`;
  }).join("");

  document.querySelector("#total-earned").textContent = earnedTotal;
  const totalBadges = document.querySelector("#total-badges");
  if (totalBadges) totalBadges.textContent = badgeTotal;
}

function renderBoard(region) {
  const grid = document.querySelector("#badge-grid");
  if (!grid) return;
  const items = progress[region.id];
  const earnedCount = items.filter(item => item.earned).length;
  const totalCount = items.length;

  document.querySelector("#board-count").textContent = `${earnedCount} / ${totalCount}`;
  document.querySelector("#earned-count").textContent = earnedCount;
  document.querySelector("#total-count").textContent = totalCount;
  document.querySelector("#progress-fill").style.width = `${totalCount ? earnedCount / totalCount * 100 : 0}%`;
  document.querySelector("#progress-fill").setAttribute("aria-valuenow", earnedCount);
  document.querySelector("#progress-fill").setAttribute("aria-valuemax", totalCount);

  if (items.length === 0) {
    grid.innerHTML = '<div class="empty-state">Your gym badge collection is empty. Fix it now.</div>';
    return;
  }

  grid.innerHTML = items.map((item, index) => `
    <article class="badge-card${item.earned ? " is-earned" : ""}">
      <div>
        <div class="badge-card-top">
          <span class="card-index">BADGE ${String(index + 1).padStart(2, "0")}</span>
          <span class="badge-status">${item.earned ? "EARNED" : "NOT YET"}</span>
        </div>
        <div class="badge-medallion" aria-hidden="true">${item.earned ? "✦" : "◇"}</div>
        <h3>${escapeHTML(item.name)}</h3>
        <p class="badge-caption">${item.custom ? "Personal Goal" : region.id === "alola" ? "Island Challenge" : region.name.toUpperCase() + " GYM CHALLENGE"}</p>
      </div>
      <div class="badge-card-footer">
        <button class="toggle-button" type="button" data-action="toggle" data-id="${escapeHTML(item.id)}" aria-pressed="${item.earned}">
          ${item.earned ? "✓ Earned · undo" : "Mark as earned"}
        </button>
        <button class="remove-button" type="button" data-action="remove" data-id="${escapeHTML(item.id)}" aria-label="Remove ${escapeHTML(item.name)}">Remove</button>
      </div>
    </article>`).join("");
}

function escapeHTML(value) {
  return value.replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function initRegionPage(region) {
  document.querySelector("#region-name").textContent = region.name;
  document.querySelector("#region-game").textContent = region.game;
  document.querySelector("#region-description").textContent = region.id === "alola"
    ? "Track your island challenge progress. Alola uses trial stamps and challenge milestones instead of the traditional gym badge system."
    : `Your ${region.name} gym badges for the region are tracked here.`;

  const grid = document.querySelector("#badge-grid");
  const form = document.querySelector("#add-form");
  const input = document.querySelector("#badge-name");
  const saveMessage = document.querySelector("#save-message");

  renderBoard(region);
  grid.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const item = progress[region.id].find(entry => entry.id === button.dataset.id);
    if (!item) return;

    if (button.dataset.action === "toggle") item.earned = !item.earned;
    if (button.dataset.action === "remove") {
      progress[region.id] = progress[region.id].filter(entry => entry.id !== item.id);
    }

    saveProgress(saveMessage);
    renderBoard(region);
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    const name = input.value.trim();
    if (!name) {
      input.focus();
      return;
    }
    progress[region.id].push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name,
      earned: false,
      custom: true
    });
    saveProgress(saveMessage);
    renderBoard(region);
    form.reset();
    input.focus();
  });
}

function initCustomRegionForm() {
  const form = document.querySelector("#custom-region-form");
  if (!form) return;

  const nameInput = document.querySelector("#custom-region-name");
  const errorMessage = document.querySelector("#custom-region-error");

  form.addEventListener("submit", event => {
    event.preventDefault();

    const name = nameInput.value.trim();
    if (!name) return;

    const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const region = {
      id,
      name,
      game: "CUSTOM REGION",
      symbol: name.charAt(0).toUpperCase(),
      itemLabel: "badges",
      items: [],
      isCustom: true
    };

    customRegions.push(region);

    try {
      localStorage.setItem(CUSTOM_REGIONS_KEY, JSON.stringify(customRegions));
    } catch (error) {
      customRegions.pop();
      console.error("Could not save custom region.", error);
      errorMessage.textContent = "Could not save this region. Check browser storage.";
      return;
    }

    progress[id] = [];
    window.location.href = `custom.html?region=${encodeURIComponent(id)}`;
  });
}

initCustomRegionForm();

const requestedRegion = new URLSearchParams(window.location.search).get("region");
const currentRegionId = requestedRegion || document.body.dataset.region;

if (currentRegionId) {
  const currentRegion = getAllRegions().find(region => region.id === currentRegionId);
  if (currentRegion) initRegionPage(currentRegion);
}

renderHome();
