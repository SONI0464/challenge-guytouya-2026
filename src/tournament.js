// Règles du Challenge Guy Touya. U11 et U13 sont deux tournois indépendants.
// Rien n'est "généré" : les matchs suivants se déduisent des scores saisis.

export const P1 = "Terrain 1 - Nueno Trucks";
export const P2 = "Terrain 2 - Bazarland";
export const P3 = "Terrain 3 - Intermarché";
export const P4 = "Terrain 4 - Gitem";
export const PITCHES = [P1, P2, P3, P4];

const POINTS = { win: 3, draw: 1, bonus: 1, bonusGap: 3 };

// D'où vient une équipe : position dans une poule, meilleur Ne, vainqueur, perdant
const pos = (pool, rank) => ({ pool, rank });
const best = (rank, nth) => ({ best: rank, nth });
const W = (id) => ({ winner: id });
const L = (id) => ({ loser: id });

const ko = (id, stage, label, time, pitch, home, away, ranks, main = true) => ({
  id, stage, label, time, pitch, home, away, ranks, main, knockout: true,
});

// Une poule de 4 : personne ne joue plus de deux matchs de suite
const ROUND_ROBIN = [[1, 2], [3, 4], [1, 3], [2, 4], [1, 4], [2, 3]];

const poolMatches = (pools, times, sources, stage) =>
  times.flatMap((time, i) =>
    pools.map((pool, p) => {
      const [a, b] = ROUND_ROBIN[i];
      const side = (n) => (sources ? sources[pool][n - 1] : { slot: pool + n });
      return {
        id: pool + a + b, pool, stage, time, pitch: PITCHES[p],
        home: side(a), away: side(b),
      };
    })
  );

const team = (name, logo = "") => ({ name, logo });
export const CLUB_LOGO = "https://i.imgur.com/syGnFy0.png";
const BAAL_LOGO = "https://i.imgur.com/EHqlQN9.png";

// --- U11 : 16 équipes, 4 poules, puis 4 nouvelles poules, puis les finales ---
const U11_SECOND = {
  E: [pos("A", 1), pos("B", 2), pos("C", 1), pos("D", 2)],
  F: [pos("A", 2), pos("B", 1), pos("C", 2), pos("D", 1)],
  G: [pos("A", 3), pos("B", 4), pos("C", 3), pos("D", 4)],
  H: [pos("A", 4), pos("B", 3), pos("C", 4), pos("D", 3)],
};

const U11 = {
  id: "U11",
  pools: [
    { id: "A", name: "Poule A" },
    { id: "B", name: "Poule B" },
    { id: "C", name: "Poule C" },
    { id: "D", name: "Poule D" },
  ],
  secondPools: [
    { id: "E", name: "Poule E", league: "Ligue des Champions" },
    { id: "F", name: "Poule F", league: "Ligue des Champions" },
    { id: "G", name: "Poule G", league: "Ligue Europa" },
    { id: "H", name: "Poule H", league: "Ligue Europa" },
  ],
  second: U11_SECOND,
  teams: {
    A1: team("FCLR 1", CLUB_LOGO), A2: team("ASMUR 2"), A3: team("UJ"), A4: team("GELOS"),
    B1: team("ES NAY 1"), B2: team("FCVO 2"), B3: team("FAMEB"), B4: team("HAUT BEARN"),
    C1: team("FCLR 2", CLUB_LOGO), C2: team("FCVO 1"), C3: team("GAN"), C4: team("TARON SEVIGNACQ"),
    D1: team("FCLR 3", CLUB_LOGO), D2: team("ES NAY 2"), D3: team("ASMUR 1"), D4: team("FC 3A"),
  },
  matches: [
    ...poolMatches(["A", "B", "C", "D"], ["9h00", "9h20", "9h40", "10h00", "10h20", "10h40"], null, "Phase 1"),
    ...poolMatches(["E", "F", "G", "H"], ["11h00", "11h20", "11h40", "12h00", "13h00", "13h20"], U11_SECOND, "Phase 2"),
    ko("SE1", "Demi-finales", "Demi Ligue Europa 1", "13h40", P1, pos("G", 1), pos("H", 2), null, false),
    ko("SE2", "Demi-finales", "Demi Ligue Europa 2", "13h40", P2, pos("H", 1), pos("G", 2), null, false),
    ko("PL13", "Matchs de classement", "Places 13-14", "13h40", P3, pos("G", 3), pos("H", 3), [13, 14], false),
    ko("PL15", "Matchs de classement", "Places 15-16", "13h40", P4, pos("G", 4), pos("H", 4), [15, 16], false),
    ko("SC1", "Demi-finales", "Demi Ligue des Champions 1", "14h00", P1, pos("E", 1), pos("F", 2)),
    ko("SC2", "Demi-finales", "Demi Ligue des Champions 2", "14h00", P2, pos("F", 1), pos("E", 2)),
    ko("PL5", "Matchs de classement", "Places 5-6", "14h00", P3, pos("E", 3), pos("F", 3), [5, 6]),
    ko("PL7", "Matchs de classement", "Places 7-8", "14h00", P4, pos("E", 4), pos("F", 4), [7, 8]),
    ko("FIN9", "Finales", "Finale Ligue Europa", "14h20", P1, W("SE1"), W("SE2"), [9, 10], false),
    ko("PL11", "Matchs de classement", "Places 11-12", "14h20", P2, L("SE1"), L("SE2"), [11, 12], false),
    ko("PL3", "Matchs de classement", "Places 3-4", "14h20", P3, L("SC1"), L("SC2"), [3, 4]),
    ko("FIN1", "Finales", "Finale Ligue des Champions", "14h40", P1, W("SC1"), W("SC2"), [1, 2]),
  ],
};

