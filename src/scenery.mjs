const WIDTH = 880;

export const PALETTES = [
  { sky: '#0c252c', horizon: '#325150', hill: '#234147', wall: '#543e37', shade: '#322e2b', tile: '#40827b', light: '#ffcb79', fruit: '#af3844' },
  { sky: '#141e2e', horizon: '#46514b', hill: '#283747', wall: '#514239', shade: '#333238', tile: '#508c82', light: '#ffbc65', fruit: '#da5754' },
  { sky: '#2b273d', horizon: '#8a5750', hill: '#484055', wall: '#65463f', shade: '#473335', tile: '#4d8c84', light: '#ffdc9b', fruit: '#a73747' },
];

export function gradient(ctx, top, bottom, height, y = 0) {
  const fill = ctx.createLinearGradient(0, y, 0, y + height);
  fill.addColorStop(0, top);
  fill.addColorStop(1, bottom);
  return fill;
}

function tile(height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = height;
  paint(canvas.getContext('2d'));
  return canvas;
}

function diamond(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - radius);
  ctx.lineTo(x + radius, y);
  ctx.lineTo(x, y + radius);
  ctx.lineTo(x - radius, y);
  ctx.fill();
}

function arch(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + h * 0.43);
  ctx.quadraticCurveTo(x + w * 0.04, y + h * 0.17, x + w / 2, y);
  ctx.quadraticCurveTo(x + w * 0.96, y + h * 0.17, x + w, y + h * 0.43);
  ctx.lineTo(x + w, y + h);
  ctx.fill();
}

function lantern(ctx, x, y, color) {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, 46);
  halo.addColorStop(0, color + '85');
  halo.addColorStop(1, color + '00');
  ctx.fillStyle = halo;
  ctx.fillRect(x - 46, y - 46, 92, 92);
  ctx.fillStyle = '#35241f';
  ctx.fillRect(x - 1, y - 18, 2, 36);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x - 6, y - 9, 12, 18, 5);
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = '#824c30';
  ctx.stroke();
  ctx.fillStyle = '#904b2c';
  ctx.fillRect(x - 0.7, y - 8, 1.4, 17);
}

function skyline(ctx, palette) {
  ctx.fillStyle = palette.hill;
  ctx.beginPath();
  ctx.moveTo(0, 174);
  ctx.bezierCurveTo(120, 174, 138, 82, 281, 131);
  ctx.bezierCurveTo(370, 171, 431, 100, 528, 115);
  ctx.bezierCurveTo(687, 119, 712, 174, WIDTH, 174);
  ctx.lineTo(WIDTH, 225);
  ctx.lineTo(0, 225);
  ctx.fill();

  for (const [x, y, w] of [[11, 138, 83], [107, 159, 49], [164, 125, 75], [247, 158, 95], [371, 132, 83], [470, 160, 53], [537, 141, 78], [635, 156, 76], [734, 146, 104]]) {
    ctx.fillRect(x, y, w, 225 - y);
    ctx.fillStyle = '#14282d';
    ctx.fillRect(x + 2, y, w - 4, 3);
    for (let column = x + 12; column < x + w - 10; column += 17) {
      arch(ctx, column, y + 9, 6, 12, column % 3 === 0 ? '#bd885064' : '#182d32');
    }
    ctx.fillStyle = palette.hill;
  }

  for (const [x, y, w] of [[175, 124, 54], [383, 130, 59], [757, 146, 54]]) {
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y, w / 2, 21, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x + w / 2 - 1, y - 27, 2, 7);
  }

  for (const [x, y] of [[98, 91], [348, 112], [617, 91], [854, 122]]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x - 6, y + 27, x - 22, y + 56, x - 13, 188);
    ctx.lineTo(x + 13, 188);
    ctx.bezierCurveTo(x + 22, y + 53, x + 5, y + 22, x, y);
    ctx.fill();
  }
}

