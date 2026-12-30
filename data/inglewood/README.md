# Inglewood location set: data

Built by `tools/inglewood/build.py` from what `tools/inglewood/fetch.py` and `survey.py` leave in `.cache/inglewood` (never committed).

| File | What it holds |
|---|---|
| `site.json` | Randy's Donuts at 805 West Manchester Boulevard and the city round it: ground levels, building outlines and heights, streets, railways, trees |

The origin is beside the middle of the stand (`tools/inglewood/sites.py`): +x east, +z south, and y = 0 is the parking lot there, `DATUM` metres above NAVD 88. The format is described at the top of `tools/inglewood/build.py`.

## Sources and licences

| Source | Used for | Licence |
|---|---|---|
| [OpenStreetMap](https://www.openstreetmap.org/copyright), through Overpass | Streets, ramps, the freeway, railways, most street lamps near the stand | ODbL 1.0. The file here is a derived database under the same licence |
| County of Los Angeles, [Countywide Building Outlines (2014)](https://egis-lacounty.hub.arcgis.com/) (LARIAC 4) | Building outlines and heights | County of Los Angeles eGIS terms of use. Published for information; not for legal, engineering or survey use |
| U.S. Geological Survey, [3D Elevation Program](https://www.usgs.gov/3d-elevation-program) | Ground levels; laser survey points of 2016 (`CA_LosAngeles_2016`) for the donut, the roof and the trees | Public domain |

Shown on any page that uses this data:

> © OpenStreetMap contributors (ODbL) · Building outlines: County of Los Angeles · Elevation: U.S. Geological Survey, 3D Elevation Program

## How the donut was placed

`survey.py` fits an upright torus to the laser points above the stand's roof. The lettered face looks south-east, compass bearing 132.5 degrees. Its middle is 7.8 m above the lot and its top 12.8 m. The points alone fit a donut 9.3 to 9.5 m across; the published figure is 32 ft 6 in (9.91 m), which fits them to 6 cm, and the model uses that. The laser points and the county's outlines are on datums about 1.2 m apart; the points are moved to fit the outline of the stand.

## What is estimated

- Outlines, heights, streets and ground levels are surveyed. Windows, doors, colours and materials are modelled by eye. No photograph is copied into the project.
- Kerbs, crossings, lane lines, arrows, parking bays, signals, some lamps, wooden poles and wires near the junction were placed by eye from the county's 2011 aerial picture, to within about half a metre. That picture is not in the project.
- The elevation service gives bare earth. The bridge that carries Manchester Boulevard over the 405 freeway is modelled.
- Trees stand where the 2016 laser survey has them, with its heights and widths. Kinds are chosen by shape: tall and narrow ones are drawn as palms. There may have been other trees in 2010.
- Buildings are those of 2014. Past 460 m they are plain boxes with real sizes and heights and invented colours. Palms, poles and trees out there are placed by rule.
- Past 2.7 km there is ground and haze only.
