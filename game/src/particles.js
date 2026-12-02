// Garden Bloom — particles and floating score text.
// One clear job: short-lived visual juice; nothing here touches game rules.

export function createFx() {
  return { particles: [], floats: [] };
}

export function burst(fx, x, y, opts = {}) {
  const n = opts.n ?? 14;
  const colors = opts.colors ?? ['#ffd94a', '#fff3b0', '#ffb703'];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 140;
    fx.particles.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 60,
      life: 0.5 + Math.random() * 0.5,
      age: 0,
      size: 3 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      gravity: opts.gravity ?? 320,
    });
  }
}

export function droplets(fx, x, y) {
  for (let i = 0; i < 16; i++) {
    fx.particles.push({
      x: x - 20 + Math.random() * 40,
      y: y - 10 + Math.random() * 10,
      vx: (Math.random() - 0.5) * 30,
      vy: 60 + Math.random() * 90,
      life: 0.5 + Math.random() * 0.3,
      age: 0,
      size: 2 + Math.random() * 3,
      color: '#6db7ff',
      gravity: 500,
    });
  }
}

export function floatText(fx, x, y, text, color = '#b7791f') {
  fx.floats.push({ x, y, text, color, age: 0, life: 1.1 });
}

export function updateFx(fx, dt) {
  for (const p of fx.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
  }
  fx.particles = fx.particles.filter((p) => p.age < p.life);
  for (const f of fx.floats) {
    f.age += dt;
    f.y -= 42 * dt;
  }
  fx.floats = fx.floats.filter((f) => f.age < f.life);
}

export function drawFx(ctx, fx) {
  for (const p of fx.particles) {
    const t = 1 - p.age / p.life;
    ctx.globalAlpha = Math.max(0, t);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * t + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of fx.floats) {
    const t = 1 - f.age / f.life;
    ctx.globalAlpha = Math.max(0, Math.min(1, t * 2));
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
