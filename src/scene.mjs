import { GROUND, WORLD_HEIGHT } from './runner.mjs';
import { gradient, makeScenery, repeatTile } from './scenery.mjs';
import fruitUrl from '../assets/pomegranate.svg?url';

export const CHAPTERS = ['کوچهٔ انار', 'بازار چراغ‌ها', 'بام‌های سحر'];
export const chapterAt = (distance) => Math.floor(distance / 3700) % CHAPTERS.length;

const foxShapes = [
  ['#743b32', 'M43 40C27 42 21 20 2 24c9 3 5 7 6 9 7 12 20 16 36 11z'],
  ['#e17b47', 'M44 40C28 46 22 23 3 24c9 3 5 8 8 11 8 9 20 11 34 8z'],
  ['#ffdcac', 'M3 25c13-3 18 5 21 10-5-2-7 1-5 5l-5-2 2 5c-7-3-10-7-12-11 2-2 1-5-1-7z'],
  ['#b44b2d', 'M31 33c8-8 23-7 34-3l10 8c-5 14-17 17-31 13-10-3-16-9-13-18z'],
  ['#ed8a4b', 'M33 34c9-7 21-6 29-3l-7 6c-8-3-15-2-22-3z'],
  ['#ffe0b0', 'M36 42c8 3 15 2 23-3l11-2c-4 14-18 18-30 12z'],
  ['#a9442d', 'M55 23 49 3q11 4 17 17L77 4q7 8 4 20c6 5 9 9 10 13l-8 9-18-1q-12-5-10-22z'],
  ['#ed763c', 'M57 25q9-12 21-4c6 4 9 9 11 13l-5 7q-14 3-23-4-7-5-4-12z'],
  ['#51322d', 'M54 9q7 4 10 13l-7 1zM74 10q4 5 2 12l-7-3z'],
  ['#fff0d3', 'M56 31c6 4 11 4 17 1 5-2 9-1 14 2l3 2q-5 9-18 10l-11-4q-6-3-5-11z'],
  ['#30262b', 'M84 34q5-3 8 1 0 4-5 5z'],
  ['#fff6dc', 'M73 27c0-4 5-5 6-1l-1 5q-5 1-5-4z'],
  ['#a84b35', 'M76 30c0-2 2-2 2 0s-2 2-2 0z'],
  ['#185b59', 'M56 39q6 8 16 9l-3 8q-13-1-20-10l-19 4 3-8z'],
  ['#46a29b', 'M56 40q7 7 16 9l-1 3q-12-3-18-10zM35 43l15-3 1 3-18 4z'],
  ['#c5eee0', 'M57 43q6 5 11 6M37 44l10-2M70 46l-5 5'],
  ['#fff2dd', 'M83 31l4-1m-15-6h3'],
].map(([color, path]) => [color, new Path2D(path)]);

function paintFox(ctx, x, y, time, airborne, ended) {
  const stride = airborne ? 3 : ended ? 0 : Math.sin(time * 22) * 10;
  const bob = airborne || ended ? 0 : Math.cos(time * 44) * 1.4;
  ctx.save();
  ctx.translate(x - 51, y - 59 + bob);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const leg = (hip, shift, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(hip, 41);
    ctx.lineTo(hip + shift * 0.55 - 3, 51);
    ctx.lineTo(hip + shift, 56);
    ctx.stroke();
  };

  leg(42, -stride, '#753e31');
  leg(62, stride, '#753e31');
  for (const [color, path] of foxShapes) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }
  leg(37, stride, '#a75330');
  leg(62, -stride, '#a75330');
  ctx.restore();
}

