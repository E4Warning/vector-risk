#!/usr/bin/env python3
"""Writes the page of each place, <place>/index.html, so that every place has an address that works on GitHub Pages
(e4warning.github.io/vector-risk/barcelona/ and so on). The pages are shells: the content comes from assets/e4w.js
(the places, their texts and where their data are published) and assets/place.js.

Run it after adding a place to E.PLACES in assets/e4w.js (and to PAGES below):
  python3 -I scripts/make_pages.py
"""
from html import escape
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
SITE = "E4Warning Vector Risk Portals"

# id, the page's title, its description for search engines and link previews
PAGES = [
    ("barcelona", "Barcelona", "Daily estimates of the tiger mosquito in Barcelona, this season and the one before, and the street-level map of the year."),
    ("attica", "Attica", "Daily estimates of the tiger mosquito in Attica, Greece, from smart traps and the weather."),
    ("spain", "Spain", "Daily estimates of the probability that the tiger mosquito is reported through Mosquito Alert across Spain, from a model of Mosquito Alert's reports and AEMET's weather."),
    ("catalonia", "Catalonia", "Daily estimates of the tiger mosquito across Catalonia, from a smart-trap model fitted to smart traps located in Barcelona municipality and Girona province and the weather of Catalonia's weather cells."),
    ("girona", "Girona", "Daily estimates of the tiger mosquito across the province of Girona, from a smart-trap model fitted to smart traps located in Barcelona municipality and Girona province and the weather of the province's weather cells."),
    ("jamaica", "Jamaica", "Daily estimates of Aedes mosquitoes in Jamaica from one smart trap near Spanish Town and the weather, across the whole island by weather cell, not yet for decisions, and every Mosquito Alert report from Jamaica so far."),
    ("brazil", "Brazil", "Mosquito Alert reports from Brazil: adult mosquitoes, bites and breeding sites, with first estimates of Aedes mosquitoes for Brasília, Rio de Janeiro and São Paulo."),
    ("brasilia", "Brasília", "First daily estimates of Aedes mosquitoes in Brasília, Brazil, from the weather and two smart traps that ran in four Brazilian cities, not yet for decisions, and every Mosquito Alert report from around the city so far."),
    ("rio-de-janeiro", "Rio de Janeiro", "First daily estimates of Aedes mosquitoes in Rio de Janeiro, Brazil, from the weather and two smart traps that ran in four Brazilian cities, not yet for decisions, and every Mosquito Alert report from around the city so far."),
    ("sao-paulo", "São Paulo", "First daily estimates of Aedes mosquitoes in São Paulo, Brazil, from the weather and two smart traps that ran in four Brazilian cities, not yet for decisions, and every Mosquito Alert report from around the city so far."),
    ("kingston", "Kingston", "Mosquito Alert reports from around Kingston, Jamaica: adult mosquitoes, bites and breeding sites; model estimates once there are enough reports."),
]

TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}: {site}</title>
  <meta name="description" content="{desc}">
  <link rel="icon" type="image/png" href="../assets/img/favicon.png">
  <link rel="stylesheet" href="../assets/vendor/leaflet/leaflet.css">
  <link rel="stylesheet" href="../assets/e4w.css">
</head>
<body data-root="../" data-place="{id}">
  <!-- Written by scripts/make_pages.py; the content comes from ../assets/e4w.js and ../assets/place.js. -->
  <main id="place"><p class="sub">Loading…</p></main>
  <noscript><p style="max-width:40rem;margin:1rem auto;padding:0 1rem">This site needs JavaScript to read the estimates.</p></noscript>

  <script src="../assets/vendor/d3.min.js"></script>
  <script src="../assets/vendor/plot.umd.min.js"></script>
  <script src="../assets/vendor/leaflet/leaflet.js"></script>
  <script src="../assets/e4w.js"></script>
  <script src="../assets/place.js"></script>
</body>
</html>
"""


def main():
    for pid, title, desc in PAGES:
        html = TEMPLATE.format(id=pid, title=escape(title), site=SITE, desc=escape(desc))
        out = REPO / pid / "index.html"
        out.parent.mkdir(exist_ok=True)
        out.write_text(html, encoding="utf-8")
        print("wrote", out.relative_to(REPO))


if __name__ == "__main__":
    main()
