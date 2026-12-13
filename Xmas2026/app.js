"use strict";

const elements = {
  title: document.querySelector("#tree-title"),
  subtitle: document.querySelector("#tree-subtitle"),
  count: document.querySelector("#memory-count"),
  ornaments: document.querySelector("#ornaments"),
  tree: document.querySelector("#tree-wrap"),
  snow: document.querySelector(".snow"),
  snowToggle: document.querySelector("#snow-toggle"),
  lightsToggle: document.querySelector("#lights-toggle"),
  tour: document.querySelector("#tour-button"),
  status: document.querySelector("#status"),
  dialog: document.querySelector("#memory-dialog"),
  close: document.querySelector("#close-modal"),
  image: document.querySelector("#modal-image"),
  modalTitle: document.querySelector("#modal-title"),
  date: document.querySelector("#modal-date"),
  caption: document.querySelector("#modal-caption"),
  counter: document.querySelector("#modal-counter"),
  previous: document.querySelector("#previous-memory"),
  next: document.querySelector("#next-memory")
};

const fallbackImage = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400"><rect width="600" height="400" fill="#28483f"/><path d="M0 320 170 150l100 105 85-85 245 230H0" fill="#719786"/><circle cx="450" cy="95" r="42" fill="#e2c989"/><text x="300" y="365" text-anchor="middle" fill="#fff5df" font-family="serif" font-size="24">A treasured moment</text></svg>');
const styles = new Set(["gold-globe", "silver-globe", "frosted-globe", "top-star"]);
const dateFormatter = new Intl.DateTimeFormat(undefined, { year: "numeric", month: "long", day: "numeric" });
let memories = [];
let unlocked = [];
let currentIndex = -1;
let returnFocus = null;

function parseDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

function formatDate(memory) {
  return dateFormatter.format(memory.parsedDate);
}

function imageWithFallback(image, url, alt) {
  image.alt = alt;
  image.onerror = () => {
    image.onerror = null;
    image.src = fallbackImage;
  };
  image.src = typeof url === "string" && url.trim() ? url : fallbackImage;
}

function setStatus(message) {
  elements.status.textContent = message;
}

function makeSnow() {
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < 38; i += 1) {
    const flake = document.createElement("span");
    flake.className = "snowflake";
    flake.style.left = `${Math.random() * 100}%`;
    flake.style.setProperty("--size", `${1 + Math.random() * 3}px`);
    flake.style.setProperty("--opacity", `${0.2 + Math.random() * 0.5}`);
    flake.style.setProperty("--duration", `${12 + Math.random() * 16}s`);
    flake.style.setProperty("--delay", `${-Math.random() * 28}s`);
    fragment.append(flake);
  }
  elements.snow.append(fragment);
}

// Place pairs of memories on progressively higher, narrower branches.
function autoPosition(index, total) {
  const rows = Math.ceil(total / 2);
  const row = Math.floor(index / 2);
  const y = rows === 1 ? 65 : 78 - row * 48 / (rows - 1);
  const spread = 8 + (y - 30) * 0.34;
  const x = index === total - 1 && total % 2 ? 50 : 50 + (index % 2 ? spread : -spread);
  return { x, y };
}

function positionFor(memory, index, total) {
  const position = memory.position;
  if (position && Number.isFinite(position.x) && Number.isFinite(position.y)) {
    return { x: Math.max(0, Math.min(100, position.x)), y: Math.max(0, Math.min(100, position.y)) };
  }
  return memory.style === "top-star" ? { x: 50, y: 13 } : autoPosition(index, total);
}

function renderTree() {
  const globes = memories.filter(memory => memory.style !== "top-star");
  let globeIndex = 0;
  for (const memory of memories) {
    const position = positionFor(memory, globeIndex, globes.length);
    if (memory.style !== "top-star") globeIndex += 1;
    const button = document.createElement("button");
    button.type = "button";
    button.className = `ornament ${memory.style}${memory.locked ? " locked" : ""}`;
    button.style.setProperty("--x", `${position.x}%`);
    button.style.setProperty("--y", `${position.y}%`);
    button.dataset.id = memory.id;
    if (memory.locked) {
      button.setAttribute("aria-label", `${memory.title}, locked until ${formatDate(memory)}`);
      button.setAttribute("aria-disabled", "true");
      const icon = document.createElement("span");
      icon.className = "lock-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = "🔒";
      const date = document.createElement("span");
      date.textContent = `${memory.date.slice(5).replace("-", "/")}/${memory.date.slice(2, 4)}`;
      button.append(icon, date);
      button.addEventListener("click", () => setStatus(`This memory unlocks on ${formatDate(memory)}.`));
    } else {
      button.setAttribute("aria-label", `Open ${memory.title}, ${formatDate(memory)}`);
      const image = document.createElement("img");
      imageWithFallback(image, memory.imageUrl, "");
      button.append(image);
      button.addEventListener("click", () => openMemory(memory.id, true));
    }
    elements.ornaments.append(button);
  }
}