function paintPot(ctx, x, y, width, height, theme) {
  ctx.save();
  ctx.translate(x - width / 2, y - height);
  ctx.scale(width / 40, height / 45);
  ctx.fillStyle = gradient(ctx, '#e1a273', '#9c4a34', 45);
  ctx.beginPath();
  ctx.moveTo(10, 5);
  ctx.bezierCurveTo(6, 11, 1, 15, 1, 27);
  ctx.bezierCurveTo(2, 41, 10, 45, 14, 45);
  ctx.lineTo(26, 45);
  ctx.bezierCurveTo(35, 44, 39, 38, 39, 27);
  ctx.bezierCurveTo(38, 15, 33, 11, 30, 5);
  ctx.fill();
  ctx.fillStyle = theme;
  ctx.fillRect(4, 21, 32, 8);
  ctx.fillStyle = '#ffcd95';
  ctx.fillRect(4, 20, 32, 1);
  ctx.fillRect(12, 3, 16, 3);
  ctx.fillStyle = '#69382b';
  ctx.beginPath();
  ctx.ellipse(20, 3, 12, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paintObstacle(ctx, x, ground, obstacle) {
  const { width, height, style } = obstacle;
  ctx.fillStyle = '#2117196e';
  ctx.beginPath();
  ctx.ellipse(x, ground + 4, width * 0.64, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (style === 'jars') {
    paintPot(ctx, x + 9, ground, width * 0.63, height, '#40928b');
    paintPot(ctx, x - 12, ground, width * 0.50, height * 0.65, '#b85248');
  } else if (style === 'basket') {
    ctx.fillStyle = '#5c6e4a';
    ctx.beginPath();
    ctx.ellipse(x, ground - height + 6, 19, 10, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f18b7e';
    ctx.beginPath();
    ctx.ellipse(x, ground - height + 5, 16, 7, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#cc914f';
    ctx.beginPath();
    ctx.moveTo(x - width / 2, ground - height + 6);
    ctx.lineTo(x + width / 2, ground - height + 6);
    ctx.lineTo(x + width * 0.36, ground);
    ctx.lineTo(x - width * 0.36, ground);
    ctx.fill();
    ctx.fillStyle = '#9b6039';
    for (let row = 10; row < height; row += 5) ctx.fillRect(x - width * 0.37, ground - height + row, width * 0.74, 1);
    ctx.fillRect(x - width / 2, ground - height + 5, width, 3);
  } else {
    paintPot(ctx, x, ground, width, height, '#40928b');
  }
}

export function createScene(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return null;

  const fruitImage = new Image();
  fruitImage.src = fruitUrl;
  const scenes = new Map();
  const sparks = [];
  let scale = 1;
  let width = 0;
  let height = 0;
  let ground = GROUND;
  let reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize() {
    const { width: cssWidth, height: cssHeight } = canvas.getBoundingClientRect();
    if (!cssWidth || !cssHeight) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssWidth * ratio);
    canvas.height = Math.round(cssHeight * ratio);
    const unit = Math.min(cssHeight / WORLD_HEIGHT, cssWidth / 570);
    width = cssWidth / unit;
    height = cssHeight / unit;
    ground = GROUND + (height - WORLD_HEIGHT) * 0.72;
    scale = unit * ratio;
  }

  function draw(runner) {
    if (!width || !height) return;
    const { distance, elapsed, ended, height: elevation } = runner;
    const evening = chapterAt(distance);
    if (!scenes.has(evening)) scenes.set(evening, makeScenery(evening));
    const { palette, skyline, courtyards, paving } = scenes.get(evening);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    ctx.fillStyle = gradient(ctx, palette.sky, palette.horizon, ground);
    ctx.fillRect(0, 0, width + 1, height + 1);
    const moonX = width * 0.72;
    const moonY = ground * 0.26;
    const moonlight = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 93);
    moonlight.addColorStop(0, '#ffdc9246');
    moonlight.addColorStop(1, '#ffdc9200');
    ctx.fillStyle = moonlight;
    ctx.fillRect(moonX - 93, moonY - 93, 186, 186);

    ctx.fillStyle = '#ffeac0';
    ctx.beginPath();
    ctx.moveTo(moonX + 15, moonY + 9);
    ctx.bezierCurveTo(moonX - 16, moonY + 14, moonX - 20, moonY - 20, moonX + 4, moonY - 24);
    ctx.bezierCurveTo(moonX - 23, moonY - 31, moonX - 38, moonY + 4, moonX - 12, moonY + 18);
    ctx.bezierCurveTo(moonX, moonY + 24, moonX + 11, moonY + 17, moonX + 15, moonY + 9);
    ctx.fill();

    for (let i = 1; i < 80; i++) {
      const x = ((i * 193) % 997) / 997 * width;
      const y = 14 + ((i * 73) % 131) / 131 * ground * 0.63;
      const radius = i % 11 === 0 ? 1.5 : 0.7;
      ctx.fillStyle = i % 5 === 0 ? '#ffeac0a0' : '#faeaca75';
      ctx.fillRect(x, y, radius, radius);
    }

    const backdropScale = Math.min(1.7, Math.max(1, ground / 420));
    ctx.save();
    ctx.translate(0, ground);
    ctx.scale(backdropScale, backdropScale);
    repeatTile(ctx, skyline, width / backdropScale, reduced ? 0 : distance * 0.20, -307);
    ctx.fillStyle = palette.hill;
    ctx.fillRect(0, -82, width / backdropScale + 1, 82);
    repeatTile(ctx, courtyards, width / backdropScale, reduced ? 0 : distance * 0.47, -234);
    ctx.restore();
    ctx.fillStyle = gradient(ctx, '#48262a', '#281d25', Math.max(1, height - ground - 100), ground + 100);
    ctx.fillRect(0, ground, width + 1, height - ground + 1);
    repeatTile(ctx, paving, width, distance, ground);

    const playerX = Math.min(150, width * 0.19);
    const at = (x) => playerX + x - distance;

    for (const obstacle of runner.obstacles) {
      const x = at(obstacle.x);
      if (x > -60 && x < width + 60) paintObstacle(ctx, x, ground, obstacle);
    }
    for (const fruit of runner.fruit) {
      const x = at(fruit.x);
      if (x < -20 || x > width + 20) continue;

      const y = ground - fruit.y;
      ctx.fillStyle = '#ffad754b';
      ctx.beginPath();
      ctx.arc(x, y, 17, 0, Math.PI * 2);
      ctx.fill();
      if (fruitImage.naturalWidth) {
        ctx.drawImage(fruitImage, x - 16, y - 16, 32, 32);
      } else {
        ctx.fillStyle = '#fb7458';
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#1f171995';
    ctx.beginPath();
    ctx.ellipse(playerX, ground + 5, 25 - elevation * 0.10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    paintFox(ctx, playerX, ground - elevation, elapsed, elevation > 0, ended);

    while (sparks.length && elapsed - sparks[0].time >= 0.42) sparks.shift();
    for (const spark of sparks) {
      const progress = (elapsed - spark.time) / 0.42;
      ctx.globalAlpha = 1 - progress;
      ctx.fillStyle = '#ffcf93';
      for (let i = 0; i < 7; i++) {
        const angle = i * Math.PI * 2 / 7;
        const x = at(spark.x) + Math.cos(angle) * (8 + 22 * progress);
        const y = ground - spark.y + Math.sin(angle) * (8 + 22 * progress);
        ctx.fillRect(x, y, 3, 3);
      }
    }
    ctx.globalAlpha = 1;
  }

  return {
    resize,
    draw,
    clear: () => { sparks.length = 0; },
    setReducedMotion(value) {
      reduced = value;
      if (value) sparks.length = 0;
    },
    burst(fruit, time) {
      if (!reduced) sparks.push({ ...fruit, time });
    },
    destroy: () => scenes.clear(),
  };
}