// --- U13 : 12 équipes, 3 poules, un barrage, puis quarts, demies et finales ---
const U13_TIMES = ["15h20", "15h40", "16h00", "16h20", "16h40", "17h00"];
// Les poules changent de terrain à chaque tour
const U13_ROTATION = ["ABC", "CAB", "BCA", "ABC", "CAB", "BCA"];

const U13 = {
  id: "U13",
  pools: [
    { id: "A", name: "Poule A" },
    { id: "B", name: "Poule B" },
    { id: "C", name: "Poule C" },
  ],
  secondPools: [],
  second: {},
  teams: {
    A1: team("FCLR 1", CLUB_LOGO), A2: team("UJ"), A3: team("CŒUR DU BEARN 2"), A4: team("PAPILLONS DES ENCLAVES 1"),
    B1: team("NAY 2"), B2: team("ESMAN"), B3: team("GAN"), B4: team("CŒUR DE BEARN 1"),
    C1: team("FCLR 2", CLUB_LOGO), C2: team("NAY 1"), C3: team("PAPILLONS DES ENCLAVES 2"), C4: team("FC BAAL", BAAL_LOGO),
  },
  matches: [
    ...poolMatches(["A", "B", "C"], U13_TIMES, null, "Phase 1").map((m) => ({
      ...m,
      pitch: PITCHES[U13_ROTATION[U13_TIMES.indexOf(m.time)].indexOf(m.pool)],
    })),
    ko("BAR", "Barrage", "Barrage", "17h20", P1, best(3, 2), best(3, 3)),
    ko("Q1", "Quarts de finale", "Quart 1", "18h00", P1, best(1, 1), W("BAR")),
    ko("Q2", "Quarts de finale", "Quart 2", "18h00", P2, best(1, 2), best(3, 1)),
    ko("Q3", "Quarts de finale", "Quart 3", "18h20", P1, best(1, 3), best(2, 3)),
    ko("Q4", "Quarts de finale", "Quart 4", "18h20", P2, best(2, 1), best(2, 2)),
    ko("SS1", "Demi-finales", "Demi Secondaire 1", "18h40", P1, L("BAR"), best(4, 3), null, false),
    ko("SS2", "Demi-finales", "Demi Secondaire 2", "18h40", P2, best(4, 1), best(4, 2), null, false),
    ko("SP1", "Demi-finales", "Demi Principale 1", "19h00", P1, W("Q1"), W("Q3")),
    ko("X1", "Matchs de classement", "Croisé 5-8 (1)", "19h00", P2, L("Q1"), L("Q3")),
    ko("X2", "Matchs de classement", "Croisé 5-8 (2)", "19h00", P3, L("Q2"), L("Q4")),
    ko("SP2", "Demi-finales", "Demi Principale 2", "19h20", P1, W("Q2"), W("Q4")),
    ko("FIN9", "Finales", "Finale Secondaire", "19h20", P2, W("SS1"), W("SS2"), [9, 10], false),
    ko("PL11", "Matchs de classement", "Places 11-12", "19h20", P3, L("SS1"), L("SS2"), [11, 12], false),
    ko("PL3", "Matchs de classement", "Places 3-4", "19h40", P1, L("SP1"), L("SP2"), [3, 4]),
    ko("PL5", "Matchs de classement", "Places 5-6", "19h40", P2, W("X1"), W("X2"), [5, 6]),
    ko("PL7", "Matchs de classement", "Places 7-8", "19h40", P3, L("X1"), L("X2"), [7, 8]),
    ko("FIN1", "Finales", "Finale Principale", "20h00", P1, W("SP1"), W("SP2"), [1, 2]),
  ],
};

