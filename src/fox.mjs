import gallopUrl from '../assets/fox-gallop.webp';
import leapUrl from '../assets/fox-leap.webp';

// Anchor the torso horizontally and the supporting paws vertically in each atlas cell.
const POSES = [
  { column: 0, row: 0, anchorX: 535 / 768, baseline: 463 / 512 },
  { column: 1, row: 0, anchorX: 513 / 768, baseline: 444 / 512 },
  { column: 0, row: 1, anchorX: 525 / 768, baseline: 481 / 512 },
  { column: 1, row: 1, anchorX: 514 / 768, baseline: 450 / 512 },
];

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

function paintFallback(ctx, x, y, time, airborne, ended) {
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

export function createFox(onSpriteReady) {
  const gallop = new Image();
  gallop.onload = onSpriteReady;
  gallop.src = gallopUrl;

  const leap = new Image();
  leap.onload = onSpriteReady;
  leap.src = leapUrl;

  return {
    draw(ctx, x, y, runner, reduced, size) {
      const airborne = runner.height > 0;
      const stride = runner.distance / 108;
      const cycle = stride - Math.floor(stride);
      const hasLeap = airborne && leap.naturalWidth > 0;
      if (!hasLeap && !gallop.naturalWidth) {
        paintFallback(ctx, x, y, reduced ? 0 : runner.elapsed, airborne, reduced || runner.ended);
        return;
      }

      const lift = reduced || airborne ? 0 : 1 - Math.cos(cycle * Math.PI * 2);
      const pitch = airborne && !reduced ? -0.22 * Math.tanh(runner.velocity / 360) : 0;
      ctx.save();
      ctx.translate(x, y - lift);
      ctx.scale(size, size);
      ctx.translate(0, -32);
      ctx.rotate(pitch);
      ctx.translate(0, 32);

      if (hasLeap) {
        const width = 105;
        const height = width * leap.naturalHeight / leap.naturalWidth;
        ctx.drawImage(leap, -width * 0.66, -height * 0.97, width, height);
      } else {
        const pose = POSES[airborne ? 3 : reduced ? 0 : Math.floor(cycle * POSES.length)];
        const frameWidth = gallop.naturalWidth / 2;
        const frameHeight = gallop.naturalHeight / 2;
        const width = 116;
        const height = width * frameHeight / frameWidth;
        ctx.drawImage(
          gallop, pose.column * frameWidth, pose.row * frameHeight, frameWidth, frameHeight,
          -width * pose.anchorX, -height * pose.baseline, width, height,
        );
      }

      ctx.restore();
    },
    destroy() {
      gallop.onload = null;
      leap.onload = null;
    },
  };
}
