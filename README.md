# అమ్మ దిష్టి · Amma Dishti (customisable)

A phone-friendly web app that guides you through a *dishti* (evil-eye removal), with the face and voice of someone you love.
Telugu and English. No backend: the photo and recordings stay on your phone.

**Based on [manideeppeyyala/amma-dishti](https://github.com/manideeppeyyala/amma-dishti)** ([original site](https://amma-dishti.vercel.app)).
The idea, illustrated Amma, wording and ritual engine are the original author's work.
The original has no licence file and its README reserves all rights, so ask its author before reusing this code.

## What you can customise

Tap **Customise** on the home screen:

- **Who**: Amma, Nanna, Ammamma, Nanamma, Thathayya, Akka, or any name
- **Look**: saree or kurta, five app themes, outfit, blouse, skin and hair colours
- **Rounds**: 3, 5, 7 or 9 per movement
- **Methods**: show, hide, reorder and edit them, or add your family's own
- **Words**: every spoken line and the final blessing
- **Background sound**: your own song or voice, up to 5 minutes
- **Share**: a link that carries your setup, never the photo or recordings

To change what every visitor starts with, edit [`js/config.js`](js/config.js).

## Run it

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. There is no build step. On GitHub Pages, serve the branch root.
After changing files, bump `VERSION` in `sw.js` so installed phones refresh.

## Other changes from the original

- Removed the original author's family voice recording, analytics and ad slot
- "Erase everything" now also clears the saved name
- The service worker no longer deletes other sites' caches on the same `github.io` address
- Offline, a missing file no longer returns the home page in its place

## Credits

Fonts: Anek Telugu and Ramabhadra (SIL Open Font License), loaded from Google Fonts.
