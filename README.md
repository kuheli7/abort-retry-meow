# Disk 404 · Abort, Retry, Meow

Glitch fell asleep on a floppy disk. Open a missing address to wake the cat and recover its pieces. He eats missing pages. Each one tastes of something different. Made for the Old Computer world of the [haX.baby 404 Hackathon](https://hax.baby/hack404/problem).

- Live site: [abort-retry-meow.vercel.app](https://abort-retry-meow.vercel.app)
- Repository: [kuheli7/abort-retry-meow](https://github.com/kuheli7/abort-retry-meow)

![The 404 page: a real HTTP 404 with Abort, Retry and Meow](docs/screenshots/404.jpg)

## What it looks like

| | |
|---|---|
| ![Home: Glitch asleep on the old pink computer](docs/screenshots/home.jpg)<br>**Home**: Glitch asleep on the disk. | ![The 404 page on a phone](docs/screenshots/404-phone.jpg)<br>**The 404 on a phone**: same way out, one screen. |
| ![GLITCH.EXE, the story](docs/screenshots/story.jpg)<br>**GLITCH.EXE**: the way home, scene by scene. | ![PET.EXE, play with Glitch](docs/screenshots/pet.jpg)<br>**PET.EXE**: tricks, yarn and a backflip. |
| ![The error museum](docs/screenshots/museum.jpg)<br>**Error museum**: each exhibit behaves like its status code. | |

## Try this first (about a minute)

1. Open [/ghost](https://abort-retry-meow.vercel.app/ghost). It is a real 404. Wait five seconds: Glitch eats the address and says what it tasted like. Press **R** and it guesses where you meant to go, or **P** to pet Glitch.
2. [/story/](https://abort-retry-meow.vercel.app/story/): walk Glitch home with ← →, and ↓ to use things. There is a rubber duck in the wires and a toaster on the way home. Nobody knows why. Press them.
3. [/pet/](https://abort-retry-meow.vercel.app/pet/): kick the yarn (**B**), then click high up on the wall. Do not press the cucumber.
4. On [Home](https://abort-retry-meow.vercel.app/), wave the mouse around the room: Glitch comes down to catch it (he can't). Then touch the **500** in the error museum and open the desk drawer.
5. Leave Home alone for about 15 seconds: Glitch sleep-sings, or wakes up, does a backflip and falls asleep again.
6. Type `meow` anywhere. Type `fish` on Home: a fish in sneakers falls from the ceiling. It happens. Also, the moon is watching.

## Run locally

Use Node.js 20 or newer. From the repository root, run:

```sh
node scripts/serve.mjs 8404
```

Open [the local disk](http://127.0.0.1:8404/). The site uses vanilla HTML, CSS, inline pixel SVG icons, ES modules, self-hosted WOFF fonts, and WebP sprite strips. It has no build step or runtime dependencies.

## 404 routing setup

This site deploys to **Vercel** as a plain static site (no framework preset and no build step):

- Vercel automatically serves `index.html` at `/` with HTTP `200`, and serves the root `404.html` with a real HTTP `404` status whenever a requested path is missing at any depth (such as `/ghost` or `/deep/lost/page`).
- The browser keeps the missing URL in the address bar without redirects.
- There is no `vercel.json` rewrite or catch-all route (`/(.*) -> /index.html` or `-> /404.html`), because a catch-all rewrite would turn missing pages into HTTP `200` instead of `404`.
- All stylesheet, script, font, and image URLs start at the site root (`/assets/...`, `/favicon.svg`), so nested missing paths load every asset with `200`.
- `scripts/serve.mjs` mirrors this exact behavior locally.

### How the recovery game works

- **Abort / Retry / Explore**: Abort opens Home, Retry jumps to the closest real destination (including old route names and typos such as `/manaul`), and Explore scrolls to the Disk Map. With JavaScript disabled, the static 404 message on the CRT and the Home link work cleanly in a fresh tab.
- **Story (`/story/`)**: GLITCH.EXE, the way home. A six-scene side-scrolling picture story: Glitch fell into the computer and walks you back out. Use ← → to walk, ↓ (or the USE button) to act in each scene, with a catch game in scene 5. It is a real folder page (`story/index.html`), so `/story` and `/story/` return `200` and anything under it that does not exist (such as `/story/nope`) still gets the 404 page.
- **PET.EXE (`/pet/`)**: a room to play with Glitch. Click a spot and Glitch jumps there; seven tricks on buttons or keys (J S N Z F K L), and too many quick pets end in a backflip. Kick the yarn ball (B) and Glitch chases it; click up high (or U) and he tries to jump there and can't.
- **MOUSE.COM (`/mouse/`)**: a mouse is chewing holes in the site. Glitch chases it until MOUSE.COM is terminated and FRIEND.EXE is installed.
- **Home extras**: a 3D desk drawer of souvenirs from the story (lantern first, then use each one), an error museum where every exhibit behaves like its status code (301 moves, 404 is missing, 500 crashes the museum), and a lost box where stray things go back to the right place.
- **Small surprises on every page**: pixel cursor and pointer trails, stars that drift away from the cursor, a screensaver after a minute idle, typing `meow`, and the Konami code. All of it is off or still under `prefers-reduced-motion`, and none of it ever covers the 404 page's way home.
- **Disk Map & MOUSE.COM**: Each missing address seeds a deterministic 80-cluster disk. Pet Glitch, find the three address pieces, and run `MOUSE.COM` to launch a pointer/tap/keyboard mouse chase (respects `prefers-reduced-motion`). Filling all five hearts takes Glitch's hood off and saves the recovered `.CHK` label in browser `localStorage`, viewable and clearable from the Lost & Found section on Home.

## Where things are

| Path | What it is |
|---|---|
| `404.html`, `assets/js/pages/404.js` | the 404 page |
| `assets/js/core/` | routes, typo guessing (`guess.js`), the seeded disk |
| `assets/js/recovery/` | disk map, three pieces, MOUSE.COM hearts |
| `story/`, `pet/`, `mouse/` | GLITCH.EXE, PET.EXE, MOUSE.COM |
| `assets/js/pages/` | one script per page or Home section |
| `assets/js/lib/` | sound, surprises, ambient motion, storage |
| `scripts/serve.mjs` | local server with the same 404 behaviour as Vercel |
| `tests/` | `npm test`: typo guessing, folder pages, disk pieces, saved labels, story |

## Accessibility and speed

- Everything works from the keyboard, and keys are shown on the buttons. Status changes are read out through `aria-live`.
- Under `prefers-reduced-motion` nothing slides, flies or loops; things change in place.
- Sound stays off until you click, and the SFX button turns it off again.
- No libraries. The 404 room loop loads only after the page, and never on small screens, Save-Data or 2G/3G.

## Check a build

```sh
npm test
node scripts/serve.mjs 8404
curl -I http://127.0.0.1:8404/
curl -I http://127.0.0.1:8404/ghost
curl -I http://127.0.0.1:8404/deep/lost/page
curl -I http://127.0.0.1:8404/story/
curl -I http://127.0.0.1:8404/pet/
curl -I http://127.0.0.1:8404/mouse/
```

Expect `200`, `404`, `404`, then `200` for the three folder pages. A browser console entry for the missing document's `404` is expected; scripts, styles, fonts, and images should each return `200`.

## Credits

- Glitch himself is older than this hackathon. His poses and his run, walk, jump and sleep frames are ChatGPT images I made of my own character on 11 Nov 2026 for an earlier class project; here they were only cut into WebP strips (`assets/img/glitch/`, `runner/`, `walker/`, `play/`).
- Made with ChatGPT during the hackathon: the hood-down and hood-off pictures, the room picture, the desk stickers and the story backgrounds.
- The moving room loop (`assets/video/room-live.mp4`): animated from the room picture with Gemini (Veo video generation), then trimmed into a silent 9-second loop with ffmpeg. It only plays on wide screens and never under reduced motion.
- Sounds: chiptune blips made in code with the Web Audio API (`assets/js/lib/sound.js`); no audio files. The SFX button in the top bar turns them off.
- The live text on the CRT, the cards and the UI icons: HTML, CSS and inline pixel SVG.
- Fonts: IBM VGA 9x16 and IBM BIOS from VileR's Ultimate Oldschool PC Font Pack, used under CC BY-SA 4.0. [Font pack](https://int10h.org/oldschool-pc-fonts/) · [Font license](assets/fonts/LICENSE-oldschool-pc-fonts.txt)
- Colours: the CGA palette 1 idea (magenta and cyan on black), pushed toward Glitch's own black and red-pink. The room, the story scenes, the video and the CSS colours all went through one colour grade (a small Python/ffmpeg LUT) so they match him.
- Code and UI written mostly with Claude Code and Antigravity (Gemini), with a little help from OpenAI Codex. Gemini also reviewed the finished site.

The project code is available under the [MIT License](LICENSE).
