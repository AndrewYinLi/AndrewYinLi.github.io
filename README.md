# Penguin Sandcastle

Run `python3 -m http.server 8765 --bind 127.0.0.1` and open
[the portfolio](http://127.0.0.1:8765/). GitHub Pages serves the same static files.

## Chat

The chat uses Firebase Authentication with the anonymous provider and Realtime
Database in `andrew-sandcastle-chat`. The browser saves the chosen display name
and each post keeps a snapshot of the name used to send it. The feed shows
the latest 50 posts. Older posts remain in the database.

Each message and the sender's daily count are written together. Database rules
limit each anonymous account to 50 messages per UTC day. Clearing browser data
can give a visitor a new account. Local chat stays in that browser and never
syncs to the public feed.

After editing `database.rules.json`, deploy rules separately from the website
with `firebase deploy --only database --project andrew-sandcastle-chat`.

Chat checks messages and names with [Obscenity](https://github.com/jo3-l/obscenity)
0.4.6 and its English dictionary. The browser bundle is in `assets/igloo/vendor`.
Firebase rules also reject a limited set of slur patterns on direct writes.
Run `node --test tests/chat.test.mjs` with Node 22 or newer to check the filter.

## Shared easel

Click the easel to walk over and open Paint. The editor and the easel in the
room show the same 128 × 96 picture. Each completed stroke updates the
`painting` node in Realtime Database using the same anonymous session as chat.
Each row holds 128 hexadecimal palette indices. Transactions merge the touched
pixels into the latest drawing, so other visitors can paint at the same time.
Anyone in the room can paint over or erase existing work.

If the initial connection fails, the editor labels the drawing as local and
keeps it separate from the shared picture. Run `node --test` to check drawing
and chat behavior.
