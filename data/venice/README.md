# Venice

`rialto.json`: the canals, paving and building outlines for about 300 m round the Rialto Bridge.

- Source: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/), downloaded through Overpass. This file is a derived database under the same licence.
- Made by `py tools/venice/fetch.py`, then `py tools/venice/build.py` (needs shapely). `build.py` describes the format.
- Heights come from mapped heights or floor counts where there are any; the others are estimates by kind of building. Ground level is flat, with the canal 1.1 m below it.
- The Rialto Bridge is modelled in `districts/venice.js`, not taken from this file.
