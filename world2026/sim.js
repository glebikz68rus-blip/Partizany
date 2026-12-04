'use strict';

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

function createSim(seed, playerId) {
  const rng = mulberry32((seed * 7919 + 13) >>> 0);
  const map = buildMap(seed);
  const S = {
    seed, rng, map, playerId,
    day: 0,
    c: {},
    order: [],
    log: [],
    events: [],
    landTiles: map.land.filter(Boolean).length,
    gameOver: false,
    victory: false,
    rebelCount: 0
  };

  for (const def of COUNTRY_DEFS) {
    const capIdx = map.capitals[def.id];
    S.c[def.id] = {
      id: def.id,
      name: def.name,
      color: def.color,
      ideology: def.ideology,
      leader: { name: def.leader, trait: def.trait, security: Math.floor(rng() * 3) },
      capital: capIdx,
      pop: def.pop,
      eco: def.eco,
      ecoP: 0,
      money: def.eco * 40 + 60,
      pp: 50,
      manpower: def.pop * 3,
      divisions: Math.max(2, Math.round(def.eco * 1.5 + def.pop / 100)),
      queue: [],
      stability: 60,
      unrest: 0,
      attackB: 0,
      defB: 0,
      intel: 0,
      mobilized: false,
      tiles: map.tiles[def.id].slice(),
      focus: null,
      focusProg: 0,
      done: [],
      cb: [],
      wars: new Set(),
      warEx: 0,
      alive: true,
      ai: def.id !== playerId,
      lastElection: 2026,
      tree: treeFor(def)
    };
    S.order.push(def.id);
  }
  log(S, '1 января 2026 года мир вступает в новую эру.', 'big');
  return S;
}

function relKey(a, b) { return a < b ? a + '|' + b : b + '|' + a; }

function fmtDate(S) {
  const d = S.day % 30 + 1;
  const totalMonths = Math.floor(S.day / 30);
  const y = 2026 + Math.floor(totalMonths / 12);
  const m = totalMonths % 12;
  return d + ' ' + MONTHS[m] + ' ' + y;
}

function log(S, msg, cls) {
  S.log.push({ t: fmtDate(S), msg, cls: cls || '' });
  if (S.log.length > 80) S.log.shift();
}

function pushEvent(S, title, text) {
  S.events.push({ title, text });
}

function neighborsOf(S, cid) {
  const res = new Set();
  const { w, h, owner } = S.map;
  for (const k of S.c[cid].tiles) {
    const x = k % w, y = (k / w) | 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const o = owner[ny * w + nx];
        if (o && o !== cid) res.add(o);
      }
    }
  }
  return [...res];
}

function isAdjacentTile(S, cid, k) {
  const { w, h, owner } = S.map;
  const x = k % w, y = (k / w) | 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      if (owner[ny * w + nx] === cid) return true;
    }
  }
  return false;
}

function traitMod(c, trait) {
  return c.leader.trait === trait;
}

function monthlyIncome(S, c) {
  let inc = c.eco * 8 + c.tiles.length * 0.4 - c.divisions * 0.8;
  if (traitMod(c, 'econ')) inc *= 1.1;
  if (traitMod(c, 'tyr')) inc *= 0.9;
  return inc;
}

function declareWar(S, aId, bId, aggressive) {
  const a = S.c[aId], b = S.c[bId];
  if (!a || !b || !a.alive || !b.alive || a.wars.has(bId)) return false;
  if (aggressive) {
    const cost = a.cb.includes(bId) ? 0 : 60;
    if (a.pp < cost) return false;
    a.pp -= cost;
    if (!a.cb.includes(bId)) {
      a.stability -= 15;
      a.unrest += 10;
    }
  }
  a.wars.add(bId);
  b.wars.add(aId);
  a.warEx = 0;
  log(S, '⚔ ' + a.name + ' объявляет войну ' + b.name + '!', 'war');
  if (aId === S.playerId || bId === S.playerId) pushEvent(S, 'Война!', a.name + ' и ' + b.name + ' вступают в войну.');
  return true;
}

function makePeace(S, aId, bId) {
  const a = S.c[aId], b = S.c[bId];
  if (!a || !b || !a.wars.has(bId)) return false;
  a.wars.delete(bId);
  b.wars.delete(aId);
  a.warEx = 0;
  b.warEx = 0;
  log(S, '🕊 ' + a.name + ' и ' + b.name + ' заключают мир.', 'peace');
  return true;
}

