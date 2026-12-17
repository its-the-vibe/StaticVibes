# The Memory Tree

A static, photo-filled Christmas tree. No account, server-side code, build step, or database is needed.

## Get started

Edit `config.json` to make the tree your own. Replace the sample `imageUrl` values with your own image URLs or relative paths (for example, `photos/winter.jpg`), and update each memory's title, caption, date, and unique `id`. Images must be accessible to visitors of your site. If an image cannot be loaded, a built-in illustration is shown instead.

Serve this folder over HTTP when previewing locally, since browsers generally block `fetch` for files opened directly with `file://`:

```sh
cd Xmas2026
python3 -m http.server 8000
```

Visit `http://localhost:8000/`. Upload the contents of this folder to any static host to publish it.

## Configuration

- `treeTitle` and `subtitle` set the introduction. `theme` is reserved for the included `warm-classic` theme.
- `snowfall` sets the initial snow state. Visitors can toggle snow and fairy lights using the controls.
- Set `unlockByDate` to `true` to hide future photos until their date in the visitor's local time zone. This is a visual surprise, **not access control**: the JSON and image URLs remain public.
- Each ornament needs a unique `id` and a valid `date` in `YYYY-MM-DD` format. Invalid or duplicate entries are skipped. The `id` is also used in shareable links such as `#winter-walk`.
- Choose `gold-globe`, `silver-globe`, `frosted-globe`, or `top-star` for `style`. The star is placed at the crown by default.
- Omit `position` to arrange globes automatically in chronological order, oldest at the bottom. To position one yourself, add `"position": { "x": 42, "y": 78 }` using percentages of the tree illustration, measured from the top left.

The tour and previous/next controls visit unlocked memories in chronological order. Use the arrow keys to navigate and Escape to close the viewer.
