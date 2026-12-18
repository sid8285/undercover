# Undercover

A same-room team word-spy party game. One shared screen (a laptop or a TV) shows the board. The two spymasters see the secret key on their phones and are the only ones who tap the board.

## Play on your Wi-Fi

```bash
./start.sh
```

This opens the game in your browser at your Mac's Wi-Fi address, for example `http://192.168.1.20:8000/`. Press **Start game**, then have each spymaster scan the QR code. Their phones need to be on the same Wi-Fi.

If you open the game at `localhost`, phones can't reach it, and the spymaster panel warns you about this.

## Play from anywhere

The game is plain static files with no server-side code. Upload this folder to any free static host, such as GitHub Pages, Netlify Drop or Cloudflare Pages. The spymaster link then works on any phone.

**Vercel:**
1. Import the repository.
2. Choose the **Other** framework preset.
3. Leave the build command and output directory empty.

`.vercelignore` keeps the docs, tests and dev files off the site.

## How it works

- Every game has a 6-character code. The board and the spymaster key are both generated from that code, so they always match without talking to each other.
- The shared screen saves the game in the browser, so a reload doesn't lose it.
- **Sound:** the sound effects are made in the browser. Mute them with the 🔊 button.
- **Reduced motion:** if your device is set to reduce motion, short banners replace the full-screen scenes.

## Development

```bash
npm test
```

This runs the game-logic tests with Node's built-in test runner. There's nothing to install.

The QR code library is `js/vendor/qrcode.js`, from qrcode-generator 1.5.2 by Kazuhiko Arase, under the MIT licence.
