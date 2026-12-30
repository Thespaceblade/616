# Culver University (University of Toronto)

`campus.json`: the University of Toronto round King's College Circle, where *The Incredible Hulk* (2008) filmed Culver University. The lawn and ring road, the five landmark buildings part by part, the other buildings, streets, paths, lawns, hedges, trees, lamps and benches, the city behind, and the lie of the ground. The film puts Culver in Virginia. This is the real place in Toronto.

- Map: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/), downloaded through Overpass. This file is a derived database under the same licence.
- Building heights and ground levels: [3D Massing](https://open.toronto.ca/dataset/3d-massing/) (2016), City of Toronto. Contains information licensed under the [Open Government Licence – Toronto](https://open.toronto.ca/open-data-license/).
- Made by `py tools/culver/fetch.py`, then `py tools/culver/build.py` (needs numpy, shapely). `build.py` describes the format.
- The Front Campus was dug up and laid out afresh from 2019. So the lawn, the ring road and the trees on them are the map as it stood in June 2014, the nearest to 2007 with enough drawn on it. The landmarks' parts, and the paths and trees elsewhere, are today's map.
- Heights: 114 of the 122 plain buildings are measured by the city, one is from its storeys, and seven small ones are a guess. The landmarks use the heights and roof shapes in the map.
- Trees: 532, all mapped. 46 have a mapped height, and the rest get one of the usual size for a grown tree here.

## What is judged

- The ground is one smooth sheet through 50 of the city's building levels near the lawn. It is within 0.4 m of them on average, and 1.2 m at worst. It falls about 1.7 m for each 100 m to the south-east, as the campus does.
- Widths of roads and paths, where the map gives none.
- The City's street tree list was not used, because it is published without a licence.