function courtyards(ctx, p, chapter) {
  ctx.fillStyle = p.shade;
  ctx.fillRect(0, 127, WIDTH, 107);
  const blocks = [[8, 134, 142], [164, 100, 137], [316, 154, 126], [454, 124, 136], [603, 105, 117], [734, 140, 136]];

  for (let i = 0; i < blocks.length; i++) {
    const [x, y, w] = blocks[i];
    ctx.fillStyle = p.wall;
    ctx.fillRect(x, y, w, 234 - y);
    ctx.fillStyle = p.shade;
    ctx.fillRect(x, y, w, 4);
    ctx.fillStyle = '#d1936335';
    ctx.fillRect(x + 3, y + 5, w - 6, 2);
    ctx.fillStyle = '#231f243d';
    for (let row = y + 14; row < 229; row += 11) {
      ctx.fillRect(x, row, w, 1);
      const offset = (row - y) % 2 * 12;
      for (let brick = x + 13 + offset; brick < x + w; brick += 26) ctx.fillRect(brick, row - 10, 1, 10);
    }

    const doorX = x + w * 0.23;
    const doorW = w * 0.54;
    const doorY = y + 16;
    arch(ctx, doorX - 6, doorY - 6, doorW + 12, 234 - doorY + 6, p.tile);
    arch(ctx, doorX, doorY, doorW, 234 - doorY, '#211f22');
    arch(ctx, doorX + 6, doorY + 9, doorW - 12, 227 - doorY, chapter === 2 ? '#855339' : '#6a4930');
    if ((i + chapter) % 2 === 0) {
      const windowX = doorX + doorW / 2;
      for (let column = -2; column <= 2; column++) {
        const height = 28 - Math.abs(column) * 5;
        arch(ctx, windowX + column * 8 - 3, 212 - height, 6, height, p.light);
        diamond(ctx, windowX + column * 8, 207, 3, '#80583b');
      }
    } else {
      ctx.fillStyle = '#2c2526';
      for (let plank = doorX + 8; plank < doorX + doorW - 8; plank += 7) ctx.fillRect(plank, doorY + 37, 1, 196 - doorY);
      diamond(ctx, doorX + doorW / 2, 194, 5, '#d7a162');
    }
  }

  ctx.strokeStyle = '#422a22';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(49, 112);
  ctx.quadraticCurveTo(248, 177, 456, 108);
  ctx.quadraticCurveTo(630, 161, 808, 122);
  ctx.stroke();
  for (const [x, y] of [[92, 125], [166, 140], [244, 145], [323, 140], [403, 124], [510, 124], [595, 138], [682, 140], [767, 131]]) {
    lantern(ctx, x, y, p.light);
  }

  for (const x of [18, 151, 313, 448, 613, 851]) {
    ctx.fillStyle = '#29392f';
    ctx.fillRect(x - 2, 201, 4, 33);
    ctx.beginPath();
    ctx.ellipse(x, 201, 11, 20, -0.15, 0, Math.PI * 2);
    ctx.fill();
    for (const [dx, dy] of [[-5, -2], [6, 4], [2, -13]]) {
      diamond(ctx, x + dx, 203 + dy, 3, p.fruit);
    }
  }
}

function paving(ctx, p) {
  ctx.fillStyle = gradient(ctx, '#6d5645', '#352925', 108);
  ctx.fillRect(0, 0, WIDTH, 108);
  ctx.fillStyle = '#b88a5f';
  ctx.fillRect(0, 0, WIDTH, 2);

  for (const [row, height, width] of [[5, 9, 44], [16, 13, 55], [31, 16, 88], [49, 18, 110], [70, 32, 176]]) {
    for (let x = -width; x < WIDTH; x += width) {
      const offset = row % 3 * 9;
      ctx.fillStyle = (x / width + row) % 3 === 0 ? '#bf986221' : '#0b111534';
      ctx.beginPath();
      ctx.roundRect(x + offset + 1, row, width - 2, height, 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = '#48262a';
  ctx.fillRect(0, 75, WIDTH, 32);
  ctx.fillStyle = '#b87e53';
  ctx.fillRect(0, 76, WIDTH, 1);
  ctx.fillRect(0, 101, WIDTH, 1);
  for (let x = 0; x < WIDTH; x += 22) {
    diamond(ctx, x, 89, 8, '#a26545');
    diamond(ctx, x, 89, 5, p.tile);
    diamond(ctx, x, 89, 2, '#eed39f');
  }
}

export function makeScenery(chapter) {
  const palette = PALETTES[chapter];
  return {
    palette,
    skyline: tile(225, (ctx) => skyline(ctx, palette)),
    courtyards: tile(234, (ctx) => courtyards(ctx, palette, chapter)),
    paving: tile(108, (ctx) => paving(ctx, palette)),
  };
}

export function repeatTile(ctx, image, width, offset, y) {
  for (let x = -(offset % image.width); x < width; x += image.width) ctx.drawImage(image, x, y);
}
