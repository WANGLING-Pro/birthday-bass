# Birthday Surprise 💖

An interactive birthday website made with plain HTML, CSS and JavaScript (no frameworks, nothing to install).

**Flow:** Touch the blossom → flower garden → HEY!! (YES / NO) → growing tree → message → photo gallery → cake → wish card → final screen.
NO opens "HOW DARE YOU"; "Go back" returns to HEY!!. YES opens the scrolling birthday website and starts the music.

---

## 1. Extract the ZIP

- **Windows:** right-click `birthday-surprise.zip` → **Extract All…** → Extract.
- **Mac:** double-click the ZIP.
- **Android phone:** open it in the Files app and tap Extract.

You get a folder called `birthday-surprise`.

## 2. Open it in VS Code

1. Install [VS Code](https://code.visualstudio.com/) (free).
2. VS Code → **File → Open Folder…** → choose `birthday-surprise`.
3. The only file you need to edit is **`src/config/config.js`**.

## 3. Preview it

**Quickest (no setup):** double-click **`preview.html`**. It is the whole website in one file and works on phone and desktop. It needs internet only for the pretty fonts and for your music/photo links.

**Full project preview (recommended after editing):**

- In VS Code install the extension **Live Server**, then right-click `index.html` → **Open with Live Server**.
- Or, if you have Node.js: open a terminal in the folder and run `npm run dev`, then open http://localhost:5173.

> Double-clicking `index.html` does **not** work, because browsers block JavaScript modules on `file://`. Use `preview.html`, Live Server, or `npm run dev` instead.

## 4. Where to paste your music and photo links

Open **`src/config/config.js`**. These are the only lines you need to change:

| What | Line to edit (near the top of the file) |
| --- | --- |
| Her name | `name: "Beautiful",` |
| **Music link** | `musicUrl: "PASTE_YOUR_MP3_URL_HERE",` |
| Music name shown on the player | `musicTitle: "Birthday Song",` |
| **Photo links** | `photos: ["PHOTO_URL_1", "PHOTO_URL_2", "PHOTO_URL_3", "PHOTO_URL_4"],` |
| Caption under each photo | `photoCaptions: [ ... ],` |
| Birthday message | `message: { title, paragraphs, signature }` |
| Everything else (HEY!! text, cake, wish card, final message) | further down the same file |

**Music:** replace `PASTE_YOUR_MP3_URL_HERE` with your link, keeping the quotes:

```js
musicUrl: "https://example.com/my-song.mp3",
```

- It must be a **direct link** to the audio file (it should open or play the audio itself, usually ending in `.mp3`). A normal "share" page link will not work.
- It starts automatically when she taps **YES**, keeps playing while she scrolls, and has Play/Pause and Mute buttons.
- If the link is empty, still says `PASTE_…`, or is broken, the website still works silently and the player shows "Add music link" or "Music unavailable".
- Only use music you own or are licensed to use.

**Photos:** replace each placeholder with a direct image link, keeping the quotes and commas:

```js
photos: ["https://example.com/a.jpg", "https://example.com/b.jpg", "https://example.com/c.jpg", "https://example.com/d.jpg"],
```

- Add more links (and more captions) to show more photos, or remove some to show fewer.
- A missing or broken link shows a pink placeholder instead of a broken image.

**Using `preview.html` instead?** Open it in a text editor, press Ctrl+F, search for `const config = {`, and edit the same lines there. After you edit `config.js` in the project, you can refresh `preview.html` with `npm run preview:build` (needs Node.js).

## What's new in this version

- **Music** starts the moment she taps **YES** (never on the blossom, flower garden or HEY!! screens). If a browser blocks it, the player pulses and shows "Tap ▶ for music"; the next tap anywhere also starts it.
- **No scroll hint** – she discovers the page by scrolling.
- **One particle theme:** pink/purple hearts float up from behind the heart on the tall flower in the bottom garden. The old stars/dots/falling tree hearts are gone from the main site; cake and wish confetti are hearts too.
- **Touch/mouse hearts:** a small heart appears at each touch (phones) or follows the mouse (desktop). They never block scrolling or buttons and are switched off for "reduce motion".
- **3D lily bouquet** (between the message and the photos) built into `src/components/bouquet.js`. Drag to turn, tap to call the butterflies, use the + / − buttons (or Ctrl/Cmd + wheel) to zoom. It only builds and renders while near the screen, frees its memory afterwards, and shows an illustrated bouquet if WebGL is unavailable.
- Edit its title/subtitle/hint in `src/config/config.js` (`bouquet` block).

## 5. Upload to GitHub

**Easiest (no commands):**

1. Create a free account at github.com, then click **New repository**. Name it (for example `birthday-surprise`) and create it.
2. On the new repository page click **uploading an existing file**.
3. Open the extracted `birthday-surprise` folder, select **everything inside it** (including the `src`, `assets` and `scripts` folders), and drag it into the page. Do **not** upload the ZIP itself or the folder as a single item: `index.html` must be at the top level of the repository.
4. Click **Commit changes**.

**With git:**

```bash
cd birthday-surprise
git init
git add .
git commit -m "Birthday surprise"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/birthday-surprise.git
git push -u origin main
```

## 6. Deploy on Cloudflare Pages

1. Go to dash.cloudflare.com → **Workers & Pages → Create → Pages → Connect to Git**.
2. Pick your GitHub repository.
3. Use exactly these settings:

| Setting | Value |
| --- | --- |
| Framework preset | **None** |
| Build command | **`npm run build`** |
| Build output directory | **`dist`** |
| Root directory | leave empty |

4. Click **Save and Deploy**. You get a `https://your-project.pages.dev` link to share.
5. To change anything later, edit `src/config/config.js` on GitHub (pencil icon → Commit). Cloudflare redeploys automatically in about a minute.

`npm run build` regenerates `preview.html` and copies the site into `dist/`. It needs no installs and no Wrangler or Worker setup.

---

## Project structure

```
index.html                 the page
preview.html               standalone one-file copy of the whole site (generated)
package.json               build commands
_headers                   caching rules for Cloudflare Pages
src/
  config/config.js         ← ALL your personal content (name, text, music URL, photo URLs)
  main.js                  screen flow (blossom → flowers → HEY/NO → main site)
  components/              flowerGarden, tree, experience, music, hearts, bouquet (3D lilies), cats, dom helpers
  styles/main.css          all styling
assets/favicon.svg
scripts/
  build.mjs                copies the site into dist/
  make-preview.mjs         builds preview.html
```

## Troubleshooting

- **No sound:** check `musicUrl` is a direct audio link (paste it into a new browser tab; the audio should play). Make sure the phone is not on silent. Browsers only allow sound after a tap, which is why it starts on YES.
- **A photo shows the pink placeholder:** the link is not a direct image link or the host blocks hot-linking. Try another host.
- **Blank page when double-clicking `index.html`:** use `preview.html`, Live Server or `npm run dev`.
- **Fonts look plain:** the Google Fonts could not load (offline). Everything else still works.
