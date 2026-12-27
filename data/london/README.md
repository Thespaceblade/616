# London location set: data

Built by `tools/london/build.py` from what `tools/london/fetch.py` downloads into `.cache/london` (never committed).

| File | What it holds |
|---|---|
| `greenwich.json` | The Old Royal Naval College and its surroundings |
| `bridge.json` | Tower Bridge, the Pool of London and the Tower |
| `camden.json` | Camden Lock and the Regent's Canal |
| `far.json` | The light layer between them: the Thames, and the skyline with the year each tower was finished where known |

Positions are decimetres in one London frame (`tools/london/sites.py`): +x east, +z south. Each file is a translation of that frame, and its y = 0 is the site's own ground level above Ordnance Datum.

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
- Naval College heights follow storey counts and the dome height is judged by eye. Tower Bridge follows its published dimensions.
