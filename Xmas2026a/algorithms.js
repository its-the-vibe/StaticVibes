import { mulberry32 } from './prng.js';

export const palettes = {
  classic: {
    background: '#071611', haze: '#1d4734', ground: '#314b39',
    foliage: ['#244f38', '#326f4a', '#52915b', '#92ad75'],
    lights: ['#f9d998', '#ffe8bd', '#cf675a', '#eeb65d'], metal: '#d8b576',
  },
  frozen: {
    background: '#081621', haze: '#21455b', ground: '#416377',
    foliage: ['#285775', '#3b7994', '#78b6bf', '#b6dadd'],
    lights: ['#e0fbff', '#a8ebf3', '#c4b8ef', '#ffffff'], metal: '#c4dbe3',
  },
  cyberpunk: {
    background: '#130e25', haze: '#3e2357', ground: '#54365e',
    foliage: ['#414080', '#634a9f', '#3c9b9e', '#e16ba9'],
    lights: ['#ff89d8', '#79fff0', '#c29aff', '#fff0ff'], metal: '#e8a5e0',
  },
  mono: {
    background: '#191917', haze: '#3b3a34', ground: '#565348',
    foliage: ['#55554d', '#77766a', '#a5a394', '#d2cdbc'],
    lights: ['#f6eedb', '#d9cfb9', '#fffaf0', '#c7bca6'], metal: '#d8cdb5',
  },
};

const pick = (items, random) => items[Math.floor(random() * items.length)];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// Geometry is generated once per seed, not once per animation frame.
export function createTree(seed, mode, density) {
  const random = mulberry32(seed);
  if (mode === 'spiral') {
    const count = Math.round(1500 + (density - 1) * 375);
    const particles = Array.from({ length: count }, (_, index) => {
      const y = 0.035 + random() * 0.94;
      return {
        y, angle: y * 42 + (random() - 0.5) * 1.15,
        radius: y * (0.33 + random() * 0.12),
        size: 0.4 + random() * 2.2, phase: random() * Math.PI * 2,
        color: clamp(Math.floor((1 - y) * 4 + random() - 0.5), 0, 3), index,
      };
    });
    particles.ornaments = Array.from({ length: 28 }, () => {
      const y = 0.12 + random() * 0.76;
      return {
        y, angle: y * 42 + (random() - 0.5) * 1.15,
        radius: y * (0.33 + random() * 0.12),
        size: 0.004 + random() * 0.005,
        phase: random() * Math.PI * 2, color: Math.floor(random() * 4),
      };
    });
    return particles;
  }
  if (mode === 'origami') {
    const rows = 8 + density;
    const grid = [];
    for (let row = 0; row <= rows; row++) {
      const y = 0.04 + row / rows * 0.92;
      const half = y * 0.42;
      const columns = Math.max(1, row);
      grid.push(Array.from({ length: columns + 1 }, (_, column) => ({
        x: -half + 2 * half * column / columns + (column > 0 && column < columns ? (random() - 0.5) * half / columns : 0),
        y: y + (row > 0 && row < rows && column > 0 && column < columns ? (random() - 0.5) * 0.035 : 0),
      })));
    }
    const facets = [];
    for (let row = 1; row <= rows; row++) {
      const upper = grid[row - 1];
      const lower = grid[row];
      for (let column = 0; column < lower.length - 1; column++) {
        const upperIndex = Math.min(column, upper.length - 1);
        facets.push({ points: [upper[upperIndex], lower[column], lower[column + 1]], color: Math.floor(random() * 4), phase: random() * 6 });
        if (upperIndex + 1 < upper.length) {
          facets.push({ points: [upper[upperIndex], upper[upperIndex + 1], lower[column + 1]], color: Math.floor(random() * 4), phase: random() * 6 });
        }
      }
    }
    return facets;
  }

  const branches = [];
  const needles = [];
  const ornaments = [];
  function branch(x, y, length, angle, depth, width) {
    const endX = x + Math.sin(angle) * length;
    const endY = y - Math.cos(angle) * length;
    branches.push({ x, y, endX, endY, width, depth, shade: Math.floor(random() * 4) });
    if (depth <= 0) {
      for (let i = 1; i <= 4; i++) {
        const fraction = i / 5;
        const needleX = x + (endX - x) * fraction;
        const needleY = y + (endY - y) * fraction;
        for (const side of [-1, 1]) {
          const needleAngle = angle + side * (0.8 + random() * 0.3);
          const needleLength = 0.012 + random() * 0.012;
          needles.push({
            x: needleX, y: needleY,
            endX: needleX + Math.sin(needleAngle) * needleLength,
            endY: needleY - Math.cos(needleAngle) * needleLength,
            shade: Math.floor(random() * 4),
          });
        }
      }
      if (random() < 0.33) ornaments.push({ x: endX, y: endY, color: Math.floor(random() * 4), phase: random() * 6, size: 0.002 + random() * 0.0025, visibility: random() });
      return;
    }
    const spread = 0.47 + random() * 0.22;
    branch(endX, endY, length * (0.59 + random() * 0.06), angle - spread, depth - 1, width * 0.62);
    branch(endX, endY, length * (0.59 + random() * 0.06), angle + spread, depth - 1, width * 0.62);
  }
  const depth = 2 + Math.floor(density / 2);
  for (let tier = 0; tier < 13; tier++) {
    const y = 0.94 - tier * 0.067;
    const length = 0.075 + y * 0.19;
    for (const direction of [-1, 1]) {
      branch(0, y, length, direction * (0.92 + random() * 0.15), depth, 0.0045 + y * 0.003);
    }
  }
  return { branches, needles, ornaments };
}

