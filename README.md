# C0N and 9q6 · Season 7 route planner

[Sign in to the interactive map](https://dabdab01.github.io/c0n-season-7-planner/)

Plan captures for Warzone 823, compare cities and estimate Gold Dust through day 49 of Last War Season 7. The north opening and south backup are proposals. Confirm territory and capture eligibility in game.

Ask a C0N or 9q6 officer for the shared login. Select the exit icon beside **Plan files** to sign out. Closing or refreshing the page ends the session. Your route edits stay in this browser.

**Access scope.** The browser checks the shared login locally. It discourages casual visitors. The app source and opening routes are public. Keep sensitive information out of this repository.

Use the globe on the sign-in page or in the planner header to choose **English**, **日本語**, **简体中文** or **繁體中文**. The browser remembers your selection. PNG maps use the selected language. Saved JSON plans work across all four languages.

## Try a route

1. Select **C0N** or **9q6**. Pick a highlighted city or stronghold to extend that alliance's route. Select a numbered stop to delay it or trim the route.
2. Open **Compare cities**. On the original C0N north route, try J12 and J8 together. Watch the projected rank and margins for the top 10 and top 20 change.
3. Under **Assumptions**, raise simulated rivals' final Gold Dust by 5% and check how the new route holds up. Use **Undo** to reverse each change.
4. **Plan files** lets you download a PNG or exchange editable JSON plans. Changes are saved in the current browser when local storage is available. The app does not send your edits or leaderboard readings to a server.

## Capture limits

Open **Game rules** under **Capture order** to see the selected alliance’s limits. Each alliance can hold [8 cities and 8 Digging Strongholds separately](https://www.lastwartutorial.com/season-7-return-to-the-golden-realm/). Trying to add a ninth opens a rule explanation and shows swaps that keep the remaining stops connected. The route stays unchanged until you choose **Swap**. The planner marks waits for the daily limit of two city war declarations or two stronghold captures.

**Free a stronghold slot.** Select an earlier stronghold such as K1 and choose **Abandon K1**. This schedules the release after the last planned capture. The gray × marks the released site. At 8/8, selecting another reachable stronghold also offers a release followed by a new capture. Earlier captures still count toward the daily limit. The [strategy guide](https://www.lastwartutorial.com/season-7-the-ultimate-strategy-guide-for-season-7-growth-captures-and-war/) describes a one-hour wait. Check the timer and protection in game. The planner allows one visit per site and does not simulate retaking or transferring it.

## Interpreting estimates

**The rank is simulated.** Both planned alliances and 110 hypothetical rivals form the starting comparison across eight warzones. The model estimates hourly production from city levels, capture times and Alliance Center growth. It assumes that captured cities are held until the end of day 49. A range for tied scores covers all tied positions.

For a comparison using your own data, choose **My rival readings**. Enter each rival's balance and expected daily change on one line, separated by a space. Set the completed server day. This ranks the two planned alliances against the entries you supply.

## Run locally

Open `planner/index.html` for development. Node.js 22 or later can build the standalone app and run the tests.

```sh
node planner/build.mjs
node --test planner/*.test.js
```

## Publish the sign-in page

Create a local JSON file containing a username and a unique randomly generated password of at least 16 characters. Set `C0N_LOGIN_FILE` to its path or use the ignored `.private/alliances.json` file. Keep this file private. Run `node planner/build.mjs --pages` followed by `node --test planner/*.test.js` to check that the login opens the same planner as the standalone build. Without a local login file, the test using the real password is skipped.

GitHub Pages serves `docs/` on `main`. Commit the rebuilt HTML alongside the source changes. The two files in `maps/` are the original map presets used by the tests. Use the planner's own JSON export to save and restore edited routes.

This is an unofficial fan project. References include the [Season 7 map](https://wiki.lastwar.com/en/tools/s7-world-map), [city unlocks](https://www.lastwartutorial.com/season-7-week-1/), [production rates](https://www.lastwartutorial.com/season-7-return-to-the-golden-realm/) and [Alliance Center guide](https://cpt-hedge.com/guides/season-7-alliance-center).
