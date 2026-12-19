#!/usr/bin/env python3
"""Write a country's outline for the site (data/geo/<name>.geojson) from Natural Earth's 1:50m countries.

Natural Earth is in the public domain (https://www.naturalearthdata.com). The outline is simplified to about 1 km
(Douglas-Peucker, 0.01 degree) and its coordinates rounded to three decimals, which is enough to draw the country
and to tell whether a report lies inside it (scripts/update_reports.py).

Usage:
  python3 -I scripts/make_outline.py <ne_50m_admin_0_countries.geojson> Brazil data/geo/brazil.geojson
"""
import json
import sys


def perpendicular(p, a, b):
    (x, y), (x1, y1), (x2, y2) = p, a, b
    dx, dy = x2 - x1, y2 - y1
    if dx == 0 and dy == 0:
        return ((x - x1) ** 2 + (y - y1) ** 2) ** 0.5
    return abs(dy * x - dx * y + x2 * y1 - y2 * x1) / (dx * dx + dy * dy) ** 0.5


def simplify(points, tol):
    """Douglas-Peucker, iterative; keeps the first and last points."""
    if len(points) < 3:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        i, j = stack.pop()
        best, k = 0.0, None
        for m in range(i + 1, j):
            d = perpendicular(points[m], points[i], points[j])
            if d > best:
                best, k = d, m
        if k is not None and best > tol:
            keep[k] = True
            stack += [(i, k), (k, j)]
    return [p for p, kept in zip(points, keep) if kept]


def ring(r, tol):
    s = simplify(r, tol)
    s = [[round(x, 3), round(y, 3)] for x, y in s]
    if s[0] != s[-1]:
        s.append(s[0])
    return s if len(s) >= 4 else None


def main(src, name, out, tol=0.01):
    fc = json.load(open(src, encoding="utf-8"))
    feats = [f for f in fc["features"] if name in (f["properties"].get("NAME"), f["properties"].get("ADMIN"))]
    if len(feats) != 1:
        sys.exit(f"{name}: {len(feats)} features found")
    g = feats[0]["geometry"]
    polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    out_polys = []
    for poly in polys:
        rings = [ring(r, tol) for r in poly]
        if rings[0] is None:
            continue  # an islet smaller than the tolerance
        out_polys.append([r for r in rings if r is not None])
    geo = {"type": "FeatureCollection", "features": [{
        "type": "Feature",
        "properties": {"name": name, "source": "Natural Earth 1:50m admin 0 countries (public domain), simplified to about 1 km"},
        "geometry": {"type": "MultiPolygon", "coordinates": out_polys}}]}
    with open(out, "w", encoding="utf-8") as fh:
        json.dump(geo, fh, separators=(",", ":"))
    n = sum(len(r) for p in out_polys for r in p)
    print(f"{name}: {len(out_polys)} polygons, {n} points -> {out}")


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])
