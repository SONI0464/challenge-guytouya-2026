import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Trophy } from "lucide-react";

const RIBERE = "#590974";
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const minutes = (time) => { const [h, m] = time.split(/\D+/).map(Number); return h * 60 + (m || 0); };

export const LIVE_CSS = `
.in-l{animation:inl .8s cubic-bezier(.16,1,.3,1) both}.in-r{animation:inr .8s cubic-bezier(.16,1,.3,1) both}
.in-p{animation:inp .7s cubic-bezier(.34,1.56,.64,1) both}.in-u{animation:inu .8s cubic-bezier(.16,1,.3,1) both;transform-origin:bottom}
.beat{animation:beat 1.4s ease-in-out infinite}.float{animation:float 3s ease-in-out infinite}
.dot{animation:dot 1.4s ease-out infinite}.turn{animation:turn 60s linear infinite;transform-origin:center}
.lift{transition:transform .35s cubic-bezier(.16,1,.3,1),box-shadow .35s}.lift:hover{transform:translateY(-4px);box-shadow:0 12px 28px -12px rgba(89,9,116,.35)}
.roll{transition:left 1.8s cubic-bezier(.3,.7,.2,1),width 1.8s cubic-bezier(.3,.7,.2,1)}.roll svg{transition:transform 1.8s cubic-bezier(.3,.7,.2,1)}
@keyframes inl{from{transform:translateX(-90px) rotate(-12deg);opacity:0}}
@keyframes inr{from{transform:translateX(90px) rotate(12deg);opacity:0}}
@keyframes inp{from{transform:scale(0);opacity:0}}
@keyframes inu{from{transform:scaleY(0)}}
@keyframes beat{50%{transform:scale(1.14)}}
@keyframes float{50%{transform:translateY(-7px)}}
@keyframes dot{from{box-shadow:0 0 0 0 rgba(128,7,199,.55)}to{box-shadow:0 0 0 9px rgba(128,7,199,0)}}
@keyframes turn{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.in-l,.in-r,.in-p,.in-u,.beat,.float,.dot,.turn{animation:none}.lift,.roll,.roll svg{transition:none}}`;

// Logos officiels des clubs (site de la FFF), reconnus d'après le nom de l'équipe
const CLUBS = [
  [/coteaux/, 561145], [/euskadi/, 564639], [/asmur|mazeres/, 524114], [/gelos/, 513185],
  [/nay f/, 548286], [/\bnay\b/, 540446], [/fameb|morlaas/, 581319], [/fcvo|vallee de l.ousse/, 525410],
  [/haut bearn/, 534829], [/\bgan\b|gantois/, 533039], [/taron/, 537723], [/fc ?3 ?a\b/, 552644],
  [/coeur d[ue] bearn/, 565272], [/enclaves/, 560635], [/pontacq/, 532157], [/esman/, 550698], [/^uj\b|jurancon/, 505876],
];
export const clubLogo = (name = "") => {
  const key = name.toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const club = CLUBS.find(([re]) => re.test(key));
  return club ? `https://cdn-transverse.azureedge.net/phlogos/BC${club[1]}.jpg` : "";
};

