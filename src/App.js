import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight, CalendarDays, ChevronLeft, Cloud, FileText, GitMerge, ListOrdered, Loader2, Medal,
  Lock, Shield, Target, Trophy, Unlock, Users, X,
} from "lucide-react";
import "./styles.css";
import { initializeApp } from "firebase/app";
import {
  browserLocalPersistence, browserSessionPersistence, indexedDBLocalPersistence, initializeAuth,
  onAuthStateChanged, signInWithEmailAndPassword, signOut,
} from "firebase/auth";
import {
  doc, FieldPath, initializeFirestore, onSnapshot, persistentLocalCache, persistentMultipleTabManager, setDoc,
} from "firebase/firestore";
import { buildTournament, CLUB_LOGO, PITCHES, scorerEntries, scorerTotal } from "./tournament";
import { Confetti, GoalBanner, HeroMatch, Num, useFlip, useGoals, useReveal } from "./motion";
import { Band, Bar, clubLogo, Form, formOf, LIVE_CSS, nextMatches, useEntrances } from "./live";

const app = initializeApp({
  apiKey: "AIzaSyBu7CLCQKuXHpidQmeTsPC4ms7xOJxEA8Y",
  authDomain: "challenge-guy-touya.firebaseapp.com",
  projectId: "challenge-guy-touya",
  storageBucket: "challenge-guy-touya.firebasestorage.app",
  messagingSenderId: "143466489536",
  appId: "1:143466489536:web:4b035edd0da24a0e6eef25",
});
const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence],
});
// Les derniers scores restent dans le téléphone : affichage immédiat, même avec peu de réseau
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});

// --- RÉGLAGES ---
const EDITION = 2027;
const SPLASH_MS = 1000; // durée de l'écran sponsor (1000 = 1 seconde)
// Seules ces adresses utilisent les vraies données. Les autres sont des versions de test.
const PUBLIC_HOSTS = ["challengeguytouya2027.vercel.app", "tournoi-fclr-2026.vercel.app"];
const IS_TEST = !PUBLIC_HOSTS.includes(window.location.hostname);
const DATA_ID = `challenge-touya-${EDITION}${IS_TEST ? "-test" : ""}`;
const RULES = ["https://i.imgur.com/aNrihQ7.png", "https://i.imgur.com/uMqvtLz.png"];

const imgur = (id) => `https://i.imgur.com/${id}.png`;
const SPONSORS = [
  ["Nueno Trucks Pyrénées", "gsTY5B8", "https://www.ntp-nueno-pau.fr/"],
  ["Bazarland", "PMbVMAk", "https://www.bazarland.fr"],
  ["Gitem", "2p97Yqh", "https://www.gitem.fr/"],
  ["Intermarché", "tJhHAtM", "https://www.intermarche.com/magasins/01060/bordes-64510/infos-pratiques"],
  ["Sport R", "93uykTI", "https://www.sportr.fr/"],
  ["7 Radio", "00kdI5S", "https://www.7radio.fr/"],
  ["L'Orange Bleue", "RpvxftE", "https://www.lorangebleue.fr/clubs/pau-est-assat/"],
  ["Bernède Ramonage", "6Ao1H2R", "https://bernede-ramonage.fr/"],
  ["Horticulture Poumès", "tpc0eYQ", "https://www.facebook.com/horticulturepoumes/"],
  ["Maxi Literie", "UioObpd", "https://www.maxiliterie.fr/"],
  ["Manuel Parcs et Jardins", "kM3SdGB", "https://www.pagesjaunes.fr/pros/61179846"],
  ["Auto École Dominique", "sDXAQDu", "https://autoecoledominique.com/"],
  ["Rambo Construction", "bEgEYIV", "https://rambo-construction.fr/"],
].map(([name, img, link]) => ({ name, img: imgur(img), link }));
const PITCH_LOGOS = [0, 1, 3, 2].map((i) => SPONSORS[i].img);

// Charte FC La Ribère : Violet Ribère et Violet vif
const RIBERE = "#590974";
const VIF = "#8007C7";
// Une couleur par catégorie, pour ne jamais les confondre
const THEMES = {
  U11: { bar: VIF, dark: RIBERE, soft: "#F6ECFC", line: "#D9B3F0", second: RIBERE },
  U13: { bar: RIBERE, dark: RIBERE, soft: "#F4E8F8", line: "#CFA3DE", second: VIF },
};
const INFOS = {
  U11: ["16 équipes", "Début à 9h00"],
  U13: ["12 équipes", "Début à 15h20"],
};
const vars = (id) =>
  Object.fromEntries(Object.entries(THEMES[id]).map(([k, v]) => [`--${k}`, v]));

