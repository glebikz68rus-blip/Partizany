'use strict';

const IDEOLOGIES = {
  dem:  { name: 'Демократия',   color: '#4d7dd0' },
  auth: { name: 'Авторитаризм', color: '#d08b3c' },
  comm: { name: 'Коммунизм',    color: '#c94f4f' },
  mon:  { name: 'Монархия',     color: '#9a5fd0' }
};

const LEADER_TRAITS = {
  econ: { name: 'Экономист',  desc: '+10% доход казны' },
  mil:  { name: 'Военный',    desc: '+10% силы атаки' },
  cha:  { name: 'Харизматик', desc: 'беспорядки растут медленнее' },
  dip:  { name: 'Дипломат',   desc: '+1 полит. власть в месяц' },
  tyr:  { name: 'Тиран',      desc: 'стабильность выше, но казна беднее' }
};

const LEADER_NAMES = [
  'А. Верников', 'Б. Крайнов', 'В. Стальнов', 'Г. Ортис', 'Д. Ковач',
  'Е. Ланге', 'Ж. Мори', 'З. Хайдер', 'И. Савойский', 'К. Дюран',
  'Л. Фаррелл', 'М. Озол', 'Н. Тагоре', 'О. Бекри', 'П. Ясуда',
  'Р. Стром', 'С. Мбеки', 'Т. Валдес', 'У. Крамер', 'Ф. Андраде'
];

