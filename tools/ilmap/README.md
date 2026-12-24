# The Israel map pipeline (chapter 8, "BACK HOME")

Nothing in this folder is loaded by the game. These are the tools that turn public map data into the files under
`assets/il/` which the game's Israel world (`src/heist/il*.js`) loads by region.

| file | what it does |
| --- | --- |
| `ovt.py` | reads Overture Maps GeoParquet by bounding box straight from its public bucket (HTTP range requests; only a bounding box is ever sent) |
| `geo.py` | the projection (Israel Transverse Mercator, EPSG:2039) and the game frame: `x = E - 200000`, `z = 700000 - N`, `y` = metres above sea level, 1 unit = 1 metre |
| `graph.py` | the drivable road graph: every segment cut at its connectors, with class, names, one-way, bridge / tunnel / link, level, surface, speed limit |
| `view.py` | draws the raw vector data of a box as a plain map (the vector half of the comparison sheets) |

| `regions.py` | the regions kept at 1:1 with every street and building (Katzir, Hadera, ...) and their boxes |
| `dem.py` | the Copernicus height tiles -> one 30 m grid in the game frame (`il_dem.ilp`) |
| `sat.py` | the Sentinel-2 picture -> the game frame (the reference pictures and the far ground texture) |
| `roads.py` | road selection, widths, roundabouts, heights smoothed along each road, decks lifted clear of what they cross, roads of one level that overlap in plan (merging lanes, junction mouths, roundabout rings) brought to one height -> `il_roads.ilp` |
| `bld.py` | building footprints with an ESTIMATED form and height (the data has almost no heights) -> `il_b_<region>.ilp` |
| `clear.py` | cuts the footprints clear of the carriageways where the two sources overlap -> rewrites `il_b_<region>.ilp` |
| `land.py` | what covers the ground (forest, crops, built-up, sea ...) -> `il_land.ilp` |
| `poi.py` | localities, named junctions, viewpoints, bus stops, signals, mapped trees -> `il.json`, `il_poi.ilp` |
| `far.py` | coarse heights of the land around the map, for the far horizon -> `il_far.ilp` |
| `pack.py` | the binary container all the `.ilp` files share |

Order: `ovt.py` (download) -> `dem.py` -> `sat.py` -> `roads.py` -> `bld.py` -> `clear.py` -> `land.py` -> `poi.py` -> `far.py`.

Sources, licences and the attribution the game shows are listed in `SOURCES.md`.
