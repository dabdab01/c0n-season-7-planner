# C0N and 9q6 · Season 7 route planner

[Open the interactive map](https://dabdab01.github.io/c0n-season-7-planner/)

Plan captures for Warzone 823, compare cities and estimate Gold Dust through day 49 of Last War Season 7. The north opening and south backup are proposals. Confirm territory and capture eligibility in game.

## Try a route

1. Select **C0N** or **9q6**. Pick a highlighted city or stronghold to extend that alliance's route. Select a numbered stop to delay it or trim the route.
2. Open **Compare cities**. On the original C0N north route, try J12 and J8 together. Watch the projected rank and margins for the top 10 and top 20 change.
3. Under **Assumptions**, raise simulated rivals' final Gold Dust by 5% and check how the new route holds up. Use **Undo** to reverse each change.
4. **Plan files** lets you download a PNG or exchange editable JSON plans. Changes are saved in the current browser when local storage is available. The app does not send your edits or leaderboard readings to a server.

## Interpreting estimates

**The rank is simulated.** Both planned alliances and 110 hypothetical rivals form the starting comparison across eight warzones. The model estimates hourly production from city levels, capture times and Alliance Center growth. It assumes that captured cities are held until the end of day 49. A range for tied scores covers all tied positions.

For a comparison using your own data, choose **My rival readings**. Enter each rival's balance and expected daily change on one line, separated by a space. Set the completed server day. This ranks the two planned alliances against the entries you supply.

## Run locally

Open `docs/index.html` in a browser for the standalone app or `planner/index.html` for development. With a recent Node.js installation, run the following commands from the repository root.

```sh
node --test planner/model.test.js
node planner/build.mjs --pages
```

GitHub Pages serves `docs/` on `main`. Commit the rebuilt HTML alongside the source changes. The two files in `maps/` are the original map presets used by the tests. Use the planner's own JSON export to save and restore edited routes.

This is an unofficial fan project. References include the [Season 7 map](https://wiki.lastwar.com/en/tools/s7-world-map), [city unlocks](https://www.lastwartutorial.com/season-7-week-1/), [production rates](https://www.lastwartutorial.com/season-7-return-to-the-golden-realm/) and [Alliance Center guide](https://cpt-hedge.com/guides/season-7-alliance-center).