const COUNTRY_DEFS = [
  { id: 'U',  name: 'США',                 color: '#3f6fb5', pop: 340,  eco: 5, ideology: 'dem',  leader: 'Х. Колдвелл',   trait: 'econ', capital: [15, 10], tree: 'U' },
  { id: 'K',  name: 'Канада',              color: '#7fb0d0', pop: 39,   eco: 4, ideology: 'dem',  leader: 'М. Трембле',    trait: 'dip',  capital: [14, 5],  tree: null },
  { id: 'M',  name: 'Мексика',             color: '#5a8f4f', pop: 130,  eco: 3, ideology: 'dem',  leader: 'Р. Вальдес',    trait: 'cha',  capital: [12, 14], tree: null },
  { id: 'L',  name: 'Колумбия',            color: '#c9a83f', pop: 52,   eco: 2, ideology: 'dem',  leader: 'Э. Ривас',      trait: 'dip',  capital: [18, 17], tree: null },
  { id: 'l',  name: 'Венесуэла',           color: '#b5893a', pop: 28,   eco: 2, ideology: 'auth', leader: 'К. Морено',     trait: 'mil',  capital: [23, 17], tree: null },
  { id: 'P',  name: 'Перу',                color: '#a5693f', pop: 34,   eco: 2, ideology: 'dem',  leader: 'Х. Киспе',      trait: 'cha',  capital: [17, 21], tree: null },
  { id: 'B',  name: 'Бразилия',            color: '#4f9e5f', pop: 215,  eco: 3, ideology: 'dem',  leader: 'Л. Силва',      trait: 'econ', capital: [24, 21], tree: null },
  { id: 'A',  name: 'Аргентина',           color: '#74c3d0', pop: 46,   eco: 3, ideology: 'dem',  leader: 'М. Ибарра',     trait: 'dip',  capital: [20, 29], tree: null },
  { id: 'o',  name: 'Чили',                color: '#b56a4f', pop: 19,   eco: 3, ideology: 'dem',  leader: 'С. Роке',       trait: 'econ', capital: [16, 29], tree: null },
  { id: 'W',  name: 'Великобритания',      color: '#b55fa8', pop: 68,   eco: 4, ideology: 'dem',  leader: 'Дж. Хартли',    trait: 'dip',  capital: [42, 10], tree: null },
  { id: 'F',  name: 'Франция',             color: '#55a8c9', pop: 66,   eco: 4, ideology: 'dem',  leader: 'М. Дюпен',      trait: 'econ', capital: [44, 13], tree: null },
  { id: 'S',  name: 'Испания',             color: '#c9c24f', pop: 48,   eco: 3, ideology: 'dem',  leader: 'П. Ортега',     trait: 'cha',  capital: [43, 14], tree: null },
  { id: 'd',  name: 'Бенилюкс',            color: '#e08a3f', pop: 12,   eco: 4, ideology: 'dem',  leader: 'Р. Вермёлен',   trait: 'econ', capital: [46, 11], tree: null },
  { id: 'D',  name: 'Германия',            color: '#8f9aa6', pop: 84,   eco: 5, ideology: 'dem',  leader: 'К. Вебер',      trait: 'econ', capital: [47, 12], tree: 'D' },
  { id: 'O',  name: 'Польша',              color: '#d05f7f', pop: 37,   eco: 3, ideology: 'dem',  leader: 'А. Ковальский', trait: 'mil',  capital: [51, 12], tree: null },
  { id: 'T',  name: 'Италия',              color: '#6faa7f', pop: 58,   eco: 3, ideology: 'dem',  leader: 'Л. Моретти',    trait: 'cha',  capital: [47, 15], tree: null },
  { id: 'x',  name: 'Румыния',             color: '#b5b53f', pop: 19,   eco: 2, ideology: 'dem',  leader: 'И. Попеску',    trait: 'dip',  capital: [54, 15], tree: null },
  { id: 'X',  name: 'Украина',             color: '#cad04f', pop: 38,   eco: 2, ideology: 'dem',  leader: 'А. Гончар',     trait: 'mil',  capital: [55, 13], tree: 'X' },
  { id: 'b',  name: 'Беларусь',            color: '#9a7fb5', pop: 9,    eco: 2, ideology: 'auth', leader: 'С. Ермолин',    trait: 'tyr',  capital: [52, 10], tree: null },
  { id: 'w',  name: 'Скандинавия',         color: '#4f8fb5', pop: 11,   eco: 4, ideology: 'dem',  leader: 'И. Хансен',     trait: 'econ', capital: [49, 7],  tree: null },
  { id: 'R',  name: 'Россия',              color: '#7a6fa8', pop: 143,  eco: 4, ideology: 'auth', leader: 'П. Воронцов',   trait: 'tyr',  capital: [70, 7],  tree: 'R' },
  { id: 'V',  name: 'Казахстан',           color: '#9aa05f', pop: 20,   eco: 2, ideology: 'auth', leader: 'А. Назарбек',   trait: 'dip',  capital: [64, 14], tree: null },
  { id: 'Y',  name: 'Турция',              color: '#c98f5f', pop: 86,   eco: 3, ideology: 'auth', leader: 'Э. Йылдыз',     trait: 'mil',  capital: [55, 16], tree: null },
  { id: 'h',  name: 'Ирак',                color: '#a05f3f', pop: 44,   eco: 2, ideology: 'auth', leader: 'С. аль-Хашими', trait: 'dip',  capital: [59, 17], tree: null },
  { id: 'H',  name: 'Саудовская Аравия',   color: '#3f9e7f', pop: 36,   eco: 4, ideology: 'mon',  leader: 'Ф. ас-Сауд',    trait: 'tyr',  capital: [59, 20], tree: null },
  { id: 'J',  name: 'Иран',                color: '#7fa05f', pop: 89,   eco: 3, ideology: 'auth', leader: 'Р. Фарази',     trait: 'tyr',  capital: [62, 17], tree: null },
  { id: 'E',  name: 'Египет',              color: '#c9b56f', pop: 110,  eco: 2, ideology: 'auth', leader: 'К. Фарук',      trait: 'tyr',  capital: [52, 19], tree: null },
  { id: 'G',  name: 'Алжир',               color: '#8fae5f', pop: 45,   eco: 2, ideology: 'auth', leader: 'М. Кадри',      trait: 'mil',  capital: [47, 17], tree: null },
  { id: 'i',  name: 'Ливия',               color: '#a8a85f', pop: 7,    eco: 1, ideology: 'auth', leader: 'Х. Сенусси',    trait: 'tyr',  capital: [50, 18], tree: null },
  { id: 'N',  name: 'Нигерия',             color: '#5f9e7a', pop: 220,  eco: 2, ideology: 'dem',  leader: 'А. Абубакар',   trait: 'cha',  capital: [46, 22], tree: null },
  { id: 'Q',  name: 'Эфиопия',             color: '#8f6f4f', pop: 120,  eco: 1, ideology: 'auth', leader: 'Т. Гебре',      trait: 'cha',  capital: [54, 23], tree: null },
  { id: 'C',  name: 'ДР Конго',            color: '#6f9e8f', pop: 100,  eco: 1, ideology: 'dem',  leader: 'П. Лумба',      trait: 'cha',  capital: [50, 25], tree: null },
  { id: 'z',  name: 'Танзания',            color: '#9e8f4f', pop: 65,   eco: 1, ideology: 'dem',  leader: 'Дж. Мвена',     trait: 'dip',  capital: [53, 27], tree: null },
  { id: 'Z',  name: 'ЮАР',                 color: '#4f7f9e', pop: 60,   eco: 3, ideology: 'dem',  leader: 'Л. Дламини',    trait: 'econ', capital: [51, 31], tree: null },
  { id: 'm',  name: 'Монголия',            color: '#b58f6f', pop: 3,    eco: 1, ideology: 'auth', leader: 'Х. Батбаяр',    trait: 'dip',  capital: [73, 11], tree: null },
  { id: '1',  name: 'Китай',               color: '#c94f4f', pop: 1410, eco: 5, ideology: 'comm', leader: 'Ли Вэй',        trait: 'mil',  capital: [73, 15], tree: 'C1' },
  { id: '2',  name: 'Индия',               color: '#d98c4a', pop: 1400, eco: 4, ideology: 'dem',  leader: 'А. Шарма',      trait: 'cha',  capital: [68, 18], tree: 'I2' },
  { id: '3',  name: 'Пакистан',            color: '#5f8f6f', pop: 240,  eco: 2, ideology: 'auth', leader: 'И. Хан',        trait: 'mil',  capital: [64, 17], tree: null },
  { id: '4',  name: 'Япония',              color: '#d9a0b5', pop: 124,  eco: 5, ideology: 'dem',  leader: 'Х. Танака',     trait: 'econ', capital: [85, 12], tree: 'J4' },
  { id: '5',  name: 'Южная Корея',         color: '#6fa8c9', pop: 52,   eco: 4, ideology: 'dem',  leader: 'Пак Чон Су',    trait: 'econ', capital: [81, 12], tree: null },
  { id: '9',  name: 'Филиппины',           color: '#c9a05f', pop: 115,  eco: 2, ideology: 'dem',  leader: 'Р. Дингласан',  trait: 'cha',  capital: [82, 19], tree: null },
  { id: '8',  name: 'Вьетнам',             color: '#a8c95f', pop: 100,  eco: 2, ideology: 'comm', leader: 'Нгуен Ван Минь', trait: 'tyr', capital: [76, 20], tree: null },
  { id: '6',  name: 'Индонезия',           color: '#4fa89a', pop: 280,  eco: 3, ideology: 'dem',  leader: 'Д. Прамудио',   trait: 'dip',  capital: [79, 24], tree: null },
  { id: '7',  name: 'Австралия',           color: '#c9955f', pop: 26,   eco: 4, ideology: 'dem',  leader: 'Дж. Митчелл',   trait: 'econ', capital: [83, 29], tree: null },
  { id: '0',  name: 'Гренландия',          color: '#cfe3ea', pop: 1,    eco: 1, ideology: 'dem',  leader: 'Н. Олсен',      trait: 'dip',  capital: [35, 2],  tree: null }
];

