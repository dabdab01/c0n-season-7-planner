# C0N and 9q6 · Season 7 route planner

[Sign in to the interactive map](https://dabdab01.github.io/c0n-season-7-planner/)

Plan captures for Warzone 823, compare cities and estimate Gold Dust through day 49 of Last War Season 7. The west proposal puts 9q6 above C0N. Confirm exact pins and eligibility in game.

| Plan | 9q6 upper lane | C0N lower lane |
| --- | --- | --- |
| [West opening](maps/c0n-9q6-west.s7-plan.json) | A13 → B12 → C11 → D12 | A15 → B14 → C15 → D14 |
| [West backup](maps/c0n-9q6-west-backup.s7-plan.json) | A9 → B10 → C9 → D10 | A17 → B16 → C17 → D16 |

The grid labels are planner references. Both routes reach separate level 6 cities, L12 for 9q6 and L14 for C0N. Use **More** for the west backup, earlier north and south plans and saved edits.

Ask a C0N or 9q6 officer for the shared login. Select the exit icon beside **Plan files** to sign out. Closing or refreshing the page ends the session. Your route edits stay in this browser.

**Access scope.** The browser checks the shared login locally. It discourages casual visitors. The app source and opening routes are public. Keep sensitive information out of this repository.

**Mark other alliances’ territory.** Select **Territory**, choose **r3d**, **neti**, **sfeo**, **oth** or **ig3m**, then tap sites to mark them. Tap again to unmark. You can also enter grid labels separated by commas, paste one copied X and Y pair or use **+** to add another tag. Choose **Done** to resume route editing. New alliances start with an empty map.

Markers apply to every plan in this browser. The planner flags overlaps with existing routes and excludes marked tiles from new captures and suggestions. Markers never change either alliance’s planned stops or rank. Use **Plan files** to share a marked PNG or editable JSON. Edits stay local until you share a file.

**Find a target in 823.** Each stronghold and city in **Capture order** shows its X and Y. Select a stop and choose **Copy coordinates**. A downloaded PNG lists the pins by capture number. C0N starts at A15 (X29 Y412) and 9q6 at A13 (X32 Y499). We matched [LW Spy’s Season 7 tile coordinates](https://lw-spy.com/tools/map-planner/) to the [official map layout](https://wiki.lastwar.com/tools/s7-map/index.html). Check each pin in Warzone 823 before rallying.

Use the globe on the sign-in page or in the planner header to choose **English**, **日本語**, **简体中文** or **繁體中文**. The browser remembers your selection. PNG maps use the selected language. Saved JSON plans work across all four languages.

## Compare Gold Dust routes

Open **Gold Dust**. C0N starts at A15. 9q6 starts at A13, takes B12 on day 3 and uses it to reach C11 on day 4. Leave A11 open.

| Option | Strongholds per alliance | Final city income each | C0N day 49 | 9q6 day 49 |
| --- | ---: | ---: | ---: | ---: |
| Central lanes | 6 | 3,200/h | 4,438,200 | 4,432,560 |
| With side cities, pending approval | 8 | 3,500/h | 4,755,720 | 4,750,440 |

Stay central until 823 confirms J18 and L18 for C0N, J8 and L8 for 9q6 and their connecting strongholds. Decide before day 13. Neither route needs a stronghold release.

**Capture order** marks the city to release before each new declaration. Check the release timer and hold the connecting territory throughout the battle. The simulation stops income from the old city when the declaration starts. The figures above assume six hours per stop, Center production from day 2 and no Conquest gains or losses. Delays, rival scores and war outcomes change the forecast. Each route keeps its own edits.

## Try a route

1. Select **C0N** or **9q6**. Pick a highlighted city or stronghold to extend that alliance's route. Select a numbered stop to delay it or trim the route.
2. Open **Compare cities**. On the west opening, try L16 and H16 for C0N or L10 and H10 for 9q6. Watch the projected rank and margins for the top 10 and top 20 change.
3. Under **Assumptions**, raise simulated rivals' final Gold Dust by 5% and check how the new route holds up. Use **Undo** to reverse each change.
4. **Plan files** lets you download a PNG or exchange editable JSON plans. Changes are saved in the current browser when local storage is available. The app does not send your edits or leaderboard readings to a server.

## Capture limits

Open **Game rules** under **Capture order** to see the selected alliance’s limits. Each alliance can hold [8 cities and 8 Digging Strongholds separately](https://www.lastwartutorial.com/season-7-return-to-the-golden-realm/). Trying to add a ninth opens a rule explanation and shows swaps that keep the remaining stops connected. The route stays unchanged until you choose **Swap**. The planner marks waits for the daily limit of two city war declarations or two stronghold captures.

**Free a stronghold slot.** Select an earlier stronghold such as A15 and choose **Abandon A15**. This schedules the release after the last planned capture. The gray × marks the released site. At 8/8, selecting another reachable stronghold also offers a release followed by a new capture. Earlier captures still count toward the daily limit. The [strategy guide](https://www.lastwartutorial.com/season-7-the-ultimate-strategy-guide-for-season-7-growth-captures-and-war/) describes a one-hour wait. Check the timer and protection in game. The planner allows one visit per site and does not simulate retaking or transferring it.

## Interpreting estimates

**The rank is simulated.** Both planned alliances and 110 hypothetical rivals form the starting comparison across eight warzones. The model estimates hourly production from city levels, capture times and Alliance Center growth. Cities produce until release or the end of day 49. A range for tied scores covers all tied positions.

For a comparison using your own data, choose **My rival readings**. Enter each rival's balance and expected daily change on one line, separated by a space. Set the completed server day. This ranks the two planned alliances against the entries you supply.

## War and rewards

Select **C0N** or **9q6**, then **War & rewards** below the forecast. The preview recalculates as you edit. **Update forecast** applies the settings to that alliance across all routes. **Cancel** discards the preview. You can undo an applied change and save both alliances’ settings in **Plan files**.

**Total War Merit** can qualify an alliance for a higher [final reward tier](https://www.lastwartutorial.com/season-7-return-to-the-golden-realm/). For example, an alliance ranked 15th in Gold Dust with 1.5M dust and 3rd in Total War Merit would qualify for the 4–10 tier. Its Gold Dust rank stays 15th. Check the in-game settlement screen for the final decision.

- Enter an expected final War Merit rank, or leave it blank to use Gold Dust alone. To estimate the rank, select **Merit totals**. Enter the alliance’s projected final total and one rival total per line. Include the partner and every possible rival at or above your score. The estimate depends on those inputs. No live rankings are retrieved.
- Tied positions can span multiple tiers. With **My rival readings**, the Gold Dust ranking only covers your sample. The preview shows any independent merit qualification and leaves the tier blank when it cannot establish one.
- For each of eight [Conquest rounds](https://www.lastwartutorial.com/season-7-the-ultimate-strategy-guide-for-season-7-growth-captures-and-war/), **Default** uses the net amount in Assumptions. **Attack**, **Defend** and **Skip** replace that amount for one round. A recorded end-of-day balance covers earlier rounds.
- On attack, enter the target’s Gold Dust and your projected loot share. For defense, the planner uses your own balance at 13:00 server time. Each destroyed support costs 3% and the Center costs 6%, up to 18% total. Set only buildings that could be present in that battle. Check the in-game loot cap and contribution split.
- The preview compares day 49 against the same route with no further combat. Earlier battles can affect later Center production. Rival forecasts and War Merit inputs stay fixed when you edit a battle.

## Run locally

Open `planner/index.html` for development. Node.js 22 or later can build the standalone app and run the tests.

```sh
node planner/build.mjs
node --test planner/*.test.js
```

## Publish the sign-in page

Create a local JSON file containing a username and a unique randomly generated password of at least 16 characters. Set `C0N_LOGIN_FILE` to its path or use the ignored `.private/alliances.json` file. Keep this file private. Run `node planner/build.mjs --pages` followed by `node --test planner/*.test.js` to check that the login opens the same planner as the standalone build. Without a local login file, the test using the real password is skipped.

GitHub Pages serves `docs/` on `main`. Commit the rebuilt HTML alongside the source changes. The four files in `maps/` are presets for the official map tool. The tests compare them with the in-app routes. Use the planner's own JSON export to save and restore edited routes.

This is an unofficial fan project. References include the [Season 7 map](https://wiki.lastwar.com/en/tools/s7-world-map), [city unlocks](https://www.lastwartutorial.com/season-7-week-1/), [production rates](https://www.lastwartutorial.com/season-7-return-to-the-golden-realm/) and [Alliance Center guide](https://cpt-hedge.com/guides/season-7-alliance-center).
