// Closing Bell web sign-up for turn texts (the form on sms.html).
// Records the consent, marks the number as opted in, and sends the confirmation text once texting is switched on.
// verify_jwt = false: it's a public form.
import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const MSG_JOIN = "Closing Bell: You're in! You'll get game invites and a text when it's your turn or trading opens in your family game. Up to 20 msgs per game. Msg & data rates may apply. Reply HELP for help, STOP to opt out.";

function normPhone(p: unknown) {
  const n = String(p || '').replace(/\D/g, '');
  if (n.length === 10 && /^[2-9]/.test(n)) return '+1' + n;
  if (n.length === 11 && n[0] === '1' && /^[2-9]/.test(n[1])) return '+' + n;
  return null;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const b = await req.json().catch(() => ({}));
    const phone = normPhone(b.phone);
    if (!phone) return json({ error: 'Please enter a 10-digit US mobile number.' }, 400);
    if (b.consent !== true) return json({ error: 'Please check the box to agree to receive texts.' }, 400);
    if (b.website) return json({ ok: true }); // hidden honeypot field filled by bots
    const since = new Date(Date.now() - 3600e3).toISOString();
    const { count } = await sb.from('sms_signups').select('id', { count: 'exact', head: true }).eq('phone', phone).gte('created_at', since);
    if ((count || 0) >= 3) return json({ ok: true });
    const name = String(b.name || '').trim().slice(0, 40) || null;
    const { data: row } = await sb.from('sms_signups').insert({ phone, name, consent_text: String(b.consent_text || '').slice(0, 1000), page_url: String(b.page || '').slice(0, 200) }).select().single();
    await sb.from('sms_optins').upsert({ phone, opted_in: true, last_keyword: 'WEBFORM', updated_at: new Date().toISOString() });
    // confirmation text, once texting is switched on
    const { data: en } = await sb.from('app_settings').select('value').eq('key', 'sms_enabled').maybeSingle();
    const sid = Deno.env.get('TWILIO_ACCOUNT_SID'), tok = Deno.env.get('TWILIO_AUTH_TOKEN');
    let status = 'texting_off';
    if (en?.value === true && sid && tok) {
      const { data: from } = await sb.from('app_settings').select('value').eq('key', 'sms_from').maybeSingle();
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST', headers: { Authorization: 'Basic ' + btoa(`${sid}:${tok}`), 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ To: phone, From: String(from?.value || '+19314653875'), Body: MSG_JOIN }),
      });
      status = res.ok ? 'sent' : 'failed';
    }
    if (row) await sb.from('sms_signups').update({ confirm_status: status }).eq('id', row.id);
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
});
