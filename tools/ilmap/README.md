# The Israel map pipeline (chapter 8, "BACK HOME")

Nothing in this folder is loaded by the game. These are the tools that turn public map data into the files under
`assets/il/` which the game's Israel world (`src/heist/il*.js`) loads by region.

| file | what it does |
| --- | --- |
| `ovt.py` | reads Overture Maps GeoParquet by bounding box straight from its public bucket (HTTP range requests; only a bounding box is ever sent) |
| `geo.py` | the projection (Israel Transverse Mercator, EPSG:2039) and the game frame: `x = E - 200000`, `z = 700000 - N`, `y` = metres above sea level, 1 unit = 1 metre |
| `graph.py` | the drivable road graph: every segment cut at its connectors, with class, names, one-way, bridge / tunnel / link, level, surface, speed limit |
| `view.py` | draws the raw vector data of a box as a plain map (the vector half of the comparison sheets) |

Sources, licences and the attribution the game shows are listed in `SOURCES.md`.
