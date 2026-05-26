// Neon Runner — Graphics Pipeline Demo
// Stages: Application (logic/physics) → Geometry (transforms) → Rasterization (drawing)

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const C = { green:'#00ff88', cyan:'#00cfff', pink:'#ff3e7f' };

let GROUND;
function resize() {
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
  GROUND = canvas.height - 90;
}
window.addEventListener('resize', resize);
resize();

const state = { running:false, over:false, score:0, cleared:0, time:0, speed:5 };

// --- APPLICATION STAGE: player physics & input ---
class Player {
  constructor() { this.reset(); }

  reset() {
    this.x = 160; this.y = GROUND - 60;
    this.w = 24;  this.h = 60;
    this.vy = 0;  this.onGround = true;
    this.legAngle = 0; this.legDir = 1;
  }

  jump() {
    if (this.onGround) { this.vy = -16; this.onGround = false; }
  }

  update() {
    this.vy += 0.7;
    if (this.vy > 22) this.vy = 22;
    this.y += this.vy;

    if (this.y + this.h >= GROUND) {
      this.y = GROUND - this.h; this.vy = 0; this.onGround = true;
    }

    if (this.onGround) {
      this.legAngle += 0.18 * this.legDir;
      if (Math.abs(this.legAngle) > 0.6) this.legDir *= -1;
    }
  }

  hits(ob) {
    const m = 5;
    const p = { x: this.x+m, y: this.y+m, r: this.x+this.w-m, b: this.y+this.h-m };
    return p.r > ob.x && p.x < ob.x+ob.w && p.b > ob.y && p.y < ob.y+ob.h;
  }
}

// --- APPLICATION STAGE: car obstacle, moves right-to-left ---
class Car {
  constructor() {
    this.x = canvas.width + 80;
    this.w = 72 + (Math.random() * 30 | 0);
    this.h = 32 + (Math.random() * 16 | 0);
    this.y = GROUND - this.h;
    this.counted = false;
    this.col = [C.pink, C.cyan, '#ffaa00'][Math.random() * 3 | 0];
  }

  update(speed) { this.x -= speed; }

  render() {
    if (this.x + this.w < -10 || this.x > canvas.width + 10) return;

    ctx.save();
    ctx.translate(this.x, this.y); // GEOMETRY: position car on screen

    // RASTERIZATION: body
    ctx.shadowColor = this.col; ctx.shadowBlur = 14;
    ctx.fillStyle = this.col + '33'; ctx.strokeStyle = this.col; ctx.lineWidth = 2;
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.strokeRect(0, 0, this.w, this.h);

    ctx.fillStyle = 'rgba(0,207,255,0.3)';
    ctx.fillRect(this.w * 0.55, 4, this.w * 0.3, this.h - 8); // windshield

    ctx.fillStyle = this.col; ctx.shadowBlur = 20;
    ctx.fillRect(2, 6, 5, this.h - 12); // headlight

    ctx.fillStyle = '#222'; ctx.shadowBlur = 0;
    ctx.strokeStyle = this.col; ctx.lineWidth = 1.5;
    [this.w * 0.2, this.w * 0.75].forEach(wx => {
      ctx.beginPath(); ctx.arc(wx, this.h, 7, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    });

    ctx.restore();
  }

  offscreen() { return this.x + this.w < -20; }
  worldBounds() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }
}

class Building {
  constructor(x) {
    this.x = x;
    this.w = 80 + (Math.random() * 60 | 0);
    this.h = 100 + (Math.random() * 200 | 0);
    this.winRows = Math.ceil(this.h / 36);
  }

  render(camX, time) {
    const sx = this.x - camX * 0.15;
    if (sx > canvas.width + 100 || sx < -this.w) return;

    ctx.save();
    ctx.translate(sx, canvas.height - this.h - 80); // GEOMETRY: parallax position

    // RASTERIZATION: building silhouette
    ctx.fillStyle = '#0b0d20'; ctx.shadowColor = 'transparent';
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.strokeStyle = 'rgba(0,255,136,0.12)'; ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, this.w, this.h);