function star(ctx, x, y, size, color, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + i * Math.PI / 5;
    const radius = i % 2 ? size * 0.36 : size;
    ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawTree(ctx, tree, state, time, growth, interaction) {
  const palette = palettes[state.palette];
  const { mode, wind, glow } = state;
  const sway = Math.sin(time * 0.0007 * wind) * 0.008 * wind + interaction.wind * 0.018;
  const bend = y => sway * (1 - y) * (1 - y);
  const sparkle = (x, y) => {
    const distance = Math.hypot(x - interaction.x, y - interaction.y);
    return interaction.ripple * Math.max(0, 1 - distance / 0.22);
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (mode === 'fractal') {
    ctx.strokeStyle = palette.foliage[0];
    ctx.lineWidth = 0.015;
    ctx.beginPath();
    ctx.moveTo(0, 1.04);
    ctx.lineTo(bend(0.06), Math.max(0.06, 1 - growth));
    ctx.stroke();
    for (const branch of tree.branches) {
      const reveal = clamp((growth - (1 - branch.y)) / 0.14, 0, 1);
      if (!reveal) continue;
      const x = branch.x + bend(branch.y);
      const endX = branch.endX + bend(branch.endY);
      ctx.strokeStyle = palette.foliage[branch.shade];
      ctx.globalAlpha = branch.depth === 0 ? 0.8 : 0.95;
      ctx.lineWidth = branch.width;
      ctx.beginPath();
      ctx.moveTo(x, branch.y);
      ctx.lineTo(x + (endX - x) * reveal, branch.y + (branch.endY - branch.y) * reveal);
      ctx.stroke();
    }
    ctx.lineWidth = 0.0012;
    ctx.globalAlpha = 0.7;
    for (let shade = 0; shade < palette.foliage.length; shade++) {
      ctx.strokeStyle = palette.foliage[shade];
      ctx.beginPath();
      for (const needle of tree.needles) {
        if (needle.shade !== shade || growth < 1 - needle.y + 0.1) continue;
        ctx.moveTo(needle.x + bend(needle.y), needle.y);
        ctx.lineTo(needle.endX + bend(needle.endY), needle.endY);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const ornament of tree.ornaments) {
      if (growth < 1 - ornament.y + 0.12 || ornament.visibility > 0.3 + glow * 0.14) continue;
      const twinkle = 0.55 + 0.45 * Math.sin(time * 0.002 + ornament.phase) ** 2;
      ctx.fillStyle = palette.lights[ornament.color];
      ctx.globalAlpha = clamp(twinkle * (0.45 + glow * 0.17) + sparkle(ornament.x, ornament.y), 0, 1);
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = glow * 0.006;
      ctx.beginPath();
      ctx.arc(ornament.x + bend(ornament.y), ornament.y, ornament.size, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mode === 'spiral') {
    const rotation = time * 0.00018 * wind;
    const particles = tree.map(particle => {
      const angle = particle.angle + rotation + interaction.wind * (1 - particle.y) * 0.35;
      return { ...particle, x: Math.cos(angle) * particle.radius, z: Math.sin(angle) };
    }).sort((a, b) => a.z - b.z);
    for (const particle of particles) {
      const depth = (particle.z + 1) / 2;
      ctx.fillStyle = palette.lights[particle.color];
      const twinkle = state.flashingLights ? 0.35 + 0.65 * Math.sin(time * 0.002 + particle.phase) ** 2 : 1;
      ctx.globalAlpha = clamp((0.2 + depth * 0.65) * twinkle + sparkle(particle.x, particle.y), 0, 1);
      ctx.beginPath();
      ctx.arc(particle.x + bend(particle.y), particle.y, (particle.size * (0.55 + depth * 0.7) + glow * 0.08) / 900, 0, Math.PI * 2);
      ctx.fill();
    }
    if (state.ornaments) {
      for (const ornament of tree.ornaments) {
        const angle = ornament.angle + rotation + interaction.wind * (1 - ornament.y) * 0.35;
        const depth = (Math.sin(angle) + 1) / 2;
        const x = Math.cos(angle) * ornament.radius;
        const twinkle = state.flashingLights ? 0.35 + 0.65 * Math.sin(time * 0.002 + ornament.phase) ** 2 : 1;
        ctx.fillStyle = palette.lights[ornament.color];
        ctx.globalAlpha = clamp((0.65 + depth * 0.35) * twinkle + sparkle(x, ornament.y), 0, 1);
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = glow * 0.004;
        ctx.beginPath();
        ctx.arc(x + bend(ornament.y), ornament.y, ornament.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    for (const facet of tree) {
      ctx.beginPath();
      facet.points.forEach((point, index) => {
        const x = point.x + bend(point.y);
        if (index === 0) ctx.moveTo(x, point.y);
        else ctx.lineTo(x, point.y);
      });
      ctx.closePath();
      ctx.fillStyle = palette.foliage[facet.color];
      ctx.globalAlpha = 0.7 + 0.18 * Math.sin(time * 0.0008 * wind + facet.phase) ** 2;
      ctx.fill();
      ctx.strokeStyle = palette.metal;
      ctx.globalAlpha = 0.28 + sparkle(facet.points[0].x, facet.points[0].y) * 0.5;
      ctx.lineWidth = 0.0008;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  if (mode !== 'fractal' || growth > 0.96) {
    const twinkle = state.flashingLights ? 0.85 + 0.15 * Math.sin(time * 0.002) ** 2 : 1;
    star(ctx, bend(0.015), 0.005, 0.018 * twinkle, palette.lights[0], 0.012 * glow * twinkle);
  }
}