function battleEstimate(S, a, d) {
  const ap = a.divisions * (1 + a.attackB + (traitMod(a, 'mil') ? 0.1 : 0));
  const dp = d.divisions * (1 + d.defB) * 1.25;
  return ap / (ap + dp);
}

function attackTile(S, aId, k) {
  const a = S.c[aId];
  const o = S.map.owner[k];
  if (!o || o === aId || !a.wars.has(o)) return { ok: false, why: 'нет войны' };
  const d = S.c[o];
  if (!d.alive) return { ok: false, why: 'страна погибла' };
  if (a.divisions < 2) return { ok: false, why: 'мало дивизий (нужно 2)' };
  if (!isAdjacentTile(S, aId, k)) return { ok: false, why: 'провинция не граничит с вами' };

  const rng = S.rng;
  const ap = a.divisions * (1 + a.attackB + (traitMod(a, 'mil') ? 0.1 : 0)) * (0.75 + rng() * 0.5);
  const dp = d.divisions * (1 + d.defB) * 1.25 * (0.75 + rng() * 0.5);
  const won = ap > dp;

  const aLoss = Math.max(1, Math.round(1 + rng() * 2 + d.divisions * 0.03));
  const dLoss = Math.max(1, Math.round(1 + rng() * 2 + a.divisions * 0.03));
  a.divisions = Math.max(1, a.divisions - aLoss);
  d.divisions = Math.max(0, d.divisions - dLoss - (won ? 1 : 0));

  let captured = false;
  if (won) {
    S.map.owner[k] = aId;
    const dt = d.tiles.indexOf(k);
    if (dt >= 0) d.tiles.splice(dt, 1);
    a.tiles.push(k);
    captured = true;
    log(S, a.name + ' захватывает провинцию у ' + d.name, 'war');
  } else {
    log(S, 'Атака ' + a.name + ' на ' + d.name + ' отбита', 'war');
  }

  if (d.tiles.length === 0) {
    d.alive = false;
    d.divisions = 0;
    for (const e of [...d.wars]) { S.c[e].wars.delete(d.id); d.wars.delete(e); }
    d.focus = null;
    log(S, '☠ ' + d.name + ' аннексирована ' + a.name + '!', 'big');
    if (d.id === S.playerId) { S.gameOver = true; }
  }
  return { ok: true, won, captured, aLoss, dLoss };
}

function startFocus(S, c, focusId) {
  if (c.focus || !c.alive) return false;
  const node = c.tree.find(n => n.id === focusId);
  if (!node || c.done.includes(focusId)) return false;
  if (node.req && !c.done.includes(node.req)) return false;
  if (!FOCI[focusId]) return false;
  c.focus = focusId;
  c.focusProg = 0;
  return true;
}

function completeFocus(S, c) {
  const f = FOCI[c.focus];
  c.done.push(c.focus);
  log(S, '★ ' + c.name + ' завершает фокус «' + f.name + '»', 'focus');
  if (c.id === S.playerId) pushEvent(S, 'Фокус завершён', '«' + f.name + '»: ' + f.desc);
  f.fx(S, c);
  c.eco = Math.min(5, c.eco);
  c.focus = null;
  c.focusProg = 0;
}

function recruitDivision(S, c) {
  if (c.manpower < 10 || c.money < 25) return false;
  c.manpower -= 10;
  c.money -= 25;
  c.queue.push({ left: 20 });
  return true;
}

function mobilize(S, c) {
  c.manpower += c.pop * 2;
  c.unrest += 10;
  c.stability -= 5;
  log(S, c.name + ' проводит мобилизацию', 'big');
}

function propaganda(S, c) {
  if (c.pp < 30) return false;
  c.pp -= 30;
  c.unrest = Math.max(0, c.unrest - 15);
  c.stability += 3;
  return true;
}

function invest(S, c) {
  if (c.money < 50) return false;
  c.money -= 50;
  c.ecoP += 2;
  if (c.ecoP >= 20 && c.eco < 5) {
    c.ecoP -= 20;
    c.eco += 1;
    log(S, '★ ' + c.name + ': уровень экономики теперь ' + c.eco, 'focus');
  }
  return true;
}

