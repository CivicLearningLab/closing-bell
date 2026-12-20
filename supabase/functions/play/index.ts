// Closing Bell "play" Edge Function: every move goes through here so dice are rolled on the server.
// Actions: create, rsvp, start_now, roll, trade, short, liquidate, done, rematch, tick (computer turns, deadlines, queued texts).
// Deployed with verify_jwt = false; it checks each player's secret link token itself.
import { createClient } from 'npm:@supabase/supabase-js@2';
// The rules engine is imported from this repository, pinned to a commit. Bump the hash when engine.js changes.
import * as E from 'https://raw.githubusercontent.com/CivicLearningLab/closing-bell/0fb242317c83d892a6b7ae1a50e5f66c0581687a/remote/engine.js';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
class UserError extends Error {}

async function setting(key: string, fallback: unknown) {
  const { data } = await sb.from('app_settings').select('value').eq('key', key).maybeSingle();
  return data ? data.value : fallback;
}
function code6() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const b = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(b, x => A[x % A.length]).join('');
}
function normPhone(p: string | null | undefined) {
  if (!p) return null; const d = String(p).replace(/[^\d+]/g, '');
  if (/^\+[1-9]\d{7,14}$/.test(d)) return d;
  const n = d.replace(/\D/g, '');
  if (n.length === 10) return '+1' + n;
  if (n.length === 11 && n[0] === '1') return '+' + n;
  return null;
}

async function loadByToken(token: string) {
  if (!/^[0-9a-f-]{36}$/i.test(token || '')) throw new UserError('Invalid player link');
  const { data: me } = await sb.from('players').select('*').eq('token', token).maybeSingle();
  if (!me) throw new UserError('Invalid player link');
  return me;
}
async function loadGame(id: string) {
  const { data: g, error } = await sb.from('games').select('*').eq('id', id).single();
  if (error) throw error; return g;
}
async function loadPlayers(gameId: string) {
  const { data } = await sb.from('players').select('*').eq('game_id', gameId).order('seat');
  return data || [];
}

// Apply fn(state) -> {state, events}, then run the clock, then commit. Retries on a conflict.
async function mutate(gameId: string, fn: (s: any, now: number) => { state: any, events: any[] }) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const g = await loadGame(gameId);
    if (g.status !== 'active') throw new UserError('This game is over');
    const now = Date.now();
    let r = fn(g.state, now);
    const adv = E.advance(r.state, now);
    const state = adv.state, events = [...r.events, ...adv.events];
    const status = state.phase === 'end' ? 'finished' : 'active';
    const { data, error } = await sb.rpc('server_commit', {
      p_game_id: gameId, p_expected_version: g.version, p_state: state, p_events: events,
      p_current_seat: state.phase === 'roll' ? state.turn : null, p_status: status,
    });
    if (error) throw error;
    if (data.ok) {
      if (status === 'finished') await sb.from('games').update({ finished_at: new Date().toISOString() }).eq('id', gameId);
      await afterCommit(g, state, events, data.first_seq); return { state, version: data.version };
    }
  }
  throw new UserError('The game was busy. Please try again.');
}

async function afterCommit(g: any, state: any, events: any[], firstSeq: number) {
  if (!events.length) return;
  const players = await loadPlayers(g.id);
  // computer players sometimes react to what just happened
  const rows: any[] = [];
  events.forEach((ev, idx) => {
    if (ev.kind !== 'roll' && !(ev.kind === 'trades' && ev.payload.list?.length)) return;
    const news = E.botNewsReactions(state, ev);
    if (news.length) { news.forEach(r => rows.push({ game_id: g.id, event_seq: firstSeq + idx, player_id: players[r.seat].id, body: r.body, line_id: r.line_id })); return; }
    const r = E.botReaction(state, ev);
    if (r) rows.push({ game_id: g.id, event_seq: firstSeq + idx, player_id: players[r.seat].id, body: r.body, line_id: r.line_id });
  });
  if (rows.length) await sb.from('reactions').insert(rows.slice(0, 12));
  // texts
  for (const ev of events) {
    if (ev.kind === 'turn') await notify(g, state, players[ev.payload.seat], 'turn');
    else if (ev.kind === 'trading_open' && ev.payload.session > 0) { for (const p of players) if (!p.is_bot) await notify(g, state, p, 'trade'); }
    else if (ev.kind === 'game_end') { for (const p of players) if (!p.is_bot) await notify(g, state, p, 'end'); }
  }
}

