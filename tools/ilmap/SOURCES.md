# Sources of the Israel map (chapters 8 and 9) and their licences

Fetched on 2026-12-23 and 2026-12-24; the strip north of the old map (Haifa, the Carmel, the coast and the roads to them) on 2026-12-29, from the same releases. Requests carried only bounding boxes and tile names: no names, photos or other personal data.

| what | source | version | licence | attribution shown in the game |
| --- | --- | --- | --- | --- |
| roads, junctions, names, one-way, bridges, surfaces, speed limits, signposted destinations | Overture Maps Foundation, theme `transportation` (built from OpenStreetMap) | release 2026-12-16.0 (OpenStreetMap planet of 2026-12-05) | ODbL 1.0 | © OpenStreetMap contributors, Overture Maps Foundation |
| building footprints | Overture Maps, theme `buildings` (OpenStreetMap + Microsoft ML Buildings) | 2026-12-16.0 | ODbL 1.0 | © OpenStreetMap contributors, Microsoft, Overture Maps Foundation |
| land use, land cover, water, coast, forests, viewpoints, bus stops, traffic signals | Overture Maps, theme `base` (OpenStreetMap; land cover derived from ESA WorldCover) | 2026-12-16.0 | ODbL 1.0 / CC BY 4.0 | © OpenStreetMap contributors, ESA WorldCover, Overture Maps Foundation |
| localities and their names | Overture Maps, theme `divisions` | 2026-12-16.0 | ODbL 1.0 | © OpenStreetMap contributors, Overture Maps Foundation |
| heights | Copernicus DEM GLO-30 (a 30 m surface model), tiles N31-N33 / E034-E035 (N33 E035 only for the far horizon north of Haifa) | 2023_1 public release on AWS | free of charge licence of the Copernicus DEM | © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved |
| aerial reference and the far ground picture | Copernicus Sentinel-2 L2A, tiles 36SXA and 36SXB, 2026-12-22 08:31 UTC, 10 m a pixel (Element 84 cloud-optimised copies on AWS) | scene S2A_36SXA_20261222_0_L2A, S2A_36SXB_20261222_0_L2A | free, full and open Copernicus data policy | Contains modified Copernicus Sentinel data 2026 |

Not reachable from the build environment (so not used): the OpenStreetMap servers themselves (Overpass, tiles, Nominatim), Geofabrik,
Wikimedia Commons, Mapillary.

## Reference photographs

Never inside the game or its assets: they were looked at and measured, and the comparison page shows some of them, resized, beside
the game's picture from the same place, each with its author and licence. All are photographs of Wikimedia Commons under free
licences, found through the index of the Google Landmarks Dataset v2 and read from its public bucket (requests carried file names only).

| photograph (Wikimedia Commons, `File:`) | author | licence | used for |
| --- | --- | --- | --- |
| PikiWiki Israel 45312 Hadera River park.JPG | Dr. Avishai Teicher | CC BY 2.5 | the power station from the river park (comparison pair) |
| PikiWiki Israel 13257 The power plant "Rabin Lights".jpg | ד"ר אבישי טייכר | CC BY 2.5 | the power station, older state with three chimneys (comparison pair) |
| PikiWiki Israel 45310 Hadera River park.JPG | Dr. Avishai Teicher | CC BY 2.5 | river park and power station (measuring) |
| PikiWiki Israel 45311 Hadera River park.JPG | Dr. Avishai Teicher | CC BY 2.5 | the footbridge from the river bank (comparison pair) |
| PikiWiki Israel 33322 Hadera River Park.JPG | Dr. Avishai Teicher | CC BY 2.5 | river park (measuring) |
| PikiWiki Israel 33328 Hadera River Park.JPG | Dr. Avishai Teicher | CC BY 2.5 | river park (measuring) |
| PikiWiki Israel 33326 Hadera River Park.JPG | Dr. Avishai Teicher | CC BY 2.5 | river park (measuring) |
| נחל חדרה 2.jpg | Yitzhak Marmelstein | CC BY-SA 4.0 | the arch footbridge from above (comparison pair, measuring) |
| PikiWiki Israel 46685 Geography of Israel.JPG | liroy levi | CC BY 2.5 | the footbridge, front (comparison pair, measuring) |
| Great Synagogue (Hadera) (1).JPG | Avi1111 dr. avishai teicher | Attribution or CC BY-SA 4.0 | Great Synagogue, front (comparison pair, measuring) |
| Hadera's Great Synagogue.jpg | Michael Jacobson | CC BY-SA 3.0 or CC BY-SA 2.5 | Great Synagogue with its stepped plaza (comparison pair) |
| בחזית מוזיאון החאן חדרה.JPG | Dglick5 | CC BY-SA 3.0 | synagogue and the Khan gate (comparison pair) |
| החאן בחדרה.jpg | אייל דואר | CC BY-SA 3.0 | the synagogue's side wall from the Khan court (measuring) |
| WikiAir IL-13-02 133.JPG | Oyoyoy | CC BY-SA 3.0 | aerial of Giv'at Olga, 2013 (comparison pair; floors, roofs, the palm avenue) |
| WikiAir IL-13-02 134.JPG | Oyoyoy | CC BY-SA 3.0 | aerial of Olga's shore and hotel, 2013 (comparison pair; floors) |
| WikiAir IL-13-02 095.JPG | Oyoyoy | CC BY-SA 3.0 | aerial from the east, 2013 (looked at only) |
| PikiWiki Israel 5015 givat olga beach.jpg | אבישי טייכר | CC BY 2.5 | Olga beach with the chimneys (looked at only) |
| PikiWiki Israel 30019 Givat Olga.jpg | Dr. Avishai Teicher | CC BY 2.5 | Olga beach (looked at only) |
| אקו פארק חדרה.jpg | ניר ודל | CC BY-SA 4.0 | Eco Park (looked at only) |
| Ecopark4.jpg | ניר ודל | CC BY-SA 4.0 | Eco Park (looked at only) |
| PikiWiki Israel 15144 "Technoda" in Hadera.JPG | ד"ר אבישי טייכר | CC BY 2.5 | Technoda (looked at only) |

