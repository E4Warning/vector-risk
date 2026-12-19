# E4Warning Vector Risk Portals

An overview of the mosquito nowcasts of the [E4Warning](https://www.e4warning.eu) project:
<https://e4warning.github.io/vector-risk/>.

The home page shows every place on a map and in a card, grouped by country: its status, today's estimate and the
last 30 days, read live from the place's own portal. Each place also has a page of its own. The menu groups the
places by country and, within a country, goes from the largest area to the smallest:

| Country | Place | Status | Page | Where its estimates come from |
|---|---|---|---|---|
| Spain | Spain (every municipality) | Operational | `spain/` | Mosquito Alert's model for Spain, [MosquitoAlertES](https://github.com/Mosquito-Alert/MosquitoAlertES), and its [daily report](https://labs.mosquitoalert.com/MosquitoAlertES/daily_report.html) |
| | Girona | Operational | `girona/` | the [Girona portal](https://labs.mosquitoalert.com/girona-nowcast/) |
| | Barcelona | Operational | `barcelona/` | the [Barcelona portal](https://labs.mosquitoalert.com/barcelona-nowcast/) and its data files |
| Greece | Attica | Operational | `attica/` | the [Attica portal](https://labs.mosquitoalert.com/attica-nowcast/) |
| Jamaica | Jamaica | Experimental | `jamaica/` | the [Jamaica portal](https://labs.mosquitoalert.com/jamaica-nowcast/); and every Mosquito Alert report from Jamaica, from the portal's data |
| | Kingston | In preparation | `kingston/` | the Mosquito Alert reports within 25 km of the city centre, from the Jamaica portal's data (no model estimates yet) |
| Brazil | Brazil, Rio de Janeiro, São Paulo | In preparation | `brazil/`, `rio-de-janeiro/`, `sao-paulo/` | [Mosquito Alert](https://www.mosquitoalert.com) reports so far (no model estimates yet) |

The site copies no estimates: every page reads them from their source when it opens, so it always shows each
portal's newest issue. Only the Mosquito Alert reports of the places in preparation in Brazil are kept here, as small
public files.

## Layout

```
index.html                 the home page
<place>/index.html         one page per place (written by scripts/make_pages.py)
assets/e4w.js              shared: the places and where their data are, formats, loading, header and footer, charts
assets/home.js             the home page: the two maps and the cards
assets/place.js            a place's page: its estimates, or its Mosquito Alert reports
assets/spain.js            Spain's page: the map of municipalities or of the 1 km grid, and the daily series
assets/e4w.css             the look (that of the portals, with E4Warning's logo)
assets/vendor/             d3 7.9.2, Observable Plot 0.6.19 and Leaflet 1.9.4, with their licences
assets/img/                E4Warning's logo and the funders' logos
data/reports/<place>.json  Mosquito Alert reports of the places in preparation in Brazil (scripts/update_reports.py)
data/geo/brazil.geojson    Brazil's outline, from Natural Earth (public domain), simplified (scripts/make_outline.py)
```

## The Mosquito Alert reports

**Jamaica and Kingston.** The two pages read every Mosquito Alert report from Jamaica that the Jamaica portal counts
(adult mosquitoes, bites and breeding sites, identified or not) from a file published with the portal's data,
`data/reports_ma.csv` (set in `E.FEEDS` in `assets/e4w.js`): each report's day, its position rounded to two decimals
of a degree (about 1 km), its type, whether it has been validated and, for an adult, its species and who identified
it. `reports_ma.json`, beside it, gives the day the reports were read. Kingston's page keeps the reports within 25 km
of the city centre. Nothing is kept here. To try the pages on your own computer with another file of the same form,
add `?feed=<address of the file>` to the page's address (the public site ignores it).

**Brazil, Rio de Janeiro and São Paulo.** `data/reports/<place>.json` holds the Mosquito Alert reports of *Aedes
aegypti* and *Aedes albopictus* in Brazil and within 40 km of the centres of Rio de Janeiro and São Paulo. Kept are the
reports that Mosquito Alert has published and whose final identification is by its experts, or by its AI with high
confidence. Each report is kept as its day, its position rounded to three decimals of a degree (about 100 m), its
species and whether the identification is the experts' or the AI's; nothing that identifies a report or a participant
is kept. Each file also gives the counts, the first and newest days, and when the reports were read.

To read them again (this needs a clone of the nowcast pipeline, whose downloader and access to the Mosquito Alert API
the script uses; neither is part of this repository):

```
python3 -I scripts/update_reports.py            # options: --pipeline PATH, --end YYYY-MM-DD, --keep-raw
```

## Adding a place

1. Add it to `E.PLACES` in `assets/e4w.js` (its status, where its portal and data are, its texts).
2. Add it to its country in `E.COUNTRIES`, in the same file, where it falls from the largest area to the smallest (a
   region before its cities); this places it in the menu and among the home page's cards. A new country gets an
   entry of its own.
3. Add it to `PAGES` in `scripts/make_pages.py` and run `python3 -I scripts/make_pages.py`.
4. For a place in preparation, add it to `PLACES` in `scripts/update_reports.py` and run that script, or, if its
   portal publishes its Mosquito Alert reports as Jamaica's does, give it a `feed`.

## Running it locally

```
python3 -m http.server 8000
```

and open <http://localhost:8000/>. Pushing to `main` publishes the site on GitHub Pages
(`.github/workflows/pages.yml`).

## Libraries, maps and data

- [d3](https://d3js.org) (ISC), [Observable Plot](https://observablehq.com/plot/) (ISC) and
  [Leaflet](https://leafletjs.com) (BSD 2-Clause), in `assets/vendor/`.
- Spain's page loads [Mapbox GL JS](https://docs.mapbox.com/mapbox-gl-js/) 2.15 (with Mapbox tiles of Spain's
  municipalities), [chroma.js](https://gka.github.io/chroma.js/) 2.4.2, and
  [georaster](https://github.com/GeoTIFF/georaster) 1.6.0 with
  [georaster-layer-for-leaflet](https://github.com/GeoTIFF/georaster-layer-for-leaflet) 3.10.0, from their CDNs.
- Background maps: Esri's light grey map and world imagery; for Barcelona, the grey map of the Institut Cartogràfic i
  Geològic de Catalunya.
- Estimates: those of each portal or feed, under their own terms (the Barcelona portal's data are under CC BY 4.0). Reports:
  Mosquito Alert.

## Licence

The site's code is under the GNU General Public License v3 (`LICENSE`).

## Funding

E4Warning has received funding from the European Union's Horizon Europe programme (grant agreement 101086640). The
nowcasts also draw on the European Research Council's grant 853271 (Horizon 2020).

## Use of AI tools

Anthropic's Claude large language models were used, under the direction and supervision of the authors, as an
assistant for writing and reviewing the code of this site. Its content was specified, reviewed and verified by the
authors, who take full responsibility for it.