// ---------- texts ----------
function fmtTime(ms: number, tz: string) {
  const d = new Date(ms), now = new Date();
  const day = (x: Date) => new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric' }).format(x);
  const t = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(d).replace(':00', '');
  if (day(d) === day(now)) return t;
  if (day(d) === day(new Date(now.getTime() + 864e5))) return t + ' tomorrow';
  return t + ' ' + new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long' }).format(d);
}
const ord = (n: number) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
async function messageFor(kind: string, state: any, p: any, gname = '') {
  const tag = gname && gname !== 'Closing Bell' ? `Closing Bell (${gname.slice(0, 40)})` : 'Closing Bell';
  const base = await setting('game_url', 'https://civiclearninglab.github.io/closing-bell/remote/');
  const link = `${base}?p=${p.token}`, tz = state.setup.tz || 'America/Chicago';
  if (kind === 'invite') { const host = state.players.find((x: any, i: number) => i === (state.hostSeat ?? 0))?.name || 'Someone';
    return `Closing Bell: ${host} invited you to a game. Reply YES to join or NO to pass, or open ${link} If you don't answer by ${fmtTime(state.inviteDeadline, tz)}, the game starts without you. Reply STOP to opt out.`; }
  if (kind === 'remind') { const host = state.players[state.hostSeat ?? 0]?.name || 'The host';
    return `Closing Bell: Reminder: ${host} invited you to a game. Reply YES to join or NO to pass, or open ${link} The game starts at ${fmtTime(state.inviteDeadline, tz)} without you if you don't answer. Reply STOP to opt out.`; }
  if (kind === 'added') { const host = state.players[state.hostSeat ?? 0]?.name || 'Someone';
    return `${tag}: ${host} added you to a game that's just starting. Trading is open until ${fmtTime(state.deadline, tz)}. Pick your stocks: ${link} Reply STOP to opt out.`; }
  if (kind === 'start') return `${tag}: Your game has started! Trading is open until ${fmtTime(state.deadline, tz)}. Pick your stocks: ${link} Reply STOP to opt out.`;
  if (kind === 'turn') return `${tag}: It's your turn to roll, ${p.name}. Market day ${state.session} of ${state.setup.days}. Play here: ${link} Reply STOP to opt out.`;
  if (kind === 'trade') return `${tag}: The market has closed and trading is open until ${fmtTime(state.deadline, tz)}. Make your trades: ${link} Reply STOP to opt out.`;
  if (kind === 'warn') return `${tag}: Reminder, ${p.name}, your roll is waiting. ${state.setup.autoRoll ? 'The game will roll for you' : 'Your turn will be skipped'} at ${fmtTime(state.deadline, tz)} if you haven't rolled by then. ${link} Reply STOP to opt out.`;
  const r = state.final, w = r[0], mine = r.findIndex((x: any) => x.i === p.seat);
  return `${tag}: Final bell! ${state.players[w.i].name} won the game with ${E.money(w.v)}. You finished ${ord(mine + 1)} with ${E.money(r[mine].v)}. See the results: ${link} Reply STOP to opt out.`;
}
async function notify(g: any, state: any, p: any, kind: string) {
  if (!p || p.is_bot) return;
  const body = await messageFor(kind, state, p, g.name);
  const base = { game_id: g.id, player_id: p.id, kind, body };
  if (!p.phone) return void await sb.from('notifications').insert({ ...base, status: 'no_phone' });
  if (state.setup?.turnTexts === false && ['turn', 'trade', 'warn', 'end'].includes(kind)) return void await sb.from('notifications').insert({ ...base, status: 'disabled' });
  // they're on the game page right now: no text needed (saves money)
  if (kind !== 'invite' && p.live_at && Date.now() - new Date(p.live_at).getTime() < 40e3) return void await sb.from('notifications').insert({ ...base, status: 'skipped_live' });
  const { count } = await sb.from('notifications').select('id', { count: 'exact', head: true }).eq('player_id', p.id).in('status', ['sent', 'queued']);
  if ((count || 0) >= 20) return void await sb.from('notifications').insert({ ...base, status: 'capped' });
  const now = Date.now();
  if (kind !== 'end' && E.inQuiet(now, state.setup)) {
    return void await sb.from('notifications').insert({ ...base, status: 'queued', send_after: new Date(E.quietEndAfter(now, state.setup)).toISOString() });
  }
  // turn and trading texts wait 2 minutes: if the person rolls, finishes trading, or opens the game first, no text is sent
  if (kind === 'turn' || kind === 'trade') return void await sb.from('notifications').insert({ ...base, status: 'queued', send_after: new Date(now + 120e3).toISOString() });
  const { data: row } = await sb.from('notifications').insert({ ...base, status: 'queued', send_after: new Date().toISOString() }).select().single();
  await sendRow(row, p.phone);
}
// Right before a delayed text goes out: is it still needed?
async function stillNeeded(row: any) {
  if (row.kind === 'invite' || row.kind === 'remind' || row.kind === 'end') return null;
  const { data: p } = await sb.from('players').select('seat, live_at').eq('id', row.player_id).maybeSingle();
  if (!p) return 'skipped_done';
  if (p.live_at && Date.now() - new Date(p.live_at).getTime() < 90e3) return 'skipped_live';
  if (row.kind !== 'turn' && row.kind !== 'trade' && row.kind !== 'warn') return null;
  const { data: g } = await sb.from('games').select('status, state').eq('id', row.game_id).maybeSingle();
  const s = g?.state;
  if (!g || g.status !== 'active' || !s) return 'skipped_done';
  if ((row.kind === 'turn' || row.kind === 'warn') && !(s.phase === 'roll' && s.turn === p.seat)) return 'skipped_done';
  if (row.kind === 'trade' && !(s.phase === 'trade' && !s.players?.[p.seat]?.done)) return 'skipped_done';
  return null;
}
async function sendRow(row: any, phone: string) {
  const enabled = await setting('sms_enabled', false);
  const sid = Deno.env.get('TWILIO_ACCOUNT_SID'), tok = Deno.env.get('TWILIO_AUTH_TOKEN');
  const upd = (o: any) => sb.from('notifications').update(o).eq('id', row.id);
  if (!enabled || !sid || !tok) return void await upd({ status: 'disabled' });
  const { data: opt } = await sb.from('sms_optins').select('opted_in').eq('phone', phone).maybeSingle();
  if (!opt?.opted_in) return void await upd({ status: 'not_opted_in' });
  const from = await setting('sms_from', '+19314653875');
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: { Authorization: 'Basic ' + btoa(`${sid}:${tok}`), 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ To: phone, From: String(from), Body: row.body }),
    });
    const j = await res.json();
    if (res.ok) await upd({ status: 'sent', provider_id: j.sid, sent_at: new Date().toISOString() });
    else await upd({ status: 'failed', error: String(j.message || res.status).slice(0, 300) });
  } catch (e) { await upd({ status: 'failed', error: String(e).slice(0, 300) }); }
}

