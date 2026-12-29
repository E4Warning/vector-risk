# E4Warning Vector Risk Portals

An overview of the mosquito nowcasts of the [E4Warning](https://www.e4warning.eu) project:
<https://e4warning.github.io/vector-risk/>.

The home page shows every place on a map, drawn as the area it covers, and in a card, grouped by country: its
status, today's estimate and the last 30 days, read live from the place's own portal. Each place also has a page of
its own. The menu groups the places by country and, within a country, goes from the largest area to the smallest. Every
country has a page: Spain's shows the estimates of the Spain portal; Greece's, Jamaica's and Brazil's show the
country's Mosquito Alert reports, and lead to the pages of the places with estimates:

| Country | Place | Status | Page | Where its estimates come from |
|---|---|---|---|---|
| Spain | Spain | Operational | `spain/` | the [Spain portal](https://labs.mosquitoalert.com/spain-nowcast/) (the whole country) |
| | Catalonia | Operational | `catalonia/` | the [Catalonia portal](https://labs.mosquitoalert.com/catalonia-nowcast/) |
| | Girona | Operational | `girona/` | the [Girona portal](https://labs.mosquitoalert.com/girona-nowcast/) |
| | Barcelona | Operational | `barcelona/` | the [Barcelona portal](https://labs.mosquitoalert.com/barcelona-nowcast/) and its data files |
| Greece | Greece | Gathering data | `greece/` | every [Mosquito Alert](https://www.mosquitoalert.com) report from Greece so far (no model estimates of the country yet) |
| | Attica | Gathering data | `attica/` | the [Attica portal](https://labs.mosquitoalert.com/attica-nowcast/) |
| Jamaica | Jamaica | Gathering data | `jamaica/` | every Mosquito Alert report from Jamaica so far (no model estimates of the country yet) |
| | South East Jamaica | Gathering data | `southeast-jamaica/` | the [region's portal](https://labs.mosquitoalert.com/southeast-jamaica-nowcast/) (the parishes of Kingston, St. Andrew, St. Catherine and St. Thomas); and the Mosquito Alert reports from there, from the portal's data |
| Brazil | Brazil | Gathering data | `brazil/` | every Mosquito Alert report from Brazil so far (no model estimates of the country yet) |
| | Brasília, Rio de Janeiro, São Paulo | Gathering data | `brasilia/`, `rio-de-janeiro/`, `sao-paulo/` | the cities' portals ([Brasília](https://labs.mosquitoalert.com/brasilia-nowcast/), [Rio de Janeiro](https://labs.mosquitoalert.com/rio-de-janeiro-nowcast/), [São Paulo](https://labs.mosquitoalert.com/sao-paulo-nowcast/)); and the Mosquito Alert reports within 40 km of each city centre, from the portal's data |

The site copies no estimates and no reports: every page reads them from their source when it opens, so it always
shows each portal's newest issue and the newest reports.

## Layout

```
index.html                 the home page
<place>/index.html         one page per place (written by scripts/make_pages.py; kingston/ leads to southeast-jamaica/)
assets/e4w.js              shared: the places and where their data are, formats, loading, header and footer, charts
assets/home.js             the home page: the two maps and the cards
assets/place.js            a place's page: its estimates, or its Mosquito Alert reports
assets/e4w.css             the look (that of the portals, with E4Warning's logo)
assets/geo/                the boundaries of the home page's two maps (written by scripts/make_geo.sh)
assets/vendor/             d3 7.9.2, Observable Plot 0.6.19 and Leaflet 1.9.4, with their licences
assets/img/                E4Warning's logo and the EU's funding logo
```

## The Mosquito Alert reports

The pages of Greece, Jamaica and Brazil, and those of South East Jamaica, Brasília, Rio de Janeiro and São Paulo, show
every Mosquito Alert report so far (adult mosquitoes, bites and breeding sites, identified or not). They read them from a
published file, `reports_ma.csv` (the addresses are in `E.FEEDS` in `assets/e4w.js`): one for each country as a whole,
and the portals' own for South East Jamaica (the reports from its four parishes) and for each Brazilian city (those
within 40 km of its centre). Each file gives each report's day, its position, its type and, for an adult mosquito, its
species and who identified it (Mosquito Alert's experts, or its AI when it is confident). `reports_ma.json`, beside it,
gives the day the reports were read and the decimals of the positions, which the pages repeat; they round nothing
themselves and show no photos. A country's page shows all of its reports, and counts those inside each of its places:
within a city's circle (40 km), or within the outline that a region's portal publishes (`data/geo/area.geojson`: Attica,
South East Jamaica). Nothing is kept here.

To try the pages on your own computer with other files of the same form, add `?feed-<place>=<address of the file>` to
the page's address (`?feed=<address>` for every file), and, for a portal's estimates, `?data-<place>=<address of the
folder that holds data/>`. They hold from page to page while the browser's tab is open; the public site ignores them.

## The home page's maps

The two maps, Europe and the Americas, draw each place as the area it covers, at its real size (equal-area
projections): Spain, the whole country (the area of the Spain portal); Catalonia; the province of Girona; the
municipality of Barcelona; Greece; Attica; the island of Jamaica; South East Jamaica; Brazil; and, for the cities
defined by a circle, the circle (`circle` in `E.PLACES`: Brasília, Rio de Janeiro and São Paulo, 40 km). The shade deepens
from the country to the city. The areas too small to find at a map's scale are drawn again, larger, in panels joined to
where they are (Catalonia with Girona and Barcelona; Jamaica; Rio de Janeiro and São Paulo). Each area and its name
link to the place's page. `assets/home.js` draws the maps with d3, from the boundaries in `assets/geo/` (TopoJSON,
about 180 KB for both maps), which `scripts/make_geo.sh` simplifies for these scales with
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
- South East Jamaica: the parishes of Kingston, St. Andrew, St. Catherine and St. Thomas, merged, from the
  administrative boundaries of Jamaica's Social Development Commission (2 August 2024), published by the United Nations'
  OCHA on the [Humanitarian Data Exchange](https://data.humdata.org/dataset/cod-ab-jam) (CC BY-IGO).
- Greece, Jamaica, and the land around the places: [Natural Earth](https://www.naturalearthdata.com)'s countries at
  1:10m and 1:50m (version 5.1.2; public domain). geoBoundaries' outline of Jamaica is traced from a raster map, so
  Natural Earth's is used.

Each map credits its sources below it. To change a place's area or a panel, change the script's sources or its
boxes and `MAPS` in `assets/home.js` together, and run `scripts/make_geo.sh <directory with the sources>`.

## Adding a place

1. Add it to `E.PLACES` in `assets/e4w.js` (its status, where its portal and data are, its texts).
2. Add it to its country in `E.COUNTRIES`, in the same file, where it falls from the largest area to the smallest (a
   region before its cities); this places it in the menu and among the home page's cards. A new country gets an
   entry of its own.
3. Add it to `PAGES` in `scripts/make_pages.py` and run `python3 -I scripts/make_pages.py`. If it takes the place of
   another, put the old address in `REDIRECTS`, in the same file.
4. For a place without estimates yet, give it its country's `feed` (a file of reports of the same form, in `E.FEEDS`) and,
   for a city, a `circle`. For a country's page to draw a region and count its reports, name the region among the
   country's `children` and give it `outline`, the credit of the outline that its portal publishes.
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
- The home page's maps: boundaries from geoBoundaries, the ICGC, Jamaica's Social Development Commission and Natural
  Earth (see above).
- Background maps of the places' pages: Esri's light grey map; for Barcelona, the grey map of the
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
