# Monaco

`harbour.json`: Port Hercule between the Tabac corner and the swimming pool. The quays, streets, buildings, trees and the line of the Grand Prix circuit, the plain town behind, and the ground from the harbour up to the hills.

- Source: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/), downloaded through Overpass. This file is a derived database under the same licence.
- Ground levels: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS Open Data ([their sources](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)).
- Made by `py tools/monaco/fetch.py`, then `py tools/monaco/build.py` (needs numpy, scipy, shapely and Pillow). `build.py` describes the format.
- The circuit is OpenStreetMap's race route, joined end to end: 3323 m here, 3337 m as published.
- Building heights: 47 mapped heights, 415 from mapped floor counts at 3.1 m, 1878 estimated from size and neighbours.
- Trees: 181 are mapped. The rest fill mapped woods and gardens at an even spacing.

## What is judged

- The ground tiles smear the hill and the buildings over the quays, up to 14 m on a quay about 2 m high. So the ground is held level at 2 m for 44 m from the water, then may rise by no more than half a metre to a little over a metre for each metre further back.
- What stands here only in race week is not in this file: the grandstands, rails, fences, lamps and yachts are placed by eye in `districts/monaco-race.js`.
