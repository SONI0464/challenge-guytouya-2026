import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

// Toutes les animations de l'appli. Rien ne bouge si le téléphone demande moins d'animations.
const VIF = "#8007C7";
const RIBERE = "#590974";
const LILAS = "#D9B3F0";
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const OUT = "cubic-bezier(.16,1,.3,1)";

// Les cartes montent quand elles arrivent à l'écran
export const useReveal = (ref, deps, ready = true) => {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || !ready || calm() || !root.animate) return undefined;
    const rise = (el, i) =>
      el.animate(
        [{ opacity: 0, transform: "translateY(36px) scale(.97)" }, { opacity: 1, transform: "none" }],
        { duration: 650, delay: i * 70, easing: OUT, fill: "backwards" }
      );
    const later = [];
    let n = 0;
    root.querySelectorAll("[data-r]").forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight) rise(el, Math.min(n++, 9));
      else later.push(el);
    });
    const io = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e, i) => { rise(e.target, i); io.unobserve(e.target); });
    });
    later.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [...deps, ready]);
};

// Les équipes glissent vers leur nouvelle place quand le classement change
export const useFlip = (ref) => {
  const old = useRef({});
  useLayoutEffect(() => {
    if (!ref.current) return;
    const next = {};
    ref.current.querySelectorAll("[data-flip]").forEach((el) => {
      const key = el.dataset.flip;
      const [x, y] = [el.offsetLeft, el.offsetTop];
      next[key] = [x, y];
      const was = old.current[key];
      if (was && (was[0] !== x || was[1] !== y) && !calm() && el.animate)
        el.animate(
          [{ transform: `translate(${was[0] - x}px,${was[1] - y}px)`, background: "#F6ECFC" }, { transform: "none" }],
          { duration: 800, easing: OUT }
        );
    });
    old.current = next;
  });
};

// Un chiffre qui saute quand il change
export const Num = ({ value }) => {
  const ref = useRef(null);
  const old = useRef(value);
  useLayoutEffect(() => {
    if (old.current !== value && !calm() && ref.current.animate)
      ref.current.animate(
        [{ transform: "translateY(-90%) scale(1.6)", opacity: 0 }, { transform: "translateY(12%) scale(1.15)", opacity: 1, offset: 0.55 }, { transform: "none" }],
        { duration: 600, easing: "ease-out" }
      );
    old.current = value;
  }, [value]);
  return <span ref={ref} className="inline-block">{value}</span>;
};

// Annonce un but ou un nouveau score reçu en direct
export const useGoals = (matches, teams, ready) => {
  const old = useRef(null);
  const [goal, setGoal] = useState(null);
  useEffect(() => {
    if (!ready) return;
    const now = {};
    let news = null;
    matches.forEach((m) => {
      now[m.id] = m.played ? { h: m.h, a: m.a, teams: m.homeId + m.awayId } : null;
      const was = old.current && old.current[m.id];
      if (!old.current || !m.played || news) return;
      const base = { key: `${m.id}-${m.h}-${m.a}`, home: teams[m.homeId], away: teams[m.awayId], h: m.h, a: m.a };
      if (!was) news = { ...base, title: "Score" };
      else if (was.teams === now[m.id].teams && m.h >= was.h && m.a >= was.a && m.h + m.a === was.h + was.a + 1)
        news = { ...base, title: "BUT !" };
    });
    old.current = now;
    if (news) setGoal(news);
  }, [matches, teams, ready]);
  useEffect(() => {
    if (!goal) return undefined;
    const timer = setTimeout(() => setGoal(null), 4200);
    return () => clearTimeout(timer);
  }, [goal]);
  return goal;
};

export const GoalBanner = ({ goal }) =>
  goal && (
    <div key={goal.key} role="status" className="goal fixed inset-x-3 z-30 mx-auto max-w-lg rounded-2xl text-white overflow-hidden flex items-center gap-3 pl-4 pr-5 py-3"
      style={{ bottom: 84, background: VIF }}>
      <svg className="goal-ball shrink-0" viewBox="-10 -10 20 20" width="38" height="38" aria-hidden="true">
        <circle r="9.4" fill="#fff" />
        <path d="M0-4 3.8-1.2 2.4 3.2-2.4 3.2-3.8-1.2Z" fill={RIBERE} />
        <path d="M0-4V-9M3.8-1.2 8.6-2.8M2.4 3.2 5.3 7.3M-2.4 3.2-5.3 7.3M-3.8-1.2-8.6-2.8" stroke={RIBERE} strokeWidth="1.3" />
      </svg>
      <span className="d text-2xl whitespace-nowrap">{goal.title}</span>
      <span className="ml-auto text-right font-semibold text-sm leading-snug min-w-0">
        {goal.home?.name} <b className="n text-lg">{goal.h} - {goal.a}</b> {goal.away?.name}
      </span>
    </div>
  );

