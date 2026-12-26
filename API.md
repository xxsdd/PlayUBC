# UBC Simulator

## Thunderbird Stadium free-for-all v1

The campus stays in one world. The arena is a 28 metre radius disk at (172,1444). Approaching from outside or selecting the arena on the map never grants combat rights. Players explicitly join at the perimeter and leave by confirmation at the boundary or with Escape. Spawn as a walker in third person, C toggles first person. Aim is manual. Primary fires a bolt, secondary holds a directional shield, Shift dodges, Space jumps once, Q casts flame, F creates decoys and R uses a burst. No lock-on or vehicle controls in combat. Only active contenders can deal or receive damage. Screen and overhead health indicators are fed by authoritative room state.

The existing /room/live pose can include an optional arena object. It has shield (boolean), and for one action, seq (increasing positive safe integer per connection), action (join, leave, bolt, dodge, flame, clone, burst), and optionally aim (normalised [dx,dy,dz]) or move (normalised [dx,dz] for dodge). Poses never specify damage, targets, score or resources. A joining client sends the outside pose, then follows the server placement. No additional HTTP routes. Older clients remain spectators. Time values below are in room seconds.

The reply for nearby players may include arena: {id, fighters, events}. id identifies this client. fighters maps active connection IDs to {x,y,z,yaw,hp,mp,st,shield,kills,deaths,streak,respawn,protect,warp}. Positions are foot positions. warp is an increasing placement counter on spawn, server correction and dodge. respawn and protect are absolute deadlines or zero. Events are short-lived {id,owner,seq,kind,time,from,to,target?,damage?} with unique event id, owner connection id, action sequence, kind (bolt, flame, clone, burst, dodge, block or hit), and world-space [x,y,z] endpoints. Only the room computes cover, hits, energy, health and cooldowns. All life, score, clone and ability state is ephemeral and removed on leaving or disconnect. Older or offline rooms never simulate a successful multiplayer join.

F summons two echoes for 5 seconds at a cost of 25 MP. Fighters include cloneUntil (room seconds, zero if absent). A live echo pair mirrors a manually aimed bolt, flame or burst on the same server tick, with echo events tagged echo (-1 or 1), sharing the owner's seq. Base MP costs are 0, 25 and 60 respectively, plus 3, 7 or 10 for the pair. Low MP never cancels an affordable base attack. Echoes use their own origins and cover tests, deal reduced damage and cannot summon echoes. Death, exit, disconnect and expiry end the effect. No additional inputs or target selection are accepted from clients.

?arena=1 opens at the spectator edge. ubcCampus.snapshot().arena reports available, active, prompt, id, self, fighters. Arena-specific actions suspend when menu or chat is open. Existing noncombat controls, landing rules outside the ring, audio preferences and indoor rooms are unchanged.

## Invited publishing v1

- A friend signs in with their own GitHub account. After local preview and explicit publication consent, `npm run ship -- --confirm` submits a single commit from the staged browser module changes on top of current main. `npm run scene -- submit <id> --confirm` uses the same publishing path for an invited writer's previewed scene. A public fork continues to require human review.
- Only a successful Check run for the author's own `publish/<login>/<id>` branch in xxsdd/PlayUBC may receive an automated approval. Verify the live write permission, actor, exact head and current main parent, non-draft state and file scope against GitHub. No deployment token enters this review. One change set contains supported browser JS or the two files of one room. Infrastructure, generated entry points, account management and repository policy stay owner-reviewed.
- The contributor CLI merges the approved revision under their own account, then waits for the production job on that exact merge. A review, merge or preview alone does not confirm publication. There is no new public HTTP endpoint.

## Walkable interiors v1

- One folder per building at `scenes/<id>/`. The public contract is `scene.json` (id, title, author, site, bounds, spawn, exit, solids, credits) and one self-contained `room.glb`. Units are metres with Y up. Bounds and solid rectangles are [minX,minZ,maxX,maxZ], spawn is [x,z,yaw,pitch] in radians (zero faces +Z), exit is [x,z,radius]. Rectangles include player clearance. See docs/scenes.md for limits.
- The catalog in the reviewed build ties the GLB to a SHA-256 digest. Accepted models load on entry. No third-party URLs, scripts or external texture files are allowed in a pack. Local previews include their own copy. The walkable campus position stays at the doorway in multiplayer.
- `?scene=<id>` opens the interior, `?door=<id>` starts at its campus approach. Walk through the threshold or press E to enter. Use E or the indoor exit to leave. `window.ubcCampus.interiors()` returns the public catalog, loading and active IDs and local position. Map travel and returning home cancel a pending entry.
- Scene proposals use pull requests to main. They never use the automatic community branch. A public claim is a coordination issue. Only the manifest and model are submitted by the scene command.