// ---------- actions ----------
async function create(b: any, extra: any = {}) {
  const list = Array.isArray(b.players) ? b.players.slice(0, 10) : [];
  if (list.length < 2) throw new UserError('A game needs 2 to 10 players');
  if (!list.some((p: any) => !p.ai)) throw new UserError('At least one human player is needed');
  const s = b.setup || {};
  // turn-by-turn texts only in the owner's games (and rematches of them); co-hosts and anyone else: invite / start texts only
  const owner = extra.owner ?? (typeof b.host_key === 'string' && (await sb.rpc('host_role', { p_key: b.host_key })).data === 'owner');
  const setup = {
    mood: ['balanced', 'bull', 'volatile', 'dividends'].includes(s.mood) ? s.mood : 'balanced',
    cash: [2500, 5000, 10000].includes(+s.cash) ? +s.cash : 5000,
    rounds: [1, 2, 3, 5, 10, 15].includes(+s.rounds) ? +s.rounds : 2, days: Math.min(12, Math.max(2, +s.days || 6)),
    turnHours: Math.min(24, Math.max(0.05, +s.turnHours || 2)), tradeHours: Math.min(48, Math.max(1 / 6 - 1e-6, +s.tradeHours || 8)),
    quietStart: s.quiet === false ? null : 22, quietEnd: s.quiet === false ? null : 8, allUS: s.quiet !== false,
    tz: typeof s.tz === 'string' && s.tz.length < 60 ? s.tz : 'America/Chicago',
    shorts: !!s.shorts,
    turnTexts: owner && s.turnTexts !== false,   // off = only invite / game-started texts, to keep texting costs down
    autoRoll: s.autoRoll !== false,   // when the roll timer runs out, the server rolls for them (older games skip the turn)
  };
  // family leaderboard: join the family of an earlier game (by its host link) or start a new family
  let family = extra.family_id || null;
  if (!family && typeof b.family_host === 'string' && /^[0-9a-f-]{36}$/i.test(b.family_host)) {
    const { data: fg } = await sb.from('games').select('id,family_id').eq('host_token', b.family_host).maybeSingle();
    if (fg) family = fg.family_id || fg.id;
  }
  // seats picked from the opted-in people list (host's private key required); the server fills in their numbers
  const pids = list.filter((p: any) => !p.ai && typeof p.pid === 'string').map((p: any) => p.pid);
  const byPid: Record<string, any> = {};
  if (pids.length) {
    const { data, error } = await sb.rpc('people_resolve', { p_key: String(b.host_key || ''), p_pids: pids });
    if (error) throw new UserError('Your people list is locked on this device. Open your private link again.');
    (data || []).forEach((r: any) => { byPid[r.pid] = r; });
    if (pids.some((x: string) => !byPid[x])) throw new UserError('Someone you picked is no longer signed up for texts.');
  }
  const players = list.map((p: any, i: number) => {
    const r = !p.ai && p.pid ? byPid[p.pid] : null;
    return { name: String(p.name || r?.name || '').trim().slice(0, 16) || `Player ${i + 1}`, ai: !!p.ai, phone: p.ai ? null : r ? r.phone : normPhone(p.phone) };
  });
  const now = Date.now();
  const { state, events } = E.createGame(setup, players, now);
  const hostSeat = extra.hostSeat != null && !players[extra.hostSeat]?.ai ? extra.hostSeat : players.findIndex((p: any) => !p.ai);
  // Invitations: other people get a text (or use their link) to join or pass. The game starts when everyone answers or the window ends.
  const invite = !!b.invite && players.filter((p: any, i: number) => !p.ai && i !== hostSeat).length > 0;
  let g: any = null;
  for (let i = 0; i < 5 && !g; i++) {
    const id = crypto.randomUUID();
    const { data, error } = await sb.from('games').insert({ id, code: code6(), name: String(b.name || 'Closing Bell').slice(0, 60), settings: setup, state, version: 0, status: invite ? 'lobby' : 'active', family_id: family || id, family_name: family ? null : (typeof b.family_name === 'string' ? b.family_name.trim().slice(0, 40) || null : null), rematch_of: extra.rematch_of || null }).select().single();
    if (!error) g = data; else if (String(error.message).includes('games_rematch_uniq')) throw new Error('REMATCH_EXISTS'); else if (!String(error.message).includes('duplicate')) throw error;
  }
  const { data: rows, error: pe } = await sb.from('players').insert(players.map((p: any, i: number) => ({
    game_id: g.id, seat: i, name: p.name, is_bot: p.ai, is_host: i === hostSeat, phone: p.phone,
  }))).select('seat,name,is_bot,token,phone');
  if (pe) throw pe;
  if (invite) {
    const dl = E.deadlineFrom(now, Math.min(24, Math.max(0.5, +b.inviteHours || 2)), setup);
    const lobbyState = { ...state, hostSeat, inviteDeadline: dl };
    await sb.from('games').update({ status: 'lobby', invite_deadline: new Date(dl).toISOString(), state: lobbyState }).eq('id', g.id);
    const ids = rows!.filter((r: any) => !r.is_bot && r.seat !== hostSeat).map((r: any) => r.seat);
    await sb.from('players').update({ rsvp: 'pending' }).eq('game_id', g.id).in('seat', ids);
    const ps = await loadPlayers(g.id);
    for (const p of ps) if (p.rsvp === 'pending') await notify(g, lobbyState, p, 'invite');
  } else {
    const { error: ce } = await sb.rpc('server_commit', { p_game_id: g.id, p_expected_version: 0, p_state: state, p_events: events, p_current_seat: null, p_status: 'active' });
    if (ce) throw ce;
    // no invites: tell everyone (but the host) that the game has started and to pick their stocks
    const ps = await loadPlayers(g.id);
    for (const p of ps) if (!p.is_bot && !p.is_host) await notify(g, state, p, 'start');
  }
  return { status: invite ? 'lobby' : 'active',
    code: g.code, host_token: g.host_token,
    players: rows!.sort((a: any, b: any) => a.seat - b.seat).map((r: any) => ({ seat: r.seat, name: r.name, ai: r.is_bot, token: r.is_bot ? null : r.token, has_phone: !!r.phone })),
  };
}

