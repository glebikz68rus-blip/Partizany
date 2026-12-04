'use strict';

let S = null;
let cam = { x: 0, y: 0, z: 12 };
let hoverTile = -1;
let selId = null;
let tab = 'focus';
let speed = 1;
let acc = 0;
let lastT = 0;
let modalOpen = false;
let endShown = false;
let mouseDown = false;
let dragged = false;
let downPos = null;
let cv, g;

const SPEED_MS = { 1: 420, 2: 190, 3: 85 };
const OCEAN = '#131726';

const rgbCache = {};
function rgbOf(hex) {
  if (!rgbCache[hex]) {
    rgbCache[hex] = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  }
  return rgbCache[hex];
}
function shade(hex, x, y) {
  const [r, gg, b] = rgbOf(hex);
  const v = ((x * 31 + y * 17) % 3) - 1;
  return 'rgb(' + Math.max(0, r + v * 9) + ',' + Math.max(0, gg + v * 9) + ',' + Math.max(0, b + v * 9) + ')';
}

function $(id) { return document.getElementById(id); }

function boot() {
  cv = $('cv');
  g = cv.getContext('2d');
  resize();
  window.addEventListener('resize', resize);

  const pick = $('pick');
  const defs = COUNTRY_DEFS.slice().sort((a, b) => b.pop - a.pop);
  for (const d of defs) {
    const b = document.createElement('button');
    b.className = 'cbtn';
    b.innerHTML = '<span class="chip" style="background:' + d.color + '"></span><span class="nm">' + d.name +
      '<small>' + IDEOLOGIES[d.ideology].name + ' · ' + d.leader + ' · экон. ' + d.eco + '</small></span>';
    b.onclick = () => startGame(d.id);
    pick.appendChild(b);
  }
  const rnd = document.createElement('button');
  rnd.className = 'cbtn';
  rnd.innerHTML = '<span class="chip" style="background:var(--gold)"></span><span class="nm">Случайная страна<small>довериться судьбе</small></span>';
  rnd.onclick = () => startGame(COUNTRY_DEFS[Math.floor(Math.random() * COUNTRY_DEFS.length)].id);
  pick.appendChild(rnd);

  cv.addEventListener('mousedown', e => { mouseDown = true; dragged = false; downPos = [e.clientX, e.clientY]; });
  window.addEventListener('mouseup', e => {
    if (mouseDown && !dragged && e.target === cv) clickTile(e);
    mouseDown = false;
  });
  window.addEventListener('mousemove', e => {
    if (!S) return;
    if (mouseDown && downPos) {
      const dx = e.clientX - downPos[0], dy = e.clientY - downPos[1];
      if (dragged || Math.abs(dx) + Math.abs(dy) > 6) {
        dragged = true;
        cam.x -= dx; cam.y -= dy;
        clampCam();
        downPos = [e.clientX, e.clientY];
      }
    }
    updateHover(e);
  });
  let tState = null;
  cv.addEventListener('touchstart', e => {
    if (!S) return;
    e.preventDefault();
    if (e.touches.length === 1) {
      const t = e.touches[0];
      tState = { mode: 'tap', x: t.clientX, y: t.clientY, t: Date.now() };
    } else if (e.touches.length >= 2) {
      const a = e.touches[0], b = e.touches[1];
      tState = { mode: 'pinch', d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: cam.z };
    }
  }, { passive: false });
  cv.addEventListener('touchmove', e => {
    if (!S || !tState) return;
    e.preventDefault();
    if (tState.mode === 'tap' || tState.mode === 'pan') {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - tState.x, dy = t.clientY - tState.y;
      if (tState.mode === 'tap') {
        if (Math.abs(dx) + Math.abs(dy) < 12) return;
        tState.mode = 'pan';
      }
      cam.x -= dx; cam.y -= dy;
      clampCam();
      tState.x = t.clientX; tState.y = t.clientY;
      $('tip').classList.add('hidden');
    } else if (tState.mode === 'pinch') {
      if (e.touches.length < 2) return;
      const a = e.touches[0], b = e.touches[1];
      const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (d <= 0) return;
      const mx = (a.clientX + b.clientX) / 2, my = (a.clientY + b.clientY) / 2;
      const old = cam.z;
      cam.z = Math.max(5, Math.min(26, tState.z * d / tState.d));
      cam.x = mx - (mx - cam.x) * (cam.z / old);
      cam.y = my - (my - cam.y) * (cam.z / old);
      clampCam();
    }
  }, { passive: false });
  cv.addEventListener('touchend', e => {
    if (!S || !tState) return;
    if (tState.mode === 'tap' && Date.now() - tState.t < 400) {
      hoverTile = tileAt({ clientX: tState.x, clientY: tState.y });
      clickTile({ clientX: tState.x, clientY: tState.y });
    }
    tState = null;
  });

  $('paneltoggle').onclick = () => {
    $('side').classList.toggle('collapsed');
    $('paneltoggle').classList.toggle('closed');
  };

  cv.addEventListener('wheel', e => {
    e.preventDefault();
    if (!S) return;
    const old = cam.z;
    cam.z = Math.max(5, Math.min(26, cam.z - Math.sign(e.deltaY) * 2));
    cam.x = e.clientX - (e.clientX - cam.x) * (cam.z / old);
    cam.y = e.clientY - (e.clientY - cam.y) * (cam.z / old);
    clampCam();
  }, { passive: false });

  window.addEventListener('keydown', e => {
    if (!S) return;
    if (e.code === 'Space') { e.preventDefault(); setSpeed(speed === 0 ? 1 : 0); }
  });

  $('btn-pause').onclick = () => setSpeed(0);
  $('sp1').onclick = () => setSpeed(1);
  $('sp2').onclick = () => setSpeed(2);
  $('sp3').onclick = () => setSpeed(3);
  $('z-in').onclick = () => { cam.z = Math.min(26, cam.z + 2); clampCam(); };
  $('z-out').onclick = () => { cam.z = Math.max(5, cam.z - 2); clampCam(); };

  $('side').addEventListener('click', sideClick);

  requestAnimationFrame(loop);
}

