// Closing Bell rules engine, shared by the remote page and the server.
// Pure functions over a plain JSON state. Money is in cents, prices in cents (100 = $1.00).
import { ANNOUNCE, TITLES, BADGE, LINES, TAUNTS, pick, fill, suggest, tagsForRoll, tagsForTrades, tauntOptions } from './reactions.js';

export const C = [
  { k: 'gold', n: 'Gold' }, { k: 'silver', n: 'Silver' }, { k: 'oil', n: 'Oil' },
  { k: 'grain', n: 'Grain' }, { k: 'bonds', n: 'Bonds' }, { k: 'ind', n: 'Industrials' }
];
export const CM = Object.fromEntries(C.map(c => [c.k, c]));
export const ACT = { up: 'Up', down: 'Down', div: 'Dividend' };
export const F1 = ['up', 'up', 'down', 'down', 'div', 'div'];
export const F2 = [5, 5, 10, 10, 20, 20];
export const money = c => '$' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const px = c => '$' + (c / 100).toFixed(2);
const sh = n => n.toLocaleString('en-US');
const clone = o => JSON.parse(JSON.stringify(o));
const HOUR = 3600e3;

// Market mood weights the middle die (up / down / dividend). The commodity and amount dice are always fair.
export const MOODS = {
  balanced: { label: 'Balanced', w: { up: 2, down: 2, div: 2 } },
  bull: { label: 'Bull market (more ups)', w: { up: 3, down: 1.5, div: 1.5 } },
  volatile: { label: 'Volatile (more big swings, fewer dividends)', w: { up: 2.5, down: 2.5, div: 1 } },
  dividends: { label: 'Dividend-rich (more payouts)', w: { up: 1.5, down: 1.5, div: 3 } },
};
function rollAction(st, rng) {
  const w = (MOODS[st.mood] || MOODS.balanced).w, tot = w.up + w.down + w.div;
  let r = rng() * tot; const a = r < w.up ? 'up' : (r -= w.up) < w.down ? 'down' : 'div';
  const faces = F1.map((x, i) => x === a ? i : -1).filter(i => i >= 0);
  return faces[Math.floor(rng() * faces.length)];
}
export const DEFAULT_SETUP = { mood: 'balanced', cash: 5000, rounds: 2, days: 6, turnHours: 2, tradeHours: 8, quietStart: 22, quietEnd: 8, allUS: true, tz: 'America/Chicago' };
export const US_ZONES = ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles'];

// Short selling: p.sh[k] = shares owed, p.se[k] = collateral put up (cents).
// A short is worth 2 × collateral − shares × price, never below $0, so the most you can lose is what you put up.
export function shortValue(p, k, price) { const n = p.sh?.[k] || 0; return n ? Math.max(0, 2 * p.se[k] - n * price) : 0; }
const zero = () => Object.fromEntries(C.map(c => [c.k, 0]));
function shorts(p) { p.sh ||= zero(); p.se ||= zero(); return p; }
export function netWorth(s, p) { return p.cash + C.reduce((a, c) => a + p.h[c.k] * s.price[c.k] + shortValue(p, c.k, s.price[c.k]), 0); }
export function standings(s) { return s.players.map((p, i) => ({ i, v: netWorth(s, p) })).sort((a, b) => b.v - a.v); }
function snap(s) { return { price: { ...s.price }, players: s.players.map(p => ({ cash: p.cash, h: { ...p.h }, sh: { ...(p.sh || zero()) }, se: { ...(p.se || zero()) } })) }; }
const humans = s => s.players.map((p, i) => i).filter(i => !s.players[i].ai);