// ---------- invitations ----------
async function rsvp(b: any) {
  const me = await loadByToken(b.token);
  const g = await loadGame(me.game_id);
  if (g.status !== 'lobby') throw new UserError(g.status === 'active' ? 'This game has already started' : 'This game is over');
  if (me.is_bot || me.is_host) throw new UserError('Not your seat');
  const answer = b.answer === 'no' ? 'no' : 'yes';
  await sb.from('players').update(b.live ? { rsvp: answer, live_at: new Date().toISOString() } : { rsvp: answer }).eq('id', me.id);
  await sb.from('games').update({ version: g.version + 1 }).eq('id', g.id).eq('status', 'lobby');
  const started = await maybeStart(g.id, false);
  return { ok: true, answer, started };
}
// Start a lobby game once every invited person has answered (or the window ended, or the host says go).
async function maybeStart(gameId: string, force: boolean) {
  const g = await loadGame(gameId);
  if (g.status !== 'lobby') return false;
  const ps = await loadPlayers(g.id), now = Date.now();
  const waiting = ps.some((p: any) => p.rsvp === 'pending');
  if (waiting && !force && now < new Date(g.invite_deadline).getTime()) return false;
  const inn = ps.filter((p: any) => p.rsvp === 'yes'), out = ps.filter((p: any) => p.rsvp !== 'yes');
  if (inn.length < 2 || !inn.some((p: any) => !p.is_bot)) {
    await sb.from('games').update({ status: 'abandoned', version: g.version + 1, state: { ...g.state, cancelled: 'Not enough people joined' } }).eq('id', g.id).eq('status', 'lobby');
    return false;
  }
  // claim the start (only one caller wins), then renumber seats so the players who joined sit 0..n-1
  const { data: claimed } = await sb.from('games').update({ status: 'active' }).eq('id', g.id).eq('status', 'lobby').select('id');
  if (!claimed?.length) return false;
  for (const [j, p] of out.entries()) await sb.from('players').update({ seat: 10 + j, rsvp: p.rsvp === 'pending' ? 'expired' : p.rsvp }).eq('id', p.id);
  for (const [j, p] of inn.entries()) if (p.seat !== j) await sb.from('players').update({ seat: j }).eq('id', p.id);
  const { state, events } = E.createGame(g.settings, inn.map((p: any) => ({ name: p.name, ai: p.is_bot })), now);
  if (out.length) events.unshift({ kind: 'announce', payload: { text: `${out.map((p: any) => p.name).join(', ')} ${out.length === 1 ? 'is' : 'are'} sitting this one out.` } });
  const { data, error } = await sb.rpc('server_commit', { p_game_id: g.id, p_expected_version: g.version, p_state: state, p_events: events, p_current_seat: null, p_status: 'active' });
  if (error || !data?.ok) { console.error('start failed', error || data); await sb.from('games').update({ status: 'lobby' }).eq('id', g.id); return false; }
  const fresh = await loadPlayers(g.id);
  for (const p of fresh) if (!p.is_bot && p.rsvp === 'yes' && !p.is_host) await notify(g, state, p, 'start');
  return true;
}

