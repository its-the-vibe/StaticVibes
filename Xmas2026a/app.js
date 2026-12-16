import { mulberry32 } from './prng.js';
import { createTree, drawTree, palettes } from './algorithms.js';

const canvas = document.querySelector('#scene');
const context = canvas.getContext('2d');
const panel = document.querySelector('#controls');
const toggle = document.querySelector('#panel-toggle');
const fields = Object.fromEntries(['palette', 'density', 'wind', 'glow', 'snow', 'ornaments', 'flashingLights', 'greeting'].map(id => [id, document.getElementById(id)]));
const defaults = { seed: '2026', mode: 'spiral', palette: 'classic', density: 3, wind: 2, glow: 3, snow: true, ornaments: true, flashingLights: true, greeting: '' };
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let state;
let tree;
let started = performance.now();
let width = 0;
let height = 0;
let pixelRatio = 1;
let lastFrame = started;
const pointer = { wind: 0, targetWind: 0, x: 0, y: 0, rippleAt: -Infinity };
const snowRandom = mulberry32('evergreen-snow');
const snowflakes = Array.from({ length: 95 }, () => ({
  x: snowRandom(), y: snowRandom(), size: 0.5 + snowRandom() * 1.5,
  speed: 0.012 + snowRandom() * 0.025, phase: snowRandom() * 7,
}));

function readState() {
  const params = new URLSearchParams(location.hash.slice(1));
  const number = (name, min, max) => {
    const raw = params.get(name);
    if (raw === null || raw.trim() === '') return defaults[name];
    const value = Number(raw);
    return Number.isFinite(value) ? Math.max(min, Math.min(max, Math.round(value))) : defaults[name];
  };
  const seed = params.get('seed');
  const palette = params.get('palette');
  const snow = params.get('snow');
  const ornaments = params.get('ornaments');
  const flash = params.get('flash');
  return {
    seed: seed ? seed.slice(0, 100) : defaults.seed,
    mode: defaults.mode,
    palette: Object.hasOwn(palettes, palette) ? palette : defaults.palette,
    density: number('density', 1, 5),
    wind: number('wind', 0, 5),
    glow: number('glow', 0, 5),
    snow: snow === '0' ? false : snow === '1' ? true : defaults.snow,
    ornaments: ornaments === '0' ? false : ornaments === '1' ? true : defaults.ornaments,
    flashingLights: flash === '0' ? false : flash === '1' ? true : defaults.flashingLights,
    greeting: (params.get('greeting') || '').slice(0, 60),
  };
}

function syncHash() {
  const params = new URLSearchParams({
    seed: state.seed, mode: state.mode, palette: state.palette,
    density: state.density, wind: state.wind, glow: state.glow,
    snow: state.snow ? '1' : '0', ornaments: state.ornaments ? '1' : '0',
    flash: state.flashingLights ? '1' : '0',
  });
  if (state.greeting) params.set('greeting', state.greeting);
  history.replaceState(null, '', `${location.pathname}${location.search}#${params}`);
}

function syncControls() {
  for (const [name, field] of Object.entries(fields)) {
    if (field.type === 'checkbox') field.checked = state[name];
    else field.value = state[name];
  }
  for (const name of ['density', 'wind', 'glow']) {
    const field = fields[name];
    document.getElementById(`${name}-value`).textContent = String(state[name]).padStart(2, '0');
    field.style.setProperty('--fill', `${(state[name] - Number(field.min)) / (Number(field.max) - Number(field.min)) * 100}%`);
  }
  document.querySelector('#seed-display').textContent = `NO. ${state.seed}`;
  document.querySelectorAll('.palette-dots i').forEach((dot, index) => {
    dot.style.backgroundColor = index < 2 ? palettes[state.palette].foliage[index + 1] : palettes[state.palette].lights[index - 2];
  });
}

function regenerate() {
  tree = createTree(state.seed, state.mode, state.density);
  started = performance.now();
}

function setPanel(open) {
  panel.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
  document.querySelector('#toggle-label').textContent = open ? 'Close studio' : 'Customize';
}

function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
}

function layout(w, h) {
  const mobile = w <= 700;
  const treeHeight = mobile ? Math.min(h * 0.55, w * 1.25) : Math.min(h * 0.69, w * 0.49);
  return {
    x: w * (mobile ? 0.5 : 0.53),
    y: mobile ? h * 0.31 : (h - treeHeight) * 0.46,
    size: treeHeight,
  };
}