## Community contributions (v1)

- GET /create/ serves the contributor instructions. GET /contributors/<github-login> returns the credited releases and direct game links. The Pages GET /build/live response adds an optional community array to the existing Studio response. A catalog failure must leave the game playable.
- The public community branch in xxsdd/PlayUBC owns catalog.json. Its records use {id, author, site, kind, color, offset, parts}. The public schema and bounds are in work/pack-schema.mjs. Only additive, bounded, non-executable records from the authenticated PR author qualify for automatic merging. Only one record per submission. Code and external assets use the main branch process above.
- The query ?creation=<id> starts near a pack. window.ubcCampus.creations() lists installed records with their walkable approach and world coordinates. Approach a creation for its reaction and credit. The offline build accepts the identical data via the local preview command. The blank default is an empty array.

## Studio releases

The Studio runs on a separate origin. The fragment carries a bearer invitation and is removed before any requests. Only the trusted editor uses Authorization headers. All writes require a matching Origin. Never expose invitation or owner URLs in issues, logs or previews.

- GET /api/state returns the live version, release history and caller role. GET /api/source/:id returns gzip-compressed source JSON. The original is available in the editor as /base.json.
- POST /api/preview stores a source snapshot and desktop and mobile browser bundles as three gzip parts (src, desktop, mobile). Each part must be 32–850,000 bytes. The entire multipart request, including version and boundaries, must fit in 1,900,000 bytes. Over-limit requests return 413 before any build is stored. It returns an opaque id. This can only change the preview site until publication.
- POST /api/publish accepts {id,version}. The link must own the preview and the version must match the base. HTTP 409 protects intervening changes. POST /api/restore accepts {version,revision} and appends a restoration. Revision 0 is the original.
- The owner can POST /api/invite and /api/revoke with a label or invitation ID respectively. Revoking an invitation prevents subsequent writes and leaves previous releases intact.
- The public GET /build/live endpoint returns the published pointer. GET /build/:id/:target returns compressed JavaScript bytes for desktop or mobile. No editor keys or source snapshots are embedded in public responses. Use a new page load to pick up changes.

## Community landmark guide

The hosted site serves an English guide at `/places/#<id>`. The map can read the same public data on demand. Offline play never requires a service. Community notes are unverified. They cannot change names, routes, coordinates, game logic, or deployment settings.

- GET `/api/places` returns the fixed catalog (`places` keyed by id) and `options` for category, facilities and accessibility.
- GET `/api/places?id=<id>` returns `{current,history,next,basic}`. History is newest first, 15 revisions per page. Pass `before=<next>` to fetch older revisions. The original revision is always available as `basic` (version 0).
- POST the same URL with same-origin JSON `{version,description,category,facilities,accessibility}`. Supply the current integer version. The description is plain English text up to 400 characters. Arrays consist of unique values from options. Anyone can publish. POST `{version,restore:n}` copies revision n into a new revision without erasing later changes. Success returns the same shape as GET. Each revision carries server time in ms (`at`) and a nullable `restoredFrom`.
- Responses are JSON, no-store. Errors include `error`. 400 invalid data, 403 origin or read-only, 404 unknown place or revision, 405 method, 409 concurrent change, 413 over 4096 bytes, 415 content type, 429 throttled, 503 unavailable. No contact or editor IDs are part of history.

## Round 23 surface diagnostics

The existing read-only `window.ubcCampus.graphics()` adds `surfaces` with
`available` (material count), `tier` (requested texture width), `pending`
(unfinished decodes or composites), `requested`, `decoded`, `failed`,
`uploaded` and `composited` (arrays of material IDs). An ID is uploaded
when a decoded texture is transferred to WebGL, including offscreen passes.
Composited means a source contributed to another texture. Neither count
indicates that every material is visible from the active camera.
No new URL parameters, external requests or save changes are required.


## Main Mall outdoor study 22

