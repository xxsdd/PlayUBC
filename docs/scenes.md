# Build one walkable room in PlayUBC

Pick a campus building and give this page to a coding assistant that can run commands on your computer. A screenshot of the entrance, one wide view and close-ups of the signs and materials are useful. Keep private photos on your device.

> Help me build a walkable room at Music Building in PlayUBC. Use my photos as reference. Start with the doorway, scale, light and furniture. Give me a local preview I can walk through, then show me how the entrance works on campus. Wait for my approval before posting any issue, creating a fork or opening a pull request.

## Instructions for the assistant

Use Git and Node 24. Work in a fresh checkout of [xxsdd/PlayUBC](https://github.com/xxsdd/PlayUBC) or preserve any local drafts. If this guide is on a feature branch and main has no scene command, clone that branch to try it locally. Wait until main supports scenes before submitting. Read [API.md](../API.md) and [CONTRIBUTING.md](../CONTRIBUTING.md).

```sh
git clone --depth 1 https://github.com/xxsdd/PlayUBC.git
cd PlayUBC
npm ci --prefix work --ignore-scripts
npm run scene -- list
npm run scene -- preview nest-pizza
```

Open the printed file link on the same computer. Use WASD to walk, drag to look around and press E to reset. This file includes its textures. It works offline. No PlayUBC account, cloud deployment or GitHub login is needed to experiment.

### Choose a location

- Check the local list and [open scene issues](https://github.com/xxsdd/PlayUBC/issues?q=is%3Aissue+is%3Aopen+%22%5BScene%5D%22). One room fits each supported building. Coordinate with an existing creator if a location is in progress. For an existing room, edit its folder and skip the new command.
- Optional public claim before starting, with the creator’s permission and their own GitHub CLI login, `npm run scene -- claim music-lobby "Music Building" --confirm`. This opens a coordination issue or returns the existing issue link. A claim does not reserve exclusive rights.
- Create a local blockout with `npm run scene -- new music-lobby "Music Building"`. Keep the same id throughout. This writes only to a new folder under `scenes/`.

### Model, walk, revise

1. Replace `scenes/music-lobby/room.glb` with original geometry and embedded materials. Import the starter in Blender or use a local generator. Measure features against known door and table heights. Check scale with the first-person camera at 1.63 m. Use reference photos for proportions and lighting. Mark approximate dimensions in credits.
2. Export one static glTF 2.0 binary in metres with Y up, floor at Y=0, baked shading, embedded PNG or JPEG textures. Disable external links, compression, animation and lights. The game supplies reflections and directional lighting. Keep the source Blender project, photos and build scripts outside this folder.
3. Edit `scene.json`. Set a short English title, your GitHub login as author and accurate model and texture credits. Preserve prior credits for updates. Set bounds and solids as `[minX,minZ,maxX,maxZ]` including body clearance. Spawn is `[x,z,yaw,pitch]` in radians, yaw 0 faces +Z. Exit is `[x,z,radius]`. Leave a continuous path to the exit. See the [Nest example](../scenes/nest-pizza/scene.json).
4. Run the commands below. Walk around the counter, check for clipping, walk back to the exit, then verify entry from campus. Send the creator the printed links and screenshots. Iterate until approved.

```sh
npm run scene -- check music-lobby
npm run scene -- preview music-lobby
npm run scene -- campus music-lobby
```

The campus link starts at the building approach. Keep the query when opening it. Press Enter to play, walk forward or press E near the door, and use E or the indoor exit to leave. Nest has a dedicated south entrance. Other buildings use their existing arrival positions. Tell the reviewer if the approach needs alignment with the real door. Indoor movement is local. Other players still see you at the entrance.

Budget per room is 12 MiB of GLB, 48,000 bytes of JSON, up to 500 collision boxes, 550,000 triangles, 8,000 instances and 600 draws. Textures are limited to 2048 pixels per side and 24 megapixels combined. [Validation details](../work/scene-format.mjs). Use only assets you can redistribute under the project terms.

### Submit after approval

Confirm the final preview and permission to publish the two files publicly. With the contributor's own GitHub CLI login, run `npm run scene -- submit music-lobby --confirm`. It checks the preview fingerprint and prepares a fresh branch. For [invited writers](friends.md) this requests automated approval, merges after checks and waits for publication. Use `--review` as an additional flag for a human-reviewed PR only. Contributors without write access get a fork and a reviewed PR. Return the PR link. If upstream changed this room, reconcile it in a fresh checkout and preview again. Never copy credentials or ask for deployment access.

### Review and release

Check model provenance, attribution, entry alignment, performance, lighting and collision in the actual game. For room changes GitHub Check builds a one-day `rooms-preview` artifact. The sandboxed browser trial blocks downloads from GitHub. Inspect submitted code before opening generated HTML, or use the trusted main checkout with just the submitted model and manifest. Once reviewed and merged, the production workflow publishes a new catalog. Verify the publish job and visit `https://playubc.com/?door=music-lobby` before announcing the release.

Published rooms fetch their model from the public repository on entry and check its SHA-256. Local drafts consume the contributor’s disk space. Merged assets remain in Git history and release checks use GitHub Actions. For other kinds of changes, see [small community additions](creator.md) and [reviewed code changes](../CONTRIBUTING.md).