function resize() {
  cv.width = window.innerWidth;
  cv.height = window.innerHeight;
}

function clampCam() {
  if (!S) return;
  cam.x = Math.max(-100, Math.min(S.map.w * cam.z - cv.width + 100, cam.x));
  cam.y = Math.max(-100, Math.min(S.map.h * cam.z - cv.height + 100, cam.y));
}

function centerOn(k) {
  const x = (k % S.map.w) * cam.z, y = ((k / S.map.w) | 0) * cam.z;
  cam.x = x - cv.width / 2;
  cam.y = y - cv.height / 2;
  clampCam();
}

function startGame(id) {
  S = createSim(1000 + Math.floor(Math.random() * 9000), id);
  selId = id;
  $('start').classList.add('hidden');
  $('game').classList.remove('hidden');
  cam.z = window.innerWidth < 820 ? 16 : 12;
  centerOn(S.c[id].capital);
  renderTop(); renderSide(); renderLog();
  setSpeed(1);
}

function setSpeed(v) {
  speed = v;
  for (const [b, n] of [['btn-pause', 0], ['sp1', 1], ['sp2', 2], ['sp3', 3]]) {
    $(b).classList.toggle('on', n === v);
  }
}

function loop(ts) {
  const dt = Math.min(100, ts - lastT);
  lastT = ts;
  if (S && !modalOpen && speed > 0 && !S.gameOver && !S.victory) {
    acc += dt;
    const ms = SPEED_MS[speed];
    let monthBefore = Math.floor(S.day / 30);
    while (acc >= ms) {
      acc -= ms;
      tick(S);
      if (Math.floor(S.day / 30) !== monthBefore) {
        monthBefore = Math.floor(S.day / 30);
        renderTop(); renderSide(); renderLog();
      }
    }
    pumpEvents();
  }
  draw();
  requestAnimationFrame(loop);
}

function pumpEvents() {
  if (modalOpen || !S.events.length) return;
  if (S.gameOver || S.victory) {
    if (!endShown) {
      endShown = true;
      const win = S.victory;
      showModal(win ? 'ПОБЕДА' : 'ПОРАЖЕНИЕ',
        win ? S.c[S.playerId].name + ' достигает мировой гегемонии. История будет помнить вас.'
            : S.c[S.playerId].name + ' стёрта с карты мира.',
        [{ t: 'Заново', fn: () => location.reload() }, { t: 'Смотреть мир', fn: () => {} }]);
    }
    return;
  }
  const ev = S.events.shift();
  showModal(ev.title, ev.text, [{ t: 'OK', fn: () => {} }]);
}