    for (let r = 0; r < this.winRows; r++) {
      for (let c = 0; c < 2; c++) {
        const lit = Math.sin(time * 0.012 + this.x * 0.01 + r * 0.9 + c) > 0.25;
        ctx.fillStyle   = lit ? 'rgba(0,207,255,0.5)' : 'rgba(0,207,255,0.04)';
        ctx.shadowColor = lit ? C.cyan : 'transparent';
        ctx.shadowBlur  = lit ? 8 : 0;
        ctx.fillRect(12 + c * 34, 14 + r * 32, 16, 10);
      }
    }
    ctx.restore();
  }
}

class Particle {
  constructor(x, y, col) {
    this.x = x; this.y = y; this.col = col;
    this.vx = (Math.random() - 0.5) * 8;
    this.vy = (Math.random() - 0.5) * 8 - 3;
    this.life = 1;
  }
  update() { this.x += this.vx; this.y += this.vy; this.vy += 0.28; this.life -= 0.028; }
  render() {
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.life);
    ctx.fillStyle = this.col; ctx.shadowColor = this.col; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(this.x, this.y, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

const player = new Player();
let buildings = [], cars = [], particles = [], camX = 0;

function buildWorld() {
  buildings = []; cars = []; particles = [];
  for (let x = 0; x < canvas.width * 4; x += 260 + (Math.random() * 120 | 0))
    buildings.push(new Building(x));
}

// --- APPLICATION STAGE: main update loop ---
function update() {
  if (!state.running || state.over) return;

  state.time++;
  state.score += state.speed;
  if (state.time % 600 === 0 && state.speed < 14) state.speed += 0.5;
  document.getElementById('score').textContent = Math.floor(state.score / 10);

  player.update();
  camX = state.time * 0.8;

  const lastB = buildings[buildings.length - 1];
  if (!lastB || lastB.x - camX * 0.15 < canvas.width + 100)
    buildings.push(new Building((lastB?.x ?? 0) + 260 + (Math.random() * 120 | 0)));

  if (Math.random() < 0.012 + state.speed * 0.001 && cars.length < 5)
    cars.push(new Car());

  for (let i = cars.length - 1; i >= 0; i--) {
    cars[i].update(state.speed);
    if (cars[i].offscreen()) { cars.splice(i, 1); continue; }
    if (!cars[i].counted && cars[i].x + cars[i].w < player.x) {
      cars[i].counted = true;
      state.cleared++;
      document.getElementById('cleared').textContent = state.cleared;
    }
    if (player.hits(cars[i].worldBounds())) { triggerDeath(); return; }
  }

  for (let i = buildings.length - 1; i >= 0; i--)
    if (buildings[i].x - camX * 0.15 < -buildings[i].w - 50) buildings.splice(i, 1);

  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    if (particles[i].life <= 0) particles.splice(i, 1);
  }
}

// --- RASTERIZATION STAGE: draw frame ---
function render() {
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, '#07080f'); grad.addColorStop(1, '#0d0820');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawGrid();
  for (const b of buildings) b.render(camX, state.time);

  ctx.fillStyle = '#10121e';
  ctx.fillRect(0, GROUND, canvas.width, canvas.height - GROUND);

  ctx.strokeStyle = C.green; ctx.lineWidth = 2;
  ctx.shadowColor = C.green; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(canvas.width, GROUND); ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.setLineDash([40, 30]);
  ctx.strokeStyle = 'rgba(0,255,136,0.18)'; ctx.lineWidth = 2;
  ctx.lineDashOffset = -(state.time * state.speed * 0.5 % 70);
  ctx.beginPath();
  ctx.moveTo(0, GROUND + (canvas.height - GROUND) / 2);
  ctx.lineTo(canvas.width, GROUND + (canvas.height - GROUND) / 2);
  ctx.stroke();
  ctx.setLineDash([]);

