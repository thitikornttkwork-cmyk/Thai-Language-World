# WordRange v5 — English Target Academy

English Academy: https://thai-language-world.vercel.app/academy/?lang=en

Vercel playable client: /wordrange/index.html. The HTTP rewrite under /wordrange-api routes to the existing public WordRange room server (https://wordrange-english-academy.enjoyablefoxglove4096.chatgpt.site), so all clients share the same authoritative D1 database. No in-memory-only multiplayer service is used on Vercel. If external routing is unavailable, the direct server link remains in the game menu.

Client source is public/wordrange (media restored from the 13 checksum-verified binary parts with npm run build). Worker source, migration SQL, test scripts and original Sites manifest are backed up here. To reconstruct the original standalone project, run node scripts/unpack-wordrange.mjs in the Academy root, copy this source directory and public/wordrange into a new standalone directory as dist/, remove the media archive directory from the copy, then run npm run build and npm test there. Run node scripts/test-live.mjs to test live competition using local SQLite.

Room choices: shared Live Race, Fighting, Battle FFA/team with or without bots. Eight shared vocabulary targets at a time, three-minute matches; first valid claim wins, +100 correct pair, -25 wrong pair, +50 elimination in Battle. Room host sets the pack and pace. Bots are explicitly marked. All artwork, game geometry and voice/sfx assets are from the existing project, not copied games.

Site source commit 75d193e7f96c689be76dd90c18bdf577c09907b6.