export const CATEGORIES = { U11, U13 };

const sum = (list) => list.reduce((a, b) => a + b, 0);
const byName = (a, b) => a.name.localeCompare(b.name);

const rankPool = (rows, played) => {
  const direct = (row, tied) =>
    sum(
      played.map((m) => {
        if (!tied.has(m.homeId) || !tied.has(m.awayId)) return 0;
        if (m.homeId === row.id) return m.h - m.a;
        if (m.awayId === row.id) return m.a - m.h;
        return 0;
      })
    );
  return rows
    .map((row) => ({
      ...row,
      direct: direct(row, new Set(rows.filter((r) => r.points === row.points).map((r) => r.id))),
    }))
    .sort(
      (a, b) =>
        b.points - a.points || b.direct - a.direct || b.diff - a.diff ||
        b.scored - a.scored || byName(a, b)
    );
};

const ordinal = (n) => (n === 1 ? "1er" : n + "e");
const sourceText = (src, matches) => {
  if (src.pool) return `${ordinal(src.rank)} Poule ${src.pool}`;
  if (src.best) return src.nth === 1 ? `Meilleur ${ordinal(src.best)}` : `${src.nth}e meilleur ${ordinal(src.best)}`;
  const from = matches.find((m) => m.id === (src.winner || src.loser));
  return `${src.winner ? "Vainqueur" : "Perdant"} ${from.label}`;
};