// Before a game starts, the host can take someone out (seat stays empty: they're marked as passed)
// or swap in a different person, who gets a fresh link and the normal invite text.
async function replaceSeat(b: any) {
  if (!/^[0-9a-f-]{36}$/i.test(b.host_token || '')) throw new UserError('Invalid host link');
  const { data: g } = await sb.from('games').select('*').eq('host_token', b.host_token).maybeSingle();
  if (!g) throw new UserError('Invalid host link');
  if (g.status !== 'lobby') throw new UserError('You can only change players before the game starts.');
  const { data: p } = await sb.from('players').select('*').eq('game_id', g.id).eq('seat', Math.trunc(+b.seat)).maybeSingle();
  if (!p || p.is_host) throw new UserError("That seat can't be changed.");
  if (b.remove) {
    await sb.from('players').update({ rsvp: 'no' }).eq('id', p.id);
    await sb.from('games').update({ version: g.version + 1 }).eq('id', g.id);
    const started = await maybeStart(g.id, false);
    return { ok: true, started };
  }
  let name = String(b.name || '').trim().slice(0, 16), phone: string | null = null;
  if (typeof b.pid === 'string') {
    const { data, error } = await sb.rpc('people_resolve', { p_key: String(b.host_key || ''), p_pids: [b.pid] });
    if (error || !data?.length) throw new UserError('Your people list is locked on this device. Open your private link again.');
    phone = data[0].phone; name = name || String(data[0].name || '').slice(0, 16);
  } else phone = normPhone(b.phone);
  if (!name) throw new UserError('Please give the new player a name.');
  const ps = await loadPlayers(g.id);
  if (phone && ps.some((x: any) => x.id !== p.id && x.phone === phone && x.seat < 10)) throw new UserError("That person is already in this game.");
  const dl = Math.max(new Date(g.invite_deadline).getTime(), Date.now() + 30 * 60e3);   // give the new person at least 30 minutes
  const st = { ...g.state, inviteDeadline: dl, players: g.state.players.map((x: any, i: number) => i === p.seat ? { ...x, name, ai: false } : x) };
  await sb.from('notifications').delete().eq('player_id', p.id).eq('kind', 'remind');
  const { data: np } = await sb.from('players').update({ name, phone, is_bot: false, rsvp: 'pending', token: crypto.randomUUID(), live_at: null, last_seen_seq: 0 }).eq('id', p.id).select('*').single();
  const { data: ng } = await sb.from('games').update({ version: g.version + 1, state: st, invite_deadline: new Date(dl).toISOString() }).eq('id', g.id).select('*').single();
  await notify(ng, st, np, 'invite');
  return { ok: true, token: np.token };
}

