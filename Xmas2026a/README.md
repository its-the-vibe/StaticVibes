# Xmas 2026

A little generative Christmas tree studio, made with Canvas 2D and vanilla JavaScript. Grow a luminous **Particle Spiral** tree. Move your pointer to stir the particles, and click or tap to make the lights sparkle.

Choose a palette, adjust the sliders, and toggle snowfall or tree ornaments in the studio. The ornaments are placed and colored deterministically from the tree seed. **Grow a new tree** (or press Space) creates a new seed; press **H** to show or hide the studio. Save a high-resolution PNG postcard with an optional greeting and seed watermark.

## Share a tree

The URL hash contains the tree's state, so copy the address to share it. For example:

```
#seed=2026&mode=spiral&palette=classic&density=3&wind=2&glow=3&snow=1&ornaments=1
```

`seed` accepts numbers or text. `mode` is always `spiral`; legacy links with `fractal` or `origami` modes also open as spiral trees, preserving their other settings. `palette` is `classic`, `frozen`, `cyberpunk`, or `mono`. `density` ranges from 1–5, `wind` and `glow` from 0–5, and `snow` and `ornaments` are `1` or `0`. An optional `greeting` is included in the hash when entered. The generated geometry is deterministic; animation and pointer interaction vary with time and input.

## Run and deploy

Serve this folder with any static HTTP server, for example:

```sh
cd Xmas2026a
python3 -m http.server 8000
```

Open `http://localhost:8000/`. Upload the folder as-is to any static host. ES modules require HTTP(S), rather than opening the HTML directly as a `file://` URL. No installation, build step, external library, or backend is required.
