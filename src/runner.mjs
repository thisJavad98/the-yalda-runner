export const STEP = 1 / 120;
export const WORLD_HEIGHT = 400;
export const GROUND = 315;

const GRAVITY = 1_850;
const JUMP_SPEED = 630;
const JUMP_BUFFER = 0.11;
const PLAYER_WIDTH = 32;
const PLAYER_HEIGHT = 48;
const FRUIT_RADIUS = 12;
const APEX = (JUMP_SPEED * JUMP_SPEED) / (2 * GRAVITY);
const AIR_TIME = (2 * JUMP_SPEED) / GRAVITY;
const OBSTACLES = [
  { style: 'pot', width: 36, height: 39 },
  { style: 'basket', width: 52, height: 31 },
  { style: 'jars', width: 47, height: 53 },
];

// الگوهای مسیر؛ هر کدام حس متفاوتی از پرش و جمع‌کردن می‌سازد.
const PATTERNS = ['vault', 'approach', 'landing', 'ribbon', 'twin', 'crown', 'weave'];

function speedAt(distance) {
  return Math.min(560, 295 + distance * 0.013);
}

function touchesFruit(fruit, distance, height) {
  const dx = Math.max(0, Math.abs(fruit.x - distance) - PLAYER_WIDTH / 2);
  const dy = Math.max(0, height + 5 - fruit.y, fruit.y - height - PLAYER_HEIGHT);
  return dx * dx + dy * dy < FRUIT_RADIUS * FRUIT_RADIUS;
}

function pickPattern(segment, random) {
  if (segment < 2) return 'vault';
  if (segment < 4) return random() < 0.55 ? 'approach' : 'landing';
  return PATTERNS[Math.floor(random() * PATTERNS.length)];
}

function placeFruit(list, x, y) {
  list.push({ x, y: Math.max(24, Math.min(y, APEX + 28)) });
}

function layoutFruit(pattern, x, speed, kind, fruit) {
  const half = speed * AIR_TIME * 0.5;
  const rise = speed * (JUMP_SPEED / GRAVITY);
  const low = 29;
  const mid = APEX * 0.62;
  const high = APEX + 18;

  if (pattern === 'approach') {
    placeFruit(fruit, x - rise * 1.35, low);
    placeFruit(fruit, x - rise * 0.85, mid * 0.7);
    placeFruit(fruit, x - rise * 0.35, mid);
    placeFruit(fruit, x + rise * 0.15, high * 0.92);
    placeFruit(fruit, x + half * 0.85, low);
    return;
  }

  if (pattern === 'landing') {
    placeFruit(fruit, x - rise * 0.2, mid);
    placeFruit(fruit, x + rise * 0.15, high * 0.9);
    placeFruit(fruit, x + half * 0.55, mid * 0.75);
    placeFruit(fruit, x + half * 0.95, low);
    placeFruit(fruit, x + half * 1.35, low + 8);
    return;
  }

  if (pattern === 'ribbon') {
    const start = x - half * 0.2;
    for (let i = 0; i < 5; i++) {
      const wave = Math.sin(i * 0.95) * 38;
      placeFruit(fruit, start + i * 58, low + 18 + Math.abs(wave));
    }
    return;
  }

  if (pattern === 'twin') {
    placeFruit(fruit, x - rise * 0.55, mid);
    placeFruit(fruit, x, high * 0.88);
    placeFruit(fruit, x + kind.gap * 0.45, mid * 0.85);
    placeFruit(fruit, x + kind.gap + rise * 0.2, high * 0.9);
    placeFruit(fruit, x + kind.gap + half * 0.75, low);
    return;
  }

  if (pattern === 'crown') {
    placeFruit(fruit, x - rise * 0.65, low + 6);
    placeFruit(fruit, x, high);
    placeFruit(fruit, x + rise * 0.55, mid);
    placeFruit(fruit, x + half * 1.1, low);
    return;
  }

  if (pattern === 'weave') {
    placeFruit(fruit, x - half * 0.7, low);
    placeFruit(fruit, x - rise * 0.25, mid);
    placeFruit(fruit, x + rise * 0.2, high * 0.86);
    placeFruit(fruit, x + half * 0.55, mid * 0.55);
    placeFruit(fruit, x + half * 1.05, low + 12);
    placeFruit(fruit, x + half * 1.45, mid * 0.7);
    return;
  }

  // vault — قوس کلاسیک روی مانع
  placeFruit(fruit, x - rise * 0.55, mid);
  placeFruit(fruit, x, high * 0.95);
  placeFruit(fruit, x + rise * 0.55, mid);
  placeFruit(fruit, x + half * 0.95, low);
}

