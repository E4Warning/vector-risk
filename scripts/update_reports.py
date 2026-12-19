#!/usr/bin/env python3
"""Mosquito Alert reports for the places still in preparation: Brazil, Rio de Janeiro, São Paulo and Kingston.

Pulls the reports of Aedes aegypti (Mosquito Alert's taxon 113) and Aedes albopictus (112) from the Mosquito Alert
API with the nowcast pipeline's downloader (scripts/download_malert_internal.py in the repository
nowcasting-urban-mosquitoes, which reads its own access token), keeps the reports that the regional portals keep, and
writes one public file per place, data/reports/<place>.json.

What is kept (the regional portals' rule): reports that Mosquito Alert has published and whose final identification
is by its experts, or by its AI with high confidence. Each report becomes the day it was made (local time), its
position rounded to three decimals of a degree (about 100 m), its species and whether the identification is the
experts' or the AI's. Nothing that identifies a report or a participant is written.

Usage (from the repository's root):
  python3 -I scripts/update_reports.py [--pipeline PATH] [--end YYYY-MM-DD] [--keep-raw]

--pipeline  the nowcast pipeline's clone (default ~/research/nowcasting-urban-mosquitoes); its Python environment
            (.venv) has the Mosquito Alert client.
--end       reports made before this day are pulled (default: tomorrow, so that today's are in).
--keep-raw  keep the raw downloads (in a temporary folder outside the repository; deleted by default).
"""
import argparse
import csv
import datetime as dt
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
TAXA = {"113": "aegypti", "112": "albopictus"}

# Each pull is one circle of the API (centre, radius); a place is a pull narrowed to a country's outline or to a
# circle around a city centre (public coordinates).
PULLS = {
    "brazil": {"lat": -14.24, "lon": -51.93, "dist_m": 2_500_000},
    "jamaica": {"lat": 18.11, "lon": -77.30, "dist_m": 160_000},
}
PLACES = {
    "brazil": {"name": "Brazil", "pull": "brazil", "outline": "data/geo/brazil.geojson",
               "area": "Brazil (inside its outline from Natural Earth, simplified to about 1 km)"},
    "rio-de-janeiro": {"name": "Rio de Janeiro", "pull": "brazil", "centre": [-22.9068, -43.1729], "radius_km": 40,
                       "area": "within 40 km of the centre of Rio de Janeiro", "context": "brazil"},
    "sao-paulo": {"name": "São Paulo", "pull": "brazil", "centre": [-23.5505, -46.6333], "radius_km": 40,
                  "area": "within 40 km of the centre of São Paulo", "context": "brazil"},
    "kingston": {"name": "Kingston", "pull": "jamaica", "centre": [17.9714, -76.7930], "radius_km": 25,
                 "area": "within 25 km of the centre of Kingston", "context": "jamaica"},
}
# The country around a city, for a sentence on the city's page ("N such reports in Brazil so far").
CONTEXT = {"brazil": {"name": "Brazil", "place": "brazil"},
           "jamaica": {"name": "Jamaica", "pull": "jamaica"}}
RULE = ("Reports published by Mosquito Alert whose final identification is by its experts, or by its AI with high "
        "confidence; positions rounded to three decimals of a degree (about 100 m).")


def yes(v):
    return str(v).strip().lower() in ("true", "1")


def km(lat1, lon1, lat2, lon2):
    r = 6371.0088
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def in_ring(x, y, ring):
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def in_outline(lon, lat, polys):
    for poly in polys:
        if in_ring(lon, lat, poly[0]) and not any(in_ring(lon, lat, hole) for hole in poly[1:]):
            return True
    return False


def pull(python, downloader, raw, key, taxon, end):
    p = PULLS[key]
    out = raw / f"{key}_{taxon}.csv"
    env = dict(os.environ, MALERT_START_DATE="2014-01-01", MALERT_END_DATE=end, MALERT_LON=str(p["lon"]),
               MALERT_LAT=str(p["lat"]), MALERT_DIST_M=str(p["dist_m"]), MALERT_TAXON_ID=taxon, MALERT_OUT=str(out))
    with open(raw / "pull.log", "a") as log:
        status = subprocess.run([python, "-I", str(downloader)], env=env, stdout=log, stderr=log).returncode
    if status != 0 or not out.exists():
        sys.exit(f"the pull {key}, taxon {taxon} failed (status {status}; log in {raw})")
    with open(out, newline="", encoding="utf-8") as fh:
        return list(csv.DictReader(fh))