// Host adds a new player: before the game starts (they get an invite), or during the opening trades before the first roll
// (they join right away with starting cash and get a text to pick stocks).
async function addPlayer(b: any) {
  if (!/^[0-9a-f-]{36}$/i.test(b.host_token || '')) throw new UserError('Invalid host link');
  const { data: g } = await sb.from('games').select('*').eq('host_token', b.host_token).maybeSingle();
  if (!g) throw new UserError('Invalid host link');
  const s0 = g.state;
  const opening = g.status === 'active' && s0.session === 0 && s0.phase === 'trade';
  if (g.status !== 'lobby' && !opening) throw new UserError('New players can only join until the first roll.');
  let name = String(b.name || '').trim().slice(0, 16), phone: string | null = null;
  if (typeof b.pid === 'string') {
    const { data, error } = await sb.rpc('people_resolve', { p_key: String(b.host_key || ''), p_pids: [b.pid] });
    if (error || !data?.length) throw new UserError('Your people list is locked on this device. Open your private link again.');
    phone = data[0].phone; name = name || String(data[0].name || '').slice(0, 16);
  } else phone = normPhone(b.phone);
  if (!name) throw new UserError('Please give the new player a name.');
  if (!phone) throw new UserError('Please give a phone number for the new player.');
  const ps = await loadPlayers(g.id);
  if (ps.some((x: any) => x.phone === phone && x.seat < 10 && x.rsvp !== 'no')) throw new UserError('That person is already in this game.');
  const seat = s0.players.length;
  if (seat >= 10) throw new UserError('This game already has 10 players.');
  // a passed player can still be sitting on that seat number: move them out of the way
  const clash = ps.find((x: any) => x.seat === seat);
  if (clash) await sb.from('players').update({ seat: 20 + Math.max(0, ...ps.map((x: any) => x.seat - 20)) + 1 }).eq('id', clash.id);
  const now = Date.now(), base = s0.players[0];
  const fresh = { ...JSON.parse(JSON.stringify(base)), name, ai: false, cash: s0.setup.cash * 100, done: false, pending: [],
    h: Object.fromEntries(Object.keys(base.h).map(k => [k, 0])), sh: Object.fromEntries(Object.keys(base.h).map(k => [k, 0])), se: Object.fromEntries(Object.keys(base.h).map(k => [k, 0])),
    stats: { divs: 0, lost: 0, splits: 0, trades: 0, maxBet: 0, lastBuy: null, streak: 0, everLed: false, shortGain: 0, bestDay: 0 } };
  const st: any = { ...s0, players: [...s0.players, fresh] };
  const upd: any = { version: g.version + 1, state: st };
  if (opening) st.deadline = Math.max(st.deadline || 0, now + 15 * 60e3);   // give them at least 15 minutes to pick stocks
  else { const dl = Math.max(new Date(g.invite_deadline).getTime(), now + 30 * 60e3); st.inviteDeadline = dl; upd.invite_deadline = new Date(dl).toISOString(); }
  const { data: np, error: pe } = await sb.from('players').insert({ game_id: g.id, seat, name, phone, is_bot: false, is_host: false, rsvp: opening ? 'yes' : 'pending', token: crypto.randomUUID() }).select('*').single();
  if (pe) throw pe;
  const { data: ng, error: ge } = await sb.from('games').update(upd).eq('id', g.id).eq('version', g.version).select('*').maybeSingle();
  if (ge || !ng) { await sb.from('players').delete().eq('id', np.id); throw new UserError('The game just changed. Please try again.'); }
  await notify(ng, st, np, opening ? 'added' : 'invite');
  return { ok: true, seat, token: np.token };
}

// Rematch: same players (and phones), same settings, same family. Everyone who taps it lands in the same new game.
async function rematch(b: any) {
  const me = await loadByToken(b.token);
  const g = await loadGame(me.game_id);
  if (g.status === 'active') throw new UserError('This game is still going');
  let hostToken = null;
  const find = async () => (await sb.from('games').select('id,code').eq('rematch_of', g.id).maybeSingle()).data;
  let ng = await find();
  if (!ng) {
    const olds = await loadPlayers(g.id), st = g.settings || {};
    try {
      const r = await create({ name: g.name, invite: true, setup: { ...st, quiet: st.quietStart != null }, players: olds.map((p: any) => ({ name: p.name, ai: p.is_bot, phone: p.phone })) },
        { family_id: g.family_id || g.id, rematch_of: g.id, hostSeat: me.seat, owner: st.turnTexts !== false });
      hostToken = r.host_token;
      await sb.from('games').update({ state: { ...g.state, rematch: { code: r.code } }, version: g.version + 1 }).eq('id', g.id);
    } catch (e) { if (!(e instanceof Error && e.message === 'REMATCH_EXISTS')) throw e; }
    ng = await find();
  }
  const { data: mine } = await sb.from('players').select('token, rsvp').eq('game_id', ng.id).eq('seat', me.seat).single();
  // tapping Rematch counts as saying yes to the rematch invite
  if (mine.rsvp === 'pending') await rsvp({ token: mine.token, answer: 'yes', live: true }).catch(() => {});
  return { code: ng.code, token: mine.token, host_token: hostToken };
}

