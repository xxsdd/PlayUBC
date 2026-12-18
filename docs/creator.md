# Create a PlayUBC contribution

**Building a walkable room, restaurant or lobby?** Follow the [scene guide](scenes.md) for models, textures, collision and campus entrances. The instructions below cover small community items.

[Start here](https://playubc.com/create/) · [Source](../work/pack-schema.mjs) · [Published packs](https://github.com/xxsdd/PlayUBC/blob/community/catalog.json)

Use Node 24 and Git. From the repository root run `npm run setup`. Edit `outputs/creator/pack.json`. Save a copy outside the checkout before deleting it. Re-running setup refreshes the catalog and preserves this draft. It does not publish anything.

```json
{"id":"life-mint-cafe","author":"local","site":"UBC Life Building","kind":"cafe","color":"sage","offset":[1,1],"parts":[["ball",[0,2.96,0],[0.45,0.45,0.45],"gold"]]}
```

- Pick a unique ID of 3–40 lowercase letters, digits or hyphens starting with a letter. This is public. Offset is east and south in campus metres from a listed arrival, within 12 metres on each axis. Check nearby clearances in the preview.
- Pick a cat that reacts to visitors, a student, a cedar, a cafe, a pavilion or a custom sculpture. These are decorative, walk-through fixtures. Add up to 16 parts as [shape, centre XYZ, dimensions XYZ, palette name] inside the four-metre cube above the origin. Use box, column or ball. See the schema for all names. No scripts, files or external URLs.
- Run `npm run check` and `npm run preview`. Keep the query in the printed file link. Open in a WebGL 2 browser, press Enter to play, walk with WASD. Repeat until satisfied. The local preview includes accepted community items and your draft.
- With explicit approval and your own GitHub CLI login, use `npm run contribute -- --confirm`. The command credits your GitHub login, creates a public fork when needed and submits only the catalog change. Verify the PR at the upstream repo. No Studio invite or deployment key is needed. See the [publication guide](https://playubc.com/create/) for final checks.
- For another creation, back up the existing draft, then refresh setup and change the ID and location. If a concurrent change conflicts, refresh setup and retry with a fresh preview. Close the superseded PR. For code, custom meshes, images, text or updates to existing contributions, use the reviewed process in CONTRIBUTING.md.

## Maintainers

The data branch has no game build or preview upload. The trusted gate loads main, checks one canonical addition against the current parent, enforces the PR author's login, size, per-site limits, placement and shape budgets, and requests a SHA-bound squash merge. The app reads the public branch via the existing live endpoint with an edge cache. The profile uses the same catalog. There is no preview database for this path. Core code remains on protected main. Keep the repository public.

To remove a broken pack, revert its squash commit on community or restore the catalog from the last good revision while preserving later contributions. Keep catalog.json a compact JSON array with one trailing LF. For an emergency pause, disable the Community pack workflow in Actions. Profile and game data refresh after cache expiry. The tool does not manage billing or change branch review settings.