// Dans les cartes : logos qui arrivent des côtés, scores qui sautent, barres qui grandissent
const MOVES = {
  left: [{ transform: "translateX(-70px)", opacity: 0 }, { transform: "none", opacity: 1 }],
  right: [{ transform: "translateX(70px)", opacity: 0 }, { transform: "none", opacity: 1 }],
  pop: [{ transform: "scale(0)" }, { transform: "scale(1.18)", offset: 0.6 }, { transform: "none" }],
  grow: [{ transform: "scaleX(0)" }, { transform: "none" }],
};
export const useEntrances = (ref, deps, ready) => {
  useLayoutEffect(() => {
    if (!ref.current || !ready || calm() || !ref.current.animate) return undefined;
    const run = (el) =>
      el.animate(MOVES[el.dataset.in], { duration: 750, delay: 180 + Number(el.dataset.d || 0) * 60, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" });
    const io = new IntersectionObserver((all) => all.filter((e) => e.isIntersecting).forEach((e) => { run(e.target); io.unobserve(e.target); }));
    ref.current.querySelectorAll("[data-in]").forEach((el) => (el.getBoundingClientRect().top < window.innerHeight ? run(el) : io.observe(el)));
    return () => io.disconnect();
  }, [...deps, ready]);
};

const Ball = ({ size, turn = 0 }) => (
  <svg viewBox="-10 -10 20 20" width={size} height={size} aria-hidden="true" style={{ transform: `rotate(${turn}deg)` }}>
    <circle r="9.4" fill="#fff" stroke={RIBERE} strokeWidth=".8" />
    <path d="M0-4 3.8-1.2 2.4 3.2-2.4 3.2-3.8-1.2Z" fill={RIBERE} />
    <path d="M0-4V-9M3.8-1.2 8.6-2.8M2.4 3.2 5.3 7.3M-2.4 3.2-5.3 7.3M-3.8-1.2-8.6-2.8" stroke={RIBERE} strokeWidth="1.3" />
  </svg>
);

// Le ballon avance vers le but au fil des matchs joués
const Progress = ({ done, total, goals }) => {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setAt(done / total), 250);
    return () => clearTimeout(timer);
  }, [done, total]);
  return (
    <div className="mt-6">
      <div className="flex items-end gap-2">
        <div className="relative flex-1 h-8">
          <span className="absolute inset-x-0 bottom-0 h-1.5 rounded-full bg-white/25" />
          <span className="roll absolute left-0 bottom-0 h-1.5 rounded-full bg-white" style={{ width: `${at * 100}%` }} />
          <span className="roll absolute bottom-1.5" style={{ left: `calc(${at} * (100% - 26px))` }}><Ball size={26} turn={at * 1440} /></span>
        </div>
        <svg viewBox="0 0 44 34" width="44" height="34" aria-hidden="true" fill="none" stroke="#fff">
          <path d="M10 3V33M18 3V33M26 3V33M34 3V33M2 11H42M2 19H42M2 27H42" strokeWidth=".8" opacity=".6" />
          <path d="M2 34V2H42V34" strokeWidth="3" />
        </svg>
      </div>
      <p className="mt-2.5 font-semibold n">
        {done} match{done > 1 ? "s" : ""} joué{done > 1 ? "s" : ""} sur {total}, {goals} but{goals > 1 ? "s" : ""}
      </p>
    </div>
  );
};

export const nextMatches = (matches) => {
  const open = matches.filter((m) => !m.played && m.homeId && m.awayId);
  const first = Math.min(...open.map((m) => minutes(m.time)));
  return open.filter((m) => minutes(m.time) === first);
};

// L'affiche des prochains matchs, qui défile toute seule
const NextUp = ({ list, teams, Logo }) => {
  const [i, setI] = useState(0);
  const [pause, setPause] = useState(false);
  useEffect(() => {
    if (pause || calm() || list.length < 2) return undefined;
    const timer = setInterval(() => setI((n) => n + 1), 3800);
    return () => clearInterval(timer);
  }, [pause, list.length]);
  const m = list[i % list.length];
  const team = (id, side) => (
    <div className={`${side} flex-1 min-w-0 flex flex-col items-center gap-2 text-center`}>
      <Logo team={teams[id]} size={68} />
      <span className="font-bold leading-tight">{teams[id].name}</span>
    </div>
  );
  return (
    <div className="bg-white text-[#2A2A2E] rounded-3xl px-4 pt-4 pb-3 overflow-hidden" onMouseEnter={() => setPause(true)} onMouseLeave={() => setPause(false)}>
      <p className="flex items-center gap-2.5 font-semibold text-sm">
        <span className="dot w-2.5 h-2.5 rounded-full bg-[#8007C7]" /> À suivre
        <span className="ml-auto">{m.pitch}</span>
      </p>
      <div key={m.id} className="flex items-center gap-2 my-4" style={{ minHeight: 112 }}>
        {team(m.homeId, "in-l")}
        <span className="in-p shrink-0 text-center">
          <span className="beat d block text-4xl t-bar">VS</span>
          <span className="d n block text-lg t-dark mt-1">{m.time}</span>
        </span>
        {team(m.awayId, "in-r")}
      </div>
      <div className="flex justify-center">
        {list.map((x, n) => (
          <button key={x.id} onClick={() => { setI(n); setPause(true); }} aria-label={`Voir ${teams[x.homeId].name} contre ${teams[x.awayId].name}`} className="p-2">
            <span className={`block h-2 rounded-full transition-all ${n === i % list.length ? "w-6 b-bar" : "w-2 bg-[#CFA3DE]"}`} />
          </button>
        ))}
      </div>
    </div>
  );
};

const Shirt = ({ num }) => (
  <svg viewBox="0 0 64 60" width="66" height="62" role="img" aria-label={`Numéro ${num}`}>
    <path d="M20 3 4 13l7 15 7-4v33h28V24l7 4 7-15L44 3c-3 6-21 6-24 0Z" fill="#fff" stroke="#D9B3F0" strokeWidth="2" strokeLinejoin="round" />
    <text x="32" y="43" textAnchor="middle" fontSize="23" fontWeight="800" fill={RIBERE}>{num}</text>
  </svg>
);

