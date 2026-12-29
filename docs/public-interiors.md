# Walkable public rooms in PlayUBC

The live catalog is limited to the 16 public spaces in [tour-rooms.json](../tools/tour-rooms.json). The reference lists below also document archived rooms. Their source files remain available for editing.

On a desktop, press **J** while on foot to launch a drone. Move with WASD, steer with the mouse, climb with Space, descend with Q and hold Shift for speed. Approach a marked doorway near eye level, fly through the opening and turn around to fly back out. E also returns to the entrance. Press J again to recover the original walking position. Try `?door=rec-north&drone=1&quality=high` to start facing the gym entrance.

Select the room name on the campus map, then walk straight ahead through the entrance. Press E or use Exit to return to the same doorway. A link to a room skips the outdoor approach. Replace `?scene=` with `?door=` to start outside.

Each doorway leads to one playable public area. Upper levels, stair scenery and distant seats may be visible without being walkable. Dimensions, finishes and movable furniture are estimates. These are original interpretations for a game. Use current UBC visitor maps for navigation.

The links below identify the public references used for each scene. Design drawings can differ from the completed building, especially the two Brock concepts from 2019. Photo studies have no verified floor plan. Individual model credits and scope are in each scene manifest.

## Matching a room to photographs

Use the visitor plan to check the entrance and the accessible route. Compare photos at seated and standing height before placing the windows, roof structure and fixed furniture. For example, the [Chapman refurbishment photo on page 5](https://lc2023.sites.olt.ubc.ca/files/2022/08/Impact-Report-2019-20-V2.pdf#page=5) shows the tiled centre aisle, two rows of pendants, and separate computer and reading areas. The [Forestry atrium photos on pages 9–10](https://livinglabs.ubc.ca/sites/default/files/2022-08/UBC%20Mass%20Timber%20Building%20Profiles%20C%20to%20O.pdf#page=9) show the gallery walls, bolted timber joints and hanging canopy.

The entrance connects two local coordinate systems with a live view through the doorway. Window panes use transparent geometry, with simplified surroundings built in the room model. Views through windows can differ from the main campus. The enclosed Chan Shun concert hall retains solid walls. Some finishes and legacy room views use CC0 material from Poly Haven, including [Oak Veneer 02](https://polyhaven.com/a/oak_veneer_02) and [Sunny Vondelpark](https://polyhaven.com/a/sunny_vondelpark).

## Optional floor lighting

The standard viewer accepts a GLB without a lighting bake. On desktop, the high preset adds contact shadows and a cropped reflection for polished floors. Phones skip the extra texture decode and full-screen passes. The bake stores near-field obstruction, direct light visibility and diffuse window exposure in the RGB channels of a single 1024 px JPEG. It uses the room bounds with a one metre margin and the walking surface at y = 0. Rebuild it after editing a model or its bounds.

For a baked room on high quality, the renderer also projects daylight through the model's window openings. Name exterior panes `outside`, `skyglass` or `skylight`. Give window mullions, interior partitions and structural members separate opaque materials. The first capture records each pane and the next finds the nearest solid surface behind it. This lets light reach a desk or a beam even if the exterior wall is a continuous shell behind the window. The two maps are static for the visit. The lighting direction matches the floor bake and does not simulate the sun at the current hour. Rooms without recognized glazing keep their existing lighting.

Run the following in PowerShell from the repository root with the Visual Studio C++ developer environment active and the regular work dependencies installed. The compiler and canvas module are for offline authoring only.

```powershell
New-Item -ItemType Directory -Force outputs/baker
npm install --prefix outputs/baker @napi-rs/canvas@1.2.1
$env:NODE_PATH = (Resolve-Path outputs/baker/node_modules).Path
cl /O2 /openmp /EHsc /std:c++17 tools/bake-floor.cpp /Fo:outputs/baker/floor.obj /Fe:outputs/baker/floor.exe
node tools/bake-floor.cjs outputs/baker/floor.exe ikb-chapman fsc-atrium
node tools/scenes.cjs outputs/scenes
```

## Optional desktop lighting volume

After the floor pass, use Blender Cycles to sample indirect illumination from
six directions. The renderer blends the neighbouring height layers and uses
the surface normal to choose the contributing directions. Emission and
albedo are approximated from material names, base colours and vertex colours.
This is an artistic lighting model. It does not simulate measured light levels.
Reflections use one capture at the entrance, plus a planar pass on selected floors.
Characters and small desk items do not affect the offline bake.

Run the commands below from the repository root, with the canvas dependency
above. Use `CPU` in place of `OPTIX` for a machine without an OptiX device.
The example uses Blender 5.2, 128 samples per point and a 64 by 64 grid on
16 height layers. Keep the grid resolution at 64 for version 1.

```powershell
node tools/irradiance.cjs prepare outputs/lightlab/data fsc-atrium
blender -b --factory-startup --python-exit-code 1 -P tools/bake-room.py -- outputs/lightlab/data OPTIX 128 64 fsc-atrium
node tools/irradiance.cjs pack outputs/lightlab/data fsc-atrium
node tools/scenes.cjs outputs/scenes
```

Only the model is published. The atlas is an optional embedded JPEG.
Mobile downloads the single room file on demand, skips the atlas decode
and uses neither the desktop material overlays nor the indoor visitors.
For large structural changes rebuild both bakes from the new mesh.

## Libraries and study spaces

Building | Playable area | Reference type | Sources
--- | --- | --- | ---
Irving K. Barber Learning Centre | [Chapman Learning Commons](https://playubc.com/?scene=ikb-chapman) | Visitor, event or floor guide | [1](<https://wiki.ubc.ca/images/8/8a/Irving_K._Barber_Learning_Centre_Map_2013.pdf>) [Details](../scenes/ikb-chapman/scene.json)
Walter C. Koerner Library | [Koerner Library Level 3](https://playubc.com/?scene=koerner-library) | Visitor, event or floor guide | [1](<https://koerner-library.sites.olt.ubc.ca/files/2013/09/KoernerFloors3to5.pdf>) [2](<https://about.library.ubc.ca/2012/10/25/ubc-library-transforming-for-the-21st-century/>) [3](<https://aidancarruthers.com/ubc-koerner-library>) [Details](../scenes/koerner-library/scene.json)
Allard Hall | [Allard Law Library Level 2](https://playubc.com/?scene=allard-law) | Visitor, event or floor guide | [1](<https://law-library-15nov2022.sites.olt.ubc.ca/files/2012/06/UBC_Law_Library_Layout.pdf>) [2](<https://law.library.ubc.ca/files/2015/12/Law-Library-virtual-tour.pdf>) [Details](../scenes/allard-law/scene.json)
Asian Centre | [Asian Library Ground Floor](https://playubc.com/?scene=asian-library) | Visitor, event or floor guide | [1](<https://branchasian.sites.olt.ubc.ca/files/2024/11/AsianLibrary_Wayfinding_2024Oct.pdf>) [2](<https://asian.library.ubc.ca/space-and-facilities/>) [Details](../scenes/asian-library/scene.json)
David Lam Management Research Centre | [David Lam Library and Canaccord Learning Commons](https://playubc.com/?scene=david-lam) | Visitor, event or floor guide | [1](<https://lambranch.sites.olt.ubc.ca/files/2014/03/CLC-L2-and-L3_2014.pdf>) [2](<https://about.library.ubc.ca/2012/12/06/the-changing-library/>) [Details](../scenes/david-lam/scene.json)
Woodward Library | [Charles Woodward Memorial Room](https://playubc.com/?scene=woodward-library) | Venue photos or profiles | [1](<https://about.library.ubc.ca/2016/05/04/woodward-memorial-room/>) [2](<https://woodward.library.ubc.ca/spaces/charles-woodward-memorial-room-2/>) [3](<https://www.grad.ubc.ca/campus-community/graduate-student-spaces>) [Details](../scenes/woodward-library/scene.json)

## Museums, galleries and performance venues

Building | Playable area | Reference type | Sources
--- | --- | --- | ---
Beaty Biodiversity Centre | [Beaty Biodiversity Museum](https://playubc.com/?scene=beaty-museum) | Visitor, event or floor guide | [1](<https://explore.beatymuseum.ubc.ca/map/>) [2](<https://explore.beatymuseum.ubc.ca/whale/>) [Details](../scenes/beaty-museum/scene.json)
Museum of Anthropology | [MOA Great Hall](https://playubc.com/?scene=moa-hall) | Visitor, event or floor guide | [1](<https://moa.ubc.ca/wp-content/uploads/2024/07/You-are-Here-Map_Website.pdf>) [Details](../scenes/moa-hall/scene.json)
Indian Residential School History and Dialogue Centre (IRSHDC) | [IRSHDC Gallery](https://playubc.com/?scene=irshdc-gallery) | Visitor, event or floor guide | [1](<https://irshdc.ubc.ca/2024/02/12/self-guided-tours-now-available-at-irshdc/>) [2](<https://si-rshdc-2020.sites.olt.ubc.ca/files/2024/02/Self-Guided-Tour-Manual.pdf>) [3](<https://livinglabs.ubc.ca/sites/default/files/2022-08/UBC%20Mass%20Timber%20Building%20Profiles%20C%20to%20O.pdf>) [Details](../scenes/irshdc-gallery/scene.json)
Chan Centre for the Performing Arts | [Chan Shun Concert Hall](https://playubc.com/?scene=chan-shun) | Seating plan | [1](<https://chancentre.com/wp-content/uploads/2015/12/Chan_Centre_CSC_Seating_Map.pdf>) [2](<https://chancentre.com/about/>) [Details](../scenes/chan-shun/scene.json)
Old Auditorium | [Old Auditorium Stalls](https://playubc.com/?scene=old-aud) | Venue photos or profiles | [1](<https://music.ubc.ca/about/facilities/>) [Details](../scenes/old-aud/scene.json)
Music Building | [Roy Barnett Recital Hall](https://playubc.com/?scene=roy-barnett) | Venue photos or profiles | [1](<https://music.ubc.ca/about/facilities/>) [Details](../scenes/roy-barnett/scene.json)
UBC Botanical Garden - Reception Centre | [Garden Reception Hall](https://playubc.com/?scene=garden-reception) | Venue photos or profiles | [1](<https://botanicalgarden.ubc.ca/venues/reception-centre/>) [Details](../scenes/garden-reception/scene.json)

## Recreation

Building | Playable area | Reference type | Sources
--- | --- | --- | ---
UBC Aquatic Centre | [UBC Aquatic Centre Pool Deck](https://playubc.com/?scene=ubc-aquatic) | Visitor, event or floor guide | [1](<https://recreation.ubc.ca/wp-content/uploads/2019/11/5_AQUATIC-CENTRE-Map.pdf>) [2](<https://www.actonostry.ca/work/community/ubc-aquatic-centre>) [Details](../scenes/ubc-aquatic/scene.json)
Recreation Centre North | [Recreation Centre North Gyms](https://playubc.com/?scene=rec-north) | Design drawings or project overview | [1](<https://planning.ubc.ca/rec-north>) [2](<https://recreation.ubc.ca/rec-north/>) [3](<https://planning.ubc.ca/sites/default/files/2022-06/220303%20-%20UBC%20REC%20NORTH%20-%20Re-Issued%20for%20DP%20-%20Architectural.pdf>) [Details](../scenes/rec-north/scene.json)
Student Recreation Centre | [SRC Courts](https://playubc.com/?scene=src-courts) | Visitor, event or floor guide | [1](<https://recreation.ubc.ca/wp-content/uploads/2019/11/1_SRC-Maps.pdf>) [Details](../scenes/src-courts/scene.json)
War Memorial Gymnasium | [War Memorial Gym](https://playubc.com/?scene=war-gym) | Visitor, event or floor guide | [1](<https://recreation.ubc.ca/wp-content/uploads/2019/11/6_WAR-MEMORIAL-GYM-Map.pdf>) [Details](../scenes/war-gym/scene.json)
UBC Tennis Centre | [UBC Tennis Centre Courts 6 and 7](https://playubc.com/?scene=tennis-centre) | Visitor, event or floor guide | [1](<https://recreation.ubc.ca/wp-content/uploads/2019/11/2_TENNIS-CENTRE-Map.pdf>) [Details](../scenes/tennis-centre/scene.json)
Doug Mitchell Thunderbird Sports Centre | [Thunderbird Arena](https://playubc.com/?scene=thunderbird-arena) | Visitor, event or floor guide | [1](<https://recreation.ubc.ca/wp-content/uploads/2019/11/7_DMTSC-Map.pdf>) [Details](../scenes/thunderbird-arena/scene.json)
UBC Baseball Rose Indoor Training Centre | [Rose Indoor Batting Cages](https://playubc.com/?scene=rose-baseball) | Visitor, event or floor guide | [1](<https://recreation.ubc.ca/wp-content/uploads/2026/08/2026_BASEBALL-CENTRE-Map.pdf>) [Details](../scenes/rose-baseball/scene.json)
National Soccer Development Centre | [NSDC General Purpose Room](https://playubc.com/?scene=nsdc-common) | Visitor, event or floor guide | [1](<https://recreation.ubc.ca/wp-content/uploads/2026/08/2026_NSDC-MAP.pdf>) [Details](../scenes/nsdc-common/scene.json)

## Campus life

Building | Playable area | Reference type | Sources
--- | --- | --- | ---
UBC Life Building | [UBC Life Building Main Concourse](https://playubc.com/?scene=life-commons) | Visitor, event or floor guide | [1](<https://planning.ubc.ca/sites/default/files/2020-02/lb%20Floor%20Plans.pdf>) [2](<https://food.ubc.ca/places/subway/>) [3](<https://recreation.ubc.ca/wp-content/uploads/2026/08/2026_ARC_LIFE-Building.pdf>) [Details](../scenes/life-commons/scene.json)
Arts Student Centre | [Digital Cafe and Gallery](https://playubc.com/?scene=arts-gallery) | Design drawings or project overview | [1](<https://planning.ubc.ca/sites/default/files/2019-12/Leckie%20Studio%20ASC%20Open%20House%20Boards.pdf>) [Details](../scenes/arts-gallery/scene.json)
Robert H. Lee Alumni Centre | [Alumni Centre Welcome Hall](https://playubc.com/?scene=alumni-welcome) | Design drawings or project overview | [1](<https://planning.ubc.ca/sites/default/files/2020-02/alumni%20floor.pdf>) [Details](../scenes/alumni-welcome/scene.json)
Engineering Student Centre | [Engineering Student Commons](https://playubc.com/?scene=esc-commons) | Design drawings or project overview | [1](<https://planning.ubc.ca/sites/default/files/2020-02/eng%20floor.pdf>) [Details](../scenes/esc-commons/scene.json)
Brock Commons North | [Brock North Lobby](https://playubc.com/?scene=brock-north) | Design drawings or project overview | [1](<https://planning.ubc.ca/sites/default/files/2019-12/DRC%20Presentation_2019-0725-final_.pdf>) [Details](../scenes/brock-north/scene.json)
Brock Commons South | [Brock South Commons](https://playubc.com/?scene=brock-south) | Design drawings or project overview | [1](<https://planning.ubc.ca/sites/default/files/2019-12/DRC%20Presentation_2019-0725-final_.pdf>) [Details](../scenes/brock-south/scene.json)
AMS Student Nest | [Nest Pizza Counter](https://playubc.com/?scene=nest-pizza) | Existing model and building directory | [1](<https://www.ams.ubc.ca/wp-content/uploads/2022/05/Nest_Building_Directory_2022.pdf>) [Details](../scenes/nest-pizza/scene.json)

## Academic buildings

Building | Playable area | Reference type | Sources
--- | --- | --- | ---
Earth Sciences Building | [Earth Sciences Atrium](https://playubc.com/?scene=esb-atrium) | Design drawings or project overview | [1](<https://planning.ubc.ca/sites/default/files/2020-02/DP%20Application%20Set.pdf>) [Details](../scenes/esb-atrium/scene.json)
Forest Sciences Centre | [Forestry Atrium](https://playubc.com/?scene=fsc-atrium) | Venue photos or profiles | [1](<https://livinglabs.ubc.ca/sites/default/files/2022-08/UBC%20Mass%20Timber%20Building%20Profiles%20C%20to%20O.pdf>) [Details](../scenes/fsc-atrium/scene.json)
Life Sciences Centre | [Life Sciences Atriums](https://playubc.com/?scene=lsc-concourse) | Visitor, event or floor guide | [1](<https://facilities-med.sites.olt.ubc.ca/files/2017/09/LSC-Facility-Usage-Guidelines_Sept-2017.pdf>) [Details](../scenes/lsc-concourse/scene.json)
Pharmaceutical Sciences Building | [Pharmaceutical Sciences Atrium](https://playubc.com/?scene=pharm-atrium) | Venue photos or profiles | [1](<https://pharmsci.ubc.ca/facilities/atrium>) [Details](../scenes/pharm-atrium/scene.json)
Djavad Mowafaghian Centre for Brain Health | [Brain Health Welcome Hall](https://playubc.com/?scene=brain-welcome) | Design drawings or project overview | [1](<https://planning.ubc.ca/sites/default/files/2020-02/brain%20Floor%20Plans.pdf>) [Details](../scenes/brain-welcome/scene.json)
CIRS (Centre for Interactive Research on Sustainability) | [CIRS Atrium](https://playubc.com/?scene=cirs-lobby) | Design drawings or project overview | [1](<https://livinglabs.ubc.ca/sites/default/files/2022-08/CIRS%20Building%20Overview%20Will%20Parkins%20Architects.pdf>) [Details](../scenes/cirs-lobby/scene.json)
Hector J. MacLeod Building | [MacLeod Learning Hall](https://playubc.com/?scene=macleod-hall) | Design drawings or project overview | [1](<https://planning.ubc.ca/sites/default/files/2020-03/Macleod%20DP%20Booklet.pdf>) [Details](../scenes/macleod-hall/scene.json)
Henry Angus Building | [Sauder School of Business Concourse](https://playubc.com/?scene=sauder-atrium) | Venue photos or profiles | [1](<https://www.actonostry.ca/work/education/ubc-sauder-school-of-business>) [2](<https://www.sauder.ubc.ca/future-students/ubc-sauder-virtual-tour>) [Details](../scenes/sauder-atrium/scene.json)
Neville Scarfe Building | [Neville Scarfe Main Hall](https://playubc.com/?scene=scarfe-foyer) | Visitor, event or floor guide | [1](<https://edcp-educ.sites.olt.ubc.ca/files/2022/03/EGS-2022-program-Print.pdf#page=5>) [Details](../scenes/scarfe-foyer/scene.json)
Liu Institute for Global Issues | [Liu Institute Case Room](https://playubc.com/?scene=liu-case) | Venue photos or profiles | [1](<https://sppga.ubc.ca/about/facilities/>) [Details](../scenes/liu-case/scene.json)
C.K. Choi Building for the Institute of Asian Research | [Choi Conference Room](https://playubc.com/?scene=choi-conference) | Venue photos or profiles | [1](<https://sppga.ubc.ca/about/facilities/>) [Details](../scenes/choi-conference/scene.json)
Mathematics Building | [Mathematics 100](https://playubc.com/?scene=math-100) | Venue photos or profiles | [1](<https://learningspaces.ubc.ca/classrooms/math-100/>) [Details](../scenes/math-100/scene.json)
Hennings Building | [Hennings Group Lecture Theatre](https://playubc.com/?scene=hennings-theatre) | Venue photos or profiles | [1](<https://learningspaces.ubc.ca/classrooms/henn-200/>) [2](<https://geometrik.com/portfolio/page%3A6/listing/77/UBC-Henning/>) [Details](../scenes/hennings-theatre/scene.json)

## Local verification

Use Node 24 and install dependencies in `work`. Run `node --test tools/interiors.test.mjs work/tour-flight.test.mjs` from the repository root to check entry, movement and glazing. `node tools/scenes.cjs` validates the published models and exit routes. The public site requests a model at entry or during a drone approach and checks its digest against the release manifest. The standalone offline build embeds the 16 published models. See [the scene guide](scenes.md) for the editing workflow.