function showMemory(index) {
  currentIndex = index;
  const memory = unlocked[index];
  imageWithFallback(elements.image, memory.imageUrl, memory.title);
  elements.modalTitle.textContent = memory.title;
  elements.date.textContent = formatDate(memory);
  elements.caption.textContent = memory.caption || "";
  elements.counter.textContent = `${String(index + 1).padStart(2, "0")} / ${String(unlocked.length).padStart(2, "0")}`;
  elements.previous.disabled = index === 0;
  elements.next.disabled = index === unlocked.length - 1;
  const ornament = [...elements.ornaments.children].find(button => button.dataset.id === memory.id);
  if (ornament) {
    elements.tree.style.setProperty("--focus-x", ornament.style.getPropertyValue("--x"));
    elements.tree.style.setProperty("--focus-y", ornament.style.getPropertyValue("--y"));
  }
}

function openMemory(id, updateHash) {
  const index = unlocked.findIndex(memory => memory.id === id);
  if (index < 0) {
    const lockedMemory = memories.find(memory => memory.id === id && memory.locked);
    if (lockedMemory) setStatus(`This memory unlocks on ${formatDate(lockedMemory)}.`);
    return false;
  }
  setStatus("");
  if (!elements.dialog.open) {
    returnFocus = document.activeElement;
    elements.dialog.showModal();
    document.body.classList.add("viewing");
  }
  showMemory(index);
  if (updateHash && location.hash !== `#${encodeURIComponent(id)}`) {
    history.pushState(null, "", `#${encodeURIComponent(id)}`);
  }
  return true;
}

function closeMemory(clearHash = true) {
  if (elements.dialog.open) elements.dialog.close();
  document.body.classList.remove("viewing");
  currentIndex = -1;
  if (clearHash && location.hash) history.replaceState(null, "", location.pathname + location.search);
  if (returnFocus && returnFocus.isConnected) returnFocus.focus();
  returnFocus = null;
}

function followHash() {
  if (!location.hash) {
    if (elements.dialog.open) closeMemory(false);
    return;
  }
  let id;
  try {
    id = decodeURIComponent(location.hash.slice(1));
  } catch {
    id = "";
  }
  if (!openMemory(id, false) && elements.dialog.open) closeMemory(false);
}

function navigate(offset) {
  const nextIndex = currentIndex + offset;
  if (nextIndex >= 0 && nextIndex < unlocked.length) openMemory(unlocked[nextIndex].id, true);
}

elements.close.addEventListener("click", () => closeMemory());
elements.dialog.addEventListener("cancel", event => {
  event.preventDefault();
  closeMemory();
});
elements.dialog.addEventListener("click", event => {
  if (event.target === elements.dialog) closeMemory();
});
elements.dialog.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    navigate(event.key === "ArrowLeft" ? -1 : 1);
  }
});
elements.previous.addEventListener("click", () => navigate(-1));
elements.next.addEventListener("click", () => navigate(1));
elements.tour.addEventListener("click", () => {
  if (unlocked.length) openMemory(unlocked[0].id, true);
});
elements.snowToggle.addEventListener("click", () => {
  elements.snow.hidden = !elements.snow.hidden;
  elements.snowToggle.setAttribute("aria-pressed", String(!elements.snow.hidden));
});
elements.lightsToggle.addEventListener("click", () => {
  const off = document.body.classList.toggle("lights-off");
  elements.lightsToggle.setAttribute("aria-pressed", String(!off));
});
window.addEventListener("hashchange", followHash);

async function loadTree() {
  try {
    const response = await fetch("./config.json");
    if (!response.ok) throw new Error("Could not load config.json");
    const config = await response.json();
    if (!config || !Array.isArray(config.ornaments)) throw new Error("Invalid configuration");
    const seen = new Set();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    memories = config.ornaments.flatMap(ornament => {
      if (!ornament || typeof ornament.id !== "string" || !ornament.id.trim() || seen.has(ornament.id)) return [];
      const parsedDate = parseDate(ornament.date);
      if (!parsedDate) return [];
      seen.add(ornament.id);
      return [{
        ...ornament,
        title: typeof ornament.title === "string" && ornament.title.trim() ? ornament.title : "A treasured moment",
        style: styles.has(ornament.style) ? ornament.style : "gold-globe",
        parsedDate,
        locked: config.unlockByDate === true && parsedDate > today
      }];
    }).sort((a, b) => a.parsedDate - b.parsedDate);
    unlocked = memories.filter(memory => !memory.locked);
    if (typeof config.treeTitle === "string" && config.treeTitle.trim()) {
      const [first, ...rest] = config.treeTitle.split(",");
      elements.title.textContent = first + (rest.length ? "," : "");
      if (rest.length) {
        const emphasis = document.createElement("em");
        emphasis.textContent = rest.join(",").trim();
        elements.title.append(document.createElement("br"), emphasis);
      }
      document.title = `${config.treeTitle} | The Memory Tree`;
    }
    if (typeof config.subtitle === "string") elements.subtitle.textContent = config.subtitle;
    elements.count.textContent = String(memories.length).padStart(2, "0");
    elements.snow.hidden = config.snowfall === false;
    elements.snowToggle.setAttribute("aria-pressed", String(!elements.snow.hidden));
    elements.tour.disabled = unlocked.length === 0;
    renderTree();
    if (!memories.length) setStatus("No valid memories yet. Add ornaments to config.json.");
    followHash();
  } catch (error) {
    elements.tour.disabled = true;
    setStatus("Unable to load memories. Please check config.json and serve this site over HTTP.");
    console.error(error);
  }
}

makeSnow();
loadTree();