const CSS = `
body{margin:0;background:#FBF9FC;color:#2A2A2E;font-family:Inter,system-ui,sans-serif}
.d{font-weight:800;letter-spacing:-.025em}
.n{font-variant-numeric:tabular-nums}
.t-bar{color:var(--bar)}.t-dark{color:var(--dark)}.b-bar{background:var(--bar)}.b-second{background:var(--second)}.b-soft{background:var(--soft)}.b-dark{background:var(--dark)}.l{border-color:var(--line)}
nav{scrollbar-width:none}nav::-webkit-scrollbar{display:none}
.tile{transition:transform .35s cubic-bezier(.16,1,.3,1)}.tile:hover{transform:translateY(-6px) scale(1.02)}.tile:active{transform:scale(.96)}
.go{transition:transform .35s cubic-bezier(.16,1,.3,1)}.tile:hover .go{transform:translateX(6px)}
.pill{transition:transform .45s cubic-bezier(.16,1,.3,1),width .45s cubic-bezier(.16,1,.3,1)}
.word{display:block;overflow:hidden;padding-bottom:.16em;margin-bottom:-.16em}.word>span{display:block;animation:word .9s cubic-bezier(.16,1,.3,1) both}
.logo-in{animation:logo .9s cubic-bezier(.34,1.56,.64,1) both}
.splash{animation:logo .5s cubic-bezier(.34,1.4,.64,1) both}
.goal{animation:goal 4.2s both}.goal-ball{animation:kick 1.1s cubic-bezier(.16,1,.3,1) both}
@keyframes word{from{transform:translateY(110%)}}
@keyframes logo{from{transform:scale(.5) rotate(-25deg);opacity:0}}
@keyframes goal{0%{transform:translateY(150%)}9%{transform:translateY(-10px)}13%,90%{transform:none;opacity:1}100%{transform:translateY(60%);opacity:0}}
@keyframes kick{from{transform:translateX(420px) rotate(1080deg)}}
button:focus-visible,input:focus-visible,select:focus-visible,a:focus-visible{outline:3px solid #D9B3F0;outline-offset:2px}
input[type=number]{-moz-appearance:textfield;appearance:textfield}
input::-webkit-inner-spin-button{-webkit-appearance:none}
.rail{animation:rail 45s linear infinite}.rail:hover{animation-play-state:paused}
@keyframes rail{to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){.rail,.word>span,.logo-in,.splash,.goal,.goal-ball{animation:none}.tile,.go,.pill{transition:none}}`;

// --- ÉLÉMENTS COMMUNS ---
const Btn = ({ kind = "main", className = "", ...props }) => (
  <button
    className={`px-5 py-2.5 rounded-full font-semibold text-sm disabled:opacity-50 ${
      { main: "b-bar text-white", light: "bg-white border l t-dark", danger: "bg-red-700 text-white" }[kind]
    } ${className}`}
    {...props}
  />
);

const Modal = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
    <div
      role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}
      className="bg-white rounded-3xl p-6 w-full max-w-md max-h-full overflow-auto"
    >
      <div className="flex justify-between items-start gap-4 mb-4">
        <h2 className="d text-2xl">{title}</h2>
        <button onClick={onClose} aria-label="Fermer" className="p-1"><X size={20} /></button>
      </div>
      {children}
    </div>
  </div>
);

const Logo = ({ team, size = 32 }) => {
  const [broken, setBroken] = useState(false);
  const src = team?.logo || clubLogo(team?.name);
  useEffect(() => setBroken(false), [src]);
  const box = { width: size, height: size };
  if (src && !broken)
    return (
      <img src={src} alt="" style={box} className="object-contain shrink-0"
        referrerPolicy="no-referrer" onError={() => setBroken(true)} />
    );
  const initials = (team?.name || "?").split(/[\s/]+/).map((w) => w[0]).join("").slice(0, 2);
  return (
    <span aria-hidden="true" style={{ ...box, fontSize: size * 0.42 }}
      className="d shrink-0 rounded-full b-soft t-dark border l flex items-center justify-center">
      {initials}
    </span>
  );
};

const Title = ({ children, right }) => (
  <div data-r="" className="flex flex-wrap items-center justify-between gap-3 mb-5">
    <h2 className="d text-3xl sm:text-[40px] leading-tight t-dark">{children}</h2>
    {right}
  </div>
);

const SponsorRail = ({ onSelect }) => (
  <div className="fixed bottom-0 inset-x-0 z-30 bg-white border-t-2 overflow-hidden" style={{ borderColor: RIBERE }}>
    <div className="rail flex w-max">
      {[...SPONSORS, ...SPONSORS].map((s, i) => (
        <button key={i} onClick={() => onSelect(s)} tabIndex={i < SPONSORS.length ? 0 : -1}
          aria-hidden={i >= SPONSORS.length} aria-label={`Partenaire ${s.name}`} className="shrink-0 px-5 py-2">
          <img src={s.img} alt="" className="object-contain" style={{ height: 50, maxWidth: 170 }} />
        </button>
      ))}
    </div>
  </div>
);

const SponsorModal = ({ sponsor, onClose }) =>
  sponsor && (
    <Modal title={sponsor.name} onClose={onClose}>
      <img src={sponsor.img} alt="" className="mx-auto object-contain mb-5" style={{ maxHeight: 220 }} />
      <a href={sponsor.link} target="_blank" rel="noopener noreferrer"
        className="block text-center rounded-full px-4 py-3 font-semibold text-white" style={{ background: RIBERE }}>
        Visiter le site
      </a>
    </Modal>
  );

// --- MATCHS ---
const TONES = {
  home: { on: "bg-[#8007C7] border-[#8007C7] text-white", off: "bg-[#F6ECFC] border-[#D9B3F0] text-[#590974]" },
  away: { on: "bg-[#590974] border-[#590974] text-white", off: "bg-white border-[#A77DB8] text-[#590974]" },
};
const NUMBERS = [...Array.from({ length: 14 }, (_, i) => String(i + 1)), "csc"];
const scorerLabel = (num, n) => (num === "csc" ? "CSC" : `n° ${num}`) + (n > 1 ? ` (${n})` : "");
const scorersText = (s) => scorerEntries(s).map(([num, n]) => scorerLabel(num, n)).join(", ");

