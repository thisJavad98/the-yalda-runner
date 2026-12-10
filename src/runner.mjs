export const STEP = 1 / 120;
export const WORLD_HEIGHT = 400;
export const GROUND = 315;

const GRAVITY = 1_850;
const JUMP_SPEED = 630;
const JUMP_BUFFER = 0.11;
const PLAYER_WIDTH = 32;
const PLAYER_HEIGHT = 48;
const FRUIT_RADIUS = 12;
const OBSTACLES = [
  { style: 'pot', width: 36, height: 39 },
  { style: 'basket', width: 52, height: 31 },
  { style: 'jars', width: 47, height: 53 },
];

function speedAt(distance) {
  return Math.min(560, 295 + distance * 0.013);
}

function touchesFruit(fruit, distance, height) {
  const dx = Math.max(0, Math.abs(fruit.x - distance) - PLAYER_WIDTH / 2);
  const dy = Math.max(0, height + 5 - fruit.y, fruit.y - height - PLAYER_HEIGHT);
  return dx * dx + dy * dy < FRUIT_RADIUS * FRUIT_RADIUS;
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
    this.fruit = [250, 355, 460].map((x) => ({ x, y: 29 }));
    this.nextObstacle = 935;
    this.segment = 0;
    this.fillCourse();
  }

  jump() {
    if (!this.ended) this.jumpBuffer = JUMP_BUFFER;
  }

  fillCourse() {
    while (this.nextObstacle < this.distance + 1_700) {
      const x = this.nextObstacle;
      const available = x < 3_900 ? 2 : OBSTACLES.length;
      const kind = this.segment === 0 ? 0 : Math.floor(this.random() * available);
      this.obstacles.push({ x, ...OBSTACLES[kind] });

      // The trail reflects the jump arc at the speed at which it is reached.
      const travel = speedAt(x) * 0.17;
      this.fruit.push(
        { x: x - travel, y: 93 },
        { x, y: 130 },
        { x: x + travel, y: 93 },
        { x: x + travel + 118, y: 29 },
      );

      this.segment += 1;
      this.nextObstacle += 405 + speedAt(x) * 0.30 + this.random() * 140;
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
