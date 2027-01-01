# TTK LexiField v7.1 — English Target Academy

Public game: https://thai-language-world.vercel.app/wordrange/index.html

English Academy: https://thai-language-world.vercel.app/academy/?lang=en

The Vercel client uses /wordrange-api to connect to the existing shared room server. Source includes original procedural equipment and humanoid models, responsive touch HUD, fixed sharp default rendering and normal game pace, shared vocabulary targets and battle modes. Vanguard sword is available in Fighting and Word Battle; hold V (desktop) or the guard button (touch) to block sword strikes. Switch back to a ranged training prop for word targets. The original model code is in public/wordrange/models-v7.js. Server verifies equipment, range, blocked and unblocked sword hits, shared claims, teams and match scores. No new paid service.

Reconstruct the standalone project by running node scripts/unpack-wordrange.mjs in the Academy repo; copy this source directory as the standalone project and public/wordrange into dist/; omit the media archive directory, then run npm run build, npm test and node scripts/test-live.mjs. Both production URLs share the same server.


Original fictional equipment display names; IDs and saved progress remain compatible. Independent educational game, not affiliated with other vocabulary apps or sports-replica manufacturers.