const ScorerPad = ({ side, team, scorers, score, onChange }) => {
  const total = scorerTotal(scorers);
  const add = (num, delta) => {
    const next = { ...scorers, [num]: Math.max(0, (scorers[num] || 0) + delta) };
    if (!next[num]) delete next[num];
    onChange(next);
  };
  return (
    <div className="min-w-0">
      <p className={`font-semibold text-sm rounded-lg px-3 py-1.5 mb-2 ${TONES[side].on}`}>{team.name}</p>
      <div className="grid grid-cols-5 gap-1.5">
        {NUMBERS.map((num) => (
          <button key={num} onClick={() => add(num, 1)}
            aria-label={num === "csc" ? `But contre son camp en faveur de ${team.name}` : `But du numéro ${num}, ${team.name}`}
            className={`d n h-11 rounded-xl border ${num === "csc" ? "text-xs" : "text-base"} ${TONES[side][scorers[num] ? "on" : "off"]}`}>
            {num === "csc" ? "CSC" : num}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5 mt-2">
        {scorerEntries(scorers).map(([num, n]) => (
          <button key={num} onClick={() => add(num, -1)} aria-label={`Retirer un but : ${scorerLabel(num, 1)}`}
            className={`flex items-center gap-1 text-xs font-semibold rounded-lg border px-2 py-1.5 ${TONES[side].off}`}>
            {scorerLabel(num, n)} <X size={13} />
          </button>
        ))}
      </div>
      {total > 0 && total !== (score ?? 0) && (
        <p className="text-xs font-semibold text-red-700 mt-2">
          Buts attribués : {total}, score saisi : {score ?? "aucun"}
        </p>
      )}
    </div>
  );
};

const ScoreInput = ({ value, label, small, onSave }) => {
  const [text, setText] = useState(value ?? "");
  useEffect(() => setText(value ?? ""), [value]);
  return (
    <input type="number" min="0" inputMode="numeric" aria-label={label} value={text}
      onChange={(e) => {
        setText(e.target.value);
        const n = parseInt(e.target.value, 10);
        onSave(Number.isNaN(n) || n < 0 ? null : n);
      }}
      className={`d n text-center bg-white border-2 l rounded-xl ${small ? "w-11 h-9" : "w-14 h-14 text-2xl"}`} />
  );
};

const Side = ({ team, text, winner, from }) => (
  <div data-in={from} className="flex-1 min-w-0 flex flex-col items-center gap-1.5 text-center">
    {team ? <Logo team={team} size={56} /> : <span className="h-14 w-14 rounded-full border-2 border-dashed border-slate-300" />}
    <span className={`text-sm leading-tight ${team ? (winner ? "font-bold" : "font-semibold") : "text-slate-600"}`}>
      {team ? team.name : text}
    </span>
  </div>
);

const MatchCard = ({ m, teams, isAdmin, save, saveEdit, hideTime, next }) => {
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState(m.time);
  useEffect(() => setTime(m.time), [m.time]);
  const home = teams[m.homeId];
  const away = teams[m.awayId];
  const editable = isAdmin && home && away;
  const set = (patch) =>
    save(m.id, {
      homeId: m.homeId, awayId: m.awayId,
      h: m.h, a: m.a, hp: m.hp, ap: m.ap, hs: m.hs, as: m.as, ...patch,
    });
  const pitchLogo = PITCH_LOGOS[PITCHES.indexOf(m.pitch)];
  const soon = next?.has(m.id);
  const lean = m.played && m.winnerId ? (m.winnerId === m.homeId ? "to right" : "to left") : null;
  return (
    <article data-r="" className={`lift bg-white rounded-2xl border overflow-hidden ${soon ? "border-[#8007C7]" : "border-[#ECE4F1]"}`}
      style={lean ? { backgroundImage: `linear-gradient(${lean}, var(--soft), #fff 46%)` } : undefined}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 pt-3.5 text-sm">
        {isAdmin ? (
          <input aria-label="Heure du match" value={time} onChange={(e) => setTime(e.target.value)}
            onBlur={() => time.trim() && time !== m.time && saveEdit(m.id, { time: time.trim() })}
            className="d w-20 bg-white border border-slate-300 rounded-lg px-2 py-0.5 text-base" />
        ) : (
          !hideTime && <span className="d n text-base">{m.time}</span>
        )}
        <span className="font-semibold t-bar b-soft rounded-full px-2.5 py-0.5">{m.pool ? `Poule ${m.pool}` : m.label}</span>
        {soon && <span className="flex items-center gap-2 font-semibold t-dark"><span className="dot w-2 h-2 rounded-full bg-[#8007C7]" /> À suivre</span>}
        <span className="ml-auto flex items-center gap-1.5 font-medium text-slate-600">
          {isAdmin ? (
            <select aria-label="Terrain" value={m.pitch} onChange={(e) => saveEdit(m.id, { pitch: e.target.value })}
              className="bg-white border border-slate-300 rounded px-2 py-1 max-w-[190px]">
              {PITCHES.map((p) => <option key={p}>{p}</option>)}
            </select>
          ) : (
            <>
              {pitchLogo && <img src={pitchLogo} alt="" className="object-contain" style={{ height: 18 }} />}
              {m.pitch}
            </>
          )}
        </span>
      </div>
      <div className="flex items-center gap-2 px-3 py-4">
        <Side team={home} text={m.homeText} winner={m.winnerId === m.homeId} from="left" />
        <div data-in="pop" data-d="3" className="shrink-0 flex flex-col items-center gap-2">
          {editable ? (
            <div className="flex gap-2">
              <ScoreInput value={m.h} label={`Score ${home.name}`} onSave={(h) => set({ h })} />
              <ScoreInput value={m.a} label={`Score ${away.name}`} onSave={(a) => set({ a })} />
            </div>
          ) : m.played ? (
            <span className="d n b-bar text-white rounded-xl px-4 py-2 text-3xl overflow-hidden"><Num value={m.h} /> - <Num value={m.a} /></span>
          ) : (
            <span className={`d text-2xl px-4 ${soon ? "beat t-bar" : "text-slate-500"}`}>VS</span>
          )}
          {m.knockout && m.draw && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              Tirs au but
              {editable ? (
                <>
                  <ScoreInput small value={m.hp} label={`Tirs au but ${home.name}`} onSave={(hp) => set({ hp })} />
                  <ScoreInput small value={m.ap} label={`Tirs au but ${away.name}`} onSave={(ap) => set({ ap })} />
                </>
              ) : (
                m.hp !== null && m.ap !== null && <span className="n">{m.hp} - {m.ap}</span>
              )}
            </div>
          )}
          {editable && (m.h !== null || m.a !== null) && (
            <button className="text-xs font-semibold text-slate-700 underline"
              onClick={() => set({ h: null, a: null, hp: null, ap: null, hs: {}, as: {} })}>
              Effacer le score
            </button>
          )}
        </div>
        <Side team={away} text={m.awayText} winner={m.winnerId && m.winnerId === m.awayId} from="right" />
      </div>
      {editable && m.knockout && m.draw && !m.winnerId && (
        <p className="px-3 pb-3 text-center text-xs font-semibold text-red-700">
          Égalité : saisissez les tirs au but pour désigner le vainqueur.
        </p>
      )}
      {isAdmin && m.stale && (
        <p className="px-3 pb-3 text-center text-xs font-semibold text-red-700">
          Les équipes de ce match ont changé : l'ancien score n'est plus compté. Saisissez-le de nouveau.
        </p>
      )}
      {editable && (
        <div className="border-t border-slate-100 px-3 py-3">
          <button className="w-full text-sm font-semibold t-bar py-1" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? "Fermer les buteurs" : "Saisir les buteurs"}
          </button>
          {open && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
              <ScorerPad side="home" team={home} scorers={m.hs} score={m.h} onChange={(hs) => set({ hs })} />
              <ScorerPad side="away" team={away} scorers={m.as} score={m.a} onChange={(as) => set({ as })} />
            </div>
          )}
        </div>
      )}
      {!open && scorerTotal(m.hs) + scorerTotal(m.as) > 0 && (
        <div className="grid grid-cols-2 gap-4 px-3 pb-3 text-xs text-slate-600 text-center">
          <p>{scorersText(m.hs)}</p>
          <p>{scorersText(m.as)}</p>
        </div>
      )}
    </article>
  );
};