function assassinate(S, aId, tId) {
  const a = S.c[aId], t = S.c[tId];
  if (!t || !t.alive || tId === aId) return { ok: false, why: 'неверная цель' };
  if (a.pp < 60 || a.money < 150) return { ok: false, why: 'нужно 60 ПВ и 150 казны' };
  a.pp -= 60;
  a.money -= 150;

  let chance = 0.35 + (a.intel ? 0.15 : 0) - t.leader.security * 0.06;
  if (t.unrest > 50) chance += 0.1;
  chance = Math.max(0.1, Math.min(0.8, chance));

  if (S.rng() < chance) {
    const discovered = S.rng() < 0.5;
    const old = t.leader.name;
    t.leader = {
      name: LEADER_NAMES[Math.floor(S.rng() * LEADER_NAMES.length)],
      trait: Object.keys(LEADER_TRAITS)[Math.floor(S.rng() * 4)],
      security: Math.floor(S.rng() * 3)
    };
    t.stability -= 20;
    t.unrest += 15;
    log(S, '🔪 Лидер ' + t.name + ' (' + old + ') убит! Новый лидер: ' + t.leader.name, 'big');
    if (tId === S.playerId) pushEvent(S, 'Покушение!', 'Ваш лидер ' + old + ' убит. Новый лидер: ' + t.leader.name + '.');
    if (discovered) {
      if (!t.cb.includes(aId)) t.cb.push(aId);
      log(S, t.name + ' обвиняет ' + a.name + ' в убийстве лидера!', 'war');
      if (tId === S.playerId || aId === S.playerId) pushEvent(S, 'Скандал', t.name + ' получил казус белли на ' + a.name + '.');
    }
    return { ok: true, success: true, discovered };
  }
  const discovered = S.rng() < 0.6;
  if (discovered) {
    if (!t.cb.includes(aId)) t.cb.push(aId);
    t.unrest += 0;
    log(S, 'Покушение ' + a.name + ' на лидера ' + t.name + ' провалилось и раскрыто!', 'war');
  } else {
    log(S, 'Покушение ' + a.name + ' провалилось без следов.', '');
  }
  return { ok: true, success: false, discovered };
}

function supportRebels(S, aId, tId) {
  const a = S.c[aId], t = S.c[tId];
  if (!t || !t.alive || tId === aId) return { ok: false, why: 'неверная цель' };
  if (a.pp < 30 || a.money < 100) return { ok: false, why: 'нужно 30 ПВ и 100 казны' };
  a.pp -= 30;
  a.money -= 100;
  t.unrest += 20;
  const discovered = S.rng() < 0.4;
  if (discovered) {
    if (!t.cb.includes(aId)) t.cb.push(aId);
    log(S, t.name + ' раскрыл финансирование повстанцев ' + a.name + '!', 'war');
  } else {
    log(S, a.name + ' тайно поддерживает повстанцев в ' + t.name, '');
  }
  return { ok: true, discovered };
}

function whitePeace(S, aId, bId) {
  const a = S.c[aId], b = S.c[bId];
  if (!a.wars.has(bId)) return false;
  const theirEx = b.warEx, myEx = a.warEx;
  const accept = theirEx * 2 + S.rng() * 30 > 25 + myEx;
  if (accept || b.divisions < 3) { makePeace(S, aId, bId); return true; }
  log(S, b.name + ' отклоняет предложение о мире.', '');
  return false;
}

function newCountry(S, id, name, color, ideology, capital, tiles, parent) {
  S.c[id] = {
    id, name, color, ideology,
    leader: { name: LEADER_NAMES[Math.floor(S.rng() * LEADER_NAMES.length)], trait: Object.keys(LEADER_TRAITS)[Math.floor(S.rng() * 4)], security: 1 },
    capital,
    pop: parent.pop * (tiles.length / Math.max(1, parent.tiles.length)),
    eco: parent.eco,
    ecoP: 0,
    money: parent.money * 0.3,
    pp: 30,
    manpower: parent.manpower * 0.3,
    divisions: Math.max(2, Math.round(parent.divisions * 0.4)),
    queue: [],
    stability: 55,
    unrest: 20,
    attackB: 0,
    defB: 0,
    intel: 0,
    mobilized: parent.mobilized,
    tiles,
    focus: null,
    focusProg: 0,
    done: [],
    cb: [parent.id],
    wars: new Set(),
    warEx: 0,
    alive: true,
    ai: id !== S.playerId,
    lastElection: 2026,
    tree: GENERIC_TREE.slice()
  };
  S.order.push(id);
}

