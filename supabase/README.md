# Closing Bell remote play: server side

- `functions/play`: every move (create, roll, trade, done) and the clock (`tick`, run every 5 minutes by pg_cron). Dice are rolled here. Deploy together with `remote/engine.js` and `remote/reactions.js` copied next to `index.ts`.
- `functions/sms-inbound`: Twilio webhook for JOIN / STOP / HELP. Inactive until the `TWILIO_AUTH_TOKEN` secret exists.
- Texts are only sent when `app_settings.sms_enabled` is `true` and the `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN` secrets are set. Until then each would-be text is logged in `notifications` with status `disabled`.
