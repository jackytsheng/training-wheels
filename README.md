# Training Wheel

Minimal single-page spinning wheels for piano improvisation practice and other drill categories.

## Files

- `index.html` - app shell
- `styles.css` - layout, visual design, motion
- `app.js` - state, wheel rendering, editing, spin logic, import/export, persistence
- `instruction.md` - original project brief

## Run

1. In this folder, run `python3 -m http.server`.
2. Open `http://localhost:8000`.

You can also open `index.html` directly in a browser, but a local server is the smoothest option.

## Notes

- Data saves automatically in `localStorage`.
- `Download JSON` exports the full app state.
- `Import JSON` validates first and only replaces the current state when the file is valid.
- Drag items to reorder them, or use `Alt` + `Arrow Up` / `Arrow Down` while focused in an item input.