function revolution(S, c) {
  const rebelIdeo = c.ideology === 'comm' ? 'dem' : (S.rng() < 0.5 ? 'comm' : 'auth');
  const cap = c.capital;
  const sorted = c.tiles.slice().sort((p, q) => dist2(S, q, cap) - dist2(S, p, cap));
  const n = Math.max(1, Math.floor(sorted.length * 0.4));
  const rebelTiles = sorted.slice(0, n);
  const stay = sorted.slice(n);

  for (const k of rebelTiles) S.map.owner[k] = null;
  c.tiles = stay;

  const suffix = rebelIdeo === 'comm' ? ' (красные)' : rebelIdeo === 'auth' ? ' (хунта)' : ' (республиканцы)';
  const base = c.name.replace(/\s*\(.*\)$/, '');
  const id = c.id + '_r' + (S.rebelCount++);
  const color = IDEOLOGIES[rebelIdeo].color;
  newCountry(S, id, base + suffix, color, rebelIdeo, rebelTiles[0], rebelTiles, c);
  const r = S.c[id];
  for (const k of rebelTiles) S.map.owner[k] = id;
  if (rebelTiles.includes(cap) || stay.length === 0) {
    r.capital = rebelTiles[0];
    if (stay.length) {
      c.capital = stay[0];
    }
  }

  c.wars.add(id);
  r.wars.add(c.id);
  c.unrest = 30;
  c.stability = Math.max(10, c.stability - 10);

  log(S, '🔥 РЕВОЛЮЦИЯ в ' + c.name + '! Образована ' + r.name + ' (' + IDEOLOGIES[rebelIdeo].name + '). Война!', 'big');
  if (c.id === S.playerId || r.id === S.playerId) {
    pushEvent(S, 'РЕВОЛЮЦИЯ!', 'В ' + c.name + ' победила революция. ' + r.name + ' объявляет независимость и начинает гражданскую войну.');
  }
}

function dist2(S, k, cap) {
  const w = S.map.w;
  const dx = (k % w) - (cap % w);
  const dy = ((k / w) | 0) - ((cap / w) | 0);
  return dx * dx + dy * dy;
}

function coup(S, c) {
  const old = c.leader.name;
  c.leader = { name: 'Ген. ' + LEADER_NAMES[Math.floor(S.rng() * LEADER_NAMES.length)], trait: 'mil', security: 2 };
  c.ideology = c.ideology === 'auth' ? 'auth' : 'auth';
  c.unrest = Math.max(0, c.unrest - 30);
  c.stability += 5;
  log(S, '🎖 Военный переворот в ' + c.name + ': ' + old + ' свергнут, власть у ' + c.leader.name, 'big');
  if (c.id === S.playerId) pushEvent(S, 'Переворот!', 'Военные свергли ' + old + '. Новый лидер: ' + c.leader.name + '. Страна становится авторитарной.');
}

function elections(S, c) {
  const old = c.leader.name;
  c.leader = {
    name: LEADER_NAMES[Math.floor(S.rng() * LEADER_NAMES.length)],
    trait: Object.keys(LEADER_TRAITS)[Math.floor(S.rng() * 4)],
    security: Math.floor(S.rng() * 3)
  };
  c.stability += 3;
  c.lastElection = 2026 + Math.floor(S.day / 360);
  let extra = '';
  if (c.unrest > 60 && S.rng() < 0.3) {
    c.ideology = 'auth';
    extra = ' Победу одержали авторитаристы — страна сворачивает демократию.';
  }
  log(S, '🗳 Выборы в ' + c.name + ': новый лидер ' + c.leader.name + '.' + extra, 'big');
  if (c.id === S.playerId) pushEvent(S, 'Выборы', 'Победил ' + c.leader.name + ' (' + LEADER_TRAITS[c.leader.trait].name + ').' + extra);
}

