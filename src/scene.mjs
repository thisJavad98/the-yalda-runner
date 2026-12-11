import { createFox } from './fox.mjs';
import { GROUND, WORLD_HEIGHT } from './runner.mjs';
import { gradient, makeScenery, repeatTile } from './scenery.mjs';
import fruitUrl from '../assets/pomegranate.svg?url';

export const CHAPTERS = ['کوچهٔ انارها', 'بازار فانوس‌ها', 'سپیده‌دم'];
export const chapterAt = (distance) => Math.floor(distance / 3700) % CHAPTERS.length;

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

export function createScene(canvas, onSpriteReady) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return null;

  const fox = createFox(onSpriteReady);
  const fruitImage = new Image();
  fruitImage.src = fruitUrl;
  const scenes = new Map();
  const sparks = [];
  let scale = 1;
  let foxSize = 1;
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
    foxSize = Math.min(1.16, Math.max(1, 0.72 / unit));
  }

  function draw(runner) {
    if (!width || !height) return;
    const { distance, elapsed, height: elevation } = runner;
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

      const bob = reduced ? 0 : Math.sin(elapsed * 5.2 + fruit.x * 0.045) * 3.5;
      const y = ground - fruit.y + bob;
      const pulse = reduced ? 1 : 1 + Math.sin(elapsed * 6.4 + fruit.x * 0.03) * 0.04;
      ctx.fillStyle = '#ffad754b';
      ctx.beginPath();
      ctx.arc(x, y, 18 * pulse, 0, Math.PI * 2);
      ctx.fill();
      if (fruitImage.naturalWidth) {
        const size = 32 * pulse;
        ctx.drawImage(fruitImage, x - size / 2, y - size / 2, size, size);
      } else {
        ctx.fillStyle = '#fb7458';
        ctx.beginPath();
        ctx.arc(x, y, 10 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = `rgba(31, 23, 25, ${Math.max(0.19, 0.59 - elevation / 250)})`;
    ctx.beginPath();
    ctx.ellipse(playerX, ground + 5, (25 - elevation * 0.10) * foxSize, 5 - elevation * 0.018, 0, 0, Math.PI * 2);
    ctx.fill();
    fox.draw(ctx, playerX, ground - elevation, runner, reduced, foxSize);

    while (sparks.length && elapsed - sparks[0].time >= 0.48) sparks.shift();
    for (const spark of sparks) {
      const progress = (elapsed - spark.time) / 0.48;
      const fade = 1 - progress;
      for (let i = 0; i < 10; i++) {
        const angle = i * Math.PI * 2 / 10 + progress * 0.8;
        const reach = 10 + 34 * progress;
        const x = at(spark.x) + Math.cos(angle) * reach;
        const y = ground - spark.y + Math.sin(angle) * reach - progress * 12;
        ctx.globalAlpha = fade;
        ctx.fillStyle = i % 3 === 0 ? '#ffcf93' : i % 3 === 1 ? '#ff7d5c' : '#ffe6b0';
        const size = 2.4 + (1 - progress) * 2;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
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
    destroy() {
      fox.destroy();
      scenes.clear();
    },
  };
}
