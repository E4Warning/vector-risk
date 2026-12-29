/* The E4Warning showcase, shared by every page: the places and where their data are published, the formats, loading
   the data, the page's frame (header, the places, the footer with the funding statement) and the charts.
   Every estimate is read live from the public files of each place's portal or feed; nothing is copied here, and
   nothing is invented: when a file cannot be read, the page says so. Needs d3 and Plot (assets/vendor). */
(function () {
  "use strict";
  const E = (window.E4W = {});
  const ROOT = document.body.dataset.root || "./";
  E.ROOT = ROOT;
  const LABS = "https://labs.mosquitoalert.com/";

  // ---- the places ----
  // status: operational (running every day, for use through its portal), or gathering data (updated every day with
  // first estimates or with the Mosquito Alert reports so far; more reports are needed before the estimates can support
  // decisions). John, 20 December 2026: one word for every place that is not operational, neither "experimental" nor
  // "in preparation".
  E.STATUS = {
    operational: { label: "Operational", text: "Running every day. Public health agencies should use the place's own portal." },
    gathering: { label: "Gathering data", text: "Updated every day with first estimates or the Mosquito Alert reports so far. More reports from citizen scientists are needed before the estimates can support decisions." },
  };
  // Every country has a page: Spain's shows the Spain portal's estimates; Greece's, Jamaica's and Brazil's show the
  // country's Mosquito Alert reports, and the places inside them that have estimates have pages of their own (John, 29
  // December 2026). `outline`: the credit of the outline that a region's portal publishes (data/geo/area.geojson).
  const SE_JAMAICA = "South East Jamaica";                   // the region's name, used in the texts below
  E.PLACES = [
    { id: "barcelona", name: "Barcelona", where: "Catalonia, Spain", status: "operational", kind: "nowcast", map: "europe",
      lat: 41.3874, lon: 2.1686, tz: "Europe/Madrid", species: "tiger mosquito",
      portal: LABS + "barcelona-nowcast/", data: LABS + "barcelona-nowcast-data/", measures: ["catch", "presence"],
      desc: "Daily nowcast, forecasts and 20 m maps of the tiger mosquito, from Mosquito Alert reports, smart traps and conventional traps.",
      lede: "Daily estimates of the activity of the tiger mosquito (Aedes albopictus) across Barcelona, from Mosquito Alert citizen-science reports, smart traps and conventional traps. The city's portal also gives the estimates for each neighbourhood, street-level maps, forecasts and data downloads." },
    { id: "greece", name: "Greece", where: "", status: "gathering", kind: "reports", map: "europe",
      lat: 39.1, lon: 22.9, country: true, children: ["attica"], feed: "greece", bounds: [[34.75, 19.4], [41.8, 28.3]], tall: true,
      desc: "Mosquito Alert reports so far: adult mosquitoes, bites and breeding sites, with daily estimates for Attica.",
      lede: "Mosquito Alert reports from Greece so far: adult mosquitoes, bites and breeding sites, including those not yet identified. Attica has daily estimates, on its own page; estimates of mosquito populations and activity levels place by place will come once there are enough reports." },
    { id: "attica", name: "Attica", where: "Greece", status: "gathering", kind: "nowcast", map: "europe",
      lat: 37.9838, lon: 23.7275, tz: "Europe/Athens", species: "Aedes", parent: "greece",
      portal: LABS + "attica-nowcast/", data: LABS + "attica-nowcast-data/", measures: ["smart_trap_catch"],
      outline: '<a href="https://www.geoboundaries.org">geoBoundaries</a> (EuroGeographics), CC BY 4.0',
      desc: "Daily nowcast of Aedes mosquitoes from the smart traps run by the Benaki Phytopathological Institute and the weather.",
      lede: "Daily estimates of the activity of Aedes mosquitoes in Attica, from the smart traps run by the Benaki Phytopathological Institute (BPI) and the weather. The portal also gives the hour-by-hour forecast for the coming days and, on its map, the estimates across Attica, weather cell by weather cell." },
    // Spain: the Spain portal (from 28 December 2026), whose data give the daily series of Spain, its autonomous
    // communities and its provinces in one file a year (layout "areas"; Spain's own rows are those of `series`, "ES")
    { id: "spain", name: "Spain", where: "the whole country, the Balearic and Canary Islands, Ceuta and Melilla included", status: "operational",
      kind: "nowcast", map: "europe", lat: 40.2, lon: -3.6, tz: "Europe/Madrid", country: true,
      portal: LABS + "spain-nowcast/", data: LABS + "spain-nowcast-data/", measures: ["report"], unit: "mean for Spain",
      layout: "areas", series: "ES",
      desc: "Daily probability that the tiger mosquito is reported through Mosquito Alert across Spain, from a model of Mosquito Alert's reports and AEMET's weather.",
      maps: { text: "By municipality and at 1 km, for each year since 2018, on the portal:",
              pages: [{ page: "municipalities.html", label: "Municipalities" }, { page: "map100.html", label: "1 km map" }] },
      lede: "Daily estimates of the probability that the tiger mosquito (Aedes albopictus) is reported through Mosquito Alert across Spain, from a model of Mosquito Alert's reports and the weather of AEMET's stations. The portal also gives the estimates for each autonomous community, province and municipality, maps at 1 km, and the data." },
    { id: "catalonia", name: "Catalonia", where: "Spain", status: "operational", kind: "nowcast", map: "europe",
      lat: 41.8, lon: 1.5, tz: "Europe/Madrid", species: "tiger mosquito",
      portal: LABS + "catalonia-nowcast/", data: LABS + "catalonia-nowcast-data/", measures: ["smart_trap_catch"],
      desc: "A smart-trap model fitted to smart traps located in Barcelona municipality and Girona province, run with the weather of each of Catalonia's weather cells.",
      maps: { text: "By municipality and at 200 m: the expected catch day by day, and the probability of a report from a model of the Mosquito Alert reports across Catalonia, on the portal:",
              pages: [{ page: "municipalities.html", label: "Municipalities" }, { page: "map100.html", label: "200 m map" }] },
      lede: "Daily estimates of the activity of the tiger mosquito (Aedes albopictus) across Catalonia, from a smart-trap model fitted to smart traps located in Barcelona municipality and Girona province, run with the weather of each of Catalonia's weather cells and averaged over its built-up areas. The estimates follow Catalonia's weather; the season's course and level come from the traps, most of them in Barcelona." },
    { id: "girona", name: "Girona", where: "Catalonia, Spain", status: "operational", kind: "nowcast", map: "europe",
      lat: 41.9794, lon: 2.8214, tz: "Europe/Madrid", species: "tiger mosquito",
      portal: LABS + "girona-nowcast/", data: LABS + "girona-nowcast-data/", measures: ["smart_trap_catch"],
      desc: "A smart-trap model fitted to smart traps located in Barcelona municipality and Girona province, run with the weather of each of the province's weather cells.",
      maps: { text: "By municipality and at 100 m: the expected catch day by day, and the probability of a report from a model of the Mosquito Alert reports across Catalonia, on the portal:",
              pages: [{ page: "municipalities.html", label: "Municipalities" }, { page: "map100.html", label: "100 m map" }] },
      lede: "Daily estimates of the activity of the tiger mosquito (Aedes albopictus) across the province of Girona, from a smart-trap model fitted to smart traps located in Barcelona municipality and Girona province, run with the weather of each of the province's weather cells and averaged over its built-up areas. The estimates follow the province's weather; the season's course and level come from the traps, most of them in Barcelona." },
    { id: "jamaica", name: "Jamaica", where: "", status: "gathering", kind: "reports", map: "americas",
      lat: 18.12, lon: -77.3, country: true, children: ["southeast-jamaica"], feed: "jamaica", bounds: [[17.68, -78.4], [18.55, -76.15]],
      desc: `Mosquito Alert reports so far: adult mosquitoes, bites and breeding sites, with daily estimates for ${SE_JAMAICA}.`,
      lede: `Mosquito Alert reports from Jamaica so far: adult mosquitoes, bites and breeding sites, including those not yet identified. ${SE_JAMAICA} has daily estimates, on its own page; estimates of mosquito populations and activity levels place by place will come once there are enough reports.` },
    { id: "southeast-jamaica", name: SE_JAMAICA, where: "Kingston, St. Andrew, St. Catherine and St. Thomas", status: "gathering",
      kind: "nowcast", map: "americas", lat: 18.05, lon: -76.7, tz: "America/Jamaica", species: "Aedes", parent: "jamaica",
      portal: LABS + "southeast-jamaica-nowcast/", data: LABS + "southeast-jamaica-nowcast-data/", measures: ["smart_trap_catch"],
      unit: "per day, one smart trap", measureLabel: "Expected catch of a smart trap per day",
      warning: "<strong>Do not rely on these estimates yet.</strong> They come from the weather and a single smart trap, which has run since November 2026, and they have not been checked against other data.",
      feed: "southeast-jamaica", bounds: [[17.83, -77.22], [18.27, -76.17]],
      outline: '<a href="https://data.humdata.org/dataset/cod-ab-jam">Jamaica\'s Social Development Commission</a> (OCHA), CC BY-IGO',
      desc: `Daily estimates of Aedes mosquitoes from one smart trap and the weather, with a map by weather cell, not yet ready for operational use; and the Mosquito Alert reports from ${SE_JAMAICA}.`,
      lede: `Daily estimates of the activity of Aedes mosquitoes from the weather and one smart trap, run in collaboration with the University of the West Indies, and, on the portal's map, across the four parishes, weather cell by weather cell. They are not yet ready for operational use: more data are needed, above all more Mosquito Alert reports. Further down, every Mosquito Alert report from ${SE_JAMAICA} so far.` },
    { id: "brazil", name: "Brazil", where: "", status: "gathering", kind: "reports", map: "americas",
      lat: -10.5, lon: -51.9, country: true, children: ["brasilia", "rio-de-janeiro", "sao-paulo"],
      feed: "brazil", bounds: [[-34.0, -74.2], [5.4, -34.5]], tall: true,     // a tall country: a taller map
      desc: "Mosquito Alert reports so far: adult mosquitoes, bites and breeding sites, with daily estimates for Brasília, Rio de Janeiro and São Paulo.",
      lede: "Mosquito Alert reports from Brazil so far: adult mosquitoes, bites and breeding sites, including those not yet identified. Brasília, Rio de Janeiro and São Paulo have daily estimates, on their own pages; estimates of mosquito populations and activity levels place by place will come once there are enough reports." },
    { id: "brasilia", name: "Brasília", where: "Brazil", status: "gathering", kind: "nowcast", map: "americas",
      lat: -15.7939, lon: -47.8828, tz: "America/Sao_Paulo", species: "Aedes", parent: "brazil",
      portal: LABS + "brasilia-nowcast/", data: LABS + "brasilia-nowcast-data/", measures: ["smart_trap_catch"],
      unit: "per day, one smart trap", measureLabel: "Expected catch of a smart trap per day",
      warning: "<strong>Do not rely on these estimates yet.</strong> No smart trap runs in the city now: the model comes from two traps that stayed a few months at a time in São Paulo, Santos, Brasília and Rio de Janeiro between 2021 and 2023, and the estimates have not been checked against other data.",
      feed: "brasilia", circle: { centre: [-15.7939, -47.8828], radius_km: 40 }, area: "within 40 km of the centre of Brasília",
      desc: "Daily estimates of Aedes mosquitoes from the weather and two smart traps that ran in four Brazilian cities in 2021-2023, with a map by weather cell, not yet ready for operational use; and the Mosquito Alert reports from around Brasília.",
      lede: "Daily estimates of the activity of Aedes mosquitoes in Brasília, from the weather and a model of the counts of two smart traps that ran in São Paulo, Santos, Brasília and Rio de Janeiro between 2021 and 2023, and, on the portal's map, within 40 km of the centre, weather cell by weather cell. They are not yet ready for operational use: more data are needed. Further down, every Mosquito Alert report from around Brasília so far." },
    { id: "rio-de-janeiro", name: "Rio de Janeiro", where: "Brazil", status: "gathering", kind: "nowcast", map: "americas",
      lat: -22.9068, lon: -43.1729, tz: "America/Sao_Paulo", species: "Aedes", parent: "brazil",
      portal: LABS + "rio-de-janeiro-nowcast/", data: LABS + "rio-de-janeiro-nowcast-data/", measures: ["smart_trap_catch"],
      unit: "per day, one smart trap", measureLabel: "Expected catch of a smart trap per day",
      warning: "<strong>Do not rely on these estimates yet.</strong> No smart trap runs in the city now: the model comes from two traps that stayed a few months at a time in São Paulo, Santos, Brasília and Rio de Janeiro between 2021 and 2023, and the estimates have not been checked against other data.",
      feed: "rio-de-janeiro", circle: { centre: [-22.9068, -43.1729], radius_km: 40 }, area: "within 40 km of the centre of Rio de Janeiro",
      desc: "Daily estimates of Aedes mosquitoes from the weather and two smart traps that ran in four Brazilian cities in 2021-2023, with a map by weather cell, not yet ready for operational use; and the Mosquito Alert reports from around Rio de Janeiro.",
      lede: "Daily estimates of the activity of Aedes mosquitoes in Rio de Janeiro, from the weather and a model of the counts of two smart traps that ran in São Paulo, Santos, Brasília and Rio de Janeiro between 2021 and 2023, and, on the portal's map, within 40 km of the centre, weather cell by weather cell. They are not yet ready for operational use: more data are needed. Further down, every Mosquito Alert report from around Rio de Janeiro so far." },
    { id: "sao-paulo", name: "São Paulo", where: "Brazil", status: "gathering", kind: "nowcast", map: "americas",
      lat: -23.5505, lon: -46.6333, tz: "America/Sao_Paulo", species: "Aedes", parent: "brazil",
      portal: LABS + "sao-paulo-nowcast/", data: LABS + "sao-paulo-nowcast-data/", measures: ["smart_trap_catch"],
      unit: "per day, one smart trap", measureLabel: "Expected catch of a smart trap per day",
      warning: "<strong>Do not rely on these estimates yet.</strong> No smart trap runs in the city now: the model comes from two traps that stayed a few months at a time in São Paulo, Santos, Brasília and Rio de Janeiro between 2021 and 2023, and the estimates have not been checked against other data.",
      feed: "sao-paulo", circle: { centre: [-23.5505, -46.6333], radius_km: 40 }, area: "within 40 km of the centre of São Paulo",
      desc: "Daily estimates of Aedes mosquitoes from the weather and two smart traps that ran in four Brazilian cities in 2021-2023, with a map by weather cell, not yet ready for operational use; and the Mosquito Alert reports from around São Paulo.",
      lede: "Daily estimates of the activity of Aedes mosquitoes in São Paulo, from the weather and a model of the counts of two smart traps that ran in São Paulo, Santos, Brasília and Rio de Janeiro between 2021 and 2023, and, on the portal's map, within 40 km of the centre, weather cell by weather cell. They are not yet ready for operational use: more data are needed. Further down, every Mosquito Alert report from around São Paulo so far." },
  ];
  E.place = (id) => E.PLACES.find((p) => p.id === id);
  E.href = (p) => ROOT + p.id + "/";

  // ---- the countries, in the menu's and the home page's order; in each, its places from the largest area to the
  // smallest (country, region, city). ----
  E.COUNTRIES = [
    { id: "es", name: "Spain", places: ["spain", "catalonia", "girona", "barcelona"] },
    { id: "gr", name: "Greece", places: ["greece", "attica"] },
    { id: "jm", name: "Jamaica", places: ["jamaica", "southeast-jamaica"] },
    { id: "br", name: "Brazil", places: ["brazil", "brasilia", "rio-de-janeiro", "sao-paulo"] },
  ];
  E.countryOf = (id) => E.COUNTRIES.find((c) => c.places.includes(id));

  // ---- measures ----
  E.MEASURES = {
    catch: { label: "Expected catch per trap-day", short: "Expected catch", unit: "per trap-day, citywide", color: "#257de0",
             tip: "Expected catch: {value} per trap-day",
             about: "The number of female tiger mosquitoes that a BG-Sentinel trap, the standard trap for adult mosquitoes, would catch in a day, averaged over the city." },
    presence: { label: "Probability of presence", short: "Probability of presence", unit: "citywide", color: "#f47230",
                tip: "Probability of presence: {value}",
                about: "The probability that tiger mosquitoes are present at a given place on a given day, averaged over the city." },
    smart_trap_catch: { label: "Expected catch of one smart trap per day", short: "Expected catch", unit: "per smart trap and day",
                        color: "#257de0", tip: "Expected catch: {value}",
                        about: "The number of female mosquitoes that one smart trap would catch in a day. Smart traps count and classify the mosquitoes that enter them, hour by hour." },
    // The probability of a report (the Spain portal's value, in the words of its "What the probability of a report is";
    // its files keep the article's name for it, presence_*: col)
    report: { label: "Probability of a report", short: "Probability of a report", unit: "mean", color: "#f47230", col: "presence",
              tip: "Probability of a report: {value}",
              about: "The probability that a tiger mosquito is reported through Mosquito Alert at a place on a given day, for the same participation everywhere (the sampling effort held constant). The Barcelona portal calls it the probability of presence, in the sense of a presence in Mosquito Alert's records; it is on the same scale. It is not the probability that there are any tiger mosquitoes at a place at all, and it is not a count of mosquitoes: it is best used to compare places, days and seasons. Spain's value is the mean over the municipalities where the tiger mosquito is recorded, weighted by their built-up areas; the other municipalities have no value, which does not mean that the mosquito is absent." },
  };
  E.RAMP = {
    catch: ["#cce3fd", "#84b9f3", "#338ced", "#1b64be", "#0e3d7e"],
    presence: ["#fde3d3", "#f9b48d", "#f47230", "#c4511a", "#8a3510"],
  };
  E.INK2 = "#5c5c5c";

  // ---- formats (English; every day is a date held as midnight UTC, so that no time zone shifts it) ----
  const LOCALE = "en-GB";                                    // not "L", which is Leaflet
  const dLong = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const dShort = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", timeZone: "UTC" });
  const dMonth = new Intl.DateTimeFormat(LOCALE, { month: "short", timeZone: "UTC" });
  const dMonthYear = new Intl.DateTimeFormat(LOCALE, { month: "short", year: "numeric", timeZone: "UTC" });
  E.day = (s) => (s instanceof Date ? s : s ? new Date(String(s).slice(0, 10) + "T00:00:00Z") : null);
  E.iso = (d) => E.day(d).toISOString().slice(0, 10);
  E.todayIn = (tz) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  E.addDays = (d, n) => new Date(+E.day(d) + n * 864e5);
  E.fmtDay = (d) => (d ? dLong.format(E.day(d)) : "");
  E.fmtDayShort = (d) => (d ? dShort.format(E.day(d)) : "");
  E.fmtMonth = (d) => dMonth.format(d);
  E.fmtMonthYear = (d) => dMonthYear.format(d);
  E.fmtYear = (d) => String(d.getUTCFullYear());
  E.fmtNum = (x, digits) => new Intl.NumberFormat(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(x);
  E.fmtInt = (x) => new Intl.NumberFormat(LOCALE).format(x);
  // Expected catch (as on the portals): one decimal from 10, two from 1, two significant digits below 1.
  E.fmtCatch = (x) => {
    if (x == null || isNaN(x)) return "–";
    if (x >= 10) return E.fmtNum(x, 1);
    if (x >= 1) return E.fmtNum(x, 2);
    if (x === 0) return "0";
    return E.fmtNum(x, Math.min(5, Math.max(2, 1 - Math.floor(Math.log10(x)))));
  };
  E.fmtPct = (x, digits = 1) => (x == null || isNaN(x) ? "–"
    : new Intl.NumberFormat(LOCALE, { style: "percent", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(x));
  // The probability of a report, as the regional portals give it: two decimals from 0.095, three from 0.0095, else four.
  E.fmtIndex = (x) => (x == null || isNaN(x) ? "–" : x >= 0.095 ? E.fmtNum(x, 2) : x >= 0.0095 ? E.fmtNum(x, 3) : E.fmtNum(x, 4));
  const sig2 = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
  E.fmtValue = (m) => (m === "presence" ? (x) => E.fmtPct(x) : m === "report" ? E.fmtIndex : E.fmtCatch);
  E.tickFormat = (m) => (m === "presence" ? (x) => E.fmtPct(x, 0) : m === "report" ? (x) => (x === 0 ? "0" : sig2.format(x))
    : (x) => E.fmtNum(x, Number.isInteger(x) || x >= 10 ? 0 : x >= 1 ? 1 : 2));
  E.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  E.fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

  // ---- data ----
  function parseRow(r) {
    const o = {};
    for (const k in r) {
      const v = r[k];
      if (v === "" || v === "NA") o[k] = null;
      else if (/^\d{4}-\d{2}-\d{2}$/.test(v)) o[k] = E.day(v);
      else if (v === "TRUE" || v === "FALSE") o[k] = v === "TRUE";
      else if (!isNaN(+v)) o[k] = +v;
      else o[k] = v;
    }
    return o;
  }
  const get = (url) => fetch(url, { cache: "no-cache" }).then((r) => {
    if (!r.ok) throw new Error(url + " (" + r.status + ")");
    return r;
  });
  E.getJSON = (url) => get(url).then((r) => r.json());
  E.getCSV = (url) => get(url).then((r) => r.text()).then((t) => d3.csvParse(t, parseRow));

  // A portal's estimates: the newest issue (latest.json), every day as first published (series_citywide.csv) and the
  // provisional days up to today (provisional_citywide.csv), from its data repository. Spain's (layout "areas"): one file
  // of the areas' days a year (series_areas_<year>.csv) and one of their provisional days (provisional_areas.csv), of
  // which Spain's own rows are kept; the two newest years, or with `recent` (a card's last 30 days) the newest, and the
  // year before it in January.
  E.loadNowcast = async function (p, recent) {
    const base = E.dataUrl(p) + "data/";
    if (p.layout === "areas") {
      const latest = await E.getJSON(base + "latest.json");
      const years = (latest.years || []).slice(recent && +E.todayIn(p.tz).slice(5, 7) > 1 ? -1 : -2);
      const own = (rows) => rows.filter((r) => r.area === p.series);
      const [series, prov] = await Promise.all([
        Promise.all(years.map((y) => E.getCSV(base + "series_areas_" + y + ".csv"))).then((files) => own([].concat(...files))),
        E.getCSV(base + "provisional_areas.csv").then(own).catch(() => [])]);
      return { latest, series, prov };
    }
    const [latest, series, prov] = await Promise.all([
      E.getJSON(base + "latest.json"), E.getCSV(base + "series_citywide.csv"),
      E.getCSV(base + "provisional_citywide.csv").catch(() => [])]);
    return { latest, series, prov };
  };
  // A measure's days, from its columns (<col>_mean, _q05, _q95; col is the measure's name unless it says otherwise).
  E.pick = (rows, m) => {
    const c = (E.MEASURES[m] && E.MEASURES[m].col) || m;
    return rows.filter((r) => r[c + "_mean"] != null)
      .map((r) => ({ date: r.date, mean: r[c + "_mean"], lo: r[c + "_q05"], hi: r[c + "_q95"] }));
  };
  // Today's estimate in the place (from the provisional days, else the series), else the newest day.
  E.todayRow = function (p, nc, m) {
    const today = E.todayIn(p.tz);
    const prov = E.pick(nc.prov, m), ser = E.pick(nc.series, m);
    const at = (rows) => rows.find((r) => E.iso(r.date) === today);
    let row = at(prov), provisional = !!row;
    if (!row) row = at(ser);
    if (!row) {
      const all = ser.concat(prov);
      row = all[all.length - 1];
      provisional = !!prov.length && row === prov[prov.length - 1];
    }
    return row ? { ...row, provisional, isToday: E.iso(row.date) === today } : null;
  };
  // The days from `from` to `to` (Dates, inclusive) of the series and of the provisional days.
  E.window = function (nc, m, from, to) {
    const inW = (r) => r.date >= from && r.date <= to;
    return { rows: E.pick(nc.series, m).filter(inW), prov: E.pick(nc.prov, m).filter(inW) };
  };
  E.whenText = function (row, extra) {
    if (!row) return "";
    const day = E.fmtDay(row.date);
    const s = row.isToday ? "Today, " + day : day;
    return s + (row.provisional ? " (provisional)" : "") + (extra ? " " + extra : "");
  };

  // ---- Mosquito Alert reports, a file for each place (reports_ma.csv): every report counted, identified or not (adult
  // mosquitoes, bites and breeding sites), each with its day, its position (reports_ma.json gives its decimals), its
  // type, and for an adult its species and who identified it (its column "validated" only says whether that was the
  // experts, so it is not read). Beside it, reports_ma.json says when the reports were read and to how many decimals
  // the positions are given. The countries' files have a repository of their own; a region's or a city's is published
  // with its portal's data. No position is rounded here. ----
  E.FEEDS = {
    greece: LABS + "e4warning-reports-data/data/greece/reports_ma.csv",
    jamaica: LABS + "e4warning-reports-data/data/jamaica/reports_ma.csv",
    brazil: LABS + "e4warning-reports-data/data/brazil/reports_ma.csv",
    "southeast-jamaica": LABS + "southeast-jamaica-nowcast-data/data/reports_ma.csv",
    // the cities' portals publish the reports within 40 km of their centres (21 December 2026)
    brasilia: LABS + "brasilia-nowcast-data/data/reports_ma.csv",
    "rio-de-janeiro": LABS + "rio-de-janeiro-nowcast-data/data/reports_ma.csv",
    "sao-paulo": LABS + "sao-paulo-nowcast-data/data/reports_ma.csv",
  };
  // A preview on this computer can read other files in their place (ignored on the public site): ?feed=<address> for
  // every file, or ?feed-<id>=<address> for one (the home page reads several). They hold from page to page while the
  // tab is open; an empty address goes back to the public file.
  const local = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? (function () {
    const kept = new URLSearchParams(sessionStorage.getItem("preview") || "");
    for (const [k, v] of new URLSearchParams(location.search)) if (/^(feed|data)(-|$)/.test(k)) kept.set(k, v);
    sessionStorage.setItem("preview", kept);
    return kept;
  })() : null;
  E.feedUrl = (id) => (local && (local.get("feed-" + id) || local.get("feed"))) || E.FEEDS[id];
  // and ?data-<id>=<address> for a place's portal data (the folder that holds data/), before a portal is published
  E.dataUrl = (p) => (local && local.get("data-" + p.id)) || p.data;
  E.TYPES = {
    // the colours of the portals' maps of reports, so a type looks the same on both sites
    adult: { label: "Adult mosquitoes", one: "Adult mosquito", color: "#d95f02", shape: "circle" },
    bite: { label: "Bites", one: "Bite", color: "#7570b3", shape: "triangle" },
    site: { label: "Breeding sites", one: "Breeding site", color: "#1b9e77", shape: "square" },
  };
  const has = (o, k) => k != null && Object.prototype.hasOwnProperty.call(o, k);
  function feedRows(rows) {
    // an older file of identified adults only (no types) is not this one: better to say it cannot be read than to
    // show it as every report
    if (!(rows.columns || []).includes("type")) throw new Error("the reports file has no types");
    return rows.map((r) => ({
      date: E.day(r.date), lon: +r.lon, lat: +r.lat, type: has(E.TYPES, r.type) ? r.type : null,
      species: r.species || null, source: r.source || null,
    })).filter((r) => r.type && r.date && !isNaN(r.date) && isFinite(r.lon) && isFinite(r.lat))
      .sort((a, b) => a.date - b.date);
  }
  const feeds = {};                                             // read once per page (the home page has two cards on it)
  E.loadFeed = function (id) {
    const url = E.feedUrl(id);
    return feeds[url] || (feeds[url] = E.getCSV(url).then(feedRows));
  };
  // The description beside the file (when the reports were read); null when it cannot be read.
  E.loadFeedInfo = (id) => E.getJSON(E.feedUrl(id).replace(/\.csv(\?|$)/, ".json$1")).catch((e) => { console.warn(e); return null; });
  E.km = function (lat1, lon1, lat2, lon2) {
    const rad = Math.PI / 180, dp = (lat2 - lat1) * rad, dl = (lon2 - lon1) * rad;
    const a = Math.sin(dp / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dl / 2) ** 2;
    return 2 * 6371.0088 * Math.asin(Math.sqrt(a));
  };
  E.inCircle = (r, c) => E.km(r.lat, r.lon, c.centre[0], c.centre[1]) <= c.radius_km;
  E.countTypes = (rows) => Object.fromEntries(Object.keys(E.TYPES).map((t) => [t, rows.filter((r) => r.type === t).length]));
  E.typesText = function (rows) {
    const n = E.countTypes(rows);
    const parts = Object.keys(E.TYPES).filter((t) => n[t])
      .map((t) => `${E.fmtInt(n[t])} ${(n[t] === 1 ? E.TYPES[t].one : E.TYPES[t].label).toLowerCase()}`);
    return `${E.fmtInt(rows.length)} report${rows.length === 1 ? "" : "s"}: ${parts.join(", ")}`;
  };
  // What an adult mosquito has been identified as, and by whom (nothing for a bite or a breeding site); html: names in
  // italics, escaped. In the file, an adult has a species once Mosquito Alert's experts, or its AI with high
  // confidence, have identified it; its source says which. Greece's file also has adults that the experts could only
  // identify to a pair of species.
  E.TAXA = { albopictus: "Aedes albopictus", aegypti: "Aedes aegypti", japonicus: "Aedes japonicus",
             koreicus: "Aedes koreicus", culex: "Culex", albopictus_cretinus: "Aedes albopictus/cretinus group" };
  E.identification = function (r, html) {
    if (r.type !== "adult") return "";
    if (!r.species) return "Not yet identified";
    const name = has(E.TAXA, r.species) ? E.TAXA[r.species] : r.species === "other" ? null : String(r.species);
    const sp = !name ? "Another species" : !html ? name
      : name.replace(/^(.*?)( group)?$/, (m, latin, group) => `<em>${E.esc(latin)}</em>${group || ""}`);
    const by = r.source === "expert" ? "Mosquito Alert's experts" : r.source === "ai" ? "Mosquito Alert's AI" : null;
    return by ? `${sp}, identified by ${by}` : sp;
  };
  // A report's mark: its type's colour and shape (circle, triangle, square), so that the types differ without colour.
  E.typeIcon = function (t, size) {
    const z = size || 14, h = z / 2, T = E.TYPES[t];
    const shape = T.shape === "triangle" ? `<path d="M${h} 1.2 L${z - 1} ${z - 1.6} H1 Z"/>`
      : T.shape === "square" ? `<rect x="2" y="2" width="${z - 4}" height="${z - 4}" rx="1"/>`
      : `<circle cx="${h}" cy="${h}" r="${h - 1.5}"/>`;
    return `<svg width="${z}" height="${z}" viewBox="0 0 ${z} ${z}" aria-hidden="true">` +
      `<g fill="${T.color}" fill-opacity="0.88" stroke="#fff" stroke-width="1.5">${shape}</g></svg>`;
  };

  // ---- the page's frame ----
  E.frame = function (current) {
    const head = document.createElement("header");
    head.className = "site-header";
    head.innerHTML = `<div class="inner"><a class="brand" href="${ROOT}"><img src="${ROOT}assets/img/e4warning-logo.png" ` +
      `width="140" height="26" alt="E4Warning"><span>Vector Risk Portals</span></a>` +
      `<nav class="site-nav" aria-label="Site"><a href="${ROOT}"${current === "home" ? ' aria-current="page"' : ""}>Overview</a>` +
      `<a href="${ROOT}#about">About</a><a class="ext" href="https://www.e4warning.eu">E4Warning</a></nav></div>`;
    const places = document.createElement("nav");
    places.className = "place-nav";
    places.setAttribute("aria-label", "Places");
    places.innerHTML = placeMenu(current);
    document.body.prepend(head, places);
    menuKeys(places);
    const foot = document.createElement("footer");
    foot.className = "site-footer";
    foot.innerHTML =
      `<div class="inner">An overview of the mosquito nowcasts of the <a href="https://www.e4warning.eu">E4Warning</a> project. ` +
      `Each place's estimates are read from its own portal or data feed, linked on its page; the reports are those of ` +
      `<a href="https://www.mosquitoalert.com">Mosquito Alert</a>. Site code under the ` +
      `<a href="https://github.com/E4Warning/vector-risk">GNU GPL v3</a>. © 2025–26 ` +
      `<a href="https://johnrbpalmer.com">John R.B. Palmer</a> and the E4Warning team.</div>` +
      `<div class="inner funding"><div class="funding-logos">` +
      `<img src="${ROOT}assets/img/funded-by-eu.png" width="224" height="50" alt="Funded by the European Union">` +
      `</div><p>This project has received funding from the European Union's Horizon Europe programme (E4Warning, grant ` +
      `agreement No. 101086640). The content of this website represents the views of the author only and is ` +
      `his sole responsibility. The European Commission does not accept any responsibility for the use that may be made of ` +
      `the information it contains.</p></div>`;
    document.body.append(foot);
  };
  // The places by country: on a wide screen a drop-down list for each country, on a phone one button that opens the
  // whole list, grouped by country (the CSS shows one or the other).
  function placeMenu(current) {
    const link = (p) => `<li><a href="${E.href(p)}"${p.id === current ? ' aria-current="page"' : ""}>${E.esc(p.name)}</a></li>`;
    const places = (c) => c.places.map(E.place).filter(Boolean);
    const here = E.place(current);
    const wide = E.COUNTRIES.map((c) => `<li class="country${E.countryOf(current) === c ? " current" : ""}">` +
      `<button type="button" class="country-btn" aria-expanded="false" aria-controls="menu-${c.id}">${E.esc(c.name)}` +
      `<span class="caret" aria-hidden="true"></span></button>` +
      `<ul class="dropdown" id="menu-${c.id}" hidden>${places(c).map(link).join("")}</ul></li>`).join("");
    const phone = `<button type="button" class="phone-btn" aria-expanded="false" aria-controls="menu-phone">Places` +
      (here ? `: <span class="phone-here">${E.esc(here.name)}</span>` : "") + `<span class="caret" aria-hidden="true"></span></button>` +
      `<div class="phone-list" id="menu-phone" hidden>` + E.COUNTRIES.map((c) =>
        `<p class="phone-country" id="phone-${c.id}">${E.esc(c.name)}</p><ul aria-labelledby="phone-${c.id}">` +
        places(c).map(link).join("") + `</ul>`).join("") + `</div>`;
    return `<ul class="country-menu">${wide}</ul><div class="phone-menu">${phone}</div>`;
  }
  // Keyboard and pointer: a button opens or closes its list (Enter or Space); the down arrow opens it and goes to its
  // first place, the arrows move along it, Escape closes it and returns to its button; a click elsewhere, or moving
  // the focus out of a list, closes it.
  function menuKeys(nav) {
    const buttons = [...nav.querySelectorAll("button[aria-controls]")];
    const listOf = (b) => document.getElementById(b.getAttribute("aria-controls"));
    const isOpen = (b) => b.getAttribute("aria-expanded") === "true";
    const close = (b) => { b.setAttribute("aria-expanded", "false"); listOf(b).hidden = true; };
    const open = (b) => { for (const o of buttons) if (o !== b) close(o); b.setAttribute("aria-expanded", "true"); listOf(b).hidden = false; };
    for (const b of buttons) {
      const box = b.parentElement, links = () => [...listOf(b).querySelectorAll("a")];
      b.addEventListener("click", () => (isOpen(b) ? close(b) : open(b)));
      box.addEventListener("keydown", (e) => {
        const ls = links(), i = ls.indexOf(document.activeElement);
        if (e.key === "Escape" && isOpen(b)) { e.preventDefault(); close(b); b.focus(); }
        else if (e.key === "ArrowDown") { e.preventDefault(); if (!isOpen(b)) open(b); ls[Math.min(i + 1, ls.length - 1)].focus(); }
        else if (e.key === "ArrowUp" && i >= 0) { e.preventDefault(); if (i === 0) b.focus(); else ls[i - 1].focus(); }
        else if ((e.key === "Home" || e.key === "End") && i >= 0) { e.preventDefault(); ls[e.key === "Home" ? 0 : ls.length - 1].focus(); }
      });
      box.addEventListener("focusout", (e) => { if (e.relatedTarget && !box.contains(e.relatedTarget)) close(b); });
    }
    document.addEventListener("click", (e) => { if (!nav.contains(e.target)) for (const b of buttons) close(b); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") for (const b of buttons) if (isOpen(b)) close(b); });
  }

  E.chip = (status) => `<span class="chip ${status}">${E.STATUS[status].label}</span>`;
  E.fail = function (el, err, what) {
    console.warn(err);
    el.innerHTML = `<p class="error">${E.esc(what || "The data could not be read just now")}. Please try again later.</p>`;
  };
  // Redraw on a change of width (not of height, which phones change while scrolling).
  E.onResize = function (fn) {
    let w = window.innerWidth, timer = null;
    window.addEventListener("resize", () => {
      if (window.innerWidth === w) return;
      w = window.innerWidth;
      clearTimeout(timer);
      timer = setTimeout(fn, 150);
    });
  };

  // ---- background maps ----
  // Esri's light grey map (CARTO's light map now needs a key), and its place names on top where they help.
  const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/";
  E.ESRI_GREY = ESRI + "Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";
  E.ESRI_GREY_CREDIT = 'Background map &copy; <a href="https://www.esri.com">Esri</a>, HERE, Garmin, &copy; ' +
    '<a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, and the GIS user community';
  E.lightTiles = function (map, names) {
    L.tileLayer(E.ESRI_GREY, { maxNativeZoom: 16, maxZoom: 19, attribution: E.ESRI_GREY_CREDIT }).addTo(map);
    if (names) L.tileLayer(ESRI + "Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}", { maxNativeZoom: 16, maxZoom: 19 }).addTo(map);
  };
  // Catalonia: the ICGC's grey map (CC BY 4.0), faded, as on the Barcelona portal
  E.icgcTiles = (map) => L.tileLayer("https://geoserveis.icgc.cat/servei/catalunya/mapa-base/wmts/estandard-gris/MON3857NW/{z}/{x}/{y}.png", {
    maxZoom: 18, minZoom: 7, opacity: 0.55,
    attribution: 'Background map &copy; <a href="https://www.icgc.cat/">Institut Cartogràfic i Geològic de Catalunya</a>',
  }).addTo(map);
  E.newMap = function (id, opts) {
    const map = L.map(id, { scrollWheelZoom: false, zoomSnap: 0.25, ...(opts || {}) });
    map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    return map;
  };

  // ---- charts ----
  // The daily series (as on the portals): line, 90% band, the provisional days dashed with a lighter band, a grey
  // reference line, a marked day, and a pointer with its tip.
  // o: rows and prov [{date, mean, lo, hi}], color, tip (row => text), height, xDomain, yMax, tickFormat,
  //    ref [{date, mean}] (grey), mark {date, text}, provText.
  E.seriesChart = function (el, o) {
    const width = Math.max(280, Math.floor(el.clientWidth || 640));
    const color = o.color;
    const rows = o.rows || [];
    const prov = (o.prov || []).map((r) => ({ ...r, prov: true }));
    const joined = prov.length && rows.length ? [rows[rows.length - 1], ...prov] : prov;
    const all = rows.concat(prov);
    if (!all.length) { el.innerHTML = '<p class="sub">No estimates for these days.</p>'; return null; }
    const hasBand = all.some((r) => r.lo != null);
    const span = o.xDomain ? (o.xDomain[1] - o.xDomain[0]) / 864e5 : (all[all.length - 1].date - all[0].date) / 864e5;
    const marks = [Plot.ruleY([0], { stroke: "#cccccc" })];
    if (hasBand) {
      marks.push(Plot.areaY(rows, { x: "date", y1: "lo", y2: "hi", fill: color, fillOpacity: 0.2 }));
      if (joined.length) marks.push(Plot.areaY(joined, { x: "date", y1: "lo", y2: "hi", fill: color, fillOpacity: 0.1 }));
    }
    if (o.ref && o.ref.length) marks.push(Plot.lineY(o.ref, { x: "date", y: "mean", stroke: "#8c8c8c", strokeWidth: 1.25 }));
    marks.push(Plot.lineY(rows, { x: "date", y: "mean", stroke: color, strokeWidth: 2 }));
    if (joined.length) marks.push(Plot.lineY(joined, { x: "date", y: "mean", stroke: color, strokeWidth: 2, strokeDasharray: "5,4" }));
    if (o.mark) {
      marks.push(Plot.ruleX([o.mark.date], { stroke: E.INK2, strokeWidth: 1, strokeDasharray: "2,2" }),
                 Plot.text([o.mark], { x: "date", text: "text", frameAnchor: "top", textAnchor: o.mark.anchor || "end",
                                       dx: o.mark.anchor === "start" ? 4 : -4, dy: -12, fill: E.INK2, fontSize: 11 }));
    }
    const tip = (d) => o.tip(d) + (d.prov ? "\n" + (o.provText || "Provisional") : "");
    marks.push(
      Plot.ruleX(all, Plot.pointerX({ x: "date", stroke: E.INK2, strokeOpacity: 0.4 })),
      Plot.dot(all, Plot.pointerX({ x: "date", y: "mean", r: 4, fill: color, stroke: "white", strokeWidth: 1.5 })),
      Plot.tip(all, Plot.pointerX({ x: "date", y: "mean", title: tip, fontSize: 12, lineHeight: 1.3 }))
    );
    // more than 500 days: a tick each quarter, or on a phone each year; else each month, or every other month
    const every = span > 500 ? (width < 560 ? 12 : 3) : width < 560 ? 2 : 1;
    const longFormat = width < 560 ? E.fmtYear : E.fmtMonthYear;
    const chart = Plot.plot({
      width, height: o.height || 240, marginLeft: 50, marginRight: 14, marginTop: 24, marginBottom: 28,
      style: { fontFamily: "inherit", fontSize: "12px", color: E.INK2, overflow: "visible" },
      x: { type: "utc", label: null, ...(o.xDomain ? { domain: o.xDomain } : {}),
           ...(span > 75 ? { ticks: d3.utcMonth.every(every), tickFormat: span > 500 ? longFormat : E.fmtMonth }
                         : { ticks: width < 560 ? d3.utcSunday.every(2) : 6, tickFormat: E.fmtDayShort }) },
      y: { label: null, grid: true, nice: true, zero: true, ...(o.yMax > 0 ? { domain: [0, o.yMax] } : {}),
           tickFormat: o.tickFormat },
      marks,
    });
    el.replaceChildren(chart);
    return chart;
  };
  // A card's small chart of the last 30 days: the line and its band, the provisional days dashed, today's dot.
  E.sparkline = function (el, rows, prov, color, label) {
    const width = Math.max(180, Math.floor(el.clientWidth || 260));
    const p = (prov || []).map((r) => ({ ...r, prov: true }));
    const joined = p.length && rows.length ? [rows[rows.length - 1], ...p] : p;
    const all = rows.concat(p);
    if (!all.length) { el.replaceChildren(); return; }
    const last = all[all.length - 1];
    const marks = [];
    if (all.some((r) => r.lo != null)) {
      marks.push(Plot.areaY(rows, { x: "date", y1: "lo", y2: "hi", fill: color, fillOpacity: 0.16 }));
      if (joined.length) marks.push(Plot.areaY(joined, { x: "date", y1: "lo", y2: "hi", fill: color, fillOpacity: 0.08 }));
    }
    marks.push(Plot.lineY(rows, { x: "date", y: "mean", stroke: color, strokeWidth: 1.75 }));
    if (joined.length) marks.push(Plot.lineY(joined, { x: "date", y: "mean", stroke: color, strokeWidth: 1.75, strokeDasharray: "3,3" }));
    marks.push(Plot.dot([last], { x: "date", y: "mean", r: 3, fill: color }));
    const chart = Plot.plot({ width, height: 52, marginTop: 4, marginBottom: 4, marginLeft: 2, marginRight: 6,
                              x: { type: "utc", axis: null }, y: { axis: null, zero: true }, marks });
    chart.setAttribute("role", "img");
    if (label) chart.setAttribute("aria-label", label);
    el.replaceChildren(chart);
  };
  // A colour ramp's legend: the colours blended from end to end, as the maps draw them, and the labels at both ends.
  let rampId = 0;
  E.rampLegend = function (colors, lo, hi) {
    const id = "ramp-" + ++rampId;
    return `<svg class="ramp" viewBox="0 0 220 10" preserveAspectRatio="none" aria-hidden="true"><defs>` +
      `<linearGradient id="${id}">` + colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join("") +
      `</linearGradient></defs><rect width="220" height="10" fill="url(#${id})"/></svg>` +
      `<div class="ramp-labels"><span>${lo}</span><span>${hi}</span></div>`;
  };
})();