// ---------- deadlines with quiet hours ----------
// Quiet hours (default 10 PM to 8 AM). With allUS, it is quiet whenever it is quiet in ANY
// continental US time zone, so the play window is about 11 AM to 10 PM Eastern.
// Timers only run outside quiet hours.
const FMT = {};
function localHour(ms, tz) {
  try { const f = FMT[tz] || (FMT[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' })); return +f.format(new Date(ms)) % 24; }
  catch { return new Date(ms).getUTCHours(); }
}
function quietIn(ms, tz, a, b) { const h = localHour(ms, tz); return a > b ? (h >= a || h < b) : (h >= a && h < b); }
export function inQuiet(ms, st) {
  const a = st.quietStart, b = st.quietEnd;
  if (a == null || b == null || a === b) return false;
  return (st.allUS ? US_ZONES : [st.tz]).some(tz => quietIn(ms, tz, a, b));
}
const STEP = 15 * 60e3;
export function quietEndAfter(ms, st) {
  if (!inQuiet(ms, st)) return ms;
  let t = ms - (ms % STEP); for (let i = 0; i < 24 * 4 && inQuiet(t, st); i++) t += STEP;
  return t;
}
// now + `hours` of non-quiet time
export function deadlineFrom(now, hours, st) {
  let t = quietEndAfter(now, st), left = hours * HOUR;
  for (let i = 0; i < 7 * 24 * 4 && left > 0; i++) {
    const next = t - (t % STEP) + STEP, chunk = Math.min(next - t, left);
    if (!inQuiet(t, st)) { left -= chunk; t += chunk; } else t = next;
  }
  return quietEndAfter(t, st) === t ? t : quietEndAfter(t, st);
}

// ---------- setup ----------
// players: [{name, ai}]
export function createGame(setupIn, playersIn, now = Date.now(), rng = Math.random) {
  const setup = { ...DEFAULT_SETUP, ...setupIn };
  const s = {
    v: 1, setup, phase: 'trade', session: 0, turn: 0, rollsLeft: 0,
    price: Object.fromEntries(C.map(c => [c.k, 100])), last: Object.fromEntries(C.map(c => [c.k, 0])),
    players: playersIn.map((p, i) => ({
      name: (p.name || '').trim() || `Player ${i + 1}`, ai: !!p.ai, cash: setup.cash * 100,
      h: Object.fromEntries(C.map(c => [c.k, 0])), done: !!p.ai, pending: [],
      stats: { divs: 0, lost: 0, splits: 0, trades: 0, maxBet: 0, lastBuy: null, streak: 0, everLed: false, shortGain: 0, bestDay: 0 }, sh: zero(), se: zero()
    })),
    deadline: null, warned: false, leader: null, titles: null, lastRoll: null, startedAt: now
  };
  const events = [{ kind: 'open', payload: { text: 'Opening bell. Every peg sits at par, $1.00. Buy your first shares.' } }];
  openTrading(s, events, now, rng);
  return { state: s, events };
}

// ---------- trading ----------
function openTrading(s, events, now, rng) {
  s.phase = 'trade'; s.warned = false;
  s.players.forEach((p, i) => { p.pending = []; p.done = p.ai; });
  s.players.forEach((p, i) => { if (p.ai) { aiTrade(s, i, rng); events.push(tradesEvent(s, i)); } });
  s.deadline = deadlineFrom(now, s.setup.tradeHours, s.setup);
  events.push({ kind: 'trading_open', payload: { session: s.session, deadline: s.deadline, text: s.session === 0 ? 'Trading is open before market day 1.' : pick(ANNOUNCE.trade_open, {}, rng) } });
}
function recordBuy(s, i, k) {
  const st = s.players[i].stats;
  if (st.lastBuy === k) st.streak++; else { st.lastBuy = k; st.streak = 1; }
}
export function trade(s0, i, k, q) {
  const s = clone(s0), p = s.players[i], pr = s.price[k];
  if (s.phase !== 'trade') throw new Error('Trading is closed right now');
  if (!p || p.ai) throw new Error('Not your seat');
  if (!CM[k] || !Number.isInteger(q) || q === 0 || Math.abs(q) % 100) throw new Error('Bad trade');
  if (q > 0) { if (p.cash < q * pr) throw new Error('Not enough cash'); p.cash -= q * pr; }
  else { if (p.h[k] < -q) throw new Error('Not enough shares'); p.cash += -q * pr; }
  p.h[k] += q;
  // merge with a pending opposite trade (undo) or add
  const last = p.pending[p.pending.length - 1];
  if (last && !last.split && !last.short && last.k === k && Math.sign(last.q) !== Math.sign(q) && Math.abs(last.q) >= Math.abs(q)) { last.q += q; last.v = Math.abs(last.q) * pr; if (!last.q) p.pending.pop(); }
  else p.pending.push({ k, q, p: pr, v: Math.abs(q) * pr });
  p.done = false;
  return s;
}
// Short selling (only when the host turned it on). q > 0 opens a short, q < 0 covers it.
export function short(s0, i, k, q) {
  const s = clone(s0), p = s.players[i], pr = s.price[k];
  if (!s.setup.shorts) throw new Error('Short selling is off in this game');
  if (s.phase !== 'trade') throw new Error('Trading is closed right now');
  if (!p || p.ai) throw new Error('Not your seat');
  if (!CM[k] || !Number.isInteger(q) || q === 0 || Math.abs(q) % 100) throw new Error('Bad trade');
  shorts(p); let dc;
  if (q > 0) { if (p.cash < q * pr) throw new Error('Not enough cash to put up for that short'); dc = -q * pr; p.se[k] += q * pr; p.sh[k] += q; }
  else {
    const n = -q; if (p.sh[k] < n) throw new Error('Not enough short shares to cover');
    const e = Math.round(p.se[k] * n / p.sh[k]); dc = Math.max(0, 2 * e - n * pr);
    p.se[k] -= e; p.sh[k] -= n; p.stats.shortGain = (p.stats.shortGain || 0) + dc - e;
  }
  p.cash += dc;
  const last = p.pending[p.pending.length - 1];
  if (last && last.short && last.k === k && Math.sign(last.q) !== Math.sign(q) && Math.abs(last.q) >= Math.abs(q)) { last.q += q; last.dc += dc; last.v = Math.abs(last.q) * pr; if (!last.q) p.pending.pop(); }
  else p.pending.push({ k, q, p: pr, v: Math.abs(q) * pr, short: true, dc });
  p.done = false;
  return s;
}
// After a split, a holder picks one (during the next trading break):
//   'double' keep all the doubled shares;  'half' keep the shares they had before and take $1.00 cash for each new share;
//   'cash' take $1.00 cash for every share (the doubled amount).
export function splitChoice(s0, i, k, choice) {
  const s = clone(s0), p = s.players[i];
  if (s.phase !== 'trade') throw new Error('Trading is closed right now');
  if (!p || p.ai) throw new Error('Not your seat');
  const o = (s.splitOffers || []).find(x => x.i === i && x.k === k);
  if (!o) throw new Error('That split choice has already been made');
  s.splitOffers = s.splitOffers.filter(x => x !== o);
  const q = choice === 'half' ? Math.min(o.n, p.h[k]) : choice === 'cash' ? Math.min(2 * o.n, p.h[k]) : 0;
  if (choice !== 'double' && choice !== 'half' && choice !== 'cash') throw new Error('Bad choice');
  if (q > 0) { p.h[k] -= q; p.cash += q * 100; p.pending.push({ k, q: -q, p: 100, v: q * 100, split: true }); }
  p.done = false;
  return s;
}
// Sell every share the player owns at today's prices (the Liquidate button).
export function liquidate(s0, i) {
  let s = s0;
  C.forEach(c => { const q = s.players[i]?.h[c.k]; if (q > 0) s = trade(s, i, c.k, -q); });
  C.forEach(c => { const q = s.players[i]?.sh?.[c.k]; if (q > 0) s = short(s, i, c.k, -q); });
  if (s === s0) throw new Error('Not enough shares to sell');
  return s;
}
function tradesEvent(s, i) {
  const p = s.players[i], list = p.pending.filter(x => x.q);
  let again = false;
  list.filter(x => x.q > 0 && !x.short).forEach(x => { const before = p.stats.lastBuy; recordBuy(s, i, x.k); if (before === x.k) again = true; });
  p.stats.trades += list.length;
  list.forEach(x => { if (x.q > 0) p.stats.maxBet = Math.max(p.stats.maxBet, x.v); });
  const soldOut = list.some(x => x.q < 0 && !x.short) && C.every(c => p.h[c.k] === 0);
  const verb = x => x.split ? 'took split cash for' : x.short ? (x.q > 0 ? 'shorted' : 'covered a short on') : (x.q > 0 ? 'bought' : 'sold');
  const text = list.length ? `${p.name}${p.ai ? ' (computer)' : ''} ` + list.map(x => `${verb(x)} ${sh(Math.abs(x.q))} ${CM[x.k].n} at ${px(x.p)}`).join(', ') + '.'
    : `${p.name}${p.ai ? ' (computer)' : ''} holds steady.`;
  p.pending = [];
  const ev = { kind: 'trades', player_seat: i, payload: { seat: i, list, again, soldOut, streak: p.stats.streak, text } };
  return ev;
}
export function finishTrading(s0, i, now = Date.now(), rng = Math.random) {
  const s = clone(s0), events = [];
  if (s.phase !== 'trade') throw new Error('Trading is closed right now');
  const p = s.players[i]; if (!p || p.ai) throw new Error('Not your seat');
  if (!p.done) { p.done = true; events.push(tradesEvent(s, i)); announceTrades(s, i, events, rng); }
  if (s.players.every(q => q.done)) closeMarket(s, events, now, rng);
  return { state: s, events };
}
function announceTrades(s, i, events, rng) {
  const p = s.players[i];
  if (p.stats.streak >= 3) events.push({ kind: 'announce', payload: { text: pick(ANNOUNCE.buy_streak, { name: p.name, stock: CM[p.stats.lastBuy].n, count: p.stats.streak }, rng) } });
}
function closeMarket(s, events, now, rng) {
  s.splitOffers = [];   // split choices not made by the end of the trading break keep the doubled shares
  // barons: biggest holder of each commodity, announced once per change
  s.barons = s.barons || {};
  C.forEach(c => {
    let best = -1, bq = 0; s.players.forEach((p, i) => { if (p.h[c.k] > bq) { bq = p.h[c.k]; best = i; } });
    if (best >= 0 && s.barons[c.k] !== best && bq >= 2000 && rng() < 0.5) {
      events.push({ kind: 'announce', payload: { text: pick(ANNOUNCE.baron, { name: s.players[best].name, stock: c.n }, rng) } });
    }
    s.barons[c.k] = best;
  });
  if (s.session >= s.setup.days) { endGame(s, events, rng); return; }
  s.session++; s.phase = 'roll'; s.rollsLeft = s.setup.rounds * s.players.length; s.warned = false;
  s.dayStart = s.players.map(p => netWorth(s, p)); s.dayPrice = { ...s.price }; s.dayChg = {}; s.dayDiv = {};
  events.push({ kind: 'day_open', payload: { session: s.session, text: pick(ANNOUNCE.day_open, { day: s.session }, rng) } });
  startTurn(s, events, now);
}
export const AUTO_PACE = 5000;   // milliseconds between "roll for me" rolls
function startTurn(s, events, now) {
  const p = s.players[s.turn];
  s.warned = false;
  if (p.ai) { s.deadline = null; return; }   // computers roll right away
  if (p.autoRoll) { s.deadline = now + (s.setup.autoPace ?? AUTO_PACE); return; }   // "roll for me": a short pause first, so everyone can follow along
  s.deadline = deadlineFrom(now, s.setup.turnHours, s.setup);
  events.push({ kind: 'turn', player_seat: s.turn, payload: { seat: s.turn, session: s.session, deadline: s.deadline } });
}

// ---------- rolling ----------
// A player can choose to have the game roll for them every turn (they still trade). Turning it on during their turn rolls right away.
export function setAutoRoll(s0, i, on) {
  const s = clone(s0), p = s.players[i];
  if (!p || p.ai) throw new Error('Not your seat');
  p.autoRoll = !!on;
  if (s.phase === 'roll' && s.turn === i) s.deadline = on ? Date.now() : deadlineFrom(Date.now(), s.setup.turnHours, s.setup);
  return s;
}
export function roll(s0, i, { now = Date.now(), rng = Math.random, auto = false, taunt = null } = {}) {
  const s = clone(s0), events = [];
  if (s.phase !== 'roll') throw new Error('It isn\'t rolling time');
  if (s.turn !== i) throw new Error('It isn\'t your turn');
  doRoll(s, events, now, rng, auto, taunt);
  return { state: s, events };
}
function doRoll(s, events, now, rng, auto, taunt) {
  const i = s.turn, p = s.players[i];
  const faces = [Math.floor(rng() * 6), rollAction(s.setup, rng), Math.floor(rng() * 6)];
  const k = C[faces[0]].k, a = F1[faces[1]], m = F2[faces[2]], c = CM[k];
  const before = snap(s), leaderBefore = standings(s)[0].i;
  C.forEach(x => s.last[x.k] = 0);
  const ev = { seat: i, faces, k, a, m, from: s.price[k], to: s.price[k], type: 'move', holders: [], auto, bot: p.ai, snap: before, anyHeld: s.players.some(q => q.h[k] > 0) };
  let msg;
  if (a === 'div') {
    if (s.price[k] >= 100) {
      ev.type = 'div'; (s.dayDiv ||= {})[k] = (s.dayDiv[k] || 0) + m;
      ev.holders = s.players.map((pl, j) => ({ i: j, v: pl.h[k] * m })).filter(x => x.v > 0);
      ev.holders.forEach(x => { s.players[x.i].cash += x.v; s.players[x.i].stats.divs += x.v; });
      msg = `${c.n} pays a ${m}¢ dividend` + (ev.holders.length ? `: ${ev.holders.map(x => `${s.players[x.i].name} +${money(x.v)}`).join(', ')}.` : ', but nobody holds it.');
      // short sellers owe the dividend; if their cash runs out it comes out of their collateral
      ev.shortPay = s.players.map((pl, j) => ({ i: j, v: (pl.sh?.[k] || 0) * m })).filter(x => x.v > 0);
      ev.shortPay.forEach(x => { const pl = s.players[x.i], fromCash = Math.min(pl.cash, x.v); pl.cash -= fromCash; pl.se[k] = Math.max(0, pl.se[k] - (x.v - fromCash)); pl.stats.shortGain = (pl.stats.shortGain || 0) - x.v; });
      if (ev.shortPay.length) msg += ` Short sellers pay it: ${ev.shortPay.map(x => `${s.players[x.i].name} −${money(x.v)}`).join(', ')}.`;
    } else { ev.type = 'nodiv'; msg = `${c.n} is below par, so no dividend is paid.`; }
  } else {
    const d = a === 'up' ? m : -m, to = s.price[k] + d;
    ev.to = Math.max(0, Math.min(200, to)); s.price[k] = to; s.last[k] = d; (s.dayChg ||= {})[k] = (s.dayChg[k] || 0) + d;
    if (to >= 200) {
      ev.type = 'split'; s.price[k] = 100;
      // each holder may later swap their doubled shares for cash at $1.00 a share (chosen at the next trading break)
      s.splitOffers = (s.splitOffers || []).filter(o => o.k !== k);
      s.players.forEach((pl, j) => { if (pl.h[k]) { pl.stats.splits++; if (!pl.ai) s.splitOffers.push({ i: j, k, n: pl.h[k] }); } pl.h[k] *= 2; });
      msg = `${c.n} hits $2.00 and splits! Everyone's ${c.n} shares double, and the price resets to $1.00. At the next trading break, holders can keep the shares or take cash.`;
    } else if (to <= 0) {
      ev.type = 'crash'; s.price[k] = 100; if (s.splitOffers) s.splitOffers = s.splitOffers.filter(o => o.k !== k); s.players.forEach(pl => { if (pl.h[k]) pl.stats.lost++; pl.h[k] = 0; });
      msg = `${c.n} crashes to $0. All ${c.n} shares are lost, and it relists at $1.00.`;
    } else msg = `${c.n} ${a === 'up' ? 'rises' : 'falls'} ${m}¢ to ${px(to)}.`;
    // who won or lost how much (shown on the breaking-news card)
    // shorts are forced to close: at $2.00 after a split (painful), at $0 after a crash (a payday)
    if (ev.type === 'split' || ev.type === 'crash') {
      const at = ev.type === 'split' ? 200 : 0;
      ev.shortImpact = s.players.map((pl, j) => ({ j, n: pl.sh?.[k] || 0 })).filter(x => x.n > 0).map(({ j, n }) => {
        const pl = s.players[j], e = pl.se[k], was = Math.max(0, 2 * e - n * ev.from), pay = Math.max(0, 2 * e - n * at);
        pl.cash += pay; pl.stats.shortGain = (pl.stats.shortGain || 0) + pay - e; pl.sh[k] = 0; pl.se[k] = 0;
        return { i: j, q: n, pay, delta: pay - was };
      });
      if (ev.shortImpact.length) msg += ' ' + ev.shortImpact.map(x => `${s.players[x.i].name}'s short closes at ${px(at)}: ${x.delta >= 0 ? '+' : '−'}${money(Math.abs(x.delta))}.`).join(' ');
    }
    if (ev.type === 'split' || ev.type === 'crash') ev.impact = before.players.map((pl, j) => ({ i: j, q: pl.h[k] || 0 })).filter(x => x.q > 0)
      .map(x => ({ ...x, after: ev.type === 'split' ? x.q * 2 : 0, delta: ev.type === 'split' ? x.q * 2 * 100 - x.q * ev.from : -x.q * ev.from }));
  }
  const leaderAfter = standings(s)[0].i;
  ev.leaderNew = leaderAfter !== leaderBefore && s.session > 0;
  ev.msg = msg; ev.text = `${p.name}${auto === 'chose' ? ' (roll for me)' : auto ? ' (auto-roll)' : ''} rolled ${c.n} · ${ACT[a]} · ${m}¢. ${msg}`;
  s.lastRoll = { seat: i, faces, text: `${p.name}: ${msg}`, type: ev.type };
  events.push({ kind: 'roll', player_seat: i, taunt: taunt ? String(taunt).slice(0, 140) : null, payload: ev });
  // announcements
  if (auto && auto !== 'chose') events.push({ kind: 'announce', payload: { text: pick(ANNOUNCE.auto, { name: p.name }, rng) } });   // no pop-up for players who chose "roll for me"
  if (ev.type === 'split') events.push({ kind: 'announce', payload: { text: pick(ANNOUNCE.split, { stock: c.n }, rng) } });
  if (ev.type === 'crash') events.push({ kind: 'announce', payload: { text: pick(ANNOUNCE.crash, { stock: c.n }, rng) } });
  const bigDiv = ev.holders.find(h => h.v >= 50000);
  if (bigDiv) events.push({ kind: 'announce', payload: { text: pick(ANNOUNCE.big_div, { name: s.players[bigDiv.i].name, amount: money(bigDiv.v), stock: c.n }, rng) } });
  if (ev.leaderNew) {
    const L = s.players[leaderAfter];
    events.push({ kind: 'announce', payload: { text: pick(L.stats.everLed ? ANNOUNCE.lead_change : ANNOUNCE.first_lead, { name: L.name, prev: s.players[leaderBefore].name }, rng) } });
  }
  s.players[leaderAfter].stats.everLed = true; s.leader = leaderAfter;
  nextTurn(s, events, now, rng);
}
function nextTurn(s, events, now, rng) {
  s.turn = (s.turn + 1) % s.players.length; s.rollsLeft--;
  if (s.rollsLeft <= 0) { recap(s, events); }
  if (s.rollsLeft <= 0) {
    if (s.session >= s.setup.days) endGame(s, events, rng);
    else openTrading(s, events, now, rng);
  } else startTurn(s, events, now);
}
// Market-close recap: how each player's day went, and the day's biggest movers.
function recap(s, events) {
  const start = s.dayStart || s.players.map(p => netWorth(s, p)), p0 = s.dayPrice || s.price;
  const rows = s.players.map((p, i) => ({ i, d: netWorth(s, p) - start[i], v: netWorth(s, p) }));
  rows.forEach(r => { const st = s.players[r.i].stats; st.bestDay = Math.max(st.bestDay || 0, r.d); });
  const moves = C.map(c => ({ k: c.k, d: s.price[c.k] - p0[c.k] })).filter(x => x.d).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
  const best = [...rows].sort((a, b) => b.d - a.d)[0], worst = [...rows].sort((a, b) => a.d - b.d)[0];
  const sign = d => (d >= 0 ? '+' : '−') + money(Math.abs(d));
  const text = `Market day ${s.session} recap: ` + (best.d > 0 ? `${s.players[best.i].name} had the best day (${sign(best.d)}). ` : 'Nobody gained ground today. ')
    + (worst.d < 0 && worst.i !== best.i ? `${s.players[worst.i].name} had the roughest (${sign(worst.d)}). ` : '')
    + (moves.length ? `Biggest mover: ${CM[moves[0].k].n} ${moves[0].d > 0 ? 'up' : 'down'} ${Math.abs(moves[0].d)}¢.` : 'Prices ended where they started.');
  events.push({ kind: 'recap', payload: { session: s.session, rows: rows.sort((a, b) => b.d - a.d), moves: moves.slice(0, 3), text } });
}
const SKIP = ['Time ran out, so {name}\'s turn was skipped.', '{name} sat this roll out. The dice move on.', 'No roll from {name} this time. On to the next player!'];
function skipTurn(s, events, now, rng) {
  const i = s.turn, p = s.players[i];
  events.push({ kind: 'skip', player_seat: i, payload: { seat: i, text: fill(SKIP[Math.floor(rng() * SKIP.length)], { name: p.name }) } });
  s.lastRoll = { seat: i, faces: s.lastRoll?.faces || [0, 0, 0], text: `${p.name}'s turn was skipped.`, type: 'skip' };
  nextTurn(s, events, now, rng);
}

// ---------- computer players ----------
function aiTrade(s, i, rng) {
  const p = s.players[i];
  C.forEach(c => {
    const pr = s.price[c.k], q = p.h[c.k];
    if (q > 0 && (pr <= 30 || (pr < 90 && rng() < .35) || (pr >= 170 && rng() < .25))) { p.cash += q * pr; p.h[c.k] = 0; p.pending.push({ k: c.k, q: -q, p: pr, v: q * pr }); }
  });
  const picks = C.filter(c => s.price[c.k] >= 40 && s.price[c.k] <= 185)
    .map(c => ({ c, sc: (s.price[c.k] >= 100 ? 2 : 1) + rng() * 1.6 })).sort((a, b) => b.sc - a.sc).slice(0, 1 + Math.floor(rng() * 3));
  const each = Math.floor(p.cash * (.45 + rng() * .4) / Math.max(picks.length, 1));
  picks.forEach(({ c }) => {
    const pr = s.price[c.k], q = Math.floor(each / pr / 500) * 500;
    if (q > 0 && q * pr <= p.cash) { p.cash -= q * pr; p.h[c.k] += q; p.pending.push({ k: c.k, q, p: pr, v: q * pr }); }
  });
  p.done = true;
}

// ---------- the clock: computer turns, deadlines ----------
// Runs everything that is due. Returns events (may be empty).
export function advance(s0, now = Date.now(), rng = Math.random) {
  const s = clone(s0), events = [];
  for (let guard = 0; guard < 500; guard++) {
    if (s.phase === 'roll') {
      const p = s.players[s.turn];
      if (p.ai) { doRoll(s, events, now, rng, false, rng() < 0.2 ? botTaunt(s, rng) : null); continue; }
      if (p.autoRoll) {   // 'chose' = they turned on "roll for me" (not a timeout). Paced AUTO_PACE apart so people can follow it.
        if (s.deadline == null) s.deadline = now;
        if (now < s.deadline) break;
        const t = s.deadline;
        doRoll(s, events, now, rng, 'chose', null);
        if (s.phase === 'roll' && s.players[s.turn].autoRoll && !s.players[s.turn].ai) s.deadline = Math.min(s.deadline, t + (s.setup.autoPace ?? AUTO_PACE));   // catch up if nobody checked in for a while
        continue;
      }
      if (s.deadline && now >= s.deadline) { if (s.setup.autoRoll) doRoll(s, events, now, rng, true, null); else skipTurn(s, events, now, rng); continue; }
    } else if (s.phase === 'trade') {
      if (s.players.every(q => q.done) || (s.deadline && now >= s.deadline)) {
        s.players.forEach((p, i) => { if (!p.done) { p.done = true; events.push(tradesEvent(s, i)); } });
        closeMarket(s, events, now, rng); continue;
      }
    }
    break;
  }
  return { state: s, events };
}
// Should a "your roll is waiting" reminder go out? (2 hours before an auto-roll)
export function needsWarning(s, now = Date.now()) {
  return s.phase === 'roll' && !s.warned && s.deadline && !s.players[s.turn].ai && !s.players[s.turn].autoRoll && s.setup.turnHours >= 4 && now >= s.deadline - 2 * HOUR && now < s.deadline;
}

// Blanks for roll taunts: a player to tease ({target}) and something they own ({theirs}), something I own ({mine}).
export function tauntVars(s, me, rng = Math.random) {
  const held = i => C.filter(c => s.players[i].h[c.k] > 0);
  const others = s.players.map((p, i) => i).filter(i => i !== me);
  const owners = others.filter(i => held(i).length);
  const pool = owners.length && rng() < 0.7 ? owners : others;
  const t = pool[Math.floor(rng() * pool.length)];
  const th = t != null ? held(t) : [], mh = held(me);
  const L = s.leader != null && s.leader !== me ? s.players[s.leader].name : null;
  return { name: s.players[me].name, target: t != null ? s.players[t].name : null, theirs: th.length ? th[Math.floor(rng() * th.length)].n : null,
    mine: mh.length ? mh[Math.floor(rng() * mh.length)].n : null, leader: L, stock: C[Math.floor(rng() * 6)].n };
}
function botTaunt(s, rng) {
  const o = tauntOptions(tauntVars(s, s.turn, rng), 1, new Set(), rng);
  return o[0]?.text || null;
}
// A computer player's reaction to an event, or null.
export function botReaction(s, evRow, rng = Math.random) {
  const bots = s.players.map((p, i) => i).filter(i => s.players[i].ai && i !== evRow.payload.seat);
  if (!bots.length || rng() > 0.3) return null;
  const b = bots[Math.floor(rng() * bots.length)];
  const pl = evRow.payload, vars = { name: s.players[pl.seat]?.name, stock: CM[pl.k || pl.list?.[0]?.k]?.n || 'the market' };
  const tags = evRow.kind === 'roll' ? tagsForRoll(pl, b) : tagsForTrades(pl);
  const o = suggest(tags, vars, 1, new Set(), rng)[0];
  return o ? { seat: b, body: o.text, line_id: o.id } : null;
}

// After a split or crash every computer player has something to say.
export function botNewsReactions(s, evRow, rng = Math.random) {
  const pl = evRow.payload; if (evRow.kind !== 'roll' || (pl.type !== 'split' && pl.type !== 'crash')) return [];
  const vars = { name: s.players[pl.seat]?.name, stock: CM[pl.k].n };
  return s.players.map((p, i) => i).filter(i => s.players[i].ai).map(b => {
    const o = suggest(tagsForRoll(pl, b), vars, 1, new Set(), rng)[0];
    return o ? { seat: b, body: o.text, line_id: o.id } : null;
  }).filter(Boolean);
}

// ---------- end ----------
function endGame(s, events, rng) {
  s.phase = 'end'; s.deadline = null;
  const r = standings(s);
  // Everyone gets exactly one title (a badge), the one that best fits how they played.
  const T = [], given = new Set(), used = new Set();
  const give = (key, i, why) => { T.push({ seat: i, key, icon: BADGE[key], title: TITLES[key][Math.floor(rng() * TITLES[key].length)], why }); given.add(i); used.add(key); };
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  give('winner', r[0].i, `Finished first with ${money(r[0].v)}`);
  const cats = [
    { key: 'dividends', f: p => p.stats.divs, why: v => `Collected ${money(v)} in dividends` },
    { key: 'splits', f: p => p.stats.splits, why: v => `Held through ${plural(v, 'split')}` },
    { key: 'gambler', f: p => p.stats.maxBet, why: v => `Biggest single buy: ${money(v)}` },
    { key: 'trader', f: p => p.stats.trades, why: v => `Made ${plural(v, 'trade')}` },
    { key: 'crashes', f: p => p.stats.lost, why: v => `Rode out ${v} crash${v === 1 ? '' : 'es'}` },
    { key: 'shorts', f: p => p.stats.shortGain || 0, why: v => `Made ${money(v)} short selling` },
    { key: 'cautious', f: p => p.cash, why: v => `Finished with ${money(v)} in cash` },
  ];
  const pairs = [];
  cats.forEach((c, ci) => {
    const vals = s.players.map(c.f), max = Math.max(...vals);
    if (max > 0) s.players.forEach((p, i) => { if (vals[i] > 0) pairs.push({ i, c, v: vals[i], score: vals[i] / max - ci * 0.001 }); });
  });
  pairs.sort((a, b) => b.score - a.score);
  pairs.forEach(x => { if (!given.has(x.i) && !used.has(x.c.key) && x.score > 0.5) give(x.c.key, x.i, x.c.why(x.v)); });
  r.forEach((x, place) => {
    if (given.has(x.i)) return;
    if (place === r.length - 1 && r.length > 2 && !used.has('last')) give('last', x.i, `Finished with ${money(x.v)}. Next game is yours`);
    else give('steady', x.i, `Finished with ${money(x.v)}`);
  });
  T.sort((a, b) => r.findIndex(x => x.i === a.seat) - r.findIndex(x => x.i === b.seat));
  s.titles = T; s.final = r;
  events.push({ kind: 'announce', payload: { text: pick(ANNOUNCE.final, {}, rng) } });
  events.push({ kind: 'game_end', payload: { standings: r, titles: T, text: `${s.players[r[0].i].name} wins with ${money(r[0].v)}!` } });
}

// Public view of state (nothing secret is in state, but trim bulky stats for clients if needed).
export function publicState(s) { return s; }