// Trois marches qui poussent, du troisième au premier
const Podium = ({ places }) => (
  <div className="flex items-end justify-center gap-2" style={{ minHeight: 236 }}>
    {[1, 0, 2].map((n) => places[n] && (
      <div key={n} className="flex-1 min-w-0 max-w-[150px] text-center">
        <div className="in-p" style={{ animationDelay: `${1.05 - n * 0.25}s` }}>
          <span className={`inline-block ${n === 0 ? "float" : ""}`}>{places[n].top}</span>
          <p className="font-bold text-sm leading-tight mt-1.5 break-words">{places[n].name}</p>
          {places[n].detail && <p className="text-sm leading-tight mt-0.5">{places[n].detail}</p>}
        </div>
        <div className="in-u mt-2.5 rounded-t-2xl bg-white t-bar d text-3xl flex justify-center pt-2" style={{ height: [104, 72, 50][places[n].rank - 1], animationDelay: `${0.75 - n * 0.25}s` }}>
          {places[n].rank}
        </div>
      </div>
    ))}
  </div>
);

export const Band = ({ title, page, t, Logo }) => {
  const played = t.matches.filter((m) => m.played);
  const next = useMemo(() => nextMatches(t.matches), [t.matches]);
  let places = [];
  if (page === "stats")
    places = t.scorers.slice(0, 3).map((s) => ({ rank: s.rank, top: <Shirt num={s.num} />, name: `${s.goals} but${s.goals > 1 ? "s" : ""}`, detail: s.team.name }));
  if (page === "finals" && t.ranking[0])
    places = t.ranking.slice(0, 3).filter(Boolean).map((id, i) => ({ rank: i + 1, top: <span className="block bg-white rounded-2xl p-1.5"><Logo team={t.teams[id]} size={60} /></span>, name: t.teams[id].name }));
  const small = page === "rules" || page === "admin";
  return (
    <div className="b-bar text-white relative overflow-hidden">
      <svg className="turn absolute pointer-events-none" viewBox="-100 -100 200 200" width="620" height="620" aria-hidden="true"
        style={{ right: -180, top: -170, opacity: 0.16 }} fill="none" stroke="#fff" strokeWidth="1.2">
        <circle r="98" /><circle r="52" /><circle r="3" fill="#fff" />
        <path d="M-98 0H98M0-98V-52M0 52V98" />
      </svg>
      <div className={`relative max-w-5xl mx-auto px-4 pt-5 ${places.length ? "" : "pb-9"} ${small ? "" : "md:grid md:grid-cols-2 md:gap-10 md:items-end"}`}>
        <div className={places.length ? "pb-7 md:pb-9" : ""}>
          <h2 className="d" style={{ fontSize: "clamp(34px, 6vw, 56px)", lineHeight: 1.02, letterSpacing: "-.035em" }}>
            {title.map((line, i) => <span key={line} className="word"><span style={{ animationDelay: `${i * 0.1}s` }}>{line}</span></span>)}
          </h2>
          {!small && <Progress done={played.length} total={t.matches.length} goals={played.reduce((n, m) => n + m.h + m.a, 0)} />}
        </div>
        {!small && (
          <div className={places.length ? "" : page === "matches" ? "mt-6 md:mt-0" : "hidden md:block"}>
            {places.length ? <Podium places={places} />
              : next.length ? <NextUp list={next} teams={t.teams} Logo={Logo} />
              : <p className="flex items-center gap-4 text-xl font-bold"><span className="float"><Trophy size={64} /></span> Tous les matchs sont joués.</p>}
          </div>
        )}
      </div>
    </div>
  );
};

// Victoire, nul ou défaite, match après match
export const formOf = (matches, stage) => {
  const form = {};
  matches.filter((m) => m.stage === stage && m.played).forEach((m) => {
    [[m.homeId, m.h - m.a], [m.awayId, m.a - m.h]].forEach(([id, d]) => (form[id] = form[id] || []).push(d > 0 ? "V" : d < 0 ? "D" : "N"));
  });
  return form;
};
const LOOK = { V: "b-bar text-white", N: "bg-[#FFC44D] text-[#4A2C00]", D: "bg-[#D42A2A] text-white" };
export const Form = ({ list = [] }) => (
  <span className="flex gap-1">
    {list.map((r, i) => (
      <span key={i} data-in="pop" data-d={i + 2} title={{ V: "Victoire", N: "Nul", D: "Défaite" }[r]}
        className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center ${LOOK[r]}`}>{r}</span>
    ))}
  </span>
);

export const Bar = ({ part, rank = 0 }) => (
  <span className="block h-1.5 rounded-full b-soft overflow-hidden mt-1.5">
    <span data-in="grow" data-d={Math.min(rank, 8)} className="block h-full rounded-full b-bar"
      style={{ width: `${Math.max(0, part) * 100}%`, transformOrigin: "left", transition: "width .8s cubic-bezier(.16,1,.3,1)" }} />
  </span>
);