async function tick() {
  const { data: lobbies } = await sb.from('games').select('id').eq('status', 'lobby').lte('invite_deadline', new Date().toISOString()).limit(50);
  for (const l of lobbies || []) await maybeStart(l.id, false).catch(e => console.error(e));
  const { data: games } = await sb.from('games').select('id,state,version').eq('status', 'active').limit(200);
  let moved = 0;
  for (const g of games || []) {
    const now = Date.now();
    const adv = E.advance(g.state, now);
    if (adv.events.length) { await mutate(g.id, s => ({ state: s, events: [] })).catch(() => {}); moved++; continue; }
    if (E.needsWarning(g.state, now)) {
      const st = { ...g.state, warned: true };
      const { data } = await sb.rpc('server_commit', { p_game_id: g.id, p_expected_version: g.version, p_state: st, p_events: [], p_current_seat: st.turn, p_status: 'active' });
      if (data?.ok) { const ps = await loadPlayers(g.id); await notify(g, st, ps[st.turn], 'warn'); }
    }
  }
  // queued texts whose quiet hours have ended
  const { data: q } = await sb.from('notifications').select('*, players(phone)').eq('status', 'queued').lte('send_after', new Date().toISOString()).limit(50);
  for (const row of q || []) {
    const skip = await stillNeeded(row).catch(() => null);
    if (skip) await sb.from('notifications').update({ status: skip }).eq('id', row.id);
    else await sendRow(row, row.players?.phone);
  }
  return { games: games?.length || 0, moved, texts: q?.length || 0 };
}

