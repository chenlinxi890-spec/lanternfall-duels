// effects.js — lantern sparks on a canvas, floating damage numbers,
// and small WebAudio chimes. All generated locally; no assets, no network.

let canvas, ctx, particles = [], rafId = null;
let audioCtx = null, muted = false;

export function initEffects(canvasEl) {
  canvas = canvasEl;
  ctx = canvas.getContext("2d");
  seedAmbient();
  tick();
}

function seedAmbient() {
  for (let i = 0; i < 46; i++) {
    particles.push({
      x: Math.random() * 1280, y: Math.random() * 800,
      vx: (Math.random() - .5) * .25, vy: -.18 - Math.random() * .4,
      r: 1 + Math.random() * 2.4, hue: 32 + Math.random() * 22,
      life: 1, decay: 0, ambient: true,
    });
  }
}

/** A burst of sparks in a suit colour at stage coordinates. */
export function burst(x, y, color, count = 42, speed = 4.2) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random() * 0.7) * speed;
    particles.push({
      x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 1.1,
      r: 1.6 + Math.random() * 3.2, color, life: 1,
      decay: 0.012 + Math.random() * 0.02, ambient: false,
    });
  }
}

/** Lanterns rising across the whole stage for a victory. */
export function lanternRain() {
  const colors = ["#ff7a3c", "#38b6ff", "#ffd23c", "#58d977"];
  for (let i = 0; i < 130; i++) {
    particles.push({
      x: Math.random() * 1280, y: 820 + Math.random() * 160,
      vx: (Math.random() - .5) * .8, vy: -1.4 - Math.random() * 2.2,
      r: 3 + Math.random() * 6, color: colors[i % 4],
      life: 1, decay: 0.0022, ambient: false,
    });
  }
}

function tick() {
  ctx.clearRect(0, 0, 1280, 800);
  particles = particles.filter((pt) => pt.life > 0);
  for (const pt of particles) {
    pt.x += pt.vx; pt.y += pt.vy;
    if (!pt.ambient) { pt.vy += 0.045; pt.life -= pt.decay; }
    else if (pt.y < -8) { pt.y = 808; pt.x = Math.random() * 1280; }
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fillStyle = pt.color || `hsla(${pt.hue}, 95%, 72%, .8)`;
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.life));
    ctx.shadowBlur = 12;
    ctx.shadowColor = pt.color || "#ffbe6e";
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  rafId = requestAnimationFrame(tick);
}

/** Big floating number (damage, heal) anchored near an element. */
export function floatNumber(stage, anchorEl, text, color) {
  const stageRect = stage.getBoundingClientRect();
  const rect = anchorEl.getBoundingClientRect();
  const scale = stageRect.width / 1280;
  const el = document.createElement("div");
  el.className = "float-num";
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${(rect.left - stageRect.left) / scale + rect.width / scale / 2 - 34}px`;
  el.style.top = `${(rect.top - stageRect.top) / scale + 6}px`;
  stage.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

/* ---------------- sound: tiny synthesized chimes ---------------- */

function ensureAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx?.state === "suspended") audioCtx.resume();
  return audioCtx;
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, at, dur, type = "sine", gain = 0.12) {
  if (muted || !ensureAudio()) return;
  const t = audioCtx.currentTime + at;
  const osc = audioCtx.createOscillator();
  const amp = audioCtx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(audioCtx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  select: () => tone(660, 0, 0.09, "triangle", 0.07),
  deal:   () => tone(420, 0, 0.07, "triangle", 0.05),
  play:   () => { tone(523, 0, 0.12, "triangle", 0.1); tone(784, 0.07, 0.16, "triangle", 0.1); },
  hit:    () => { tone(160, 0, 0.22, "sawtooth", 0.11); tone(90, 0.02, 0.3, "square", 0.07); },
  hurt:   () => { tone(220, 0, 0.2, "sawtooth", 0.09); tone(147, 0.09, 0.3, "sawtooth", 0.08); },
  clash:  () => { tone(880, 0, 0.1, "square", 0.06); tone(587, 0.05, 0.18, "square", 0.06); },
  chain:  (n) => [523, 659, 784, 1047].slice(0, 2 + n)
                    .forEach((f, i) => tone(f, i * 0.08, 0.2, "triangle", 0.1)),
  win:    () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.13, 0.42, "triangle", 0.12)),
  lose:   () => [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.18, 0.45, "sine", 0.11)),
};
