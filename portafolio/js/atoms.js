/* =========================================================
   ⚛️  Fondo de átomos y partículas interactivas (canvas)
   ========================================================= */
(() => {
  const canvas = document.getElementById("atoms");
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const COLORS = ["#8b5cf6", "#a855f7", "#6366f1", "#3b82f6", "#22d3ee"];
  let W, H, DPR, particles = [], atoms = [];
  const mouse = { x: -9999, y: -9999, active: false };

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];

  class Particle {
    constructor() {
      this.x = rand(0, W); this.y = rand(0, H);
      this.vx = rand(-0.25, 0.25); this.vy = rand(-0.25, 0.25);
      this.r = rand(0.8, 2.2);
      this.c = pick(COLORS);
    }
    update() {
      // Interacción con el mouse: ligera repulsión
      const dx = this.x - mouse.x, dy = this.y - mouse.y;
      const d2 = dx * dx + dy * dy;
      if (mouse.active && d2 < 140 * 140) {
        const f = (1 - Math.sqrt(d2) / 140) * 0.6;
        this.vx += (dx / Math.sqrt(d2 + 0.01)) * f * 0.15;
        this.vy += (dy / Math.sqrt(d2 + 0.01)) * f * 0.15;
      }
      this.vx *= 0.985; this.vy *= 0.985;
      // velocidad mínima para que nunca se detengan
      if (Math.abs(this.vx) < 0.05) this.vx += rand(-0.05, 0.05);
      if (Math.abs(this.vy) < 0.05) this.vy += rand(-0.05, 0.05);
      this.x += this.vx; this.y += this.vy;
      if (this.x < -20) this.x = W + 20; if (this.x > W + 20) this.x = -20;
      if (this.y < -20) this.y = H + 20; if (this.y > H + 20) this.y = -20;
    }
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = this.c;
      ctx.fill();
    }
  }

  class Atom {
    constructor() {
      this.x = rand(0, W); this.y = rand(0, H);
      this.vx = rand(-0.12, 0.12); this.vy = rand(-0.12, 0.12);
      this.size = rand(38, 78);
      this.rot = rand(0, Math.PI);
      this.spin = rand(-0.002, 0.002);
      this.c = pick(COLORS);
      this.orbits = [0, Math.PI / 3, (2 * Math.PI) / 3].map((a) => ({
        angle: a,
        t: rand(0, Math.PI * 2),
        speed: rand(0.012, 0.028) * (Math.random() > 0.5 ? 1 : -1),
      }));
    }
    update() {
      this.x += this.vx; this.y += this.vy; this.rot += this.spin;
      const m = this.size * 1.4;
      if (this.x < -m) this.x = W + m; if (this.x > W + m) this.x = -m;
      if (this.y < -m) this.y = H + m; if (this.y > H + m) this.y = -m;
      this.orbits.forEach((o) => (o.t += o.speed));
    }
    draw() {
      const { x, y, size } = this;
      // Núcleo con brillo
      const g = ctx.createRadialGradient(x, y, 0, x, y, size * 0.45);
      g.addColorStop(0, this.c + "cc");
      g.addColorStop(1, this.c + "00");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, size * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#e9d5ff";
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();

      // Órbitas y electrones
      this.orbits.forEach((o) => {
        const a = o.angle + this.rot;
        ctx.save();
        ctx.translate(x, y); ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, 0, size, size * 0.32, 0, 0, Math.PI * 2);
        ctx.strokeStyle = this.c + "40";
        ctx.lineWidth = 1;
        ctx.stroke();
        const ex = Math.cos(o.t) * size, ey = Math.sin(o.t) * size * 0.32;
        const eg = ctx.createRadialGradient(ex, ey, 0, ex, ey, 7);
        eg.addColorStop(0, "#ffffff");
        eg.addColorStop(0.35, this.c);
        eg.addColorStop(1, this.c + "00");
        ctx.fillStyle = eg;
        ctx.beginPath(); ctx.arc(ex, ey, 7, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
    }
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const count = Math.min(120, Math.floor((W * H) / 13000));
    particles = Array.from({ length: count }, () => new Particle());
    const atomCount = W < 700 ? 3 : 6;
    atoms = Array.from({ length: atomCount }, () => new Atom());
  }

  function links() {
    const max = 130;
    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];
      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d = dx * dx + dy * dy;
        if (d < max * max) {
          const o = 1 - Math.sqrt(d) / max;
          ctx.strokeStyle = `rgba(139, 92, 246, ${o * 0.35})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      // Enlace hacia el mouse
      if (mouse.active) {
        const dx = a.x - mouse.x, dy = a.y - mouse.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < 180) {
          ctx.strokeStyle = `rgba(34, 211, 238, ${(1 - d / 180) * 0.5})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }
    }
  }

  let running = true;
  function frame() {
    if (!running) return;
    ctx.clearRect(0, 0, W, H);
    atoms.forEach((a) => { a.update(); a.draw(); });
    particles.forEach((p) => p.update());
    links();
    particles.forEach((p) => p.draw());
    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("mousemove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; });
  window.addEventListener("mouseout", () => { mouse.active = false; });
  document.addEventListener("visibilitychange", () => {
    running = !document.hidden && !reduce;
    if (running) requestAnimationFrame(frame);
  });

  resize();
  if (reduce) {
    atoms.forEach((a) => a.draw()); links(); particles.forEach((p) => p.draw());
    running = false;
  } else {
    requestAnimationFrame(frame);
  }
})();