function draw() {
  g.fillStyle = OCEAN;
  g.fillRect(0, 0, cv.width, cv.height);
  if (!S) return;
  const z = cam.z;
  const x0 = Math.max(0, Math.floor(cam.x / z));
  const y0 = Math.max(0, Math.floor(cam.y / z));
  const x1 = Math.min(S.map.w - 1, Math.ceil((cam.x + cv.width) / z));
  const y1 = Math.min(S.map.h - 1, Math.ceil((cam.y + cv.height) / z));
  const w = S.map.w, owner = S.map.owner, land = S.map.land;

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const k = y * w + x;
      const o = owner[k];
      if (!o) continue;
      const c = S.c[o];
      g.fillStyle = shade(c ? c.color : '#777', x, y);
      g.fillRect(x * z - cam.x, y * z - cam.y, z, z);
    }
  }

  g.fillStyle = 'rgba(6,8,16,0.9)';
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const k = y * w + x;
      const o = owner[k];
      if (!o) continue;
      const px = x * z - cam.x, py = y * z - cam.y;
      if (x + 1 >= w || owner[k + 1] !== o) g.fillRect(px + z - 1, py, 1, z);
      if (y + 1 < S.map.h && owner[k + w] !== o) g.fillRect(px, py + z - 1, z, 1);
      if (x - 1 < 0 || owner[k - 1] !== o) g.fillRect(px, py, 1, z);
      if (y - 1 < 0 || owner[k - w] !== o) g.fillRect(px, py, z, 1);
    }
  }

  for (const id of S.order) {
    const c = S.c[id];
    if (!c.alive) continue;
    const cx = (c.capital % w) * z - cam.x, cy = ((c.capital / w) | 0) * z - cam.y;
    if (cx < -z || cy < -z || cx > cv.width || cy > cv.height) continue;
    g.fillStyle = '#000';
    g.fillRect(cx - 2, cy - 2, Math.max(4, z / 2) + 4, Math.max(4, z / 2) + 4);
    g.fillStyle = id === S.playerId ? '#ffd700' : '#fff';
    g.fillRect(cx - 1, cy - 1, Math.max(3, z / 2), Math.max(3, z / 2));
    if (z >= 10) {
      g.fillStyle = '#000';
      g.font = 'bold ' + Math.max(9, z * 0.7) + 'px Courier New';
      g.fillText(c.name, cx + z, cy - z * 0.3);
    }
  }

  if (hoverTile >= 0 && S.map.owner[hoverTile]) {
    const hx = (hoverTile % w) * z - cam.x, hy = ((hoverTile / w) | 0) * z - cam.y;
    g.strokeStyle = '#fff';
    g.lineWidth = 2;
    g.strokeRect(hx + 1, hy + 1, z - 2, z - 2);
  }
}

function tileAt(e) {
  const x = Math.floor((e.clientX + cam.x) / cam.z);
  const y = Math.floor((e.clientY + cam.y) / cam.z);
  if (x < 0 || x >= S.map.w || y < 0 || y >= S.map.h) return -1;
  return y * S.map.w + x;
}

function updateHover(e) {
  if (!S) return;
  const tip = $('tip');
  hoverTile = tileAt(e);
  if (hoverTile < 0 || !S.map.owner[hoverTile] || modalOpen) {
    tip.classList.add('hidden');
    return;
  }
  const o = S.map.owner[hoverTile];
  const c = S.c[o];
  const me = S.c[S.playerId];
  let html = '<div class="tn">' + c.name + '</div>' +
    '<div class="td">' + IDEOLOGIES[c.ideology].name + ' · ' + c.leader.name + '</div>' +
    '<div class="td">Дивизий: ' + c.divisions + ' · Провинций: ' + c.tiles.length + '</div>';
  if (o !== S.playerId && me.wars.has(o) && isAdjacentTile(S, S.playerId, hoverTile)) {
    html += '<div class="attack">Клик — атаковать (' + Math.round(battleEstimate(S, me, c) * 100) + '% победа)</div>';
  }
  tip.innerHTML = html;
  tip.style.left = Math.min(cv.width - 250, e.clientX + 14) + 'px';
  tip.style.top = (e.clientY + 14) + 'px';
  tip.classList.remove('hidden');
}