The existing optional view parameter adds piper-terrace, piper-terrace-sunset and piper-terrace-night. These three walking starts share one estimated south-rim viewpoint at Martha Piper Plaza. The bicycle start mall-amber follows the same start and camera as library-ride with late-day illumination. Normal play still uses live local time. Existing URLs, controls, diagnostics, quality values, maps, and messages are unchanged.

In the hybrid path, linear scene radiance and depth are encoded for transport. The WebGPU display stage restores that range and performs the final colour transform. The WebGL fallback applies its own display transform. Ultra also integrates near-field diffuse transfer and single scattering through the directional shadow map. The geometry pass and the shadow map remain in WebGL2.


## Outdoor rendering 15–18 and 20–21

The optional URL parameter `renderer=auto|webgpu|webgl` controls presentation. Auto (also the default for unknown values) and webgpu request a hardware WebGPU adapter in a secure context. They use Three.js WebGPURenderer for atmospheric lighting, final colour and presentation, with the existing WebGL2 scene and depth shaders supplying the input. A missing adapter, failed initialization or lost device selects the WebGL2 path. Explicit webgl skips WebGPU. The map bypasses the atmospheric pass. The existing quality, time, movement and network contracts are unchanged.

`window.ubcCampus.graphics()` returns a diagnostic snapshot with requested renderer, active backend (webgpu or webgl), scene backend, fallback reason if any, rendered frame count, WebGPU frame count and active outdoor detail and probe tile counts. No adapter identifiers or diagnostics are transmitted. No character changes are part of this release.

Optional URL parameter `quality=auto|eco|balanced|high|ultra` selects the initial rendering budget. With no valid override, phones default to eco and desktops use the last local choice or auto. Auto adapts to sustained frame pressure. Eco renders directly. Balanced uses the depth-based contact and glow pipeline. High adds screen-space reflections for marked water and damp surfaces. Ultra increases reflection and occlusion sampling. Devices lacking renderable floating point colour fall back to the direct path.

`window.ubcCampus.setQuality(value)` switches desktop rendering in place. It accepts `eco`, `balanced` and `high`, returns true on success and stores the choice locally when possible. Unsupported values or unsupported tiers return false. `graphics()` adds `quality` (selected mode), `activeQuality` (current tier), `qualityOptions` (supported desktop choices), and `pixelRatio`. A valid URL override takes precedence on each fresh load. The lightweight phone bundle uses eco only. Graphics settings never change the room or player state.

Escape or the settings action opens the action bar settings during play. Escape closes chat or the atlas first. Settings offer the supported graphics tiers, mute and return to play. The digit keys no longer change graphics. A graphics change shows the campus loading animation until a new frame has rendered. A successful switch sends `ubc:quality` on window with the new graphics snapshot as detail. The touch control publishes `ubc:stick` on window on press, movement and release. Its detail contains `active`, `x`, `y` (initial client coordinates), `radius` (CSS pixels), `dx`, `dy` (normalized displacement inside the unit disk, positive right and down) and `amount` (dead zone corrected, 0–1). These events are local only.

At active high or ultra quality the local moto and ferrari use detailed bodywork, wheels and reflective materials. A tier change preserves driving controls, pose and velocity. Remote vehicles keep the shared simplified models.

The in-game action bar binds `data-id="ferrari"` and `"moto"` to G and V and `"chat"` to Enter when connected. On narrow touch screens the bike swipe and full stick travel also support vehicle selection and acceleration. Holding `"boost"` requests W + Shift until release, cancellation, loss of focus or a mode change. Keyboard movement and pointer acceleration have separate input state. The `firework` action uses the same celebration and rate limit as R. The existing camera, map, bicycle, mounted exit and destination actions retain their identifiers.

Local Web Audio starts on user interaction. Settings or K toggles mute outside text input. The preference uses `ubc.muted.v1` when local storage is available. No audio is transmitted. Firework effects use the existing flare events and attenuate with distance.

The game passes the sky's night flag to the internal audio mixer after lighting updates. The two Sound instrumentals follow the Vancouver light clock (day from 06:00 inclusive to 18:00 exclusive) including fixed-time study views. Changing location, entering a vehicle or closing the map does not restart the track. The same master mute covers music and effects.