  for (const c of cars) c.render();

  drawHuman();
  for (const p of particles) p.render();
}

// --- GEOMETRY + RASTERIZATION: human silhouette with animated limbs ---
function drawHuman() {
  const px = player.x, py = player.y, a = player.legAngle;

  ctx.save();
  ctx.shadowColor = C.green; ctx.shadowBlur = 18;
  ctx.fillStyle = C.green; ctx.strokeStyle = '#003322'; ctx.lineWidth = 1.5;

  // Head
  ctx.save();
  ctx.translate(px + 12, py + 9); // GEOMETRY: head position
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke(); // RASTERIZATION
  ctx.fillStyle = C.pink; ctx.shadowColor = C.pink; ctx.shadowBlur = 6;
  ctx.fillRect(3, -3, 4, 3); // eye
  ctx.restore();

  ctx.fillStyle = C.green; ctx.shadowColor = C.green; ctx.shadowBlur = 14;

  // Torso
  ctx.save();
  ctx.translate(px + 8, py + 20); // GEOMETRY
  ctx.fillRect(-8, 0, 16, 22);    // RASTERIZATION
  ctx.restore();

  // Arms — opposite phase to legs
  [[-a * 0.7, px + 8], [a * 0.7, px + 8]].forEach(([angle, x]) => {
    ctx.save();
    ctx.translate(x, py + 22); ctx.rotate(angle); // GEOMETRY: shoulder pivot + swing
    ctx.fillRect(-3, 0, 6, 18); // RASTERIZATION
    ctx.restore();
  });

  // Legs — upper + lower segment with knee bend
  [[a, px + 4], [-a, px + 16]].forEach(([angle, x]) => {
    ctx.save();
    ctx.translate(x, py + 41); ctx.rotate(angle); // GEOMETRY: hip pivot
    ctx.fillRect(-4, 0, 8, 22); // RASTERIZATION: thigh
    ctx.translate(0, 22); ctx.rotate(-angle * 0.5); // GEOMETRY: knee
    ctx.fillRect(-3, 0, 7, 16); // RASTERIZATION: shin
    ctx.restore();
  });

  ctx.restore();
}

function drawGrid() {
  const gs = 50, off = -(state.time * state.speed * 0.3 % gs);
  ctx.strokeStyle = 'rgba(0,255,136,0.04)'; ctx.lineWidth = 1;
  for (let x = off; x < canvas.width; x += gs) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += gs) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }
}

function startGame() {
  Object.assign(state, { running:true, over:false, score:0, cleared:0, time:0, speed:5 });
  player.reset(); buildWorld(); camX = 0;
  document.getElementById('startScreen').style.display = 'none';
  document.getElementById('deathScreen').style.display = 'none';
}

function triggerDeath() {
  state.running = false; state.over = true;
  for (let i = 0; i < 24; i++)
    particles.push(new Particle(player.x + 12, player.y + 30, C.pink));
  document.getElementById('finalDist').textContent    = Math.floor(state.score / 10) + ' m';
  document.getElementById('finalCleared').textContent = state.cleared;
  setTimeout(() => { document.getElementById('deathScreen').style.display = 'flex'; }, 700);
}

window.addEventListener('keydown', e => {
  if (e.key === ' ') {
    e.preventDefault();
    if (!state.running && !state.over) { startGame(); return; }
    if (state.running) player.jump();
  }
  if (e.key === 'r' || e.key === 'R') { if (state.over || !state.running) startGame(); }
});

canvas.addEventListener('pointerdown', () => {
  if (!state.running && !state.over) { startGame(); return; }
  if (state.running) player.jump();
});

document.getElementById('restartBtn').addEventListener('click', startGame);

function loop() { update(); render(); requestAnimationFrame(loop); }
loop();