const FOCI = {
  g_econ1:  { name: 'Экономические реформы',     days: 35, desc: '+6 очков экономики',        fx: (S, c) => { c.ecoP += 6; } },
  g_ind:    { name: 'Промышленный рывок',        days: 50, desc: '+8 очков экономики, +100 казны', req: 'g_econ1', fx: (S, c) => { c.ecoP += 8; c.money += 100; } },
  g_mil1:   { name: 'Военная реформа',           days: 35, desc: '+10% силы атаки',           fx: (S, c) => { c.attackB += 0.10; } },
  g_consc:  { name: 'Всеобщий призыв',           days: 45, desc: 'резерв растёт в 1.5 раза, +резерв', req: 'g_mil1', fx: (S, c) => { c.mobilized = true; c.manpower += c.pop * 2; c.unrest += 5; } },
  g_prop:   { name: 'Государственная пропаганда', days: 35, desc: '-25 беспорядков, +10 стабильности', fx: (S, c) => { c.unrest = Math.max(0, c.unrest - 25); c.stability += 10; } },
  g_auto:   { name: 'Автономия регионов',        days: 45, desc: '-40 беспорядков',           req: 'g_prop', fx: (S, c) => { c.unrest = Math.max(0, c.unrest - 40); } },
  g_diplo:  { name: 'Курс дипломатии',           days: 30, desc: '+150 политической власти',  fx: (S, c) => { c.pp += 150; } },
  g_intel:  { name: 'Служба разведки',           days: 40, desc: 'шанс покушений +15%',       req: 'g_diplo', fx: (S, c) => { c.intel = 1; } },
  g_claim:  { name: 'Территориальные претензии', days: 40, desc: 'казус белли на соседа',     fx: (S, c) => { const n = neighborsOf(S, c.id).filter(x => !c.cb.includes(x) && S.c[x].alive); if (n.length) c.cb.push(n[Math.floor(S.rng() * n.length)]); } },
  g_milit:  { name: 'Милитаризм',                days: 50, desc: '+15% атаки, КБ на всех соседей', req: 'g_mil1', fx: (S, c) => { c.attackB += 0.15; for (const n of neighborsOf(S, c.id)) if (!c.cb.includes(n)) c.cb.push(n); c.stability -= 5; } },
  g_export: { name: 'Идеологический экспорт',    days: 45, desc: 'беспорядки у идеологических врагов', req: 'g_prop', fx: (S, c) => { for (const n of neighborsOf(S, c.id)) { const t = S.c[n]; if (t.alive && t.ideology !== c.ideology) { t.unrest += 20; log(S, c.name + ' раскачивает обстановку в ' + t.name); } } c.stability += 5; } },
  g_nuke:   { name: 'Ядерная программа',         days: 70, desc: '+20% атаки, соседи встревожены', req: 'g_milit', fx: (S, c) => { c.attackB += 0.20; c.money -= 200; for (const n of neighborsOf(S, c.id)) if (S.c[n].alive) S.c[n].unrest += 5; } },

  u_isol:     { name: 'Америка прежде всего',   days: 40, desc: '+300 казны, -10 беспорядков', fx: (S, c) => { c.money += 300; c.unrest = Math.max(0, c.unrest - 10); } },
  u_nato:     { name: 'НАТО 2.0',               days: 50, desc: '+2 дивизии, +5 стабильности', req: 'u_isol', fx: (S, c) => { c.divisions += 2; c.stability += 5; } },
  u_space:    { name: 'Космическая гонка',      days: 55, desc: '+8 очков экономики, разведка', req: 'u_isol', fx: (S, c) => { c.ecoP += 8; c.intel = 1; } },
  u_sanctions: { name: 'Режим санкций',         days: 40, desc: 'казна врагов урезана на 80',  req: 'u_nato', fx: (S, c) => { for (const t of Object.values(S.c)) if (t.alive && t.id !== c.id && (t.ideology === 'auth' || t.ideology === 'comm')) { t.money -= 80; log(S, c.name + ' вводит санкции против ' + t.name); } } },
  u_carriers: { name: 'Авианосные группы',      days: 60, desc: '+15% силы атаки',             req: 'u_nato', fx: (S, c) => { c.attackB += 0.15; } },

  r_world:   { name: 'Русский мир',                days: 40, desc: 'КБ на Украину, Беларусь, Казахстан', fx: (S, c) => { for (const t of ['X', 'b', 'V']) if (S.c[t] && S.c[t].alive && !c.cb.includes(t)) c.cb.push(t); c.attackB += 0.05; } },
  r_army:    { name: 'Реформа армии',              days: 45, desc: '+15% силы атаки', req: 'r_world', fx: (S, c) => { c.attackB += 0.15; } },
  r_wagner:  { name: 'Частные военные компании',   days: 40, desc: '+3 дивизии, разведка', req: 'r_army', fx: (S, c) => { c.divisions += 3; c.intel = 1; } },
  r_gas:     { name: 'Энергетическая экспансия',   days: 40, desc: '+400 казны', fx: (S, c) => { c.money += 400; } },
  r_sphere:  { name: 'Восстановление сферы',       days: 60, desc: 'КБ на всех соседей, +5 стабильности', req: 'r_army', fx: (S, c) => { for (const n of neighborsOf(S, c.id)) if (!c.cb.includes(n)) c.cb.push(n); c.stability += 5; } },

  c_silk:   { name: 'Новый шёлковый путь',        days: 40, desc: '+400 казны, +6 очков экономики', fx: (S, c) => { c.money += 400; c.ecoP += 6; } },
  c_taiwan: { name: 'Морской вопрос',             days: 45, desc: 'КБ на Японию и Филиппины', req: 'c_silk', fx: (S, c) => { for (const t of ['4', '9']) if (S.c[t].alive && !c.cb.includes(t)) c.cb.push(t); } },
  c_pla:    { name: 'Модернизация армии',         days: 50, desc: '+15% атаки, +3 дивизии', req: 'c_taiwan', fx: (S, c) => { c.attackB += 0.15; c.divisions += 3; } },
  c_common: { name: 'Сообщество единой судьбы',   days: 40, desc: '-20 беспорядков, +10 стабильности', req: 'c_silk', fx: (S, c) => { c.unrest = Math.max(0, c.unrest - 20); c.stability += 10; } },
  c_tech:   { name: 'Технологический суверенитет', days: 55, desc: '+10 очков экономики', req: 'c_common', fx: (S, c) => { c.ecoP += 10; } },

  i_digital: { name: 'Цифровая Индия',        days: 40, desc: '+8 очков экономики', fx: (S, c) => { c.ecoP += 8; } },
  i_atomic:  { name: 'Атомная триада',        days: 50, desc: '+20% атаки, КБ на Пакистан', req: 'i_digital', fx: (S, c) => { c.attackB += 0.20; if (S.c['3'].alive && !c.cb.includes('3')) c.cb.push('3'); } },
  i_people:  { name: 'Демографический ресурс', days: 35, desc: 'большой приток резерва', fx: (S, c) => { c.manpower += c.pop * 5; } },
  i_ocean:   { name: 'Океанская политика',    days: 45, desc: '+10% атаки, +5 стабильности', req: 'i_atomic', fx: (S, c) => { c.attackB += 0.10; c.stability += 5; } },

  d_eu:      { name: 'Европейская армия',     days: 45, desc: '+3 дивизии, +10% атаки', fx: (S, c) => { c.divisions += 3; c.attackB += 0.10; } },
  d_energy:  { name: 'Энергонезависимость',   days: 40, desc: '+300 казны, +5 очков экономики', req: 'd_eu', fx: (S, c) => { c.money += 300; c.ecoP += 5; } },
  d_ind4:    { name: 'Индустрия 4.0',         days: 55, desc: '+8 очков экономики', req: 'd_energy', fx: (S, c) => { c.ecoP += 8; } },

  x_eu:      { name: 'Евроинтеграция',         days: 40, desc: '+6 очков экономики, +10 стабильности', fx: (S, c) => { c.ecoP += 6; c.stability += 10; } },
  x_aid:     { name: 'Западная военная помощь', days: 40, desc: '+3 дивизии, +20% обороны', fx: (S, c) => { c.divisions += 3; c.defB += 0.20; } },
  x_line:    { name: 'Линия обороны',           days: 50, desc: '+20% обороны, +10% атаки', req: 'x_aid', fx: (S, c) => { c.defB += 0.20; c.attackB += 0.10; } },

  j_rearm:  { name: 'Перевооружение',        days: 40, desc: '+15% атаки, +2 дивизии', fx: (S, c) => { c.attackB += 0.15; c.divisions += 2; } },
  j_pacific: { name: 'Тихоокеанский союз',   days: 45, desc: 'КБ на Китай, +100 полит. власти', req: 'j_rearm', fx: (S, c) => { if (S.c['1'].alive && !c.cb.includes('1')) c.cb.push('1'); c.pp += 100; } },
  j_tech:   { name: 'Технологический прорыв', days: 50, desc: '+8 очков экономики', req: 'j_rearm', fx: (S, c) => { c.ecoP += 8; } }
};