function clickTile(e) {
  const k = tileAt(e);
  if (k < 0) return;
  const o = S.map.owner[k];
  if (!o) { selId = null; renderSide(); return; }
  selId = o;
  const me = S.c[S.playerId];
  if (o !== S.playerId && me.wars.has(o) && isAdjacentTile(S, S.playerId, k) && me.divisions >= 2) {
    const c = S.c[o];
    const p = Math.round(battleEstimate(S, me, c) * 100);
    showModal('Атака провинции',
      'Атаковать ' + c.name + '?<br>Ваши дивизии: <b>' + me.divisions + '</b> · у противника: <b>' + c.divisions + '</b><br>' +
      'Расчётный шанс победы: <b>' + p + '%</b><br><span class="note">Атака потребует потери дивизий с обеих сторон.</span>',
      [
        { t: 'Атаковать', fn: () => {
            const res = attackTile(S, S.playerId, k);
            if (res.ok) {
              showModal(res.won ? 'Победа!' : 'Отбито',
                res.won ? 'Провинция захвачена. Потери: вы −' + res.aLoss + ', противник −' + (res.dLoss + 1) + ' дивизий.'
                        : 'Атака отбита. Потери: вы −' + res.aLoss + ', противник −' + res.dLoss + ' дивизий.');
            }
            renderTop(); renderSide(); renderLog();
          } },
        { t: 'Отмена', fn: () => {} }
      ]);
    return;
  }
  renderSide();
}

function showEventModalDirect() {}

function showModal(title, html, buttons) {
  modalOpen = true;
  $('modal-bg').classList.remove('hidden');
  $('m-title').textContent = title;
  $('m-text').innerHTML = html;
  const btns = $('m-btns');
  btns.innerHTML = '';
  for (const b of (buttons || [{ t: 'OK', fn: () => {} }])) {
    const el = document.createElement('button');
    el.textContent = b.t;
    el.onclick = () => {
      $('modal-bg').classList.add('hidden');
      modalOpen = false;
      b.fn();
      if (S) { renderTop(); renderSide(); renderLog(); }
    };
    btns.appendChild(el);
  }
}

function sideClick(e) {
  const t = e.target.closest('[data-act]');
  if (!t || !S) return;
  const act = t.dataset.act;
  const id = t.dataset.id;
  const me = S.c[S.playerId];

  if (act === 'tab') { tab = id; renderSide(); return; }

  if (act === 'focus') {
    if (startFocus(S, me, id)) { renderLog(); renderSide(); }
    return;
  }
  if (act === 'recruit') {
    if (recruitDivision(S, me)) { renderLog(); renderTop(); renderSide(); }
    return;
  }
  if (act === 'mobilize') {
    mobilize(S, me);
    renderTop(); renderSide(); renderLog();
    return;
  }
  if (act === 'propaganda') {
    if (propaganda(S, me)) { renderTop(); renderSide(); renderLog(); }
    return;
  }
  if (act === 'invest') {
    if (invest(S, me)) { renderTop(); renderSide(); renderLog(); }
    return;
  }
  if (act === 'center') {
    selId = id;
    centerOn(S.c[id].capital);
    renderSide();
    return;
  }
  if (act === 'war') {
    declareWar(S, S.playerId, id, true);
    renderTop(); renderSide(); renderLog();
    return;
  }
  if (act === 'peace') {
    whitePeace(S, S.playerId, id);
    renderTop(); renderSide(); renderLog();
    return;
  }
  if (act === 'assass') {
    const target = $('assass-target') ? $('assass-target').value : null;
    if (!target) return;
    const res = assassinate(S, S.playerId, target);
    if (res.ok) {
      showModal(res.success ? 'Покушение удалось' : 'Покушение провалилось',
        res.success
          ? (res.discovered ? 'Лидер ' + S.c[target].name + ' мёртв. Вину раскрыли — вас ждут последствия.'
                            : 'Лидер ' + S.c[target].name + ' мёртв. Следы ведут в никуда.')
          : (res.discovered ? 'Заговор раскрыт. ' + S.c[target].name + ' в ярости.'
                            : 'Прокравшись в резиденцию, агент не смог выполнить приказ и исчез.'));
    } else {
      showModal('Невозможно', res.why);
    }
    renderTop(); renderSide(); renderLog();
    return;
  }
  if (act === 'rebels') {
    const res = supportRebels(S, S.playerId, id);
    if (!res.ok) showModal('Невозможно', res.why);
    renderTop(); renderSide(); renderLog();
    return;
  }
}

