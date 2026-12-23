# Campus V8 walkthrough

This branch builds on Marine Drive V7. It includes the Rose Garden and Chan Centre updates, the University Boulevard shops and trolley loop, and the Main Mall building and landscape changes. The standard game keeps its existing controls. The optional offline preview adds a viewpoint picker and starts at the middle of the water terraces.

Use Node.js 24 at the repository root.

```sh
npm ci --prefix work --ignore-scripts
node tools/campus-v8/verify-rose.cjs .
node tools/campus-v8/verify-boulevard.cjs .
node tools/campus-v8/boulevard.cjs .
```

Open `outputs/Campus-v8.html` with a WebGL 2 browser. Use WASD to move, drag to look around and press 0 to switch between day and night.

| View | Location |
| --- | --- |
| 106–107 | Musqueam Post in the middle wetland and the light columns south of the alumni centre |
| 108–109 | Wesbrook and MacIsaac Health |
| 110–113 | Chemistry on Main Mall, Triple O’s at David Lam, Hennings and Leonard S. Klinck |
| 114–117 | Mathematics Annex, Geography and two sides of Neville Scarfe |
| 118–121 | Agricultural Road, Chemistry stonework, East Mall and the patio |
| 122–124 | Entrance views of Wesbrook, Scarfe and Geography |

The exterior models use the existing survey, terrain and material assets. Proportions, planting, relief carving, storefronts and steps are estimates from visual references spanning different years. The walkthrough retains C-Shore and shows a completed health building exterior. It contains no reference photographs. The parked trolleybuses are scenery.