const GENERIC_TREE = [
  { id: 'g_econ1', req: null },
  { id: 'g_ind', req: 'g_econ1' },
  { id: 'g_mil1', req: null },
  { id: 'g_consc', req: 'g_mil1' },
  { id: 'g_milit', req: 'g_mil1' },
  { id: 'g_nuke', req: 'g_milit' },
  { id: 'g_prop', req: null },
  { id: 'g_auto', req: 'g_prop' },
  { id: 'g_export', req: 'g_prop' },
  { id: 'g_diplo', req: null },
  { id: 'g_intel', req: 'g_diplo' },
  { id: 'g_claim', req: null }
];

const UNIQUE_TREES = {
  U: [
    { id: 'u_isol', req: null },
    { id: 'u_nato', req: 'u_isol' },
    { id: 'u_space', req: 'u_isol' },
    { id: 'u_sanctions', req: 'u_nato' },
    { id: 'u_carriers', req: 'u_nato' }
  ],
  R: [
    { id: 'r_world', req: null },
    { id: 'r_army', req: 'r_world' },
    { id: 'r_gas', req: null },
    { id: 'r_wagner', req: 'r_army' },
    { id: 'r_sphere', req: 'r_army' }
  ],
  C1: [
    { id: 'c_silk', req: null },
    { id: 'c_taiwan', req: 'c_silk' },
    { id: 'c_common', req: 'c_silk' },
    { id: 'c_pla', req: 'c_taiwan' },
    { id: 'c_tech', req: 'c_common' }
  ],
  I2: [
    { id: 'i_digital', req: null },
    { id: 'i_atomic', req: 'i_digital' },
    { id: 'i_people', req: null },
    { id: 'i_ocean', req: 'i_atomic' }
  ],
  D: [
    { id: 'd_eu', req: null },
    { id: 'd_energy', req: 'd_eu' },
    { id: 'd_ind4', req: 'd_energy' }
  ],
  X: [
    { id: 'x_eu', req: null },
    { id: 'x_aid', req: null },
    { id: 'x_line', req: 'x_aid' }
  ],
  J4: [
    { id: 'j_rearm', req: null },
    { id: 'j_pacific', req: 'j_rearm' },
    { id: 'j_tech', req: 'j_rearm' }
  ]
};

function treeFor(def) {
  const uniq = def.tree && UNIQUE_TREES[def.tree] ? UNIQUE_TREES[def.tree] : [];
  return uniq.concat(GENERIC_TREE.filter(g => !uniq.some(u => u.id === g.id)));
}
