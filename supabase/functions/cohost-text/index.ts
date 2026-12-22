// Closing Bell "cohost-text" Edge Function: texts a co-host their own private hosting link.
// Actions: send (owner's private key required), tick (sends links that waited for quiet hours to end; run every minute by pg_cron).
// Deployed with verify_jwt = false; it checks the owner's private key itself.
import { createClient } from 'npm:@supabase/supabase-js@2';
// Quiet hours come from the rules engine, pinned to the same commit as functions/play.
import * as E from 'https://raw.githubusercontent.com/CivicLearningLab/closing-bell/0fb242317c83d892a6b7ae1a50e5f66c0581687a/remote/engine.js';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
class UserError extends Error {}
const QUIET = { quietStart: 22, quietEnd: 8, allUS: true };   // same window as the games: 10 PM to 8 AM in any US time zone

async function setting(key: string, fallback: unknown) {
  const { data } = await sb.from('app_settings').select('value').eq('key', key).maybeSingle();
  return data ? data.value : fallback;
}
const hex = (b: Uint8Array) => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
const sha256 = async (s: string) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));

// Send one waiting text. The private key is made here, so a waiting text never has a usable key stored with it.
async function sendRow(id: number): Promise<string> {
  const { data: row } = await sb.from('cohost_texts').update({ status: 'sending' }).eq('id', id).eq('status', 'queued').select('id, cohosts(name, active, phone)').maybeSingle();
  if (!row) return 'taken';   // someone else is already sending it
  const done = async (status: string, o: any = {}) => { await sb.from('cohost_texts').update({ status, ...o }).eq('id', id); return status; };
  const c = row.cohosts as any;
  if (!c?.active || !c.phone) return done('cancelled');
  const { data: opt } = await sb.from('sms_optins').select('opted_in').eq('phone', c.phone).maybeSingle();
  if (!opt?.opted_in) return done('not_opted_in');
  const sid = Deno.env.get('TWILIO_ACCOUNT_SID'), tok = Deno.env.get('TWILIO_AUTH_TOKEN');
  if ((await setting('sms_enabled', false)) !== true || !sid || !tok) return done('disabled');
  const key = hex(crypto.getRandomValues(new Uint8Array(18)));
  const { error } = await sb.from('cohost_texts').update({ key_hash: await sha256(key) }).eq('id', id);
  if (error) return done('failed', { error: 'could not save the link' });
  const base = await setting('game_url', 'https://civiclearninglab.github.io/closing-bell/remote/');
  const body = `Closing Bell: Hi ${c.name}, you can now host your own games! Open your private link to start one and invite people: ${base}#key=${key} Please don't share this link. Reply STOP to opt out.`;
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: { Authorization: 'Basic ' + btoa(`${sid}:${tok}`), 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ To: c.phone, From: String(await setting('sms_from', '+19314653875')), Body: body }),
    });
    const j = await res.json();
    if (res.ok) return done('sent', { provider_id: j.sid, sent_at: new Date().toISOString() });
    return done('failed', { key_hash: null, error: String(j.message || res.status).slice(0, 300) });
  } catch (e) { return done('failed', { error: String(e).slice(0, 300) }); }
}

async function send(b: any) {
  const key = String(b.key || '');
  if ((await sb.rpc('host_role', { p_key: key })).data !== 'owner') throw new UserError('Open your own private link on this device first.');
  const { data: ppl } = await sb.rpc('people_resolve', { p_key: key, p_pids: [String(b.pid || '')] });
  const person = ppl?.[0];
  if (!person) throw new UserError('That person is no longer signed up for texts.');
  const name = String(person.name || '').trim().slice(0, 30);
  if (!name) throw new UserError('Give that person a name first.');

  // find their co-host entry: already tied to this number, or the unlinked entry the owner tapped, or a new one
  let { data: c } = await sb.from('cohosts').select('id, name, active').eq('phone', person.phone).maybeSingle();
  if (!c && typeof b.cohost_id === 'string' && /^[0-9a-f-]{36}$/i.test(b.cohost_id)) {
    ({ data: c } = await sb.from('cohosts').update({ phone: person.phone }).eq('id', b.cohost_id).is('phone', null).select('id, name, active').maybeSingle());
  }
  if (!c) {
    // this entry has no copied link, so its own key is random and never shown to anyone
    const { data, error } = await sb.from('cohosts').insert({ name, phone: person.phone, key_hash: await sha256(crypto.randomUUID() + crypto.randomUUID()) }).select('id, name, active').single();
    if (error) throw error;
    c = data;
  }
  if (!c!.active) throw new UserError(`${c!.name} is turned off as a co-host. Turn them back on first.`);

  const { data: recent } = await sb.from('cohost_texts').select('status, created_at').eq('cohost_id', c!.id).order('created_at', { ascending: false }).limit(1);
  const last = recent?.[0];
  if (last?.status === 'queued') throw new UserError(`A text to ${c!.name} is already waiting for quiet hours to end.`);
  if (last && ['sending', 'sent'].includes(last.status) && Date.now() - new Date(last.created_at).getTime() < 120e3) throw new UserError(`You just texted ${c!.name}. Give it a couple of minutes.`);

  const now = Date.now(), quiet = E.inQuiet(now, QUIET), at = new Date(quiet ? E.quietEndAfter(now, QUIET) : now).toISOString();
  const { data: row, error } = await sb.from('cohost_texts').insert({ cohost_id: c!.id, send_after: at }).select('id').single();
  if (error) throw String(error.code) === '23505' ? new UserError(`A text to ${c!.name} is already on its way.`) : error;
  const status = quiet ? 'queued' : await sendRow(row.id);
  return { ok: true, status, name: c!.name, send_after: at };
}

async function tick() {
  const now = Date.now();
  if (E.inQuiet(now, QUIET)) return { sent: 0 };
  const { data: q } = await sb.from('cohost_texts').select('id').eq('status', 'queued').lte('send_after', new Date(now).toISOString()).limit(20);
  for (const r of q || []) await sendRow(r.id).catch(e => console.error(e));
  return { sent: q?.length || 0 };
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const b = await req.json().catch(() => ({}));
    if (b.action === 'send') return json(await send(b));
    if (b.action === 'tick') return json(await tick());
    throw new UserError('Unknown action');
  } catch (e) {
    if (e instanceof UserError) return json({ error: e.message }, 400);
    console.error(e);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
});