// Confettis aux couleurs du club pour le vainqueur
export const Confetti = () => {
  const ref = useRef(null);
  useEffect(() => {
    if (calm()) return undefined;
    const cv = ref.current;
    const [w, h] = [(cv.width = window.innerWidth), (cv.height = window.innerHeight)];
    const c = cv.getContext("2d");
    const bits = Array.from({ length: 130 }, (_, i) => ({
      x: w * Math.random(), y: -20 - Math.random() * h * 0.5, v: 170 + Math.random() * 190,
      s: 5 + Math.random() * 6, r: Math.random() * 6, k: [VIF, RIBERE, LILAS][i % 3],
    }));
    let raf;
    const t0 = performance.now();
    const draw = (now) => {
      const t = (now - t0) / 1000;
      c.clearRect(0, 0, w, h);
      bits.forEach((b) => {
        c.save();
        c.translate(b.x + Math.sin(t * 2 + b.r) * 24, b.y + b.v * t);
        c.rotate(b.r + t * 3);
        c.scale(1, Math.cos(t * 5 + b.r));
        c.fillStyle = b.k;
        c.fillRect(-b.s / 2, -b.s, b.s, b.s * 1.7);
        c.restore();
      });
      if (t < 8) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="fixed inset-0 z-10 pointer-events-none" />;
};

// --- LE MATCH DE L'ACCUEIL ---
// Terrain : x de -1 à 1, y de 0 (devant) à 1 (ligne de but), z = hauteur.
const NUMS = [7, 10, 9, 11, 8];
// Chaque étape : à qui va le ballon, où vont les 5 joueurs, hauteur de la passe
const PLAYS = [
  [
    [1, [[-0.75, 0.2], [0, 0.1], [0.12, 0.5], [0.75, 0.25], [-0.3, 0.28]]],
    [0, [[-0.78, 0.42], [-0.02, 0.2], [0.2, 0.55], [0.7, 0.38], [-0.3, 0.4]], 0],
    [4, [[-0.72, 0.6], [0.05, 0.3], [0.25, 0.6], [0.68, 0.5], [-0.35, 0.52]], 0],
    [0, [[-0.66, 0.84], [0.1, 0.42], [0.2, 0.68], [0.6, 0.62], [-0.3, 0.6]], 0],
    [2, [[-0.62, 0.86], [0.1, 0.5], [0.08, 0.8], [0.46, 0.74], [-0.25, 0.66]], 0.3],
    ["shot", 0.17, 0.11],
  ],
  [
    [4, [[-0.7, 0.25], [0.25, 0.22], [-0.05, 0.55], [0.72, 0.3], [-0.25, 0.1]]],
    [1, [[-0.66, 0.4], [0.3, 0.32], [-0.1, 0.62], [0.78, 0.46], [-0.2, 0.22]], 0],
    [3, [[-0.6, 0.52], [0.34, 0.44], [-0.12, 0.68], [0.74, 0.62], [-0.15, 0.32]], 0.16],
    [1, [[-0.5, 0.64], [0.3, 0.62], [-0.14, 0.76], [0.66, 0.74], [-0.1, 0.42]], 0],
    ["shot", -0.18, 0.14],
  ],
  [
    [0, [[-0.6, 0.12], [0.05, 0.26], [0, 0.5], [0.66, 0.3], [0.3, 0.12]]],
    [3, [[-0.6, 0.26], [0.02, 0.36], [-0.05, 0.58], [0.74, 0.5], [0.3, 0.24]], 0.36],
    [2, [[-0.5, 0.42], [-0.12, 0.5], [0.12, 0.66], [0.66, 0.62], [0.28, 0.36]], 0],
    [1, [[-0.42, 0.56], [-0.22, 0.68], [0.2, 0.72], [0.6, 0.7], [0.24, 0.46]], 0],
    ["shot", -0.17, 0.05],
  ],
];
const DEF = [[-0.5, 0.62], [-0.15, 0.7], [0.22, 0.66], [0.56, 0.62]];
const PASS = 0.7;
const HOLD = 0.4;
const SHOT = 0.42;
const PARTY = 2.6;
const BACK = 1.1;
const ease = (u) => u * u * (3 - 2 * u);
const clamp = (u) => Math.max(0, Math.min(1, u));
const mix = (a, b, u) => a + (b - a) * u;

export const HeroMatch = () => {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    const c = cv.getContext("2d");
    let W = 0; let H = 0; let cx = 0; let hw = 0; let near = 0; let deep = 0;
    const size = () => {
      const box = cv.parentElement.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = box.width; H = box.height;
      cv.width = W * dpr; cv.height = H * dpr;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const wide = W >= 768;
      cx = wide ? W / 2 + Math.min(W, 1024) * 0.25 : W / 2;
      hw = wide ? Math.min(W * 0.3, 330) : W * 0.56;
      near = H - (wide ? 96 : 78);
      deep = wide ? Math.min(H - 215, 400) : 205;
    };
    // Perspective : tout rapetisse vers le but
    const P = (x, y, z = 0) => {
      const s = 1 / (1 + 0.8 * y);
      return [cx + x * hw * s, near - deep * (0.5 * y + (0.5 * (1 - s)) / (1 - 1 / 1.8)) - z * hw * s, s];
    };
    const path = (pts) => { c.beginPath(); pts.forEach((p, i) => c[i ? "lineTo" : "moveTo"](...P(...p).slice(0, 2))); };
    const arc = (x, y, r, a, b) => Array.from({ length: 25 }, (_, i) => { const t = mix(a, b, i / 24); return [x + r * Math.cos(t), y + r * 0.62 * Math.sin(t)]; });

    const pitch = (hit, since) => {
      for (let i = 0; i < 8; i += 2) {
        path([[-1, i / 8], [1, i / 8], [1, (i + 1) / 8], [-1, (i + 1) / 8]]);
        c.fillStyle = "rgba(255,255,255,.045)"; c.fill();
      }
      c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1.6; c.lineJoin = "round";
      [
        [[-1, 0], [-1, 1], [1, 1], [1, 0], [-1, 0]],
        [[-0.55, 1], [-0.55, 0.7], [0.55, 0.7], [0.55, 1]],
        [[-0.36, 1], [-0.36, 0.88], [0.36, 0.88], [0.36, 1]],
        arc(0, 0.7, 0.18, Math.PI, 2 * Math.PI),
        arc(0, 0, 0.3, 0, Math.PI),
      ].forEach((l) => { path(l); c.stroke(); });
      // Le filet se gonfle quand le ballon entre
      const push = hit ? Math.exp(-since * 3.2) * Math.cos(since * 13) * 0.09 : 0;
      const net = (u, v) => {
        const d = hit ? Math.exp(-((u - hit[0]) ** 2) * 90 - (v - hit[1]) ** 2 * 60) : 0;
        return [u, 1.06 + push * d * 2, v + push * d * 0.6];
      };
      c.strokeStyle = "rgba(255,255,255,.4)"; c.lineWidth = 0.8;
      for (let i = 0; i <= 12; i++) { const u = -0.26 + (0.52 * i) / 12; path([0, 0.05, 0.1, 0.15, 0.2].map((v) => net(u, v))); c.stroke(); }
      for (let j = 0; j <= 5; j++) { path(Array.from({ length: 13 }, (_, i) => net(-0.26 + (0.52 * i) / 12, j * 0.04))); c.stroke(); }
      c.strokeStyle = "#fff"; c.lineWidth = 3.2;
      path([[-0.26, 1, 0], [-0.26, 1, 0.24], [0.26, 1, 0.24], [0.26, 1, 0]]); c.stroke();
    };

    const shadow = (x, y, r, a = 0.3) => {
      const [sx, sy, s] = P(x, y);
      c.fillStyle = `rgba(20,0,30,${a})`;
      c.beginPath(); c.ellipse(sx, sy, r * s, r * s * 0.42, 0, 0, 7); c.fill();
    };
    const player = (x, y, num, fill, ink, hop = 0) => {
      const r = Math.max(14, hw * 0.062);
      shadow(x, y, r);
      const [sx, sy, s] = P(x, y, hop);
      const R = r * (0.35 + 0.65 * s) * 1.12;
      c.fillStyle = fill; c.beginPath(); c.arc(sx, sy - R, R, 0, 7); c.fill();
      if (fill !== "#fff") { c.strokeStyle = LILAS; c.lineWidth = 1.5; c.stroke(); }
      if (num) {
        c.fillStyle = ink; c.font = `800 ${R * 1.02}px Inter, system-ui, sans-serif`;
        c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(num, sx, sy - R + 0.5);
      }
    };
    const ballAt = (b, spin) => {
      shadow(b[0], b[1], 8, 0.4);
      const [sx, sy, s] = P(...b);
      const R = Math.max(6.5, hw * 0.034) * (0.4 + 0.6 * s) * 1.1;
      c.save(); c.translate(sx, sy - R); c.rotate(spin);
      c.fillStyle = "#fff"; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
      c.strokeStyle = RIBERE; c.lineWidth = 1; c.stroke();
      c.fillStyle = RIBERE; c.beginPath();
      for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5 - Math.PI / 2; c.lineTo(R * 0.44 * Math.cos(a), R * 0.44 * Math.sin(a)); }
      c.fill(); c.beginPath();
      for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5 - Math.PI / 2; c.moveTo(R * 0.44 * Math.cos(a), R * 0.44 * Math.sin(a)); c.lineTo(R * Math.cos(a), R * Math.sin(a)); }
      c.stroke(); c.restore();
    };

    const def = DEF.map((d) => [...d]);
    let gk = 0; let play = 0; let t = 0; let spin = 0; let bits = []; let trail = [];
    const foot = (p) => [p[0] + 0.045, p[1] - 0.02, 0];

    const frame = (dt) => {
      t += dt;
      const steps = PLAYS[play];
      const passes = steps.length - 2;
      const tShot = HOLD + passes * (PASS + HOLD);
      const tGoal = tShot + SHOT;
      const [, gx, gz] = steps[steps.length - 1];
      const last = steps[passes];
      let men; let ball; let hit = null; let since = 0; let scorer = -1;
      if (t < tShot) {
        const k = t < HOLD ? 0 : 1 + Math.min(passes - 1, Math.floor((t - HOLD) / (PASS + HOLD)));
        if (!k) { men = steps[0][1]; ball = foot(men[steps[0][0]]); }
        else {
          const at = t - HOLD - (k - 1) * (PASS + HOLD);
          const [a, b] = [steps[k - 1], steps[k]];
          men = a[1].map((p, i) => { const u = ease(clamp(at / (PASS + 0.15))); return [mix(p[0], b[1][i][0], u), mix(p[1], b[1][i][1], u)]; });
          const u = clamp(at / PASS);
          const from = foot(a[1][a[0]]);
          const to = foot(men[b[0]]);
          const e = 1 - (1 - u) ** 1.6;
          ball = [mix(from[0], to[0], e), mix(from[1], to[1], e), 4 * (b[2] || 0) * u * (1 - u)];
        }
      } else {
        const u = clamp((t - tShot) / SHOT);
        const from = foot(last[1][last[0]]);
        since = Math.max(0, t - tGoal);
        const drop = clamp(since / 0.5);
        ball = [mix(from[0], gx, u), mix(from[1], 1.05, u), u < 1 ? gz * u + 0.05 * Math.sin(u * Math.PI) : gz * (1 - drop * drop)];
        scorer = last[0];
        const star = last[1][scorer];
        const run = ease(clamp((since - 0.15) / 0.8));
        men = last[1].map((p, i) => (i === scorer ? p : [mix(p[0], star[0] + (p[0] - star[0]) * 0.3 + (p[0] < star[0] ? -0.08 : 0.08), run), mix(p[1], star[1] + (p[1] - star[1]) * 0.35, run)]));
        if (since > 0) hit = [gx, gz];
        if (since > 0 && since <= dt)
          bits = Array.from({ length: 60 }, (_, i) => ({ x: gx, y: 1, vx: (Math.random() - 0.5) * 520, vy: -130 - Math.random() * 330, r: Math.random() * 6, k: ["#fff", LILAS, VIF][i % 3] }));
      }
      // Retour en place avant l'action suivante
      const back = clamp((since - PARTY) / BACK);
      const next = PLAYS[(play + 1) % PLAYS.length][0];
      if (back) {
        men = men.map((p, i) => [mix(p[0], next[1][i][0], ease(back)), mix(p[1], next[1][i][1], ease(back))]);
        const to = foot(next[1][next[0]]);
        ball = [mix(ball[0], to[0], ease(back)), mix(ball[1], to[1], ease(back)), 0.5 * Math.sin(back * Math.PI)];
        hit = null;
      }
      const lag = 1 - Math.exp(-dt * 3);
      def.forEach((d, i) => {
        d[0] += (mix(DEF[i][0], ball[0], 0.3) - d[0]) * lag;
        d[1] += (Math.min(0.88, mix(DEF[i][1], ball[1] + 0.12, 0.4)) - d[1]) * lag;
      });
      const dive = t > tShot && since < 1 ? gx * 0.45 : ball[0] * 0.14;
      gk += (dive - gk) * (1 - Math.exp(-dt * 6));
      spin += dt * (t > tShot && since < 0.4 ? 16 : 5);

      c.clearRect(0, 0, W, H);
      pitch(hit, since);
      trail = [ball, ...trail].slice(0, 12);
      if (ball[1] > 1) ballAt(ball, spin);
      const all = [
        ...def.map((d) => [d[1], () => player(d[0], d[1], 0, VIF)]),
        [0.96, () => player(gk, 0.96, 1, VIF, "#fff")],
        ...men.map((p, i) => {
          const joy = scorer >= 0 && since > 0.2 && !back;
          const hop = joy ? Math.abs(Math.sin(since * 7 + i)) * 0.07 : 0;
          return [p[1], () => player(p[0], p[1], NUMS[i], "#fff", RIBERE, hop)];
        }),
      ];
      if (ball[1] <= 1) {
        all.push([ball[1], () => {
          trail.forEach((b, i) => {
            const [sx, sy, s] = P(...b);
            c.fillStyle = `rgba(255,255,255,${0.22 * (1 - i / 12)})`;
            c.beginPath(); c.arc(sx, sy - 6 * s, 6 * s * (1 - i / 14), 0, 7); c.fill();
          });
          ballAt(ball, spin);
        }]);
      }
      all.sort((a, b) => b[0] - a[0]).forEach(([, draw]) => draw());

      if (since > 0 && since < PARTY) {
        const [ox, oy] = P(gx, 1, 0.1);
        bits.forEach((b) => {
          c.save(); c.globalAlpha = clamp((PARTY - since) / 0.8);
          c.translate(ox + b.vx * since * 0.75, oy + b.vy * since + 190 * since * since);
          c.rotate(b.r + since * 5); c.fillStyle = b.k; c.fillRect(-3, -5, 6, 10); c.restore();
        });
        const inn = clamp(since / 0.35);
        const sc = 1 + 1.4 * (1 - inn) ** 3 + 0.04 * Math.sin(since * 9);
        const [tx, ty] = P(0, 0.34);
        c.save(); c.globalAlpha = inn * clamp((PARTY - since) / 0.35);
        c.translate(tx, ty); c.rotate(-0.06); c.scale(sc, sc);
        c.font = `800 ${hw * 0.42}px Inter, system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
        c.lineJoin = "round"; c.strokeStyle = RIBERE; c.lineWidth = hw * 0.07; c.strokeText("BUT !", 0, 0);
        c.fillStyle = "#fff"; c.fillText("BUT !", 0, 0); c.restore();
      }
      if (back === 1) { play = (play + 1) % PLAYS.length; t = 0; trail = []; }
    };

    size();
    let raf = 0; let prev = 0;
    const loop = (now) => { frame(Math.min(0.05, prev ? (now - prev) / 1000 : 0.016)); prev = now; raf = requestAnimationFrame(loop); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; prev = 0; };
    const still = calm();
    const ro = new ResizeObserver(() => { size(); frame(0); });
    ro.observe(cv.parentElement);
    const io = new IntersectionObserver(([e]) => { if (still) return; if (e.isIntersecting && !raf) raf = requestAnimationFrame(loop); else if (!e.isIntersecting) stop(); });
    io.observe(cv);
    return () => { stop(); io.disconnect(); ro.disconnect(); };
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none" />;
};