The build injects `globalThis.__playUBCAudio` with `marks` (sample boundaries) and `bank`, `day`, `night` MP3 URLs. Offline copies use embedded data URLs. Production and trial pages use immutable same-origin `/game/<hash>.bin` assets. Only the effects bank and current track load on audio unlock. Deploy both Pages packages before promoting a runtime that needs new assets. No new public methods, storage keys or multiplayer fields.

The internal `driveMotor` step returns the unsigned speed in m/s immediately before a blocked movement, or zero otherwise. The game passes the current signed throttle, this frame's impact speed and camera perspective to the local audio update. Simulated gears and RPM only affect sound.

The local walking sound input is the horizontal distance actually travelled this frame in metres, plus the simulation step duration in seconds. It excludes teleports and blocked moves. The audio layer infers walking or running from pace, and skips steps during jumps and rides.

Campus studies 3–8 use the existing optional `?view=` parameter. The inspection views in `work/rings-views.json` use the `rings-` prefix. `rings-3-day` through `rings-8-day` and their `-night` counterparts start short, independent outdoor bicycle rides. Each pair has the same path and camera cues, with different fixed Vancouver times. The rider uses the regular bike controls. Existing launchers, live clock, map and network contracts remain in place. The searchable catalogue adds Tower Beach and Reconciliation Pole and Chinese aliases for the garden, libraries, clock tower, Brock Hall and Music Building. Arrival coordinates are outdoor viewing points. Shoreline effects and distant peaks are scenery only.


Main Mall south uses the same optional `?view=` contract and camera definitions as the Commons study. The new inspection views are recorded in `work/south-views.json` with the `south-` prefix. `south-ride` and `south-ride-night` start on a bicycle by Sauder facing south along the east promenade. They use different Vancouver hours for comparison. The optional `south-tour` and `south-tour-night` versions add a guided camera yaw along the same route while the user pedals. The normal bicycle camera does not turn automatically. Default play still uses the live clock. Existing place identifiers are retained. Sauder, Beaty, AERL, Fred Kaiser, MacLeod and the Engineering Student Centre get exterior arrival coordinates and search aliases. Walking and bicycle collision uses ground-level footprints, with through passages distinct from projecting upper floors. A local approximation of the path at Applied Sciences Lane diverts around the enlarged Beaty footprint. No change to networking, saves or the map UI.

The outdoor Commons study reuses index.html?view= with commons-plaza, commons-north, commons-south, commons-nest, commons-knoll, commons-life, commons-field, commons-lee, commons-evening, commons-science, commons-ladha, commons-bookstore, commons-heritage, commons-time, commons-carving, commons-engineering, commons-law, commons-court, commons-asian, commons-forest, commons-gate, commons-chan, commons-concert, commons-rose, commons-museum, commons-ride and commons-ride-night. The last two start the same northbound bicycle route on the west side of The Knoll. The presets share the Exchange camera schema. The normal campus entry stays on its existing clock. The searchable catalogue adds University Commons, The Knoll, The Shadow, Great Trek Cairn, Monkey and the Bearded Man, Millennial Time Machine, Engineering Cairn, Sopron Gate and UBC Rose Garden. The three far ridgelines use a simplified terrain profile taken from the Rose Garden. The ocean and mountains are scenery, with no extension of the campus boundary. Campus ground queries include the playable rise on lawn 2729. The Museum of Anthropology’s west pond blocks travel. Selected buildings use surveyed exterior arrival points. At the AMS Student Nest only the ground floor and load-bearing columns block travel beneath the cantilever.

The second Exchange study adds fixed camera links using the existing `?view=` parameter. The presets are `station-hub`, `station-tower`, `station-pool`, `station-arrival`, `station-bay`, `station-gym`, `station-stairs`, `station-entry`, `station-field`, `station-gate`, `station-west` and `station-plaza`. They use the existing study clock and a vertical lens shift stored as a fraction of image height. The hub, arrival and plaza study views also start at second 549 of the existing transit simulation to show the inbound 68. Normal play keeps its live camera and start time. The Exchange dormitory service passage and the turf above University Boulevard Lot use ground-level collision rings. Indoor and elevated spaces are excluded.

The fixed `lighting-ride` and `lighting-ride-night` views start on a bicycle on the same Main Mall path near Biological Sciences. They share the same start, bearing and lens, and differ only in the Vancouver clock (09:30 and 22:55 on June 14, 2025). The live game still uses its ordinary clock and day/night lighting.

