# San Francisco location set: data

Built by `tools/sf/build.py` from what `tools/sf/fetch.py` downloads into `.cache/sf` (never committed).

| File | What it holds |
|---|---|
| `california.json` | California Street, Powell Street to below Grant Avenue |
| `lombard.json` | Lombard Street, Hyde Street to below Leavenworth Street |
| `buenavista.json` | Buena Vista Avenue West at Java Street |
| `city.json` | The hills, plain building masses and towers past the edge of those three |

Each place has its own origin (`tools/sf/sites.py`): +x east, +z south, and y = 0 is the ground there, `datum` metres above NAVD 88. The format is described at the top of `tools/sf/build.py`.

## Sources and licences

| Source | Used for | Licence |
|---|---|---|
| [OpenStreetMap](https://www.openstreetmap.org/copyright), through Overpass | Cable car tracks, crossings, steps, paths, hedges, parks, shoreline, bridge towers | ODbL 1.0. The files here are a derived database under the same licence |
| City and County of San Francisco, [DataSF](https://data.sf.gov/) | Building footprints with ground and roof heights, land use and year built, kerbs, public right of way, street trees | [PDDL 1.0](https://opendatacommons.org/licenses/pddl/1-0/) |
| U.S. Geological Survey, [3D Elevation Program](https://www.usgs.gov/3d-elevation-program) | Ground levels | Public domain |

Shown on any page that uses this data:

> © OpenStreetMap contributors (ODbL) · City and County of San Francisco, DataSF (PDDL) · Elevation: U.S. Geological Survey, 3D Elevation Program

## What is estimated

- The elevation service answers with a taller box than it is asked for. `build.py` takes each picture's position from the file itself; assuming the requested box puts the hills in the wrong place.
- Between Lombard's turns the ground is smoothed from the survey outside the road and its walls. The wall heights there are fitted by eye.
- Footprints, heights and most street bays are surveyed. Windows, doors, garages, shopfronts, cornices, colours and materials are modelled: by eye from photographs for the best-known buildings, and by the building's age and use for the rest. No photograph is copied into the project.
- Tree positions and kinds come from the city's list where there is one. Sizes, the trees in Buena Vista Park, shrubs, flowers, parked cars, lamps, meters and overhead wires are placed by rule or by eye.
- Past the edge of each place, buildings are real footprints and heights reduced to plain boxes, with invented colours. The hills across the bay are rough shapes, drawn nearer than they are.