// Calcule tout le tournoi d'une catégorie à partir de ce qui est enregistré
export const buildTournament = (categoryId, data = {}) => {
  const cat = CATEGORIES[categoryId];
  const results = data.results || {};
  const edits = data.edits || {};
  const teams = Object.fromEntries(
    Object.entries(cat.teams).map(([id, base]) => [id, { id, ...base, ...(data.teams?.[id] || {}) }])
  );
  const done = {};
  const standings = {};
  const poolDone = {};

  const crossRank = (rank) => {
    if (!cat.pools.every((p) => poolDone[p.id])) return null;
    return cat.pools
      .map((p) => standings[p.id][rank - 1])
      .sort((a, b) => b.points - a.points || b.diff - a.diff || b.scored - a.scored || byName(a, b));
  };
  const resolve = (src) => {
    if (src.slot) return src.slot;
    if (src.pool) return poolDone[src.pool] ? standings[src.pool][src.rank - 1].id : null;
    if (src.best) return crossRank(src.best)?.[src.nth - 1].id || null;
    const from = done[src.winner || src.loser];
    return (src.winner ? from?.winnerId : from?.loserId) || null;
  };

  const compute = (def) => {
    const homeId = resolve(def.home);
    const awayId = resolve(def.away);
    const saved = results[def.id];
    // Un score saisi pour d'autres équipes ne compte pas (poule corrigée après coup)
    const stale = Boolean(saved && homeId && awayId && (saved.homeId !== homeId || saved.awayId !== awayId));
    const r = saved && homeId && awayId && !stale ? saved : {};
    const m = {
      ...def,
      time: edits[def.id]?.time || def.time,
      pitch: edits[def.id]?.pitch || def.pitch,
      homeId, awayId, stale,
      homeText: homeId ? "" : sourceText(def.home, cat.matches),
      awayText: awayId ? "" : sourceText(def.away, cat.matches),
      h: r.h ?? null, a: r.a ?? null, hp: r.hp ?? null, ap: r.ap ?? null,
      hs: r.hs || {}, as: r.as || {},
    };
    m.played = m.h !== null && m.a !== null;
    m.draw = m.played && m.h === m.a;
    let gap = m.played ? m.h - m.a : 0;
    if (m.draw && m.knockout && m.hp !== null && m.ap !== null) gap = m.hp - m.ap;
    m.winnerId = gap > 0 ? homeId : gap < 0 ? awayId : null;
    m.loserId = gap > 0 ? awayId : gap < 0 ? homeId : null;
    done[def.id] = m;
    return m;
  };

  const computePool = (pool, memberIds) => {
    const matches = cat.matches.filter((m) => m.pool === pool.id).map(compute);
    const played = matches.filter((m) => m.played);
    const rows = memberIds.map((id) => {
      const row = { ...teams[id], played: 0, won: 0, drawn: 0, lost: 0, scored: 0, conceded: 0, points: 0 };
      played.forEach((m) => {
        if (m.homeId !== id && m.awayId !== id) return;
        const [mine, theirs] = m.homeId === id ? [m.h, m.a] : [m.a, m.h];
        row.played++;
        row.scored += mine;
        row.conceded += theirs;
        if (mine > theirs) {
          row.won++;
          row.points += POINTS.win + (mine - theirs >= POINTS.bonusGap ? POINTS.bonus : 0);
        } else if (mine === theirs) {
          row.drawn++;
          row.points += POINTS.draw;
        } else row.lost++;
      });
      row.diff = row.scored - row.conceded;
      return row;
    });
    standings[pool.id] = rankPool(rows, played);
    poolDone[pool.id] = matches.every((m) => m.played);
  };

  cat.pools.forEach((p) => computePool(p, [1, 2, 3, 4].map((n) => p.id + n)));
  cat.secondPools.forEach((p) => {
    const ids = cat.second[p.id].map(resolve);
    if (ids.every(Boolean)) computePool(p, ids);
    else {
      cat.matches.filter((m) => m.pool === p.id).forEach(compute);
      standings[p.id] = [];
    }
  });
  cat.matches.filter((m) => m.knockout).forEach(compute);

  const matches = cat.matches.map((m) => done[m.id]);
  const ranking = [];
  matches.forEach((m) => {
    if (!m.ranks || !m.winnerId) return;
    ranking[m.ranks[0] - 1] = m.winnerId;
    ranking[m.ranks[1] - 1] = m.loserId;
  });
  return { cat, teams, matches, standings, ranking, ...buildStats(teams, matches) };
};

export const scorerEntries = (s) => Object.entries(s || {}).filter(([, n]) => n > 0);
export const scorerTotal = (s) => sum(scorerEntries(s).map(([, n]) => n));

const withRanks = (rows, same) => {
  let rank = 0;
  return rows.map((r, i) => {
    if (i === 0 || !same(rows[i - 1], r)) rank = i + 1;
    return { ...r, rank };
  });
};

const buildStats = (teams, matches) => {
  const table = {};
  const scorers = {};
  Object.values(teams).forEach((t) => (table[t.id] = { ...t, played: 0, scored: 0, conceded: 0 }));
  matches.forEach((m) => {
    if (m.played) {
      [[m.homeId, m.h, m.a], [m.awayId, m.a, m.h]].forEach(([id, mine, theirs]) => {
        table[id].played++;
        table[id].scored += mine;
        table[id].conceded += theirs;
      });
    }
    [[m.homeId, m.hs], [m.awayId, m.as]].forEach(([id, s]) =>
      scorerEntries(s).forEach(([num, n]) => {
        if (num === "csc") return; // contre son camp : aucun buteur
        const key = id + "-" + num;
        scorers[key] = scorers[key] || { key, team: teams[id], num: Number(num), goals: 0 };
        scorers[key].goals += n;
      })
    );
  });
  const rows = Object.values(table)
    .filter((t) => t.played)
    .map((t) => ({ ...t, attack: t.scored / t.played, defense: t.conceded / t.played }));
  const tie = (x, y) => x.attack === y.attack && x.defense === y.defense;
  return {
    attack: withRanks([...rows].sort((a, b) => b.attack - a.attack || a.defense - b.defense || byName(a, b)), tie),
    defense: withRanks([...rows].sort((a, b) => a.defense - b.defense || b.attack - a.attack || byName(a, b)), tie),
    scorers: withRanks(
      Object.values(scorers).sort((a, b) => b.goals - a.goals || byName(a.team, b.team) || a.num - b.num),
      (x, y) => x.goals === y.goals
    ),
  };
};