The place catalogue includes `Buchanan Courtyard West` with the search alias `布坎南西庭院`. Its map destination is on the paved approach and faces the pavilion.

The next cycling segment starts at the west courtyard endpoint. Use `?view=east-ride` or `east-ride-night` to start on a bicycle. The photo positions are `east-garden`, `east-seats` and `east-curve`, each with an optional `-night` suffix. Search `Buchanan Courtyard East` or `布坎南东庭院` for a landing on the path beside the rain garden. The lawn knoll shares its triangulated ground heights with walking and cycling. The seat wall, fixed seats and stone drainage bed block movement.

The Buchanan extension starts at the end of the library ride. Open `?view=arts-ride` or `?view=arts-ride-night` for the bicycle route to the west courtyard. The matched ground views are `arts-court`, `arts-fold` and `arts-portal`, each also accepting `-night`. The courtyard uses the existing campus coordinate system. The covered passage in Block B is traversable at ground level. The dry pavilion basin, fixed benches and structural supports block movement and map landings.

On foot and on the bicycle, W moves forward and holding either Shift key with W increases speed. E dismounts the active vehicle. C toggles the camera. Walking starts in first person and cycling starts in third person. The snapshot reports `cameraMode` (`first` or `third`).

The local Exchange surface supplement stores projected bus centrelines and kerb polylines in campus metres. Kerb profiles and busway widths are illustrative. Building bases and continuous foundation skirts are derived from the terrain triangles along each footprint, including courtyard edges.

The campus-wide photo study adds the optional main-entry view names `mall`, `marine`, `exchange`, `village`, `sports`, `garden`, `farm` and `residence` to the existing `?view=` selector. These start on foot at a fixed local position, optical heading, lens and estimated daylight for comparison. The default entry still uses local time. No online service or new browser API is needed.

The offline entry point is index.html. The game starts without an account or external requests. All map coordinates in the simulation are metres, with east as +X and south as +Z. The projection is WGS 84 / UTM zone 10N, translated to the UBC Exchange reference point. GeoJSON exports remain in EPSG:4326.

## Campus data

The library corridor uses the existing Main Mall local frame and UBC building IDs. The main entry accepts `?view=library-ride` and `?view=library-ride-night` for mounted starts at Martha Piper Plaza. Named study views `sauder-east`, `koerner-plaza`, `library-garden`, and `barber-west` use matched exterior cameras. The optional optical height on the Barber overlook applies to the stationary photo position and releases on movement. The site pack includes a ride centreline, a surveyed Frank E. Buck basin and an estimated garden pool. Both pools reject water landings.

Main Mall photographic starts are `?view=bio-front`, `?view=scarfe-front`, and `?view=piper-front`. Append `-night` to a view name for the fixed summer night. The repeatable cycling approaches start mounted on a bicycle at `?view=piper-ride` and `?view=piper-ride-night`. The additional bio-dusk and piper-dusk views align to published evening photographs. These names select outdoor camera and light presets in the playable entry. The basin rejects water landings and the Biological Sciences elevated lounge has a walkable opening below it. The processed site geometry records OSM way IDs, local survey coordinates, and estimated exterior elevations.

The Thunderbird Boulevard study uses the existing UBC IDs for the parkade, TRIUMF House, Fraser Hall, Vista Point, Chan Gunn Pavilion and the adjacent arena. Their photographed exterior features replace the generic meshes for those IDs. Collision footprints and regular navigation still come from the world pack.

The main entry accepts a named photographic viewpoint via `?view=parkade`, `?view=fraser`, `?view=wesbrook` or `?view=triumf`. Each starts on foot at a fixed street camera, with an estimated field of view and historical daylight for comparing dated photographs. Walking and navigation remain available. The two night entries retain their normal starts. Ground materials and street furniture specific to the intersection are local to the study area.

The derived building profile table uses the existing building source IDs as keys. It contains published floor counts, structural systems, building form, and mapped OSM roof shapes when present. The rendered building may contain multiple footprint parts for one source ID. Unspecified facade and roof details are illustrative. Survey height and the fixed playable boundary remain in the world pack.

The aligned campus tree profile table records leaf habit and crown spread where the UBC tree inventory provides them. Unmeasured crowns and unclassified trees use deterministic visual estimates. Near and far tree meshes share each record's coordinates and size.

