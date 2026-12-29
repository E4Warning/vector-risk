#!/bin/bash
# Makes the boundaries of the home page's two maps, assets/geo/europe.json and assets/geo/americas.json (TopoJSON),
# simplified for the maps' scales with mapshaper. Run it after changing a place's area or the maps' panels:
#   scripts/make_geo.sh <directory with the sources>
# The directory holds, under these names (README.md says where each comes from and its licence):
#   ne_10m_admin_0_countries.geojson, ne_50m_admin_0_countries.geojson   Natural Earth 5.1.2 (natural-earth-vector, geojson/)
#   geoBoundaries-ESP-ADM0_simplified.geojson, geoBoundaries-BRA-ADM0_simplified.geojson   geoBoundaries (gbOpen)
#   catalonia_municipalities.geojson    the Catalonia portal's data/geo/municipalities.geojson (ICGC)
#   attica_area.geojson                 the Attica portal's data/geo/area.geojson
#   southeast_jamaica_area.geojson      the parishes of Kingston, St. Andrew, St. Catherine and St. Thomas, merged (Jamaica's
#                                       Social Development Commission, 2024, through OCHA)
# MAPSHAPER may name another mapshaper; by default the version these files were made with.
set -euo pipefail
IN=$(cd "${1:?the directory with the sources}" && pwd)
OUT=$(cd "$(dirname "$0")/.." && pwd)/assets/geo
M=${MAPSHAPER:-"npx --yes mapshaper@0.6.121"}
Q="-quiet"
CATBOX=-0.9,40.2,4.3,43.2          # what the Catalonia panel can show, in either layout (assets/home.js)
RSBOX=-48.6,-26.0,-41.4,-20.6      # what the Rio de Janeiro and Sao Paulo panel can show, in either layout
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
mkdir -p "$OUT"
cd "$T"

# The municipalities of Catalonia: only their polygons (a few are collections with the lines of tiny islets), with
# their code and name
python3 -I - "$IN/catalonia_municipalities.geojson" munis.json <<'PY'
import json, sys
src, dst = sys.argv[1], sys.argv[2]
g = json.load(open(src, encoding="utf-8"))
out = []
for f in g["features"]:
    gm = f["geometry"]
    polys = []
    for p in gm["geometries"] if gm["type"] == "GeometryCollection" else [gm]:
        if p["type"] == "Polygon":
            polys.append(p["coordinates"])
        elif p["type"] == "MultiPolygon":
            polys.extend(p["coordinates"])
    if not polys:
        raise SystemExit("no polygon in " + f["properties"]["muni"])
    geom = {"type": "Polygon", "coordinates": polys[0]} if len(polys) == 1 else {"type": "MultiPolygon", "coordinates": polys}
    out.append({"type": "Feature", "properties": {"muni": f["properties"]["muni"], "name": f["properties"]["name"]}, "geometry": geom})
json.dump({"type": "FeatureCollection", "features": out}, open(dst, "w", encoding="utf-8"))
PY

# --- the places ---
# Catalonia, the province of Girona (municipal codes 17...) and Barcelona (080193), from the same municipalities:
# snapped and their slivers filled, simplified together, then dissolved, so that their shared edges match.
$M $Q -i munis.json snap-interval=0.0003 -clean gap-fill-area=0.5km2 -simplify interval=120 keep-shapes \
  -o format=geojson munis_s.json
$M $Q -i munis_s.json -dissolve -filter-islands min-area=0.02km2 -o format=geojson catalonia.json
$M $Q -i munis_s.json -filter 'muni.slice(0,2)=="17"' -dissolve -filter-islands min-area=0.02km2 -o format=geojson girona.json
$M $Q -i munis_s.json -filter 'muni=="080193"' -explode -filter '$.area > 50000' -dissolve -o format=geojson barcelona.json
# Spain: the whole country, with the Balearic and Canary Islands, Ceuta and Melilla
$M $Q -i "$IN/geoBoundaries-ESP-ADM0_simplified.geojson" -simplify interval=1800 keep-shapes -o format=geojson spain.json
# Spain around Catalonia, in more detail, for the Catalonia panel
$M $Q -i "$IN/geoBoundaries-ESP-ADM0_simplified.geojson" -clip bbox=$CATBOX -simplify interval=300 keep-shapes \
  -o format=geojson spain_cat.json
# Greece: the whole country (Natural Earth 1:10m)
$M $Q -i "$IN/ne_10m_admin_0_countries.geojson" -filter 'ADM0_A3=="GRC"' -filter-fields -simplify interval=1800 keep-shapes \
  -o format=geojson greece.json
# Attica, as its portal draws it (geoBoundaries' Attica, without Kythira and Antikythera)
$M $Q -i "$IN/attica_area.geojson" -simplify interval=250 keep-shapes -o format=geojson attica.json
# Brazil: the whole country; and around Rio de Janeiro and Sao Paulo in more detail
$M $Q -i "$IN/geoBoundaries-BRA-ADM0_simplified.geojson" -simplify interval=4500 keep-shapes -o format=geojson brazil.json
$M $Q -i "$IN/geoBoundaries-BRA-ADM0_simplified.geojson" -clip bbox=$RSBOX -simplify interval=500 keep-shapes \
  -o format=geojson brazil_rs.json
# Jamaica (Natural Earth 1:10m: geoBoundaries' outline of Jamaica is traced from a raster map)
$M $Q -i "$IN/ne_10m_admin_0_countries.geojson" -filter 'ADM0_A3=="JAM"' -filter-fields -simplify interval=200 keep-shapes \
  -o format=geojson jamaica.json
# South East Jamaica: its four parishes
$M $Q -i "$IN/southeast_jamaica_area.geojson" -filter-fields -simplify interval=200 keep-shapes -o format=geojson \
  southeast_jamaica.json

# --- the land around them (Natural Earth), without the places' countries, whose own outlines are drawn instead ---
$M $Q -i "$IN/ne_50m_admin_0_countries.geojson" -clip bbox=-27,0,32,49 -dissolve -simplify interval=3500 keep-shapes \
  -erase spain.json -erase greece.json -filter-slivers min-area=40km2 -o format=geojson land_eu.json
$M $Q -i "$IN/ne_50m_admin_0_countries.geojson" -clip bbox=-101,-58,-4,27 -dissolve -simplify interval=4500 keep-shapes \
  -erase brazil.json -erase jamaica.json -filter-slivers min-area=80km2 -o format=geojson land_am.json
$M $Q -i "$IN/ne_10m_admin_0_countries.geojson" -clip bbox=$CATBOX -dissolve -simplify interval=300 keep-shapes \
  -erase spain_cat.json -erase catalonia.json -filter-slivers min-area=1km2 -o format=geojson land_cat.json

# --- one TopoJSON file for each map, its layers sharing their edges ---
$M $Q -i combine-files land_eu.json spain.json catalonia.json girona.json barcelona.json greece.json attica.json \
  land_cat.json spain_cat.json -rename-layers land,spain,catalonia,girona,barcelona,greece,attica,land_cat,spain_cat \
  -o format=topojson quantization=100000 "$OUT/europe.json"
$M $Q -i combine-files land_am.json brazil.json brazil_rs.json jamaica.json southeast_jamaica.json \
  -rename-layers land,brazil,brazil_rs,jamaica,southeast-jamaica \
  -o format=topojson quantization=100000 "$OUT/americas.json"
ls -l "$OUT"
