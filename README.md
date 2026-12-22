# Chase the Chicken

A mobile web game: 30 levels across three lands in Chicken Run, plus 60-second Quick Play and a Daily Chicken. You are a farmer. The chicken is smug. Good luck.

**Play:** https://fisher29norris.github.io/chase-the-chicken/

Plain HTML, CSS and JavaScript with canvas. There is no build step: open `index.html` to run it.

| File | What it does |
| --- | --- |
| `config.js` | Overall difficulty: speeds, dives, bosses, surprises |
| `levels.js` | The 30 Chicken Run levels: goals, chickens, yard, tips, and the star times in `LEVEL_TIMES` |
| `map.js` | The scrolling Chicken Run map |
| `sim.js` | Rules of the yard, chicken behaviour, the seeded Daily set-up |
| `extras.js` | Unlock goals and progress, the Daily Chicken calendar and streaks |
| `art.js` | All the drawing |
| `audio.js` | All the sound, made with Web Audio |
| `main.js` | Controls, screens, effects and sharing |

If the site moves to a new address, update the links near the top of `index.html` so link previews keep working. When you change a file, raise the `?v=` number in `index.html` so phones pick up the new version.
