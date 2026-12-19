// Closing Bell incoming texts from Twilio: records JOIN / STOP and answers JOIN and HELP.
// Point the Twilio number's "A message comes in" webhook at this function's URL (HTTP POST).
// Deployed with verify_jwt = false; requests are checked with Twilio's signature instead.
import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const PUBLIC_URL = 'https://gktluxvvexeapcylsinv.supabase.co/functions/v1/sms-inbound';
const JOIN = ['JOIN', 'YES', 'BELL', 'STOCKS', 'STOCK'];
const RESTART = ['START', 'UNSTOP'];
const STOP = ['STOP', 'STOPALL', 'END', 'QUIT', 'CANCEL', 'UNSUBSCRIBE', 'REVOKE', 'OPTOUT'];
const HELP = ['HELP', 'INFO'];
const MSG_JOIN = "Closing Bell: You're in! You'll get a text when it's your turn or trading opens in your family game. Up to 20 msgs per game. Msg & data rates may apply. Reply HELP for help, STOP to opt out.";
const MSG_HELP = 'Closing Bell: turn reminders for a family board game. Questions? Ask the game host. Reply STOP to opt out.';

const xml = (s: string) => s.replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]!));
const twiml = (msg?: string) => new Response(`<?xml version="1.0" encoding="UTF-8"?><Response>${msg ? `<Message>${xml(msg)}</Message>` : ''}</Response>`, { headers: { 'Content-Type': 'text/xml' } });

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
  const word = (params.get('Body') || '').trim().toUpperCase().replace(/[^A-Z]/g, '');
  if (!/^\+[1-9]\d{7,14}$/.test(from)) return twiml();
  const save = (opted_in: boolean) => sb.from('sms_optins').upsert({ phone: from, opted_in, last_keyword: word.slice(0, 20), updated_at: new Date().toISOString() });
  if (JOIN.includes(word)) { await save(true); return twiml(MSG_JOIN); }
  if (RESTART.includes(word)) { await save(true); return twiml(); }   // Twilio's own opt-out handling answers START
  if (STOP.includes(word)) { await save(false); return twiml(); }     // Twilio answers STOP itself
  if (HELP.includes(word)) return twiml(MSG_HELP);
  return twiml();
});
