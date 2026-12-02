# NPL site browser checks

After `npm ci` and installing Chromium (`npx playwright-core install chromium`), run
`node tools/site/browser-test.mjs`. Set `CHROME_PATH` if using an existing browser.

The test serves the site on loopback and checks the Season 2 Coach Desk, local-only
preference, links into Matchup Lab and the replay archive, replay-only empty
state, URL restoration, and horizontal layout at desktop and phone widths.
The checks use representative games and coaches from the current Season 2
snapshot; update fixture expectations if the underlying season snapshot changes.