def keep_rows(rows):
    seen, out = set(), []
    for r in rows:
        if r.get("uuid") in seen:
            continue
        seen.add(r.get("uuid"))
        taxon = str(r.get("result_taxon_id") or "")
        src = r.get("result_source") or ""
        try:
            lon, lat = float(r["lon"]), float(r["lat"])
        except (TypeError, ValueError):
            continue
        if taxon not in TAXA or not yes(r.get("published")):
            continue
        if not (src == "expert" or (src == "ai" and yes(r.get("result_is_high_confidence")))):
            continue
        local = str(r.get("created_at_local") or "")[:10]
        day = local if re.fullmatch(r"\d{4}-\d{2}-\d{2}", local) else str(r.get("created_at") or "")[:10]
        out.append({"date": day, "lon": lon, "lat": lat, "species": TAXA[taxon], "source": src})
    return out


def place_file(key, spec, rows, pulled, end):
    polys = None
    if spec.get("outline"):
        g = json.load(open(REPO / spec["outline"], encoding="utf-8"))["features"][0]["geometry"]
        polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    sel = []
    for r in rows:
        if polys is not None and not in_outline(r["lon"], r["lat"], polys):
            continue
        if spec.get("centre") and km(r["lat"], r["lon"], *spec["centre"]) > spec["radius_km"]:
            continue
        sel.append([r["date"], round(r["lon"], 3), round(r["lat"], 3), r["species"], r["source"]])
    sel.sort()
    by_year = {}
    for d, _, _, sp, _ in sel:
        y = by_year.setdefault(d[:4], {s: 0 for s in TAXA.values()})
        y[sp] += 1
    info = {
        "place": key, "name": spec["name"], "area": spec["area"],
        "area_shape": ({"outline": spec["outline"]} if not spec.get("centre") else
                       {"centre": spec["centre"], "radius_km": spec["radius_km"]}),
        "pulled": pulled, "reports_before": end,
        "source": "Mosquito Alert (https://www.mosquitoalert.com)", "rule": RULE,
        "reports": len(sel),
        "by_species": {s: sum(1 for x in sel if x[3] == s) for s in TAXA.values()},
        "by_source": {s: sum(1 for x in sel if x[4] == s) for s in ("expert", "ai")},
        "first_day": sel[0][0] if sel else None, "last_day": sel[-1][0] if sel else None,
        "by_year": dict(sorted(by_year.items())),
        "columns": ["date", "lon", "lat", "species", "source"], "rows": sel,
    }
    path = REPO / "data" / "reports" / f"{key}.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(info, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    return path, len(sel)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--pipeline", default=str(Path.home() / "research" / "nowcasting-urban-mosquitoes"))
    ap.add_argument("--end", default=(dt.date.today() + dt.timedelta(days=1)).isoformat())
    ap.add_argument("--keep-raw", action="store_true")
    a = ap.parse_args()
    pipe = Path(a.pipeline).expanduser()
    downloader = pipe / "scripts" / "download_malert_internal.py"
    python = pipe / ".venv" / "bin" / "python3"
    for f in (downloader, python):
        if not f.exists():
            sys.exit(f"not found: {f}")
    raw = Path(tempfile.mkdtemp(prefix="ma_reports_"))
    pulled = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    try:
        rows = {k: [] for k in PULLS}
        for k in PULLS:
            for taxon in TAXA:
                rows[k] += pull(python, downloader, raw, k, taxon, a.end)
        kept = {k: keep_rows(v) for k, v in rows.items()}
        counts = {}
        for key, spec in PLACES.items():
            path, n = place_file(key, spec, kept[spec["pull"]], pulled, a.end)
            counts[key] = n
            print(f"{key}: {n} reports -> {path.relative_to(REPO)}")
        # Jamaica as a whole: every kept report of the Jamaica pull (the circle holds no other country's land)
        counts["jamaica"] = len(kept["jamaica"])
        for key, spec in PLACES.items():
            c = spec.get("context")
            if not c:
                continue
            path = REPO / "data" / "reports" / f"{key}.json"
            info = json.load(open(path, encoding="utf-8"))
            info["context"] = {"name": CONTEXT[c]["name"], "reports": counts[CONTEXT[c].get("place", c)]}
            with open(path, "w", encoding="utf-8") as fh:
                json.dump(info, fh, ensure_ascii=False, indent=1)
                fh.write("\n")
    finally:
        if a.keep_raw:
            print(f"raw downloads kept in {raw}")
        else:
            shutil.rmtree(raw, ignore_errors=True)


if __name__ == "__main__":
    main()
