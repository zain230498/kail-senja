[![Kail Senja on make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![Rank](https://make.fun/badge/best-fishing-game-20261213-1200/zain230498/kail-senja/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![Reward](https://make.fun/badge/best-fishing-game-20261213-1200/zain230498/kail-senja/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

# Kail Senja — Memancing di Telaga Senja

A complete, original fishing game for the [make.fun](https://make.fun/bounty/best-fishing-game-20261213-1200) bounty **“Make the best fishing game”** (competition `best-fishing-game-20261213-1200`, $100 USDC prize pool, top 50 places).

You are an angler on Telaga Senja, an Indonesian lake. Pick a spot — Dermaga Kayu, Rawa Teratai or Lubuk Dalam — cast your line, wait for the bite, and land the fish. The day moves from Pagi to Siang, Senja and Malam, and different fish feed at different times: Ikan Mas and Nila in the morning, Gurame and Patin in the afternoon, Gabus and Lele at dusk and night, and the rare Arwana Telaga and Koi Senja only at dusk, if your bait can call them.

## How to play

- **Cast:** hold click / Space to charge the cast, release to throw. Further casts reach deeper water.
- **Wait:** the bobber bobs; small nibbles are a tease. Strike only on the real bite — too early and the fish is scared away, too late and it takes your bait.
- **Fight:** hold to reel, release to let the line slack. Keep the tension in the green zone: too much and the line snaps, too slack while the fish runs and it escapes. A tired fish comes in easily.
- **Day:** 6 catches end the day. Sell nothing — your log is your worth: every catch is counted and valued in Rupiah, and the day's total shows in the log panel and the day summary.
- **Shop (B):** spend your earnings on rods (longer casts, stronger line), lines (higher snap point, faster bites) and bait (faster bites, rare fish). Gear changes how you fish, not just your numbers.

## Controls

- Mouse: aim, hold to charge/reel, click buttons
- Space: hold to charge/reel, tap to strike/confirm
- 1 / 2 / 3: choose a spot on the title screen
- B: shop · P / Esc: pause · Enter: start / next day

## Play it

Open `game/index.html` in desktop Chrome, or serve the folder:

```sh
node serve.ts
# then open http://localhost:8080
```

No network requests, no build step — the game is plain static files under `game/`, with all sound synthesised in the browser.

## Layout

```
main.ts            hands the entry in (copies game/ + screenshots/, writes dossier.json)
serve.ts           local static server for play-testing
vendor/            make.fun's game library, unchanged from the kit
game/
  index.html       the page
  src/
    config.js      tuning, fish species, spots, gear, times of day
    random.js      seeded random (repeatable screenshot scenes)
    fish.js        what bites, and how a hooked fish fights
    world.js       the rules: day, casting, biting, fighting, log, shop
    input.js       keyboard + pointer input (hold vs tap)
    audio.js       synthesised WebAudio sounds, no audio files
    render.js      canvas drawing: sky, water, dock, angler, HUD, log, shop
    shots.js       staged screenshot scenes (?shot=cover|shop|dawn|night)
    main.js        boot + fixed-step game loop
screenshots/      3–4 real browser renders of the game (first is the cover)
```

## License

MIT — see [LICENSE](LICENSE).
