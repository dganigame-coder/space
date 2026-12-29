# NaviSoftSpace v2

Interactive Three.js space scene. PR 1 establishes one working entry point,
one Three.js version, a central renderer, adaptive quality, and basic QA
metrics. It does not yet unify the duplicated object modules in `planets/`
and `horizonObjects/`.

## Run locally

Serve the repository root with any static file server, then open
`/navisoftspace-v2/`. For example, from the repository root:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000/navisoftspace-v2/`.

Opening `index.html` directly with `file://` is not supported because ES
modules and local textures require HTTP(S).

## Existing free GitHub Pages site

No domain purchase is needed, and this PR does not add another Pages workflow.
The existing `.github/workflows/static.yml` workflow publishes the whole
repository from `main`, so this app keeps its existing path:

https://dganigame-coder.github.io/space/navisoftspace-v2/

After this PR is merged, that existing workflow should redeploy the fixed
entry point at the same address.

## Check

- The scene opens on Earth with the Sun, Moon, and starfield visible.
- Navigation buttons remain visible after hiding the information panel.
- Earth, Sun, and Moon focus buttons move the camera smoothly.
- Drag rotates; wheel or pinch zooms.
- The QA button shows FPS, pixel ratio, draw calls, triangles, and texture count.
- Quality presets change the pixel-ratio ceiling; adaptive scaling lowers it
  when FPS stays below the preset target.

## Notes for the next PR

- Add licensed local Earth day/night/normal/roughness/cloud textures.
- Unify duplicated object modules behind one create/update/dispose API.
- Add selective bloom only after measuring its cost on mobile.
- Add automated smoke and screenshot tests.
