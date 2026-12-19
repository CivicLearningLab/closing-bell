// Closing Bell incoming texts from Twilio: records JOIN / STOP, answers JOIN and HELP, and takes YES / NO replies to game invites.
// Point the Twilio number's "A message comes in" webhook at this function's URL (HTTP POST).
// Deployed with verify_jwt = false; requests are checked with Twilio's signature instead.
import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const PUBLIC_URL = 'https://gktluxvvexeapcylsinv.supabase.co/functions/v1/sms-inbound';
const JOIN = ['JOIN', 'YES', 'BELL', 'STOCKS', 'STOCK'];
const RESTART = ['START', 'UNSTOP'];
const STOP = ['STOP', 'STOPALL', 'END', 'QUIT', 'CANCEL', 'UNSUBSCRIBE', 'REVOKE', 'OPTOUT'];
const HELP = ['HELP', 'INFO'];
const RSVP_YES = ['YES', 'Y', 'YEP', 'YEAH', 'IN', 'IM IN', 'IMIN', 'SURE', 'OK', 'OKAY'];
const RSVP_NO = ['NO', 'N', 'NOPE', 'PASS', 'NOTHANKS', 'NOTHANKYOU', 'OUT', 'SKIP'];
const MSG_JOIN = "Closing Bell: You're in! You'll get game invites and a text when it's your turn or trading opens in your family game. Up to 20 msgs per game. Msg & data rates may apply. Reply HELP for help, STOP to opt out.";
const MSG_ASK = "Closing Bell: What's your first name? Just reply with it so other players know who you are in games.";
const NAME_WORDS = ['JOIN', 'BELL', 'STOCKS', 'STOCK'];   // "JOIN Sarah" signs up and gives a name in one text
const MSG_HELP = 'Closing Bell: turn reminders for a family board game. Questions? Ask the game host. Reply STOP to opt out.';

const xml = (s: string) => s.replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]!));
const twiml = (...msgs: string[]) => new Response(`<?xml version="1.0" encoding="UTF-8"?><Response>${msgs.filter(Boolean).map(m => `<Message>${xml(m)}</Message>`).join('')}</Response>`, { headers: { 'Content-Type': 'text/xml' } });
// A first name from a text: letters only (plus space, hyphen, apostrophe), up to 3 words and 20 characters, capitalized.
function cleanName(raw: string) {
  const t = raw.replace(/^\s*(hi|hey|hello)?[\s,!.]*(my name is|my name's|name is|name's|this is|it's|its|it is|i'm|im|i am)\s+/i, '').replace(/[^\p{L}\s'\-.]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (!t || /\d/.test(raw) || /https?:|www\./i.test(raw) || t.split(' ').length > 3) return null;
  const n = t.slice(0, 20).replace(/(^|[\s-])(\p{L})/gu, (_m, a, b) => a + b.toUpperCase());
  return n.length >= 1 ? n : null;
}

async function validSignature(sig: string | null, params: URLSearchParams, token: string) {
  if (!sig) return false;
  const keys = [...new Set(params.keys())].sort();
  const data = PUBLIC_URL + keys.map(k => k + params.getAll(k).join('')).join('');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(token), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)));
  const expected = btoa(String.fromCharCode(...mac));
  if (expected.length !== sig.length) return false;
  let diff = 0; for (let i = 0; i < sig.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async req => {
  const token = Deno.env.get('TWILIO_AUTH_TOKEN');
  if (!token) return new Response('Texting is not set up yet', { status: 503 });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const params = new URLSearchParams(await req.text());
  if (!(await validSignature(req.headers.get('X-Twilio-Signature'), params, token))) return new Response('Forbidden', { status: 403 });
  const from = params.get('From') || '';
  const raw = (params.get('Body') || '').trim();
  const parts = raw.split(/\s+/), first = (parts[0] || '').toUpperCase().replace(/[^A-Z]/g, '');
  const word = (params.get('Body') || '').trim().toUpperCase().replace(/[^A-Z]/g, '');
  if (!/^\+[1-9]\d{7,14}$/.test(from)) return twiml();
  const save = (opted_in: boolean) => sb.from('sms_optins').upsert({ phone: from, opted_in, last_keyword: word.slice(0, 20), updated_at: new Date().toISOString() });
  // a reply to a game invite? (only when this number has an open invite)
  if (RSVP_YES.includes(word) || RSVP_NO.includes(word)) {
    const { data: inv } = await sb.from('players').select('token, game_id, games!inner(status)').eq('phone', from).eq('rsvp', 'pending').eq('games.status', 'lobby').order('created_at', { ascending: false }).limit(1);
    if (inv?.length) {
      const answer = RSVP_NO.includes(word) ? 'no' : 'yes';
      const base = Deno.env.get('SUPABASE_URL')!;
      const r = await fetch(`${base}/functions/v1/play`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'rsvp', token: inv[0].token, answer }) }).then(x => x.json()).catch(() => null);
      const link = `https://civiclearninglab.github.io/closing-bell/remote/?p=${inv[0].token}`;
      if (!r?.ok) return twiml('Closing Bell: That invite has closed. Ask the host for a new game. Reply STOP to opt out.');
      return twiml(answer === 'yes'
        ? `Closing Bell: You're in! ${r.started ? 'The game has started. Pick your stocks:' : 'The game starts when everyone answers. Your link:'} ${link} Reply STOP to opt out.`
        : "Closing Bell: No problem, you're out of this game. You'll still get invites to future games. Reply STOP to stop all texts.");
    }
  }
  const { data: row } = await sb.from('sms_optins').select('opted_in, display_name, awaiting_name').eq('phone', from).maybeSingle();
  const setName = (display_name: string) => sb.from('sms_optins').update({ display_name, awaiting_name: false, updated_at: new Date().toISOString() }).eq('phone', from);
  // "JOIN Sarah": sign up and give a name in one text
  if (NAME_WORDS.includes(first) && parts.length > 1) {
    const name = cleanName(parts.slice(1).join(' '));
    await save(true);
    if (name) { await setName(name); return twiml(MSG_JOIN.replace("You're in!", `You're in, ${name}!`)); }
    await sb.from('sms_optins').update({ awaiting_name: true }).eq('phone', from);
    return twiml(MSG_JOIN, MSG_ASK);
  }
  if (JOIN.includes(word)) {
    await save(true);
    if (row?.display_name) return twiml(MSG_JOIN);
    await sb.from('sms_optins').update({ awaiting_name: true }).eq('phone', from);
    return twiml(MSG_JOIN, MSG_ASK);
  }
  if (RESTART.includes(word)) { await save(true); return twiml(); }   // Twilio's own opt-out handling answers START
  if (STOP.includes(word)) { await save(false); return twiml(); }     // Twilio answers STOP itself
  if (HELP.includes(word)) return twiml(MSG_HELP);
  // the reply to "What's your first name?"
  if (row?.opted_in && row.awaiting_name) {
    const name = cleanName(raw);
    if (!name) return twiml("Closing Bell: Sorry, I didn't catch that. Please reply with just your first name.");
    await setName(name);
    return twiml(`Closing Bell: Thanks, ${name}! You're all set for game invites and turn texts. Reply STOP to opt out.`);
  }
  return twiml();
});
