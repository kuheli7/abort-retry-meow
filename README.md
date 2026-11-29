# Disk 404

Glitch fell asleep on a floppy disk. Open a missing address to wake the cat and recover its pieces. Made for the Old Computer world of the haX.baby 404 Hackathon.

[Open the disk](https://kuheli7.github.io/) · [Try a missing page](https://kuheli7.github.io/ghost)

## Run locally

Use Node.js 20 or newer. From the repository root, run:

```sh
node scripts/serve.mjs 8404
```

Open [the local disk](http://127.0.0.1:8404/). The site uses HTML, CSS, ES modules, self-hosted WOFF fonts and WebP sprite strips. It has no build step or runtime dependencies.

## How a miss works

GitHub Pages serves the root `404.html` with HTTP status 404 when a requested file is missing, including at nested paths. The browser keeps the requested URL. All asset URLs start at the site root. The local server mirrors this behavior.

Abort opens Home. Retry matches address fragments to known destinations, including old directory names and typos such as `/manaul`. Fail opens the disk map. With scripts off, the static error message refers to the address in the browser bar, and the links open Home, About and the recovery guide.

Each address seeds an 80-cluster disk. Pet Glitch, recover three pieces and run MOUSE.COM to fill five hearts. The mouse driver follows a pointer, tap or keyboard focus and respects reduced motion. Lost addresses and the visit count stay in browser storage. The lost-and-found drawer can clear both.

## Check a build

```sh
node --test
curl -I http://127.0.0.1:8404/
curl -I http://127.0.0.1:8404/ghost
curl -I http://127.0.0.1:8404/deep/lost/page
```

Expect 200, 404 and 404 respectively. A browser console entry for the missing document's 404 is expected. Scripts, styles, fonts and images should each return 200.

## Credits

- Glitch's pictures: generated with ChatGPT (OpenAI image generation) from my own character design.
- Code and UI written with help from Claude Code, OpenAI Codex (GPT-6), and Antigravity (Gemini).
- Fonts: IBM VGA 9x16 and IBM BIOS from VileR's Ultimate Oldschool PC Font Pack, used under CC BY-SA 4.0. [Font pack](https://int10h.org/oldschool-pc-fonts/) · [Font license](assets/fonts/LICENSE-oldschool-pc-fonts.txt)
- Colours: the CGA palette 1 idea (magenta and cyan on black), pushed toward Glitch's pinks.

The project code is available under the [MIT License](LICENSE).
