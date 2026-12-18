<div align="center">

# PlayUBC

[Invited to build with friends? Start here · 受邀朋友从这里开始](docs/friends.md)

**A browser game set on UBC’s Vancouver campus**

[Play the game](https://playubc.com/) · [Edit the campus guide](https://playubc.com/places/) · [Watch the tour](https://youtu.be/u6snCr35J4o) · [Start with an AI assistant](AI_HANDOFF.md)

[![Main Mall in afternoon light, captured in PlayUBC](work/cloudflare/guide/mall.jpg)](https://playubc.com/)

</div>

Start at UBC Exchange, grab a bike and head up Main Mall. Find the clock tower, meet a friend outside the Nest or follow the lights back after dark. Play as a guest in a shared browser session, or build a single HTML file and explore offline.

| Rose Garden | Museum of Anthropology | Main Mall after dark |
| :---: | :---: | :---: |
| ![Rose Garden](docs/garden.jpg) | ![Museum of Anthropology](docs/museum.jpg) | ![Main Mall at night](docs/night.jpg) |

## Build a room

[Walk through the Nest pizza counter or start your own scene](docs/scenes.md). Work locally, try the entrance on campus and share a reviewed model through GitHub.

## Take a ride

| Move | Change vehicles | Look around | Meet up |
| --- | --- | --- | --- |
| WASD · Shift to boost | B bike · G car · V motorcycle · E exit | Mouse · C camera · M map | Enter chat · R fireworks · Esc settings |

## Make a change

**Have an idea?** Send [playubc.com/create/](https://playubc.com/create/) and a landmark to your coding assistant. Try it locally first. After you approve, your assistant can submit a [community pack](docs/creator.md) under your own GitHub name.

**Have a private Studio invitation?** [Open the contributor guide](docs/studio.md) to edit browser code, share a playable trial and publish directly without waiting for review.

**Know the campus?** [Choose a landmark](https://playubc.com/places/#exchange) and add a short English note, category, facilities or accessibility details. No account needed. Published changes appear in the guide immediately. Open a revision to restore it, including the original. All versions are public, so leave out personal information. Verify access details with the venue before visiting.

On desktop, press **M**, search for a supported landmark and hover over the result for details. **Shift + click** opens its guide. A regular click still takes you there.

**Building something?** Fork the project and open a [pull request](../../pulls). Code changes go through review. The community editor has no access to Git or game code. [Contribution guide](CONTRIBUTING.md) · [API](API.md) · [AI handoff](AI_HANDOFF.md)

## Run it locally

Use Node.js 24 and npm. The first install needs internet access. No account, API key or database is needed for solo play.

```sh
git clone https://github.com/xxsdd/PlayUBC.git
cd PlayUBC/work
npm ci
node build.cjs
```

Open **`outputs/UBC Simulator/index.html`** from the repository root in a WebGL 2 browser. This single file includes the campus and textures. Allow a little time for the first load.

For a local room, run `python room.py --open` from the generated `outputs/UBC Simulator` directory with Python 3. Add `--lan` only on a trusted network.

### Verify a change

From `work/`, run the following commands. The last one requires FFmpeg on your PATH and builds the web assets locally.

```sh
node --test *.test.mjs cloudflare/*.test.mjs cloudflare/*/*.test.mjs
node build.cjs
node cloudflare/build.cjs
```

For an optional offline browser test, run `npx playwright install chromium` and then `node smoke.cjs`. See [the handoff](AI_HANDOFF.md#test-the-editor-locally) for an isolated editing test.

## Inside the campus

| Area | Starting point |
| --- | --- |
| Scene, movement and map | [Game](work/game.js) · [Simulation](work/simulation.js) · [Search](work/campus-navigation.js) |
| Geometry and materials | [Campus data](work/world.json) · [Texture index](work/materials/index.json) · [Lighting](work/lighting-budget.js) |
| Multiplayer | [Browser client](work/campus-room.js) · [Room Worker](work/cloudflare/worker.mjs) · [Local server](work/room.py) |
| Community edits | [Guide](work/cloudflare/guide/) · [Versioned storage](work/cloudflare/places/) · [Map integration](work/guide-data.js) |

This repository contains the playable runtime, build scripts and prepared game data. The historical photo archive, private deployment settings and raw production records are excluded. The world is a simulation. Routes, access and opening conditions may differ on campus.

## Credits

Independent fan project, unaffiliated with UBC. Original code and documentation are [MIT licensed](LICENSE). See [credits and reuse](NOTICE.md) for map data, models, textures and dependencies, including © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

[PlayUBC](https://playubc.com/) · [Support development](https://buymeacoffee.com/playubc)