function renderTop() {
  if (!S) return;
  const c = S.c[S.playerId];
  $('t-date').textContent = fmtDate(S);
  $('t-pp').innerHTML = 'ПВ <b>' + Math.round(c.pp) + '</b>';
  $('t-money').innerHTML = 'Казна <b>' + Math.round(c.money) + '</b> (' + (monthlyIncome(S, c) >= 0 ? '+' : '') + Math.round(monthlyIncome(S, c)) + ')';
  $('t-mp').innerHTML = 'Резерв <b>' + Math.round(c.manpower) + '</b>';
  $('t-div').innerHTML = 'Дивизии <b>' + c.divisions + '</b>' + (c.queue.length ? ' (+' + c.queue.length + ')' : '');
  $('t-stab').innerHTML = 'Стаб. <b class="' + (c.stability < 40 ? 'warn' : '') + '">' + Math.round(c.stability) + '%</b>';
  $('t-unrest').innerHTML = 'Беспорядки <b class="' + (c.unrest > 60 ? 'warn' : '') + '">' + Math.round(c.unrest) + '</b>';
  $('t-leader').textContent = c.name + ' · ' + c.leader.name + ' (' + LEADER_TRAITS[c.leader.trait].name + ')';
}

function renderLog() {
  const box = $('logbox');
  if (!S) { box.innerHTML = ''; return; }
  box.innerHTML = S.log.slice(-8).map(l => '<div class="' + l.cls + '"><span class="lt">' + l.t + '</span>' + l.msg + '</div>').join('');
}