const MatchGroup = ({ title, matches, ...props }) =>
  matches.length > 0 && (
    <section className="mb-10">
      <h3 className="d text-2xl t-dark mb-3">{title}</h3>
      <div className="grid md:grid-cols-2 gap-4 items-start">
        {matches.map((m) => <MatchCard key={m.id} m={m} {...props} />)}
      </div>
    </section>
  );

// Matchs de poules : une ligne par horaire
const TimeTable = ({ title, matches, ...props }) =>
  matches.length > 0 && (
    <section className="mb-12">
      <h3 className="d text-xl t-dark mb-4">{title}</h3>
      <div className="space-y-6">
        {[...new Set(matches.map((m) => m.time))].map((time) => (
          <div key={time} className="grid lg:grid-cols-[84px_1fr] gap-x-4 gap-y-2">
            <p data-r="" className="d n text-2xl t-bar lg:pt-3">{time}</p>
            <div className="grid md:grid-cols-2 gap-4 items-start">
              {matches.filter((m) => m.time === time).map((m) => <MatchCard key={m.id} m={m} hideTime {...props} />)}
            </div>
          </div>
        ))}
      </div>
    </section>
  );

// --- CLASSEMENTS ---
const PoolTable = ({ pool, rows, form }) => {
  const body = useRef(null);
  useFlip(body);
  const top = Math.max(1, ...rows.map((x) => x.points));
  return (
  <section data-r="" className="lift bg-white rounded-2xl border border-[#ECE4F1] overflow-hidden">
    <header className={`${pool.league === "Ligue Europa" ? "b-second" : "b-bar"} text-white px-4 py-3 flex justify-between items-center gap-3`}>
      <h3 className="d text-lg">{pool.name}</h3>
      {pool.league && <span className="font-semibold text-sm">{pool.league}</span>}
    </header>
    {rows.length === 0 ? (
      <p className="p-5 text-slate-600">Les équipes seront connues à la fin de la phase 1.</p>
    ) : (
      <table className="w-full text-sm n">
        <thead className="text-slate-600">
          <tr className="border-b border-slate-200">
            {["#", "Équipe", "J", "G", "N", "P", "Diff", "Pts"].map((h, i) => (
              <th key={h} scope="col" className={`py-2.5 px-2 font-semibold ${i === 1 ? "text-left" : ""} ${i > 2 && i < 6 ? "hidden sm:table-cell" : ""}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody ref={body}>
          {rows.map((t, i) => (
            <tr key={t.id} data-flip={t.id} className="border-b border-slate-100 last:border-0 text-center">
              <td className="d text-base t-bar py-3 px-2">{i + 1}</td>
              <td className="px-2">
                <span className="flex items-center gap-3 text-left font-semibold py-2.5">
                  <Logo team={t} size={38} />
                  <span className="flex-1 min-w-0">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">{t.name} <Form list={form[t.id]} /></span>
                    <Bar part={t.points / top} rank={i} />
                  </span>
                </span>
              </td>
              <td>{t.played}</td>
              <td className="hidden sm:table-cell">{t.won}</td>
              <td className="hidden sm:table-cell">{t.drawn}</td>
              <td className="hidden sm:table-cell">{t.lost}</td>
              <td>{t.diff > 0 ? "+" : ""}{t.diff}</td>
              <td className="d text-xl t-dark px-2"><Num value={t.points} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
  </section>
  );
};

const RankCard = ({ title, hint, icon, rows, empty, second, render }) => {
  const list = useRef(null);
  useFlip(list);
  return (
  <section data-r="" className="lift bg-white rounded-2xl border border-[#ECE4F1] overflow-hidden">
    <header className={`${second ? "b-second" : "b-bar"} text-white px-4 py-3`}>
      <h3 className="d text-lg flex items-center gap-2">{icon} {title}</h3>
      <p className="text-sm">{hint}</p>
    </header>
    {rows.length === 0 ? (
      <p className="p-6 text-center text-slate-600">{empty}</p>
    ) : (
      <ol ref={list}>
        {rows.map((r) => {
          const { key, team, name, detail, value, unit, bar } = render(r);
          return (
            <li key={key} data-flip={key} className={`flex items-center gap-3 px-4 py-2.5 border-b border-slate-100 last:border-0 ${r.rank === 1 ? "b-soft" : ""}`}>
              <span className="d n w-7 text-xl t-bar">{r.rank}</span>
              <Logo team={team} size={38} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold leading-tight">{name}</p>
                {detail && <p className="text-sm text-slate-600">{detail}</p>}
                {bar !== undefined && <Bar part={bar} rank={r.rank} />}
              </div>
              <p className="n text-right"><span className="d text-xl"><Num value={value} /></span> <span className="text-xs text-slate-600">{unit}</span></p>
            </li>
          );
        })}
      </ol>
    )}
  </section>
  );
};

const FinalRanking = ({ ranking, teams }) => {
  // Toutes les places sont affichées, et se remplissent au fil des matchs de classement
  const rows = Object.keys(teams).map((_, i) => ({ id: ranking[i], rank: i + 1 }));
  const half = Math.ceil(rows.length / 2);
  const list = useRef(null);
  useFlip(list);
  return (
    <section className="bg-white rounded-2xl border border-[#ECE4F1] overflow-hidden mb-10" data-r="">
      <header className="b-dark text-white px-4 py-3">
        <h3 className="d text-lg flex items-center gap-2"><Trophy size={22} /> De la 1re à la {rows.length}e place</h3>
        <p className="text-sm">Chaque place s'affiche dès que son match est joué</p>
      </header>
      <ol ref={list} className="grid sm:grid-flow-col sm:grid-cols-2" style={{ gridTemplateRows: `repeat(${half}, auto)` }}>
        {rows.map((r) => (
          <li key={r.rank} className={`flex items-center gap-3 px-4 py-2.5 border-b border-slate-100 ${r.id && r.rank <= 3 ? "b-soft font-bold" : "font-semibold"}`}>
            <span className="d n w-8 text-xl t-bar">{r.rank}</span>
            {r.id ? <><Logo team={teams[r.id]} size={34} /> {teams[r.id].name}</>
              : <><span className="h-[34px] w-[34px] rounded-full border-2 border-dashed border-slate-300" /> <span className="text-slate-500 font-medium">À déterminer</span></>}
          </li>
        ))}
      </ol>
    </section>
  );
};

// --- ADMINISTRATION ---
const TeamEditor = ({ team, onSave }) => {
  const [name, setName] = useState(team.name);
  const [logo, setLogo] = useState(team.logo);
  useEffect(() => { setName(team.name); setLogo(team.logo); }, [team.name, team.logo]);
  const commit = () => {
    const next = { name: name.trim() || team.name, logo: logo.trim() };
    setName(next.name);
    if (next.name !== team.name || next.logo !== team.logo) onSave(next);
  };
  const field = "w-full border border-slate-300 rounded-lg px-3 py-2";
  return (
    <div className="flex items-center gap-2 py-2">
      <Logo team={{ name, logo }} size={34} />
      <div className="flex-1 min-w-0 space-y-1.5">
        <input aria-label={`Nom de l'équipe ${team.id}`} value={name} onChange={(e) => setName(e.target.value)} onBlur={commit} className={`${field} font-semibold`} />
        <input aria-label={`Adresse du logo ${team.id}`} value={logo} placeholder="Adresse (URL) du logo, facultatif"
          onChange={(e) => setLogo(e.target.value)} onBlur={commit} className={`${field} text-xs`} />
      </div>
    </div>
  );
};

const LoginModal = ({ onClose }) => {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, email.trim(), code);
      onClose();
    } catch (err) {
      setError(true);
    }
  };
  return (
    <Modal title="Accès administrateur" onClose={onClose}>
      <form onSubmit={submit}>
        <label className="block text-sm font-semibold mb-3">
          E-mail
          <input type="email" autoComplete="username" autoFocus value={email} onChange={(e) => { setEmail(e.target.value); setError(false); }}
            className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2.5" />
        </label>
        <label className="block text-sm font-semibold">
          Mot de passe
          <input type={visible ? "text" : "password"} autoComplete="current-password" value={code} onChange={(e) => { setCode(e.target.value); setError(false); }}
            className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2.5" />
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold mt-3">
          <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} className="h-5 w-5" />
          Afficher le mot de passe
        </label>
        {error && <p className="text-red-700 text-sm font-semibold mt-2">Connexion refusée : vérifiez l'e-mail et le mot de passe.</p>}
        <div className="flex justify-end gap-3 mt-5">
          <Btn kind="light" type="button" onClick={onClose}>Annuler</Btn>
          <Btn type="submit">Se connecter</Btn>
        </div>
      </form>
    </Modal>
  );
};

const leaveAdmin = () => signOut(auth);

const NO_DATA = {};

// --- UNE CATÉGORIE ---
// Ce composant est recréé à chaque changement de catégorie : aucune donnée n'est partagée.
const Tournament = ({ id, user, isAdmin, onLeave, onSwitch, onSponsor }) => {
  const [stored, setData] = useState(null);
  const [live, setLive] = useState(false);
  const [slow, setSlow] = useState(false);
  const data = stored || (slow ? NO_DATA : null);
  const [failed, setFailed] = useState("");
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState("pools");
  const [login, setLogin] = useState(false);
  const [reset, setReset] = useState(false);
  const [splash, setSplash] = useState(null);
  const turn = useRef(Math.floor(Math.random() * SPONSORS.length));
  const ref = useMemo(() => doc(db, "artifacts", DATA_ID, "public", "data", "tournament", `main_${id}`), [id]);

  useEffect(() => {
    // Pas de connexion pour lire : les poules s'affichent au plus tard après 3 secondes
    const timer = setTimeout(() => setSlow(true), 3000);
    const stop = onSnapshot(
      ref,
      { includeMetadataChanges: true },
      (snap) => {
        const fresh = !snap.metadata.fromCache;
        if (snap.exists() || fresh) setData(snap.data() || {});
        if (fresh) { setLive(true); setFailed(""); }
      },
      () => setFailed("Lecture impossible : vérifiez la connexion.")
    );
    return () => { clearTimeout(timer); stop(); };
  }, [ref]);

  useEffect(() => {
    if (!splash) return undefined;
    const timer = setTimeout(() => setSplash(null), SPLASH_MS);
    return () => clearTimeout(timer);
  }, [splash]);

  const t = useMemo(() => buildTournament(id, data || {}), [id, data]);

  // Chaque match est enregistré seul : plusieurs personnes peuvent saisir en même temps
  const write = async (values, fields) => {
    if (!user || !isAdmin) return;
    if (!stored) { setFailed("Les scores ne sont pas encore chargés : patientez avant de saisir."); return; }
    setSaving(true);
    try {
      await setDoc(ref, { category: id, ...values }, { mergeFields: ["category", ...fields] });
      setFailed("");
    } catch (e) {
      setFailed("Enregistrement impossible : vérifiez la connexion.");
    }
    setSaving(false);
  };
  const save = (key, value) => write({ results: { [key]: value } }, [new FieldPath("results", key)]);
  const saveEdit = (key, patch) =>
    write({ edits: { [key]: { ...(data?.edits?.[key] || {}), ...patch } } }, [new FieldPath("edits", key)]);
  const saveTeam = (key, value) => write({ teams: { [key]: value } }, [new FieldPath("teams", key)]);

  const go = (next) => {
    if (next === tab) return;
    setTab(next);
    window.scrollTo(0, 0);
    if (!isAdmin) setSplash(SPONSORS[turn.current++ % SPONSORS.length]);
  };

  const tabs = [
    ["pools", "Poules", ListOrdered],
    ["matches", "Matchs", CalendarDays],
    ["finals", "Phases finales", GitMerge],
    ["ranking", "Classement final", Medal],
    ["stats", "Stats et buteurs", Target],
    ["rules", "Règlement", FileText],
    ...(isAdmin ? [["admin", "Admin", Users]] : []),
  ];
  const active = tab === "admin" && !isAdmin ? "pools" : tab;
  const stage = (name) => t.matches.filter((m) => m.stage === name);
  const stages = [...new Set(t.matches.filter((m) => m.knockout).map((m) => m.stage))];
  const other = id === "U11" ? "U13" : "U11";

  const main = useRef(null);
  useReveal(main, [active], Boolean(data) && !splash);
  useEntrances(main, [active], Boolean(data) && !splash);
  const next = useMemo(() => new Set(nextMatches(t.matches).map((m) => m.id)), [t]);
  const goal = useGoals(t.matches, t.teams, live);
  const card = { teams: t.teams, isAdmin, save, saveEdit, next };
  const heads = {
    pools: ["Classement", `des poules ${id}`], matches: ["Matchs", `de poules ${id}`], finals: ["Phases", `finales ${id}`], ranking: ["Classement", `final ${id}`],
    stats: ["Stats et", `buteurs ${id}`], rules: ["Règlement"], admin: [`Équipes ${id}`],
  };
  // La pastille blanche glisse vers l'onglet choisi
  const nav = useRef(null);
  const [pill, setPill] = useState(null);
  useLayoutEffect(() => {
    const place = () => {
      const b = nav.current?.querySelector("[aria-current]");
      if (b) setPill({ width: b.offsetWidth, height: b.offsetHeight, transform: `translate(${b.offsetLeft}px,${b.offsetTop}px)` });
    };
    place();
    const b = nav.current.querySelector("[aria-current]");
    nav.current.scrollTo?.({ left: b.offsetLeft - 60, behavior: "smooth" });
    const ro = new ResizeObserver(place);
    ro.observe(b);
    return () => ro.disconnect();
  }, [active, isAdmin]);

  return (
    <div style={vars(id)} className="min-h-screen pb-32">
      <header className="b-bar text-white sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex items-center gap-3 pt-3 pb-2">
            <button onClick={onLeave} aria-label="Retour au choix de la catégorie" className="p-1"><ChevronLeft size={22} /></button>
            <img src={CLUB_LOGO} alt="FC La Ribère" className="rounded-full bg-white p-0.5 object-contain shrink-0" style={{ width: 42, height: 42 }} />
            <h1 className="d text-base sm:text-xl leading-tight">Challenge Guy Touya <span className="font-medium">{EDITION}</span></h1>
            <span className="d bg-white t-bar rounded-full px-3.5 py-1 text-lg">{id}</span>
            <div className="ml-auto flex items-center gap-3">
              <span className="hidden sm:flex items-center gap-1.5 text-sm">
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Cloud size={16} />} {saving ? "Envoi" : "En ligne"}
              </span>
              <button onClick={() => (isAdmin ? leaveAdmin() : setLogin(true))}
                aria-label={isAdmin ? "Quitter le mode admin" : "Accès administrateur"}
                className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold ${isAdmin ? "bg-white t-bar" : "bg-white/15"}`}>
                {isAdmin ? <Unlock size={16} /> : <Lock size={16} />}
                <span className="hidden sm:inline">{isAdmin ? "Mode admin" : "Admin"}</span>
              </button>
            </div>
          </div>
          <nav ref={nav} className="relative flex gap-1 overflow-x-auto pb-3 -mx-1 px-1 pt-1">
            {pill && <span aria-hidden="true" className="pill absolute left-0 top-0 rounded-full bg-white" style={pill} />}
            {tabs.map(([key, label, Icon]) => (
              <button key={key} onClick={() => go(key)} aria-current={active === key ? "page" : undefined}
                className={`relative flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${active === key ? "t-bar" : "hover:bg-white/15"}`}>
                <Icon size={16} /> {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {data && <Band key={`${active}-${Boolean(splash)}`} title={heads[active]} page={active === "ranking" ? "finals" : active} t={t} Logo={Logo} />}

      <main ref={main} className="max-w-5xl mx-auto px-4 pt-7">
        {isAdmin && (
          <p className="b-soft t-dark rounded-2xl px-4 py-3 mb-6 font-semibold flex flex-wrap items-center justify-between gap-2">
            Vous modifiez uniquement la catégorie {id}.
            <button className="underline" onClick={onSwitch}>Passer en {other}</button>
          </p>
        )}
        {failed && <p role="alert" className="bg-red-50 border border-red-300 text-red-800 rounded-lg px-4 py-3 mb-6 font-semibold">{failed}</p>}
        {slow && !live && !failed && (
          <p role="status" className="flex items-center gap-2 bg-[#FFF3D6] text-[#4A2C00] rounded-2xl px-4 py-3 mb-6 font-semibold">
            <Loader2 className="animate-spin shrink-0" size={18} /> Réseau faible : {stored ? "derniers scores connus affichés, mise à jour en cours." : "les scores arrivent."}
          </p>
        )}
        {!data && !failed ? (
          <p className="flex items-center gap-2 text-slate-700"><Loader2 className="animate-spin" size={18} /> Chargement de la catégorie {id}</p>
        ) : (
          <>
            {active === "pools" && (
              <>
                {t.cat.secondPools.length > 0 && t.standings.E.length > 0 && (
                  <>
                    <Title>Phase 2 {id}</Title>
                    <div className="grid md:grid-cols-2 gap-5 mb-10">
                      {t.cat.secondPools.map((p) => <PoolTable key={p.id} pool={p} rows={t.standings[p.id]} form={formOf(t.matches, "Phase 2")} />)}
                    </div>
                  </>
                )}
                {t.cat.secondPools.length > 0 && <Title>Phase 1 {id}</Title>}
                <div className="grid md:grid-cols-2 gap-5">
                  {t.cat.pools.map((p) => <PoolTable key={p.id} pool={p} rows={t.standings[p.id]} form={formOf(t.matches, "Phase 1")} />)}
                </div>
                <p className="text-sm text-slate-600 mt-4">
                  Victoire 3 points, plus 1 point de bonus à partir de 3 buts d'écart. Nul 1 point.
                  À égalité : confrontation directe, différence de buts, puis buts marqués.
                </p>
              </>
            )}
            {active === "matches" && (
              <>
                <TimeTable title="Phase 1" matches={stage("Phase 1")} {...card} />
                <TimeTable title="Phase 2" matches={stage("Phase 2")} {...card} />
              </>
            )}
            {active === "finals" && (
              <>
                {t.ranking[0] && !splash && <Confetti />}
                {stages.map((s) => <MatchGroup key={s} title={s} matches={stage(s)} {...card} />)}
              </>
            )}
            {active === "ranking" && (
              <>
                {t.ranking[0] && !splash && <Confetti />}
                <FinalRanking ranking={t.ranking} teams={t.teams} />
              </>
            )}
            {active === "stats" && (
              <>
                <div className="grid md:grid-cols-2 gap-5 items-start">
                  <div className="md:col-span-2">
                    <RankCard title="Classement des buteurs" hint="Tous les matchs, hors tirs au but et buts contre son camp"
                      icon={<Trophy size={22} />} rows={t.scorers} empty="Le classement s'affichera dès le premier buteur saisi."
                      render={(r) => ({ key: r.key, team: r.team, name: `N° ${r.num}`, detail: r.team.name, value: r.goals, unit: r.goals > 1 ? "buts" : "but", bar: r.goals / t.scorers[0].goals })} />
                  </div>
                  <RankCard title="Meilleure attaque" hint="Le plus de buts marqués par match" icon={<Target size={22} />}
                    rows={t.attack} empty="Le classement s'affichera dès le premier score saisi."
                    render={(r) => ({ key: r.id, team: r, name: r.name, detail: `${r.scored} en ${r.played} match${r.played > 1 ? "s" : ""}`, value: r.attack.toFixed(2).replace(".", ","), unit: "/ match", bar: r.attack / (t.attack[0].attack || 1) })} />
                  <RankCard second title="Meilleure défense" hint="Le moins de buts encaissés par match" icon={<Shield size={22} />}
                    rows={t.defense} empty="Le classement s'affichera dès le premier score saisi."
                    render={(r) => ({ key: r.id, team: r, name: r.name, detail: `${r.conceded} en ${r.played} match${r.played > 1 ? "s" : ""}`, value: r.defense.toFixed(2).replace(".", ","), unit: "/ match" })} />
                </div>
              </>
            )}
            {active === "rules" && (
              <>
                <p className="text-slate-700 mb-4">Règlement de l'édition 2026. La version {EDITION} sera publiée ici.</p>
                {RULES.map((src, i) => (
                  <img key={src} src={src} alt={`Règlement, page ${i + 1}`} referrerPolicy="no-referrer" className="w-full max-w-2xl mx-auto rounded-xl mb-4" />
                ))}
              </>
            )}
            {active === "admin" && (
              <>
                <p className="text-slate-700 mb-4">
                  Changer un nom ne touche pas aux scores. Chaque équipe garde sa place dans le calendrier.
                </p>
                <div className="grid md:grid-cols-2 gap-5 mb-10">
                  {t.cat.pools.map((p) => (
                    <section key={p.id} className="bg-white rounded-2xl border border-[#ECE4F1] p-4">
                      <h3 className="d text-2xl t-dark mb-2">{p.name}</h3>
                      {[1, 2, 3, 4].map((n) => (
                        <TeamEditor key={n} team={t.teams[p.id + n]} onSave={(v) => saveTeam(p.id + n, v)} />
                      ))}
                    </section>
                  ))}
                </div>
                <section className="bg-white rounded-xl border border-red-300 p-5">
                  <h3 className="d text-2xl mb-1">Remettre les scores {id} à zéro</h3>
                  <p className="text-slate-700 mb-4">Efface les scores et les buteurs {id}. Les équipes, les horaires et la catégorie {other} ne changent pas.</p>
                  <Btn kind="danger" onClick={() => setReset(true)}>Effacer les scores {id}</Btn>
                </section>
              </>
            )}
          </>
        )}
      </main>

      {login && <LoginModal onClose={() => setLogin(false)} />}
      {reset && (
        <Modal title={`Effacer tous les scores ${id} ?`} onClose={() => setReset(false)}>
          <p className="text-slate-700 mb-5">Tous les scores et buteurs de la catégorie {id} seront perdus.</p>
          <div className="flex justify-end gap-3">
            <Btn kind="light" onClick={() => setReset(false)}>Annuler</Btn>
            <Btn kind="danger" onClick={() => { write({ results: {} }, ["results"]); setReset(false); }}>Effacer {id}</Btn>
          </div>
        </Modal>
      )}
      {splash && (
        <button onClick={() => setSplash(null)} aria-label={`Partenaire ${splash.name}, fermer`}
          className="fixed inset-0 z-40 bg-white flex items-center justify-center p-10">
          <img src={splash.img} alt="" className="splash object-contain w-full max-w-lg" style={{ maxHeight: "60vh" }} />
        </button>
      )}
      <GoalBanner goal={goal} />
      <SponsorRail onSelect={onSponsor} />
    </div>
  );
};

// --- ACCUEIL ---
const Home = ({ onSelect, onSponsor }) => {
  const page = useRef(null);
  useReveal(page, []);
  return (
  <div ref={page} className="min-h-screen pb-32" style={vars("U11")}>
    <div className="relative text-white overflow-hidden" style={{ background: RIBERE }}>
      <HeroMatch />
      <div className="relative max-w-5xl mx-auto px-5 pt-7 md:pt-14 pb-24 md:pb-36">
        <img src={CLUB_LOGO} alt="FC La Ribère" className="logo-in rounded-full bg-white p-1.5 object-contain w-20 h-20 md:w-[104px] md:h-[104px]" />
        <h1 className="d m-0 mt-5 md:mt-7" style={{ fontSize: "clamp(44px, 8.4vw, 86px)", lineHeight: 0.98, letterSpacing: "-.04em" }}>
          <span className="word"><span style={{ animationDelay: ".12s" }}>Challenge</span></span>
          <span className="word"><span style={{ animationDelay: ".24s" }}>Guy Touya</span></span>
        </h1>
        <p data-r="" className="text-lg mt-5 max-w-sm">Édition {EDITION} du tournoi du FC La Ribère, à Bordes. Choisissez votre catégorie.</p>
        <div className="h-64 md:h-0" />
      </div>
    </div>
    <div className="relative max-w-5xl mx-auto px-5 grid grid-cols-2 gap-3 sm:gap-5 -mt-16 sm:-mt-20">
      {["U11", "U13"].map((c) => (
        <div key={c} data-r="" className="grid">
          <button onClick={() => onSelect(c)} aria-label={c} style={vars(c)}
            className="tile b-bar text-white text-left rounded-3xl p-5 sm:p-8 border-4 border-[#FBF9FC]">
            <span className="flex items-start justify-between gap-2">
              <span className="d leading-none" style={{ fontSize: "clamp(44px, 8vw, 84px)" }}>{c}</span>
              <span className="go bg-white t-bar rounded-full p-2 sm:p-3"><ArrowRight size={20} /></span>
            </span>
            <span className="block mt-6 sm:mt-10 font-semibold text-sm sm:text-lg">
              {INFOS[c].map((line) => <span key={line} className="block">{line}</span>)}
            </span>
          </button>
        </div>
      ))}
    </div>
    <section className="max-w-5xl mx-auto px-5 mt-14">
      <h2 className="d text-2xl t-dark mb-4">Ils soutiennent le tournoi</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {SPONSORS.map((s) => (
          <div key={s.name} data-r="" className="grid">
            <button onClick={() => onSponsor(s)} aria-label={`Partenaire ${s.name}`}
              className="tile bg-white border border-[#ECE4F1] rounded-2xl h-28 p-4 flex items-center justify-center">
              <img src={s.img} alt="" className="object-contain w-full h-full" />
            </button>
          </div>
        ))}
      </div>
    </section>
    <SponsorRail onSelect={onSponsor} />
  </div>
  );
};

export default function App() {
  const [category, setCategory] = useState(null);
  const [user, setUser] = useState(null);
  // Admin = connecté avec un vrai compte. Les règles Firestore vérifient ce compte.
  const isAdmin = Boolean(user && !user.isAnonymous);
  const [sponsor, setSponsor] = useState(null);

  useEffect(() => {
    return onAuthStateChanged(auth, setUser);
  }, []);
  useEffect(() => {
    document.title = `Challenge Guy Touya ${EDITION}${category ? " - " + category : ""}`;
    window.scrollTo(0, 0);
  }, [category]);

  return (
    <>
      <style>{CSS + LIVE_CSS}</style>
      {category ? (
        <Tournament key={category} id={category} user={user} isAdmin={isAdmin}
          onLeave={() => setCategory(null)} onSwitch={() => setCategory(category === "U11" ? "U13" : "U11")} onSponsor={setSponsor} />
      ) : (
        <Home onSelect={setCategory} onSponsor={setSponsor} />
      )}
      <SponsorModal sponsor={sponsor} onClose={() => setSponsor(null)} />
      {IS_TEST && (
        <div className="fixed bottom-20 left-2 z-50 bg-amber-300 text-black text-xs font-bold rounded px-2 py-1">VERSION DE TEST</div>
      )}
    </>
  );
}