What was searched: the Google Landmarks Dataset v2 index (129 pictures of Hadera, Giv'at Olga, the river park, Wadi Ara and Karkur;
none of Katzir) and the YFCC100M index of Flickr photographs, by coordinates and by words (34 photographs round Katzir, all of
people, so none was used). **No freely licensed street-level photograph of Katzir was found**: Katzir is compared with the map
sources, the satellite picture and the height model only.

## What the photographs and the satellite picture changed

- The power station "Orot Rabin": the outlines are the map's; the height of each chimney was checked by its shadow in the Sentinel-2
  picture (2026-12-22 08:32 UTC). Three fit the 250 m and 300 m of the map data; the southern one is mapped as 300 m and its shadow
  gives about 250 m, so it is built 250 m. Boiler houses, conveyors, the coal pier and the ship were placed by measuring the photographs
  and the satellite picture. The long white halls on the north bank are newer than the photographs.
- The arch footbridge of the river park (67 m): arch springs 1.4 m above the deck, crown 16.2 m, a hanger every 3.5 m, white end blocks.
- The Great Synagogue: tower 9.8 x 7.2 x 14.6 m, wings 8.6 m, window rows, the arch and the verse over it. The place of the Khan's gate
  is good to a few metres only.
- Hadera's coast: the floors of 19 buildings were read from the two aerials of 2013 (`MEASURED` in `bld.py`), good to about one floor
  in ten; a footprint without a class that lies on a mapped swimming pool is left out (10 in all regions). Four towers of 25 floors
  on the shore are newer than the aerials.
- Roofs: `sat.redness` tells clay tiles from flat roofs by the colour of the 10 m picture over each footprint and its neighbours;
  the threshold was checked against aerial 133, where the rows of tiled houses and the flat roofs come out apart.
- The strip of land beside the sea is tinted by the water in a 10 m picture: the game's ground picture takes the colour of the ground
  behind it there, and breakwaters are stone (`sat.shore`). The comparison panels use the untouched satellite picture.
- The true-colour product clips over dry, bright sand, so a beach comes out pure white (57 % of the sand pixels of Tel Aviv). In the
  game's ground picture such sand takes the hue of the bright sand that was not clipped (`sat.sand_hue`, `sat.pale`: about RGB
  254, 218, 143 along this coast, averaged with a region's own where it has enough of it). The comparison panels are untouched.
- Errors of the 30 m height model seen in the photographs and left as they are: in front of the synagogue the model falls about 3.9 m
  over 27 m where the photographs show level terraces; at the footbridge's south end the model has a gap of about 2 m; the crest of
  the river's north bank is 11 to 13 m in the model and about 16 m by the photograph.

## How far the game is from its sources (`compare.py`, the game's own geometry rendered from above)

| | Katzir, 2.56 x 1.92 km | Hadera centre and industrial zone, 3.2 x 3.84 km | Hadera's coast (Giv'at Olga), 1.92 x 1.28 km |
| --- | --- | --- | --- |
| source footprints | 2,536 | 5,747 | 615 |
| built area, source / game (m2) | 424,006 / 416,678 | 1,828,376 / 1,827,884 | 146,629 / 150,775 |
| overlap of the two (IoU) | 0.924 | 0.953 | 0.932 |
| source area covered by the game | 95.2 % | 97.6 % | 97.8 % |
| mean offset of the buildings | 0.01 m | 0.00 m | 0.01 m |
| streets measured | 36.43 km | 112.15 km | 12.71 km |
| street line to source line: median / 95 % / max | 0.00 / 0.03 / 0.2 m | 0.00 / 0.01 / 0.2 m | 0.00 / 0.01 / 0.2 m |
| road height to the 30 m height model: RMS / 95 % / max | 1.0 / 2.11 / 5.0 m | 0.76 / 1.53 / 4.4 m | 0.59 / 1.14 / 3.1 m |
| best fit to the satellite picture (10 m a pixel) | 0.6 m east, 2.3 m south | 2.5 m east, 2.4 m south | 1.5 m east, 3.3 m south |

Inside the village of Katzir itself: RMS 0.66 m, 95 % within 1.31 m, max 2.6 m; HaShedema street (705 m): mean -0.08 m, max 1.5 m.
These numbers compare the game with its sources. They do not prove the sources: of 8,991 m of residential streets in Katzir, 4,967 m
carry no name in the data, and building heights and forms are estimates almost everywhere.