export class Runner {
  constructor({ random = Math.random, onCollect = () => {}, onJump = () => {}, onEnd = () => {} } = {}) {
    this.random = random;
    this.onCollect = onCollect;
    this.onJump = onJump;
    this.onEnd = onEnd;
    this.reset();
  }

  reset() {
    this.distance = 0;
    this.height = 0;
    this.velocity = 0;
    this.jumpBuffer = 0;
    this.score = 0;
    this.elapsed = 0;
    this.ended = false;
    this.obstacles = [];
    this.fruit = [
      { x: 220, y: 29 },
      { x: 300, y: 48 },
      { x: 380, y: 29 },
      { x: 470, y: 72 },
      { x: 560, y: 29 },
    ];
    this.nextObstacle = 780;
    this.segment = 0;
    this.fillCourse();
  }

  jump() {
    if (!this.ended) this.jumpBuffer = JUMP_BUFFER;
  }

  fillCourse() {
    while (this.nextObstacle < this.distance + 1_700) {
      const x = this.nextObstacle;
      const speed = speedAt(x);
      const pattern = pickPattern(this.segment, this.random);
      const available = x < 3_900 ? 2 : OBSTACLES.length;
      const kindIndex = this.segment === 0 ? 0 : Math.floor(this.random() * available);
      const obstacle = { ...OBSTACLES[kindIndex] };

      if (pattern === 'twin') {
        const gap = 150 + this.random() * 40;
        obstacle.gap = gap;
        this.obstacles.push({ x, ...obstacle });
        this.obstacles.push({
          x: x + gap,
          ...OBSTACLES[Math.floor(this.random() * available)],
        });
      } else if (pattern !== 'ribbon') {
        // تاج روی کوزه‌های بلندتر حس خطر بیشتری دارد
        if (pattern === 'crown' && available > 2 && this.random() < 0.55) {
          Object.assign(obstacle, OBSTACLES[2]);
        }
        this.obstacles.push({ x, ...obstacle });
      }

      layoutFruit(pattern, x, speed, obstacle, this.fruit);

      this.segment += 1;
      const breath = pattern === 'ribbon' ? 520 : pattern === 'twin' ? 560 : 360;
      this.nextObstacle += breath + speed * 0.28 + this.random() * 150;
    }
  }

  step(dt) {
    if (this.ended) return;

    if (this.height === 0 && this.jumpBuffer > 0) {
      this.velocity = JUMP_SPEED;
      this.jumpBuffer = 0;
      this.onJump();
    }
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.velocity -= GRAVITY * dt;
    this.height = Math.max(0, this.height + this.velocity * dt);
    if (this.height === 0) this.velocity = 0;

    this.distance += speedAt(this.distance) * dt;
    this.elapsed += dt;
    this.fillCourse();

    this.obstacles = this.obstacles.filter(({ x }) => x > this.distance - 180);
    const hit = this.obstacles.some(({ x, width, height }) => (
      Math.abs(x - this.distance) < (width + PLAYER_WIDTH) / 2 - 4 && this.height + 5 < height
    ));

    if (hit) {
      this.ended = true;
      this.onEnd(this.score);
      return;
    }

    this.fruit = this.fruit.filter((fruit) => {
      if (fruit.x < this.distance - 30) return false;
      if (!touchesFruit(fruit, this.distance, this.height)) return true;
      this.score += 1;
      this.onCollect(fruit, this.score);
      return false;
    });
  }
}