The version 1 world pack contains a projected campus boundary, a playable boundary, individual building footprints with inner rings, height and source, landscape polygons, road and path centrelines, trees, a sampled elevation grid, and two directed GTFS transit patterns with ordered stops and cumulative distances. Elevation samples and building heights are metres. Route distances are metres along the corresponding shape. The build emits the data inline for file-URL support.

## Simulation

All entries provide a shared campus navigation and lighting state. `window.ubcCampus` exposes `snapshot()`, `nearbyMap({radius})`, `searchPlaces(text,limit)`, `teleportPlace(id)`, `teleportPoint(x,z)`, and `toggleMap()`. A `ubc:state` event on window publishes the current immutable-by-copy player position, heading (radians, zero south, positive toward east), Vancouver clock, lighting phase, map mode and nearest street. The nearby map returns north-up road lines, building rings, docks, stops, landmarks, and the active ride route in local metres, covering a square centred on the player. Search includes named streets, campus destinations, bike docks and bus stops. Named and map-point travel share the same landing checks, stop the rider, clear transit state and preserve the ticket. Water and out-of-bound point selections are refused.

The map provider also exposes `drawNearby(canvas,{radius})`, which paints a north-up local map into a supplied 2D canvas at its existing pixel size and returns the view extent in metres. The basemap is generated from bundled geography and has no external tile dependency. Its following rider arrow uses the same heading as the game.

During play, moving the mouse over the game canvas turns the view and travel heading together, with or without a mouse button held. Vertical motion adjusts pitch only. Stopping preserves the heading. Desktop play requests optional pointer lock from a join gesture, a primary canvas press or a fresh movement key. Locked motion uses relative mouse deltas. Menus, editing, leaving the tab and Escape release the lock. If it is denied or unavailable, unlocked hover still turns the view. The join screen, map, chat, settings and loading screen suppress mouse look. `snapshot().heading` and network yaw reflect the body heading, `snapshot().viewHeading` additionally includes any scripted tour offset. W follows the horizontal heading, A/D strafe on foot or steer while riding. Touch movement uses the current heading even during a simultaneous right-side drag. Release, cancellation, blur, switching modes, opening chat or the map reset touch movement. Cycling caps are 7.5 m/s and 10.125 m/s with Shift. The Commons steps use the same local height profile for movement, camera and rendering.

The three official entries mount `data-ubc-clock` and `canvas[data-ubc-minimap]` inside the game viewport. The separate `data-ubc-online` count includes the local player and is hidden until connected. A `data-ubc-map-toggle` control opens the campus atlas. The atlas and local map use the playable polygon, with an outlined boundary and a muted exterior. The view also provides atlas search, zoom and campus fit. These controls use the same local map and teleport APIs. The scene canvas is identified by its UBC game label.

The game uses two lighting presets. Vancouver time from 06:00 inclusive to 18:00 exclusive selects Day, with a fixed sun direction and cast shadows. All other hours select Night, with street and window lighting. The evening entries and named views use their preview clocks. The game no longer requests forecasts, mounts a weather control, binds F to weather, exposes `refreshWeather()` or includes `weather` in the state.

The optional Wesbrook Mall × Thunderbird Boulevard scene uses the same campus metre coordinates. Its local OSM extract supplies four signal approach nodes, mapped crossings, paths, and road alignments. Each traffic lane has an ordered centreline and a stop distance along it. Mast offsets, street furniture dimensions, building finishes, vehicle movements and signal timings are illustrative. Opposing traffic shares a green, amber, and all-red cycle. The scene is reachable through the existing landmark selector. The standalone entry 路口夜骑.html starts on a bicycle at this intersection at a repeatable simulated Vancouver winter evening; index.html continues to use the current instant. The map opens at neighbourhood scale when the rider is near this intersection and supports wheel zoom. No server endpoint is required.

The self-contained 总站夜骑.html starts the rider on the route from the Thunderbird intersection to the public approach of UBC Exchange. The route pack stores an ordered polyline in the same local metres, named directions and the provenance of the road segments. Distance is measured along this polyline. Its map and directional signs use the same geometry. This route entry uses the evening preview clock. Steering, braking and building collision use the ordinary bicycle simulation.

