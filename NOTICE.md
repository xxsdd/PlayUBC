# Credits and reuse

[MIT](LICENSE) covers the original PlayUBC source code and documentation. The data, graphics, underlying models and third-party software retain their own terms. Keep these credits with redistributed builds. Review upstream terms before reusing assets separately or commercially.

| Layer | Source and terms |
| --- | --- |
| Campus footprints, paths, landscape and trees | UBC Campus + Community Planning, [UBC Geospatial Open Data](https://github.com/UBCGeodata/ubc-geospatial-opendata) and [Vancouver campus boundary](https://services2.arcgis.com/NlsizNmbMFiinWw4/ArcGIS/rest/services/Vancouver_Campus_Boundary/FeatureServer). No separate MIT grant for these layers. |
| Surrounding streets and buildings | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived OpenStreetMap database in [world.json](work/world.json) is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Preserve attribution and share-alike terms. |
| Elevation and ridgelines | [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). See the [source credits included in the build](work/terrain-attribution.md). |
| Roof observations | Contains information licensed under the [Open Government Licence – Metro Vancouver](https://open-data-portal-metrovancouver.hub.arcgis.com/pages/Open%20Government%20Licence). Derived from [Vancouver area classified LiDAR 2022](https://www.arcgis.com/home/item.html?id=ebadc167ec38483ab6407f55b90b3415) and [Vancouver area ortho imagery 2025](https://www.arcgis.com/home/item.html?id=91c108a6774344a99addf48ed506288f). See [building references](docs/building-survey.md). |
| Bus service | [TransLink GTFS Static](https://www.translink.ca/about-us/doing-business-with-translink/app-developer-resources/gtfs/gtfs-data), snapshot 26SEP_20261127. See notice below. |
| Bike docks | [Mobi GBFS station information](https://gbfs.kappa.fifteen.eu/gbfs/2.2/mobi/en/station_information.json), static snapshot. |
| Scanned surfaces and vegetation | [Poly Haven](https://polyhaven.com/license), CC0. [Material sources and hashes](work/surface23-sources.json), [additional credits](work/terrain-attribution.md), [Fir Tree 01](https://polyhaven.com/a/fir_tree_01), [Bark Brown 02](https://polyhaven.com/a/bark_brown_02), [Asphalt 04](https://polyhaven.com/a/asphalt_04), [Brick Wall 001](https://polyhaven.com/a/brick_wall_001) and [Concrete Pavement](https://polyhaven.com/a/concrete_pavement). |
| Street vehicles | Kenney [Car Kit 3.1](https://kenney.nl/assets/car-kit), [CC0](https://creativecommons.org/publicdomain/zero/1.0/). |
| Campus people | Bodies, skins, clothes, hair and eyes made with [MakeHuman / MPFB](https://static.makehumancommunity.org/mpfb.html) and its asset packs, [CC0](https://creativecommons.org/publicdomain/zero/1.0/). [How they were made](tools/people/README.md). |
| Rendering and sun position | [Three.js](https://github.com/mrdoob/three.js) and [SunCalc](https://github.com/mourner/suncalc). The build embeds their license texts. |

Route and arrival data used in this product or service is provided by permission of TransLink. TransLink assumes no responsibility for the accuracy or currency of the Data used in this product or service.

The images in this README are in-game captures. Camera metadata may refer to reference photographs and their authors. The original comparison photos are excluded. Project and campus names identify locations. This is an independent fan project with no university affiliation or endorsement.