function render(ctx, w, h, scale, now, postcard = false) {
  const palette = palettes[state.palette];
  const position = layout(w, h);
  const elapsed = reducedMotion.matches ? 0 : now - started;
  const growth = reducedMotion.matches ? 1 : Math.min(1, elapsed / 2000);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, w, h);

  const halo = ctx.createRadialGradient(position.x, position.y + position.size * 0.55, 0, position.x, position.y + position.size * 0.55, position.size * 0.75);
  halo.addColorStop(0, palette.haze);
  halo.addColorStop(1, palette.background);
  ctx.fillStyle = halo;
  ctx.globalAlpha = 0.65;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;

  if (state.snow) {
    const seconds = reducedMotion.matches ? 0 : now / 1000;
    ctx.fillStyle = palette.lights[0];
    for (const flake of snowflakes) {
      const x = ((flake.x + Math.sin(seconds * 0.2 + flake.phase) * 0.012) + 1) % 1 * w;
      const y = ((flake.y + seconds * flake.speed) % 1) * h;
      ctx.globalAlpha = 0.15 + flake.size * 0.1;
      ctx.beginPath();
      ctx.arc(x, y, flake.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  ctx.save();
  ctx.translate(position.x, position.y);
  ctx.scale(position.size, position.size);
  const ground = ctx.createRadialGradient(0, 1.015, 0, 0, 1.015, 0.38);
  ground.addColorStop(0, palette.ground);
  ground.addColorStop(1, palette.background);
  ctx.save();
  ctx.translate(0, 1.015);
  ctx.scale(1, 0.12);
  ctx.translate(0, -1.015);
  ctx.fillStyle = ground;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.arc(0, 1.015, 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawTree(ctx, tree, state, elapsed, growth, {
    wind: reducedMotion.matches ? 0 : pointer.wind,
    x: pointer.x, y: pointer.y,
    ripple: reducedMotion.matches ? 0 : Math.max(0, 1 - (now - pointer.rippleAt) / 1400),
  });
  ctx.restore();

  if (postcard) {
    const padding = Math.max(20, w * 0.035);
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = palette.lights[0];
    ctx.font = `${Math.max(14, Math.min(24, w * 0.025))}px Georgia, serif`;
    if (state.greeting) ctx.fillText(state.greeting, padding, h - padding - 21, w - padding * 2);
    ctx.globalAlpha = 0.7;
    ctx.font = `${Math.max(10, Math.min(13, w * 0.014))}px sans-serif`;
    ctx.fillText(`Merry Xmas · ${state.seed}`, padding, h - padding, w - padding * 2);
    ctx.globalAlpha = 1;
  }
}

function frame(now) {
  pointer.wind += (pointer.targetWind - pointer.wind) * 0.04;
  render(context, width, height, pixelRatio, now);
  lastFrame = now;
  requestAnimationFrame(frame);
}

function grow() {
  const random = new Uint32Array(1);
  if (window.crypto?.getRandomValues) window.crypto.getRandomValues(random);
  else random[0] = Math.floor(Math.random() * 4294967296);
  state.seed = random[0].toString(36);
  regenerate();
  syncControls();
  syncHash();
}

function savePostcard() {
  const output = document.createElement('canvas');
  const scale = Math.min(2, 4096 / Math.max(width, height));
  output.width = Math.round(width * scale);
  output.height = Math.round(height * scale);
  render(output.getContext('2d'), width, height, scale, lastFrame, true);
  const link = document.createElement('a');
  link.download = `xmas-2026-${state.seed.replace(/[^a-z0-9_-]/gi, '-').slice(0, 50)}.png`;
  link.href = output.toDataURL('image/png');
  link.click();
}

for (const [name, field] of Object.entries(fields)) {
  field.addEventListener(name === 'greeting' || field.type === 'range' ? 'input' : 'change', () => {
    state[name] = field.type === 'checkbox' ? field.checked : field.type === 'range' ? Number(field.value) : field.value;
    if (name === 'density') regenerate();
    syncControls();
    syncHash();
  });
}
document.querySelector('#grow').addEventListener('click', grow);
document.querySelector('#save').addEventListener('click', savePostcard);
toggle.addEventListener('click', () => setPanel(panel.hidden));
window.addEventListener('resize', resize);
window.addEventListener('hashchange', () => {
  state = readState();
  regenerate();
  syncControls();
  syncHash();
});
window.addEventListener('pointermove', event => {
  pointer.targetWind = Math.max(-1, Math.min(1, (event.clientX / width - 0.5) * 2));
});
window.addEventListener('pointerdown', event => {
  if (event.target.closest('button, input, select, a, .control-panel')) return;
  const position = layout(width, height);
  pointer.x = (event.clientX - position.x) / position.size;
  pointer.y = (event.clientY - position.y) / position.size;
  pointer.rippleAt = performance.now();
});
window.addEventListener('keydown', event => {
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest('input, select, textarea, [contenteditable="true"]') || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.code === 'Space') {
    if (target?.closest('button, a')) return;
    event.preventDefault();
    grow();
  } else if (event.key.toLowerCase() === 'h') {
    setPanel(panel.hidden);
  }
});

state = readState();
regenerate();
syncControls();
syncHash();
setPanel(!window.matchMedia('(max-width: 700px)').matches);
resize();
requestAnimationFrame(frame);