// One-time admin send: ask opted-in people with no name for their first name (their reply is saved by sms-inbound).
// Needs a single-use code placed in app_settings 'admin_once'; the code is deleted when used.
async function askNames(b: any) {
  const code = await setting('admin_once', null);
  if (!code || typeof b.code !== 'string' || b.code !== code) throw new UserError('Not allowed');
  await sb.from('app_settings').delete().eq('key', 'admin_once');
  const sid = Deno.env.get('TWILIO_ACCOUNT_SID'), tok = Deno.env.get('TWILIO_AUTH_TOKEN');
  if (!(await setting('sms_enabled', false)) || !sid || !tok) throw new UserError('Texting is off');
  const from = String(await setting('sms_from', '+19314653875'));
  const body = "Closing Bell: Thanks for signing up! What's your first name? Just reply with it so other players know who you are in games. Reply STOP to opt out.";
  const { data: rows } = await sb.from('sms_optins').select('phone, display_name').eq('opted_in', true);
  const out: string[] = [];
  for (const r of rows || []) {
    if (r.display_name) continue;
    const { data: f } = await sb.from('sms_signups').select('name').eq('phone', r.phone).not('name', 'is', null).limit(1);
    if (f?.length && f[0].name) continue;
    await sb.from('sms_optins').update({ awaiting_name: true }).eq('phone', r.phone);
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST', headers: { Authorization: 'Basic ' + btoa(`${sid}:${tok}`), 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ To: r.phone, From: from, Body: body }),
    });
    out.push(`···${r.phone.slice(-4)} ${res.ok ? 'sent' : 'failed ' + res.status}`);
  }
  return { ok: true, results: out };
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const b = await req.json().catch(() => ({}));
    switch (b.action) {
      case 'create': return json(await create(b));
      case 'roll': {
        const me = await loadByToken(b.token);
        const taunt = typeof b.taunt === 'string' ? b.taunt.trim().slice(0, 140) || null : null;
        const r = await mutate(me.game_id, (s, now) => E.roll(s, me.seat, { now, taunt }));
        return json({ ok: true, version: r.version });
      }
      case 'trade': {
        const me = await loadByToken(b.token);
        const r = await mutate(me.game_id, s => ({ state: E.trade(s, me.seat, String(b.k), Math.trunc(+b.q)), events: [] }));
        return json({ ok: true, version: r.version, me: r.state.players[me.seat] });
      }
      case 'short': {
        const me = await loadByToken(b.token);
        const r = await mutate(me.game_id, s => ({ state: E.short(s, me.seat, String(b.k), Math.trunc(+b.q)), events: [] }));
        return json({ ok: true, version: r.version });
      }
      case 'auto_roll': {   // the player chooses to have the game roll for them (or not)
        const me = await loadByToken(b.token);
        if (me.is_bot) throw new UserError('Not your seat');
        const r = await mutate(me.game_id, s => ({ state: E.setAutoRoll(s, me.seat, !!b.on), events: [] }));
        return json({ ok: true, version: r.version });
      }
      case 'split_choice': {   // after a split: keep doubled shares, or take $1.00 a share in cash for half or all of them
        const me = await loadByToken(b.token);
        const r = await mutate(me.game_id, s => ({ state: E.splitChoice(s, me.seat, String(b.k), String(b.choice)), events: [] }));
        return json({ ok: true, version: r.version });
      }
      case 'host_ctl': {   // the host (playing in the game) changes the "roll for me" speed or starts a short countdown
        const me = await loadByToken(b.token);
        if (!me.is_host) throw new UserError('Only the host can do that.');
        const PACE: Record<string, number> = { slow: 8000, normal: 5000, fast: 2000 };
        const r = await mutate(me.game_id, (s0, now) => {
          const s = JSON.parse(JSON.stringify(s0)), events: any[] = [], host = s.players[me.seat]?.name || 'The host';
          if (b.what === 'pace') {
            const ms = PACE[String(b.v)]; if (!ms) throw new UserError('Pick a speed.');
            s.setup.autoPace = ms;
            const cur = s.players[s.turn];
            if (s.phase === 'roll' && cur?.autoRoll && !cur.ai && s.deadline) s.deadline = Math.min(s.deadline, now + ms);
          } else if (b.what === 'hurry') {
            const cur = s.players[s.turn];
            if (s.phase === 'roll') {
              if (!cur || cur.ai || cur.autoRoll) throw new UserError('The game is already rolling for them.');
              s.deadline = Math.min(s.deadline || Infinity, now + 30e3);
              events.push({ kind: 'announce', payload: { text: `${host} started a 30-second countdown. ${cur.name}, roll now or ${s.setup.autoRoll ? 'the game rolls for you' : 'your turn is skipped'}.` } });
            } else if (s.phase === 'trade') {
              s.deadline = Math.min(s.deadline || Infinity, now + 60e3);
              events.push({ kind: 'announce', payload: { text: `${host} started a 1-minute countdown. Trading closes in one minute.` } });
            } else throw new UserError('Nothing to hurry right now.');
          } else throw new UserError('Unknown host action');
          return { state: s, events };
        });
        return json({ ok: true, version: r.version });
      }
      case 'rematch': return json(await rematch(b));
      case 'rsvp': return json(await rsvp(b));
      case 'remind': {   // host re-sends an invite to someone who hasn't answered (10+ minutes after the invite, once per person)
        if (!/^[0-9a-f-]{36}$/i.test(b.host_token || '')) throw new UserError('Invalid host link');
        const { data: g } = await sb.from('games').select('*').eq('host_token', b.host_token).maybeSingle();
        if (!g) throw new UserError('Invalid host link');
        if (g.status !== 'lobby') throw new UserError('This game has already started');
        if (Date.now() - new Date(g.created_at).getTime() < 10 * 60e3) throw new UserError('You can send a reminder 10 minutes after the invite.');
        const { data: p } = await sb.from('players').select('*').eq('game_id', g.id).eq('seat', Math.trunc(+b.seat)).maybeSingle();
        if (!p || p.is_bot || p.rsvp !== 'pending') throw new UserError('They have already answered.');
        const { count } = await sb.from('notifications').select('id', { count: 'exact', head: true }).eq('player_id', p.id).eq('kind', 'remind');
        if (count) throw new UserError('You already sent them a reminder.');
        await notify(g, g.state, p, 'remind');
        const { data: n } = await sb.from('notifications').select('status').eq('player_id', p.id).eq('kind', 'remind').order('created_at', { ascending: false }).limit(1);
        return json({ ok: true, status: n?.[0]?.status || null });
      }
      case 'replace_seat': return json(await replaceSeat(b));
      case 'add_player': return json(await addPlayer(b));
      case 'start_now': {
        if (!/^[0-9a-f-]{36}$/i.test(b.host_token || '')) throw new UserError('Invalid host link');
        const { data: hg } = await sb.from('games').select('id').eq('host_token', b.host_token).maybeSingle();
        if (!hg) throw new UserError('Invalid host link');
        return json({ ok: true, started: await maybeStart(hg.id, true) });
      }
      case 'liquidate': {
        const me = await loadByToken(b.token);
        const r = await mutate(me.game_id, s => ({ state: E.liquidate(s, me.seat), events: [] }));
        return json({ ok: true, version: r.version, me: r.state.players[me.seat] });
      }
      case 'done': {
        const me = await loadByToken(b.token);
        const r = await mutate(me.game_id, (s, now) => E.finishTrading(s, me.seat, now));
        return json({ ok: true, version: r.version });
      }
      case 'tick': return json(await tick());
      case 'nudge': {   // a player's page noticed a timer ran out: run the clock now instead of waiting for the 5-minute tick
        const me = await loadByToken(b.token);
        const g = await loadGame(me.game_id);
        if (g.status !== 'active' || !E.advance(g.state, Date.now()).events.length) return json({ ok: true, moved: false });
        const r = await mutate(me.game_id, s => ({ state: s, events: [] }));
        return json({ ok: true, moved: true, version: r.version });
      }
      case 'ask_names': return json(await askNames(b));
      default: return json({ error: 'Unknown action' }, 400);
    }
  } catch (e) {
    if (e instanceof UserError || (e instanceof Error && /turn|Trading|rolling|cash|shares|seat|Bad trade|Short|short|split|choice/.test(e.message))) return json({ error: e.message }, 400);
    console.error(e);
    return json({ error: 'Something went wrong on the server.' }, 500);
  }
});