The world pack includes 17 bike-share stations. The movement modes are walk, bike, moto and ferrari. B, V and G toggle bicycle, sport motorcycle and red sports car respectively. E dismounts any vehicle. Touch players can swipe left or right from the bicycle control for moto or ferrari. A tap still toggles the bicycle. W accelerates, S brakes and reverses after stopping, A/D steer and Shift increases power. C switches the driving camera. Motor vehicles stay grounded. Speed is signed in metres per second. When space is tight a motor vehicle can start at a nearby clear point, otherwise the current mode is preserved. Landmark visits are stored locally on a best-effort basis.

Sky and directional light use the current UTC instant, UBC Exchange coordinates and the SunCalc position function. Transit time acceleration never changes astronomical time. The display uses Vancouver civil time, including the BC year-round UTC-7 transition in March 2026.

The two buses still run on the published route geometry as scenery. Public gameplay no longer boards passengers, changes decks or fast-forwards transit. The ride field remains null for compatibility. Escape opens settings during play and the map keeps its own pointer handling.

Both WebSocket and LAN pose validation additionally accept moto and ferrari in the existing mode field. No new network fields or room types are needed.

## Optional local multiplayer

### Player names and room chat

The hosted build starts in identityMode "choose". It opens no game socket until the user selects guest (Enter or ubcCampus.joinGuest()) or submits a nickname (N or ubcCampus.setNickname(value)). The API returns true for an accepted choice. The public guest label is Guest- plus eight random hexadecimal digits. It is independent of the server's connection ID, stays constant across reconnects in this page, and is never saved as the preferred name. A guest never automatically publishes a stored nickname. An explicit rename switches to "named". snapshot().identityMode also supports "offline" and "lan" for the existing local entry points. A non-null online count confirms actual membership. Selecting an identity is not account authentication.

Both transports accept optional fields on the existing pose packet. A nickname is a Unicode string of 1–16 code points after normalization and whitespace cleanup. The server supplies a guest name when missing, and distinguishes active duplicates with a numeric suffix. The effective name is returned as nickname and on each players entry. Names are display labels, not verified identities.

An optional chat object contains {seq,text}. seq is a strictly increasing positive safe integer per connection. Messages are single-line plain text (1–120 code points), sent to everyone currently in the same room including the sender. The server supplies sender identity and time, ignores duplicates and accepts at most one message per second per connection. The response carries messages (an array of {id,seq,nickname,text,time}) and, on submission, chatStatus ("sent", "duplicate", "invalid" or "slow"). Each member's transient queue holds up to 24 messages for up to 30 seconds, consumed on the next pose response. No archive or replay to new arrivals. The browser retains at most 30 recent messages in memory and saves the preferred nickname locally. Room traffic is public to players, including in the Python LAN room.

window.ubcCampus exposes setNickname(string), sendChat(string) (boolean local acceptance), chatHistory() (copied recent entries), and snapshot().nickname. The ubc:chat window event carries a copy of each received, unmuted message. When connected, Enter opens public chat under the minimap and focuses a dedicated input. Enter sends and keeps the chat open. Escape closes the panel and cancels the draft. Clicking the game canvas returns to play and retains unsent text. A temporary focus loss leaves the panel and draft intact. IME composition and candidate selection do not submit messages. N edits the nickname. /mute NAME and /unmute NAME control local visibility. The former overflow menu is retired. H and F shortcuts remain available. In-world labels follow the game avatars and fade with distance.

Space starts one jump per keypress while walking or cycling. A new jump requires landing. Map, text entry and identity selection consume no jump input. snapshot().jumpHeight is the current vertical offset in metres. The existing pose y includes this offset for remote players. Returning to the starting point or teleporting resets the jump.

Hosted mobile browsers use a lighter startup path by default, with the same world coordinates, input and multiplayer protocol. Explicit quality and renderer choices remain available.

### Cloudflare public room

The only public game origin is https://playubc.com. Production Pages aliases redirect game entry requests to that origin with HTTP 308, preserving paths and query parameters. WebSocket upgrades and /room/live on those aliases return 403. Static game assets remain CDN-served. The Worker is accessed through a Pages service binding. Local development and LAN URLs are unchanged.

