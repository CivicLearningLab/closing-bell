// Closing Bell "class-table" Edge Function: the class edition's seating.
// Students type a first name and a table code. They are seated at the oldest open table with that code
// (10 seats max, no phones, no texts). A table opens for trading when it fills, when anyone at it taps Start,
// or when its short wait ends. After that, every move goes through the normal "play" function.
// Actions: join { room, name }, start { token }.
// Deployed with verify_jwt = false; it checks each player's secret link token itself.
import { createClient } from 'npm:@supabase/supabase-js@2';
// Same rules engine as "play", pinned to the same commit.
import * as E from 'https://raw.githubusercontent.com/CivicLearningLab/closing-bell/0fb242317c83d892a6b7ae1a50e5f66c0581687a/remote/engine.js';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
class UserError extends Error {}

// Live-class pace: 3 minutes to roll before the game rolls for you, 10 minutes per trading break (ends early when everyone taps Done).
const CLASS_SETUP = { mood: 'balanced', cash: 5000, rounds: 1, days: 5, turnHours: 0.05, tradeHours: 1 / 6, quietStart: null, quietEnd: null, allUS: false, tz: 'America/Chicago', shorts: false, turnTexts: false, autoRoll: true };
const WAIT = 3 * 60e3;          // a table opens this long after the first person sits down
const ABANDON = 60 * 60e3;      // the regular clock calls off a table nobody started within an hour
const BOTS = ['Ada', 'Bix', 'Cleo', 'Dash'];

function code6() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const b = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(b, x => A[x % A.length]).join('');
}
const roomOf = (r: unknown) => String(r || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
async function loadGame(id: string) {
  const { data: g, error } = await sb.from('games').select('*').eq('id', id).single();
  if (error) throw error; return g;
}
async function seated(id: string) {
  const { data } = await sb.from('players').select('*').eq('game_id', id).lt('seat', 10).eq('rsvp', 'yes').order('seat');
  return data || [];
}

// Keep the lobby's state in step with who is seated, so the waiting screen lists everyone.
async function refreshLobby(id: string) {
  const g = await loadGame(id);
  if (g.status !== 'lobby') return;
  const ps = await seated(id);
  const { state } = E.createGame(g.settings, ps.map((p: any) => ({ name: p.name, ai: p.is_bot })), Date.now());
  await sb.from('games').update({ state: { ...state, classStartAt: g.state.classStartAt, inviteDeadline: new Date(g.invite_deadline).getTime() }, version: g.version + 1 })
    .eq('id', id).eq('status', 'lobby');
}

async function join(b: any) {
  const room = roomOf(b.room);
  if (room.length < 2) throw new UserError('Table codes need at least 2 letters or numbers.');
  const name = String(b.name || '').replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  if (!name) throw new UserError('Type your first name.');
  const now = Date.now(), setup = { ...CLASS_SETUP, classRoom: room };
  const { state } = E.createGame(setup, [{ name, ai: false }], now);
  const { data, error } = await sb.rpc('class_claim_seat', {
    p_room: room, p_name: name, p_settings: setup,
    p_state: { ...state, classStartAt: now + WAIT, inviteDeadline: now + ABANDON },
    p_deadline: new Date(now + ABANDON).toISOString(), p_code: code6(), p_game_name: `Class table ${room}`,
  });
  if (error) throw error;
  await refreshLobby(data.game_id);
  if (data.count >= 10) await start(data.game_id);
  return { ok: true, token: data.token, name: data.name };
}

// Open the market: fill empty seats with computer traders up to 3, then deal the opening state.
async function start(gameId: string) {
  // claim the start (only one caller wins); after this no one else can sit down here
  const { data: claimed } = await sb.from('games').update({ status: 'active' }).eq('id', gameId).eq('status', 'lobby').select('id');
  if (!claimed?.length) return (await loadGame(gameId)).status === 'active';
  try {
    let ps = await seated(gameId);
    const taken = new Set(ps.map((p: any) => p.name.toLowerCase()));
    const add = BOTS.filter(n => !taken.has(n.toLowerCase())).slice(0, Math.max(0, 3 - ps.length));
    let seat = Math.max(-1, ...ps.map((p: any) => p.seat));
    for (const n of add) await sb.from('players').insert({ game_id: gameId, seat: ++seat, name: n, is_bot: true, rsvp: 'yes' });
    ps = await seated(gameId);
    for (const [j, p] of ps.entries()) if (p.seat !== j) await sb.from('players').update({ seat: j }).eq('id', p.id);
    const g = await loadGame(gameId), now = Date.now();
    const { state, events } = E.createGame(g.settings, ps.map((p: any) => ({ name: p.name, ai: p.is_bot })), now);
    const { data, error } = await sb.rpc('server_commit', { p_game_id: gameId, p_expected_version: g.version, p_state: state, p_events: events, p_current_seat: null, p_status: 'active' });
    if (error || !data?.ok) throw error || new Error('commit failed');
    return true;
  } catch (e) {
    console.error('class start failed', e);
    await sb.from('games').update({ status: 'lobby' }).eq('id', gameId);
    throw new UserError('The table was busy. Please tap Start again.');
  }
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const b = await req.json().catch(() => ({}));
    switch (b.action) {
      case 'join': return json(await join(b));
      case 'start': {
        if (!/^[0-9a-f-]{36}$/i.test(b.token || '')) throw new UserError('Invalid player link');
        const { data: me } = await sb.from('players').select('game_id').eq('token', b.token).maybeSingle();
        if (!me) throw new UserError('Invalid player link');
        const g = await loadGame(me.game_id);
        if (!g.settings?.classRoom) throw new UserError('This is not a class table.');
        if (g.status !== 'lobby') return json({ ok: true, started: g.status === 'active' });
        return json({ ok: true, started: await start(g.id) });
      }
      default: return json({ error: 'Unknown action' }, 400);
    }
  } catch (e) {
    if (e instanceof UserError) return json({ error: e.message }, 400);
    console.error(e);
    return json({ error: 'Something went wrong on the server.' }, 500);
  }
});
