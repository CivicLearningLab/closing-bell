# Closing Bell remote play: server side

- `functions/play`: every move (create, roll, trade, done) and the clock (`tick`, run every 5 minutes by pg_cron). Dice are rolled here. It imports `remote/engine.js` from GitHub, pinned to a commit hash.
- `functions/sms-inbound`: Twilio webhook for JOIN / STOP / HELP. Inactive until the `TWILIO_AUTH_TOKEN` secret exists.
- Texts are only sent when `app_settings.sms_enabled` is `true` and the `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN` secrets are set. Until then each would-be text is logged in `notifications` with status `disabled`.
- `functions/class-table`: the class edition's seating (`class/`). `join` seats a student at the oldest open table with their table code (10 seats, no phones, no texts); `start` opens the market, filling empty seats with computer traders up to 3. Uses the `class_claim_seat` database function. In games whose settings carry `classRoom`, `post_message` refuses typed chat and `add_reaction` only takes the built-in lines and emoji.
