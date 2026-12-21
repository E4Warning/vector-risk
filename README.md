# E4Warning Vector Risk Portals

An overview of the mosquito nowcasts of the [E4Warning](https://www.e4warning.eu) project:
<https://e4warning.github.io/vector-risk/>.

The home page shows every place on a map, drawn as the area it covers, and in a card, grouped by country: its
status, today's estimate and the last 30 days, read live from the place's own portal. Each place also has a page of
its own. The menu groups the places by country and, within a country, goes from the largest area to the smallest:

| Country | Place | Status | Page | Where its estimates come from |
|---|---|---|---|---|
| Spain | Spain (every municipality) | Operational | `spain/` | Mosquito Alert's model for Spain, [MosquitoAlertES](https://github.com/Mosquito-Alert/MosquitoAlertES), and its [daily report](https://labs.mosquitoalert.com/MosquitoAlertES/daily_report.html) |
| | Catalonia | Operational | `catalonia/` | the [Catalonia portal](https://labs.mosquitoalert.com/catalonia-nowcast/) |
| | Girona | Operational | `girona/` | the [Girona portal](https://labs.mosquitoalert.com/girona-nowcast/) |
| | Barcelona | Operational | `barcelona/` | the [Barcelona portal](https://labs.mosquitoalert.com/barcelona-nowcast/) and its data files |
| Greece | Attica | Operational | `attica/` | the [Attica portal](https://labs.mosquitoalert.com/attica-nowcast/) |
| Jamaica | Jamaica | Gathering data | `jamaica/` | the [Jamaica portal](https://labs.mosquitoalert.com/jamaica-nowcast/); and every Mosquito Alert report from Jamaica, from the portal's data |
| | Kingston | Gathering data | `kingston/` | the Mosquito Alert reports within 25 km of the city centre, from the Jamaica portal's data (no model estimates yet) |
| Brazil | Brazil | Gathering data | `brazil/` | every [Mosquito Alert](https://www.mosquitoalert.com) report from Brazil so far (no model estimates yet) |
| | Brasília, Rio de Janeiro, São Paulo | Gathering data | `brasilia/`, `rio-de-janeiro/`, `sao-paulo/` | the cities' portals ([Brasília](https://labs.mosquitoalert.com/brasilia-nowcast/), [Rio de Janeiro](https://labs.mosquitoalert.com/rio-de-janeiro-nowcast/), [São Paulo](https://labs.mosquitoalert.com/sao-paulo-nowcast/)); and the Mosquito Alert reports within 40 km of each city centre, from the portal's data |

The site copies no estimates and no reports: every page reads them from their source when it opens, so it always
shows each portal's newest issue and the newest reports.

## Layout

```
index.html                 the home page
<place>/index.html         one page per place (written by scripts/make_pages.py)
assets/e4w.js              shared: the places and where their data are, formats, loading, header and footer, charts
assets/home.js             the home page: the two maps and the cards
assets/place.js            a place's page: its estimates, or its Mosquito Alert reports
assets/spain.js            Spain's page: the map of municipalities or of the 1 km grid, and the daily series
assets/e4w.css             the look (that of the portals, with E4Warning's logo)
assets/geo/                the boundaries of the home page's two maps (written by scripts/make_geo.sh)
assets/vendor/             d3 7.9.2, Observable Plot 0.6.19 and Leaflet 1.9.4, with their licences
assets/img/                E4Warning's logo and the EU's funding logo
```

## The Mosquito Alert reports

The pages of Jamaica, Kingston, Brazil, Brasília, Rio de Janeiro and São Paulo show every Mosquito Alert report so far
(adult mosquitoes, bites and breeding sites, identified or not). They read them from a published file,
`reports_ma.csv` (the addresses are in `E.FEEDS` in `assets/e4w.js`): one for Brazil as a whole, and the portals' own
for Jamaica and for each Brazilian city (the reports within 40 km of its centre). Each file gives each report's day,
its position, its type and, for an adult mosquito, its species and who identified it (Mosquito Alert's experts, or its
AI when it is confident). `reports_ma.json`, beside it, gives the day the reports were read and the decimals of the
positions, which the pages repeat; they round nothing themselves and show no photos. A country's page shows all of its
reports; a city's page keeps those within its circle (25 km of the centre of Kingston, 40 km of the centres of
Brasília, Rio de Janeiro and São Paulo). Nothing is kept here.

To try the pages on your own computer with other files of the same form, add `?feed=<address of the file>` to the
page's address, or, on the home page, which reads both countries' files, `?feed-jamaica=<address>&feed-brazil=<address>`;
and, for a portal's estimates, `?data-<place>=<address of the folder that holds data/>` (the public site ignores all
three).

## The home page's maps

The two maps, Europe and the Americas, draw each place as the area it covers, at its real size (equal-area
projections): Spain, with the Balearic and Canary Islands, Ceuta and Melilla; Catalonia; the province of Girona; the
municipality of Barcelona; Attica; the island of Jamaica; Brazil; and, for the cities defined by a circle, the circle
(`circle` in `E.PLACES`: Kingston, 25 km; Brasília, Rio de Janeiro and São Paulo, 40 km). The shade deepens from the country to
the city. The areas too small to find at a map's scale are drawn again, larger, in panels joined to where they are
(Catalonia with Girona and Barcelona; Jamaica with Kingston; Rio de Janeiro and São Paulo). Each area and its name
link to the place's page. `assets/home.js` draws the maps with d3, from the boundaries in `assets/geo/` (TopoJSON,
about 170 KB for both maps), which `scripts/make_geo.sh` simplifies for these scales with
[mapshaper](https://github.com/mbloch/mapshaper) 0.6.121 from:

- Spain: [geoBoundaries](https://www.geoboundaries.org)' outline of Spain (ADM0, from the Instituto Geográfico
  Nacional; CC BY 4.0).
- Catalonia, the province of Girona and Barcelona: the municipalities of the Institut Cartogràfic i Geològic de
  Catalunya ([ICGC](https://www.icgc.cat); CC BY 4.0), as the Catalonia portal publishes them
  (`data/geo/municipalities.geojson` in its data), merged.
- Attica: the Attica portal's outline (`data/geo/area.geojson` in its data): geoBoundaries' Attica (ADM1 of Greece,
  from EuroGeographics; CC BY 4.0), without Kythira and Antikythera.
- Brazil: geoBoundaries' outline of Brazil (ADM0, from the Instituto Brasileiro de Geografia e Estatística; CC BY 3.0
  IGO).
- Jamaica, and the land around the places: [Natural Earth](https://www.naturalearthdata.com)'s countries at 1:10m
  and 1:50m (version 5.1.2; public domain). geoBoundaries' outline of Jamaica is traced from a raster map, so
  Natural Earth's is used.

Each map credits its sources below it. To change a place's area or a panel, change the script's sources or its
boxes and `MAPS` in `assets/home.js` together, and run `scripts/make_geo.sh <directory with the sources>`.

## Adding a place

1. Add it to `E.PLACES` in `assets/e4w.js` (its status, where its portal and data are, its texts).
2. Add it to its country in `E.COUNTRIES`, in the same file, where it falls from the largest area to the smallest (a
   region before its cities); this places it in the menu and among the home page's cards. A new country gets an
   entry of its own.
3. Add it to `PAGES` in `scripts/make_pages.py` and run `python3 -I scripts/make_pages.py`.
4. For a place without estimates yet, give it its country's `feed` (a file of reports of the same form, in `E.FEEDS`) and,
   for a city, a `circle`.
5. Draw it on the home page's maps: its area in `assets/geo/` (`scripts/make_geo.sh`) or its `circle`, and its entry in
   `AREAS` and `MAPS` in `assets/home.js`.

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
- The home page's maps: boundaries from geoBoundaries, the ICGC and Natural Earth (see above).
- Background maps of the places' pages: Esri's light grey map and world imagery; for Barcelona, the grey map of the
  Institut Cartogràfic i Geològic de Catalunya.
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
