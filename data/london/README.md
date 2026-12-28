# London location set: data

Built by `tools/london/build.py` from what `tools/london/fetch.py` downloads into `.cache/london` (never committed).

| File | What it holds |
|---|---|
| `greenwich.json` | The Old Royal Naval College and its surroundings |
| `bridge.json` | Tower Bridge, the Pool of London and the Tower |
| `camden.json` | Camden Lock and the Regent's Canal |

Each file covers only a few hundred metres and has its own origin (`tools/london/sites.py`). Positions are decimetres: +x east, +z south, and y = 0 is the site's own ground level above Ordnance Datum. The sites are not placed relative to each other.

Past the edge of each file the views show a plain backdrop: shorelines, building rows and skyline towers. Those are short lists kept by hand in `scenes/london.js`, read from OpenStreetMap to about 20 m, so they are under the same licence. The building rows are filler, not real buildings.

## Sources and licences

| Source | Used for | Licence |
|---|---|---|
| [OpenStreetMap](https://www.openstreetmap.org/copyright), through Overpass | Footprints, storeys and heights where mapped, water, roads, paths, walls, trees, lamps | ODbL 1.0. The files here are a derived database under the same licence |
| Environment Agency LiDAR terrain model, as carried by [Terrain Tiles on AWS Open Data](https://registry.opendata.aws/terrain-tiles/) | Ground levels | [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) |

Required on any page that shows this data:

> © OpenStreetMap contributors (ODbL) · Contains Environment Agency information © Environment Agency and/or database right, Open Government Licence v3.0 · Terrain Tiles, AWS Open Data

## What is estimated

- Building heights come from a mapped height or storey count where there is one (about one in five). The rest are typical heights for the kind and size of building.
- Terrain Tiles give ground only, at about 3 m. `fetch.py --survey` fetches the Agency's 1 m survey, which has rooftops too, and `build.py` is written to use it when present. The service was refusing requests (HTTP 429) when this was built, so that path has not been run.
- Naval College heights follow storey counts and the dome height is judged by eye. Tower Bridge follows its published dimensions. The road ramps at each end of the bridge are fitted by eye.
- The canal's three levels at Camden come from the published 8-foot drop at each lock ([Hawley Lock](https://en.wikipedia.org/wiki/Hawley_Lock), [Hampstead Road Lock](https://en.wikipedia.org/wiki/Camden_Lock)), since 3 m ground data blurs the step.
- The close-up detail in `districts/london-spots.js` (ceilings, lanterns, railings, shopfronts, market huts, benches, planting) is modelled by eye from photographs of the places. No photograph is copied into the project. Shop interiors, bench and lamp positions, and the colours of individual houses are invented.