function aiTurn(S, c) {
  const rng = S.rng;

  if (c.money > 200 && c.eco < 5 && rng() < 0.4) invest(S, c);

  const target = 4 + c.eco * 3 + (c.wars.size ? 6 : 0);
  let recruits = 0;
  while (c.divisions + c.queue.length < target && recruits < 5) {
    if (!recruitDivision(S, c)) break;
    recruits++;
  }

  if (!c.focus) {
    const avail = c.tree.filter(n => !c.done.includes(n.id) && (!n.req || c.done.includes(n.req)));
    if (avail.length) {
      const mil = avail.filter(n => FOCI[n.id] && /Воен|Милит|призыв|Реформа армии|Модерн|Перевоор|Ядер|Атом|Авиан|Линия/.test(FOCI[n.id].name));
      const pick = (c.wars.size && mil.length && rng() < 0.7) ? mil[0] : avail[Math.floor(rng() * avail.length)];
      startFocus(S, c, pick.id);
    }
  }

  if (!c.wars.size && c.cb.length && rng() < 0.20) {
    const cands = c.cb.filter(t => S.c[t] && S.c[t].alive && neighborsOf(S, c.id).includes(t));
    if (cands.length) {
      const t = cands[Math.floor(rng() * cands.length)];
      if (S.c[t].divisions * 1.5 < c.divisions) declareWar(S, c.id, t, true);
    }
  } else if (!c.wars.size && rng() < 0.015) {
    const ns = neighborsOf(S, c.id).filter(t => S.c[t] && S.c[t].alive);
    if (ns.length) {
      const t = ns[Math.floor(rng() * ns.length)];
      if (S.c[t].divisions * 1.8 < c.divisions && c.pp >= 60) declareWar(S, c.id, t, true);
    }
  }

  if (c.wars.size) {
    let attacks = 1 + (rng() < 0.5 ? 1 : 0);
    for (const e of [...c.wars]) {
      const en = S.c[e];
      if (!en || !en.alive) continue;
      const border = en.tiles.filter(k => isAdjacentTile(S, c.id, k));
      while (attacks > 0 && border.length && c.divisions >= 2) {
        const k = border[Math.floor(rng() * border.length)];
        attackTile(S, c.id, k);
        attacks--;
        const i = border.indexOf(k);
        if (i >= 0) border.splice(i, 1);
      }
    }
    const enemies = [...c.wars].filter(e => S.c[e] && S.c[e].alive);
    if (enemies.length && c.warEx > 12 && rng() < 0.3) {
      whitePeace(S, c.id, enemies[0]);
    }
  }
}

function monthly(S) {
  for (const id of [...S.order]) {
    const c = S.c[id];
    if (!c.alive) continue;

    c.money += monthlyIncome(S, c);
    if (c.money < 0) { c.money = 0; c.stability -= 2; c.unrest += 3; }

    c.pp += 2 + (traitMod(c, 'dip') ? 1 : 0);
    const mpGain = c.pop * 2 * (c.mobilized ? 1.5 : 1);
    c.manpower = Math.min(c.pop * 8, c.manpower + mpGain);

    for (let i = c.queue.length - 1; i >= 0; i--) {
      c.queue[i].left -= 30;
      if (c.queue[i].left <= 0) {
        c.queue.splice(i, 1);
        c.divisions += 1;
        if (c.id === S.playerId) log(S, 'Сформирована новая дивизия (' + c.name + ')', 'focus');
      }
    }

    if (c.wars.size) {
      c.warEx += 1;
      c.unrest += 1 * c.wars.size;
    } else if (c.stability > 65) {
      c.unrest = Math.max(0, c.unrest - 2);
    }
    if (traitMod(c, 'cha')) c.unrest = Math.max(0, c.unrest - 1);
    if (traitMod(c, 'tyr')) c.stability = Math.min(100, c.stability + 1);
    c.stability = Math.max(0, Math.min(100, c.stability + (c.stability < 60 ? 1 : -0.5)));
    c.unrest = Math.max(0, Math.min(150, c.unrest));

    if (c.unrest >= 100) {
      revolution(S, c);
      continue;
    }
    if (c.unrest > 70 && S.rng() < 0.12) {
      coup(S, c);
    }

    const year = 2026 + Math.floor(S.day / 360);
    if (c.ideology === 'dem' && year % 4 === 0 && year !== c.lastElection && S.map && c.alive) {
      elections(S, c);
    }

    if (c.ai) aiTurn(S, c);
  }

  for (const id of [...S.order]) {
    const c = S.c[id];
    if (c.alive && c.id === S.playerId && c.tiles.length / S.landTiles >= 0.3 && !S.victory) {
      S.victory = true;
      pushEvent(S, 'МИРОВАЯ ГЕГЕМОНИЯ!', c.name + ' контролирует 30% мира. Вы победили!');
    }
  }
}

function daily(S) {
  S.day++;
  for (const id of S.order) {
    const c = S.c[id];
    if (!c.alive) continue;
    if (c.focus) {
      c.focusProg++;
      const f = FOCI[c.focus];
      if (f && c.focusProg >= f.days) completeFocus(S, c);
    }
  }
  if (S.day % 30 === 0) monthly(S);
}

function tick(S) {
  daily(S);
}
