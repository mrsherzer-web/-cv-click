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
| `sat.py` | the Sentinel-2 picture -> the game frame: the reference pictures, the ground pictures the game loads (`il_sat*.jpg`, with the strip beside the sea cleaned and sand that the product clipped to white given the hue of the sand beside it), and `redness`, which tells tiled roofs from flat ones |
| `roads.py` | road selection, widths, roundabouts, heights smoothed along each road, decks lifted clear of what they cross, roads of one level that overlap in plan (merging lanes, junction mouths, roundabout rings) brought to one height -> `il_roads.ilp` |
| `bld.py` | building footprints with an ESTIMATED form and height (the data has almost no heights); tiles or a flat roof from the satellite picture; the floors of 19 buildings read from two aerial photographs; footprints lying on mapped swimming pools left out -> `il_b_<region>.ilp` |
| `clear.py` | cuts the footprints clear of the carriageways where the two sources overlap -> rewrites `il_b_<region>.ilp` |
| `land.py` | what covers the ground (forest, crops, built-up, sea, swimming pools, breakwaters ...) -> `il_land.ilp` |
| `poi.py` | localities, named junctions, viewpoints, bus stops, signals, mapped trees -> `il.json`, `il_poi.ilp` |
| `far.py` | coarse heights of the land around the map, for the far horizon -> `il_far.ilp` |
| `pack.py` | the binary container all the `.ilp` files share |
| `compare.py` | how far the game is from its sources: its rendered footprints, street lines and road heights against the source data, the height model and the satellite picture |
| `panels.py` | the comparison panels: satellite, source vector map, the game from above, and the game with the source's outlines over it, all in one frame |

Order: `ovt.py` (download) -> `dem.py` -> `roads.py` -> `bld.py <work> <out> <s2>` -> `clear.py` -> `land.py` -> `sat.py <s2> <work> <out>` -> `poi.py` -> `far.py`.

Inside the Katzir region the streets keep the slope of their hill (up to 27 % on residential streets); everywhere else a road's
height is the 30 m height model smoothed along the road. The coast of Hadera (Giv'at Olga) is a region of its own (`olga`).

Sources, licences and the attribution the game shows are listed in `SOURCES.md`.