The Cloudflare build uses a same-origin WebSocket at /room/live. All players use the same point-grey Durable Object, with no application-level seat limit or automatic room splitting. Host quotas and available resources still apply. The server assigns per-connection IDs. No account, saved visits or geolocation are sent. Each client sends JSON {x,y,z,yaw,mode,flare?,nickname?,chat?,delta?,loading?}. Active clients send movement updates and idle clients send heartbeats. An optional loading flag of true extends the open socket idle timeout from 12 to 60 seconds for GPU compilation. The next ordinary pose restores the default timeout. This flag is never sent to peers. The server replies with {time,online,players,flares} and the social fields above, excluding the receiver from players and flares. online counts all active players with a pose, including self. Time is in seconds relative to the current room instance. Closed or stale connections expire. After a connection loss the client retries and uses offline play until it rejoins. The same snapshot and HUD fields apply to both transports.

The optional request flag delta=true allows incremental replies on the same ordered WebSocket. Only replies marked delta=true merge players (changed or new poses keyed by ID) and delete IDs listed in removed. All other replies replace the full peer set. New connections, server wakeups and missed change history use full snapshots. Legacy clients always get full snapshots. Chat, effects and online remain campus-wide for both formats.

### Game language

The online and offline game use Canadian English (`en-CA`) for built-in interface text, accessibility labels, route guidance and feedback response messages. In `ubcCampus.snapshot()`, `phase` is either `Day` or `Night`. The clock stays on Vancouver time in 24-hour format. The bookstore café uses `Starbucks · UBC Bookstore` as its English name and ID. `teleportPlace` still accepts its former bilingual ID. Player names, chat and private submissions retain their original language.

### Private feedback and creator support

Only the Pages game exposes these settings actions. POST /api/feedback on https://playubc.com takes application/json with exactly one string field, `message` (1–1000 Unicode code points after trimming, 8192 bytes maximum request). This is a private text submission to the game operator. It never enters /room/live, chat history, or local storage. The client does not attach player, location or device data. The service uses the connecting address for throttling only.

The private feedback Worker accepts the fixed sender and operator mailbox only. The JSON reply contains `ok` and a status `message`. HTTP 202 means the mail provider accepted the submission. Invalid input, foreign origin, method, size, type, throttling, and provider failure return 400, 403, 405, 413, 415, 429, and 503 respectively. The client keeps unsent text in memory and never retries automatically. Esc returns from feedback to settings. The optional donation action opens only the configured public Buy Me a Coffee creator page in a separate tab. No payment details enter the game.

### Python room

The bundled Python server serves the game and provides same-origin JSON endpoints. GET /room/clock returns {time} in elapsed seconds. POST /room/pose accepts {id,x,y,z,yaw} and returns {time,players}, with other participants' last valid poses. The server limits message size and idle lifetime. Coordinates must be finite. A file-URL or static-only deployment uses the local simulation clock.

The optional pose fields are mode ("walk", "bike", "moto", "ferrari" or "bus", default "walk") and flare ({seq,pitch}, a positive per-session integer and camera elevation in radians within ±1.05). A flare is a transient cosmetic event only. It has no damage, movement or world-state effects. The room stamps it with the submitted pose and server time. At most one event per session per 0.55 seconds is accepted. Resubmitted sequence numbers are ignored. The response also includes online (active sessions including self) and flares (recent events from others, each {id,seq,time,x,y,z,yaw,pitch}). Clients deduplicate by id and seq. POST /room/leave with JSON {id} drops a session immediately. The fallback timeout is 5 seconds. There is no application-level seat limit. IDs are random per page, not authenticated identities. Use on localhost or a trusted LAN.

snapshot() and ubc:state include online (number or null when offline), peers (array of copied {x,y,z,yaw,mode} poses) and activeFlares (number of active local and remote effects). The online indicator binds the live count. R triggers a visual rocket while walking or cycling outside the map and text inputs. It also works locally with no room.
The photo views also include `oak-walk` at walking height and `library-ground-overlook` above Main Mall. Each supports a `-night` suffix. The ground overlook is a game-only review angle. The library corridor ground surface samples UBC pedestrian, vehicle and lawn polygons at 0.20 m per texel.

The Buchanan Tower segment starts at the previous east-courtyard ride's stopping point. Its bundled route ends outside the east-facing main entrance at 1873 East Mall. The existing landmark search includes “Buchanan Tower Entrance”. The optional local scene presets are `tower-court`, `tower-mall`, the game-only entrance close-up `tower-door` and `tower-ride`, each with a `-night` variant. The photo presets store camera position, eye height, bearing, pitch, horizontal field of view and date. The ride uses ordinary bicycle controls. No network service is required.