function renderSide() {
  if (!S) return;
  const me = S.c[S.playerId];
  document.querySelectorAll('.tabbtn').forEach(b => b.classList.toggle('on', b.dataset.id === tab));

  let sel = '<div class="ttl">' + me.name + '</div>' +
    '<div class="sub">' + IDEOLOGIES[me.ideology].name + ' · ' + me.leader.name + '</div>';
  if (me.wars.size) sel += '<div class="sub warn">Война: ' + [...me.wars].map(w => S.c[w].name).join(', ') + '</div>';
  if (me.cb.length) sel += '<div class="sub">Казус белли: ' + me.cb.map(w => S.c[w] ? S.c[w].name : w).join(', ') + '</div>';
  if (selId && selId !== S.playerId && S.c[selId]) {
    const o = S.c[selId];
    sel += '<div class="sub" style="margin-top:4px">Выбрано: <b>' + o.name + '</b> · ' + IDEOLOGIES[o.ideology].name +
      ' · ' + o.leader.name + ' · див. ' + o.divisions + ' · пров. ' + o.tiles.length + '</div>';
  }
  $('selinfo').innerHTML = sel;

  const p = $('panel');
  if (tab === 'focus') {
    let html = '<div class="note">Фокус можно вести один за раз. Завершённые — зелёным.</div>';
    for (const node of me.tree) {
      const f = FOCI[node.id];
      if (!f) continue;
      const done = me.done.includes(node.id);
      const reqOk = !node.req || me.done.includes(node.req);
      const cls = done ? 'done' : (me.focus === node.id ? 'avail' : reqOk ? 'avail' : 'locked');
      let bar = '';
      if (me.focus === node.id) {
        bar = '<div class="pbar"><div style="width:' + Math.round(100 * me.focusProg / f.days) + '%"></div></div>';
      }
      const click = (!done && reqOk && !me.focus) ? ' data-act="focus" data-id="' + node.id + '"' : '';
      html += '<div class="focus-item ' + cls + '"' + click + '><div class="fn">' + f.name + (me.focus === node.id ? ' — идёт' : '') + '</div>' +
        '<div class="fd">' + f.desc + ' · ' + f.days + ' дн.' + (node.req && !me.done.includes(node.req) ? ' · нужно: «' + (FOCI[node.req] ? FOCI[node.req].name : '?') + '»' : '') + '</div>' + bar + '</div>';
    }
    p.innerHTML = html;
  } else if (tab === 'army') {
    p.innerHTML =
      '<div class="row"><b>Дивизий:</b> ' + me.divisions + (me.queue.length ? ' <span class="note">(в казармах: ' + me.queue.length + ')</span>' : '') + '</div>' +
      '<div class="row"><b>Резерв:</b> ' + Math.round(me.manpower) + ' тыс.</div>' +
      '<div class="row"><button data-act="recruit" ' + (me.manpower < 10 || me.money < 25 ? 'disabled' : '') + '>Сформировать дивизию</button>' +
      '<span class="note">10 резерва + 25 казны · 30 дней</span></div>' +
      '<div class="row"><button data-act="mobilize">Всеобщая мобилизация</button><span class="note">+резерв, +10 беспорядков</span></div>' +
      '<div class="note">Атака: выберите вражескую провинцию на границе во время войны. Для войны нужен казус белли (фокусы) или 60 ПВ.</div>' +
      '<div class="row"><b>Сила атаки:</b> +' + Math.round(me.attackB * 100) + '% · <b>обороны:</b> +' + Math.round(me.defB * 100) + '%</div>';
  } else if (tab === 'pol') {
    const others = S.order.filter(id => S.c[id].alive && id !== S.playerId).sort((a, b) => S.c[a].name.localeCompare(S.c[b].name, 'ru'));
    let opts = '';
    for (const id of others) opts += '<option value="' + id + '"' + (selId === id ? ' selected' : '') + '>' + S.c[id].name + '</option>';
    p.innerHTML =
      '<div class="row"><button data-act="propaganda" ' + (me.pp < 30 ? 'disabled' : '') + '>Пропаганда (30 ПВ)</button><span class="note">−15 беспорядков</span></div>' +
      '<div class="row"><button data-act="invest" ' + (me.money < 50 ? 'disabled' : '') + '>Инвестировать (50 казны)</button><span class="note">+2 очка экономики, 20 очков = +1 уровень</span></div>' +
      '<div class="big">Тайные операции</div>' +
      '<div class="row"><select id="assass-target">' + opts + '</select>' +
      '<button data-act="assass">Покушение (60 ПВ + 150 казны)</button></div>' +
      '<div class="note">Шанс выше при разведке и беспорядках в стране цели. Провал может быть раскрыт — цель получит казус белли на вас.</div>' +
      '<div class="row"><button data-act="rebels" data-id="' + (selId && selId !== S.playerId ? selId : others[0]) + '" ' +
      (me.pp < 30 || me.money < 100 ? 'disabled' : '') + '>Поддержать повстанцев (30 ПВ + 100)</button>' +
      '<span class="note">цель — выбранная страна; +20 беспорядков</span></div>';
  } else {
    const list = S.order.filter(id => S.c[id].alive).sort((a, b) => S.c[b].tiles.length - S.c[a].tiles.length);
    let html = '<div class="note">Страны мира по размеру. Клик по названию — центрировать.</div>';
    for (const id of list) {
      const c = S.c[id];
      const war = c.wars.has(S.playerId);
      const mine = id === S.playerId;
      const cb = me.cb.includes(id);
      html += '<div class="wrow">' +
        '<span class="chip" style="background:' + c.color + '"></span>' +
        '<span class="wname" data-act="center" data-id="' + id + '">' + c.name + (mine ? ' (вы)' : '') + '</span>' +
        '<span class="wstat">' + IDEOLOGIES[c.ideology].name.slice(0, 4) + ' · див.' + c.divisions + '</span>' +
        (mine ? '' : war
          ? '<button data-act="peace" data-id="' + id + '">Мир</button>'
          : '<button data-act="war" data-id="' + id + '" ' + (cb || me.pp >= 60 ? '' : 'disabled') + ' title="' + (cb ? 'есть казус белли' : 'без КБ: 60 ПВ, −15 стабильности') + '">Война</button>') +
        '</div>';
    }
    p.innerHTML = html;
  }
}

window.addEventListener('DOMContentLoaded', boot);
