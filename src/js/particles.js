// BITRUNNER 3D — Global Particles, Floating Popups & Screen Shake
// Strictly honours Calm / Reduced Motion accessibility mode (zero shake, zero bursts/confetti when ON).

const FX = (() => {
  let canvas = null;
  let ctx = null;
  let particles = [];
  let floats = [];
  let rafId = null;

  function init() {
    canvas = document.getElementById('fx-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    loop();
  }

  function resize() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function burst(x, y, color = '#00e8ff', count = 22, speed = 6) {
    if (GameState.get().reducedMotion) return;
    const colors = Array.isArray(color) ? color : [color, '#ffffff', '#ffd166'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.8,
        size: 3 + Math.random() * 5,
        color: colors[i % colors.length],
        life: 1.0,
        decay: 0.02 + Math.random() * 0.018,
        shape: Math.random() > 0.45 ? 'rect' : 'circle',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25
      });
    }
  }

  function confetti(count = 65) {
    if (GameState.get().reducedMotion) return;
    const cols = ['#00e8ff', '#ff3b9a', '#a3f71b', '#ffd166', '#c084fc', '#ffffff'];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * window.innerWidth,
        y: -15 - Math.random() * 80,
        vx: (Math.random() - 0.5) * 3.5,
        vy: 2.2 + Math.random() * 4.2,
        size: 6 + Math.random() * 6,
        color: cols[i % cols.length],
        life: 1.0,
        decay: 0.006 + Math.random() * 0.005,
        shape: 'rect',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.18
      });
    }
  }

  function popup(x, y, text, color = '#ffd166', size = 22) {
    if (GameState.get().reducedMotion) return;
    floats.push({
      x, y, text, color, size,
      vy: -1.4,
      life: 1.0,
      decay: 0.018
    });
  }

  function popupEl(el, text, color = '#ffd166', size = 22) {
    if (!el || GameState.get().reducedMotion) return;
    const r = el.getBoundingClientRect();
    popup(r.left + r.width / 2, r.top + r.height * 0.3, text, color, size);
  }

  function burstEl(el, color = '#00e8ff', count = 20) {
    if (!el || GameState.get().reducedMotion) return;
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, color, count);
  }

  function shake(intensity = 6) {
    if (GameState.get().reducedMotion) return;
    const root = document.getElementById('app-shell');
    if (!root) return;
    root.style.transition = 'none';
    let step = 0;
    const timer = setInterval(() => {
      if (step >= 5) {
        root.style.transform = '';
        clearInterval(timer);
        return;
      }
      const dx = (Math.random() - 0.5) * intensity * (1 - step / 6);
      const dy = (Math.random() - 0.5) * intensity * (1 - step / 6);
      root.style.transform = `translate(${dx}px, ${dy}px)`;
      step++;
    }, 26);
  }

  function toast(title, subtitle = '', color = '#00e8ff') {
    const host = document.getElementById('toast-stack');
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'cyber-toast';
    el.style.borderColor = color;
    el.innerHTML = `<div class="toast-title" style="color:${color}">${title}</div>` +
                   (subtitle ? `<div class="toast-sub">${subtitle}</div>` : '');
    host.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 350);
    }, 3100);
  }

  function loop() {
    rafId = requestAnimationFrame(loop);
    if (!ctx) return;
    if (particles.length === 0 && floats.length === 0) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.14;
      p.rot += p.vrot;
      p.life -= p.decay;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.y += f.vy;
      f.vy *= 0.96;
      f.life -= f.decay;
      if (f.life <= 0) { floats.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life * 1.4);
      ctx.font = `700 ${f.size}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(7, 11, 24, 0.9)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  return { init, burst, burstEl, confetti, popup, popupEl, shake, toast };
})();
