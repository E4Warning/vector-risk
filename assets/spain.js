/* Spain's page: the daily estimates of Mosquito Alert's model for Spain (MosquitoAlertES), read live from its
   repository: a map of a chosen day, for every municipality (Mapbox vector tiles coloured by the day's file) or on a
   1 km grid (the day's GeoTIFF), the day of the model's newest run, its daily report, and each day's mean for Spain
   since 2024 with the autonomous communities to compare. The map, its colours and its files are those of the
   earlier version of this site. Needs mapbox-gl, chroma, georaster and georaster-layer-for-leaflet (spain/index.html). */
(function () {
  "use strict";
  const E = window.E4W;
  const p = E.place("spain");
  const S = E.SPAIN;
  E.frame("spain");
  const main = document.getElementById("place");
  const $ = (id) => document.getElementById(id);

  // The municipalities' tilesets on Mapbox (a public token, for these tilesets only), the day's files, the colours.
  const MAPBOX = {
    token: "pk.eyJ1Ijoiam9obnJicGFsbWVyIiwiYSI6ImFRTXhoaHcifQ.UwIptK0Is5dJdN8q-1djww",
    low: { url: "mapbox://johnrbpalmer.4bfv6pbn", layer: "spain_municipality_boundaries-7m7u82" },
    high: { url: "mapbox://johnrbpalmer.48qdct4s", layer: "spain_municipality_boundaries-dzvpt0" },
  };
  const MUNI = (d) => S.base + "muni_preds_" + d + ".json";
  const GRID = (d) => S.base + "a004_MA_predictions_all_spain_aemet_weather_forecast_pred_raster_brms_MC10_1000_" + d + ".tiff";
  const FIRST = "2024-01-01";                                   // the first day of the files
  const MAX = 0.3;                                              // values from 0.3 take the top colour
  const scale = chroma.scale("Spectral").domain([1, 0]);
  const colorOf = (v) => scale(Math.min(v, MAX) / MAX).hex();
  const PENINSULA = [[35.9, -9.6], [43.9, 4.4]];                // [south-west, north-east] as lat, lon
  const BG = {
    satellite: { tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
                 attribution: "Imagery &copy; Esri. Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community" },
    light: { tiles: [E.ESRI_GREY], attribution: E.ESRI_GREY_CREDIT },
  };
  // The autonomous communities of the feed (time_profile_ccaas.json), by their NUTS 2 codes, to compare with.
  const CCAA = [["ES61", "Andalucía"], ["ES24", "Aragón"], ["ES12", "Principado de Asturias"], ["ES53", "Illes Balears"],
    ["ES13", "Cantabria"], ["ES41", "Castilla y León"], ["ES42", "Castilla-La Mancha"], ["ES51", "Cataluña/Catalunya"],
    ["ES63", "Ciudad Autónoma de Ceuta"], ["ES64", "Ciudad Autónoma de Melilla"], ["ES30", "Comunidad de Madrid"],
    ["ES22", "Comunidad Foral de Navarra"], ["ES52", "Comunitat Valenciana"], ["ES43", "Extremadura"], ["ES11", "Galicia"],
    ["ES23", "La Rioja"], ["ES21", "País Vasco/Euskadi"], ["ES62", "Región de Murcia"]];
  const fmt3 = (x) => (x == null || isNaN(x) ? "–" : E.fmtNum(x, 3));

  // shown: the day each view last drew; stats: what the line under the map said for it
  const state = { date: null, view: "muni", bg: "satellite", opacity: 0.7, run: null, last: null, shown: {}, stats: {} };
  const setStats = (view, html) => { state.stats[view] = html; if (state.view === view) $("es-stats").innerHTML = html; };

  const toggle = (label, key, items) => `<div class="control"><span id="es-${key}-label">${label}</span>` +
    `<div class="toggle" role="group" aria-labelledby="es-${key}-label">` +
    items.map(([v, t], i) => `<button type="button" data-${key}="${v}" aria-pressed="${i === 0}">${t}</button>`).join("") + `</div></div>`;
  main.innerHTML =
    `<p class="crumb"><a href="${E.ROOT}">← All places</a></p>` +
    `<div class="place-title"><h1>Spain</h1>${E.chip(p.status)}</div>` +
    `<p class="lede">${p.lede}</p><p class="sub" id="es-run">Reading the date of the newest run…</p>` +
    `<div class="actions"><a class="btn primary ext" href="${S.report}">Daily report</a>` +
    `<a class="btn ext" href="${S.repo}">Data and code</a></div>` +
    `<section class="section" aria-labelledby="es-map-title"><h2 id="es-map-title">Map</h2>` +
    `<div class="controls"><label class="control" for="es-date">Day<input type="date" id="es-date" min="${FIRST}"></label>` +
    toggle("Map", "view", [["muni", "Municipalities"], ["grid", "1 km grid"]]) +
    toggle("Background", "bg", [["satellite", "Satellite"], ["light", "Light"]]) +
    `<label class="control" for="es-opacity">Opacity<input type="range" id="es-opacity" min="10" max="100" step="5" value="70"></label></div>` +
    `<div class="map es-map" role="region" aria-label="Map of Spain"><div id="es-muni" class="es-layer"></div>` +
    `<div id="es-grid" class="es-layer" hidden></div></div>` +
    `<div class="es-legend"><span>${S.label}</span><div>` +
    E.rampLegend([0, 0.25, 0.5, 0.75, 1].map((t) => scale(t).hex()), "0", E.fmtNum(MAX, 1) + "+") + `</div></div>` +
    `<div class="stats" id="es-stats"></div>` +
    `<p class="note">The ${S.label.toLowerCase()} is, in the words of the daily report, a relative measure of the variation ` +
    `in the risk of human contact with tiger mosquitoes across Spain and over time. Values from ${E.fmtNum(MAX, 1)} take the ` +
    `top colour; on the grid, squares without a value are left clear.</p></section>` +
    `<section class="section" aria-labelledby="es-days-title"><h2 id="es-days-title">Day by day</h2>` +
    `<p class="sub">Each day's mean for Spain, as the model's files give it, since ${E.fmtDay(FIRST)}. The days after ` +
    `the newest run (dashed) are its forecasts.</p>` +
    `<div class="controls"><label class="control" for="es-ccaa">Compare with<select id="es-ccaa">` +
    `<option value="">No autonomous community</option>` +
    CCAA.map(([c, n]) => `<option value="${c}">${E.esc(n)}</option>`).join("") + `</select></label></div>` +
    `<div class="legend-inline" id="es-legend"></div><div class="chart" id="es-chart"></div></section>` +
    `<section class="section" aria-labelledby="es-about-title"><h2 id="es-about-title">About these estimates</h2>` +
    `<p>The estimates come from Mosquito Alert's model for Spain, MosquitoAlertES, which is run every day. Each run ` +
    `estimates the days up to the newest data and forecasts the six days ahead with the weather forecast of the Spanish ` +
    `meteorological agency, AEMET. Its <a class="ext" href="${S.report}">daily report</a> gives the newest results for Spain ` +
    `and for each autonomous community, and its <a class="ext" href="${S.repo}">repository</a> holds the files read here.</p></section>`;

  // ---- the map: municipalities (Mapbox GL) or the 1 km grid (Leaflet), one of them shown at a time ----
  let mb = null, mbReady = null, lf = null, lfBase = null, grid = null;
  const narrow = () => window.innerWidth < 700;

  function ensureMb() {
    if (mbReady) return mbReady;
    if (!window.mapboxgl || !mapboxgl.supported()) {
      mbReady = Promise.reject(new Error("WebGL is not available"));
      return mbReady;
    }
    mapboxgl.accessToken = MAPBOX.token;
    const bgLayer = (k) => ({ id: "bg-" + k, type: "raster", source: k, layout: { visibility: state.bg === k ? "visible" : "none" } });
    mb = new mapboxgl.Map({
      container: "es-muni",
      style: { version: 8, sources: {
        satellite: { type: "raster", tiles: BG.satellite.tiles, tileSize: 256, attribution: BG.satellite.attribution },
        light: { type: "raster", tiles: BG.light.tiles, tileSize: 256, maxzoom: 16, attribution: BG.light.attribution },
      }, layers: [bgLayer("satellite"), bgLayer("light")] },
      bounds: [[PENINSULA[0][1], PENINSULA[0][0]], [PENINSULA[1][1], PENINSULA[1][0]]],
      fitBoundsOptions: { padding: 8 }, cooperativeGestures: true,
    });
    mb.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-left");
    mbReady = new Promise((resolve) => mb.on("load", () => {
      mb.addSource("muni-low", { type: "vector", url: MAPBOX.low.url, minzoom: 0, maxzoom: 8 });
      mb.addSource("muni-high", { type: "vector", url: MAPBOX.high.url, minzoom: 8, maxzoom: 15 });
      const paint = { "fill-color": "rgba(0, 0, 0, 0)", "fill-opacity": state.opacity };
      mb.addLayer({ id: "muni-high", type: "fill", source: "muni-high", "source-layer": MAPBOX.high.layer, minzoom: 8, maxzoom: 22, paint });
      mb.addLayer({ id: "muni-low", type: "fill", source: "muni-low", "source-layer": MAPBOX.low.layer, minzoom: 0, maxzoom: 8, paint });
      const popup = new mapboxgl.Popup({ closeButton: false, closeOnClick: false });
      const show = (e) => {
        const f = e.features && e.features[0];
        if (!f) return;
        const code = f.properties && f.properties.NATCODE != null ? String(f.properties.NATCODE) : null;
        const info = code && muniLookup.get(code);
        const name = (info && info.name) || (f.properties && f.properties.NAMEUNIT) || "Municipality";
        popup.setLngLat(e.lngLat).setHTML(`<strong>${E.esc(name)}</strong><br>${S.label}: ${info ? fmt3(info.value) : "no value"}`).addTo(mb);
        mb.getCanvas().style.cursor = "pointer";
      };
      const hide = () => { popup.remove(); mb.getCanvas().style.cursor = ""; };
      for (const id of ["muni-high", "muni-low"]) {
        mb.on("mousemove", id, show);
        mb.on("click", id, show);
        mb.on("mouseleave", id, hide);
      }
      resolve();
    }));
    return mbReady;
  }

  let muniLookup = new Map();
  async function showMuni(date) {
    $("es-stats").innerHTML = `<div>Loading ${E.fmtDay(date)}…</div>`;
    try {
      const [rows] = await Promise.all([E.getJSON(MUNI(date)), ensureMb()]);
      if (date !== state.date || state.view !== "muni") return;           // the reader has moved on
      muniLookup = new Map();
      const expr = ["match", ["to-string", ["get", "NATCODE"]]];
      const seen = new Set();
      let sum = 0;
      for (const r of rows) {
        const code = r.NATCODE != null ? String(r.NATCODE) : null;
        const v = r.ma_prob_mean;
        if (!code) continue;
        muniLookup.set(code, { value: v, name: r.NAMEUNIT });
        sum += parseFloat(v) || 0;
        if (v != null && !seen.has(code)) { seen.add(code); expr.push(code, colorOf(v)); }
      }
      expr.push("rgba(0, 0, 0, 0)");
      for (const id of ["muni-high", "muni-low"]) mb.setPaintProperty(id, "fill-color", seen.size ? expr : "rgba(0, 0, 0, 0)");
      state.shown.muni = date;
      setStats("muni", `<div>Day: <strong>${E.fmtDay(date)}</strong>${forecastText(date)}</div>` +
        `<div>Municipalities: <strong>${E.fmtInt(rows.length)}</strong></div>` +
        `<div>Average of the municipalities: <strong>${fmt3(rows.length ? sum / rows.length : null)}</strong></div>`);
    } catch (err) {
      console.warn(err);
      if (/WebGL/.test(String(err && err.message))) {
        $("es-muni").innerHTML = '<p class="sub" style="padding:1rem">This map needs WebGL, which this browser does not offer. The 1 km grid is shown instead.</p>';
        setView("grid");
        return;
      }
      $("es-stats").innerHTML = `<div class="error">The estimates for ${E.fmtDay(date)} could not be read just now.</div>`;
    }
  }

  function ensureLf() {
    if (lf) return lf;
    lf = E.newMap("es-grid");
    lf.fitBounds(PENINSULA, { padding: [8, 8] });
    setLfBase();
    return lf;
  }
  function setLfBase() {
    if (!lf) return;
    if (lfBase) lf.removeLayer(lfBase);
    const b = BG[state.bg];
    lfBase = L.tileLayer(b.tiles[0], { maxNativeZoom: state.bg === "light" ? 16 : 19, maxZoom: 19, attribution: b.attribution });
    lfBase.addTo(lf);
    lfBase.bringToBack();
  }
  async function showGrid(date) {
    ensureLf();
    $("es-stats").innerHTML = `<div>Loading ${E.fmtDay(date)}…</div>`;
    try {
      const r = await fetch(GRID(date));
      if (!r.ok) throw new Error(GRID(date) + " (" + r.status + ")");
      const raster = await parseGeoraster(await r.arrayBuffer());
      if (date !== state.date || state.view !== "grid") return;
      if (grid) lf.removeLayer(grid);
      const nodata = raster.noDataValue;
      grid = new GeoRasterLayer({
        georaster: raster, opacity: state.opacity, resolution: 256,
        pixelValuesToColorFn: (px) => {
          const v = px[0];
          if (!Number.isFinite(v) || v <= 0 || (nodata !== undefined && v === nodata)) return null;
          return colorOf(v);
        },
      });
      grid.addTo(lf);
      state.shown.grid = date;
      setStats("grid", `<div>Day: <strong>${E.fmtDay(date)}</strong>${forecastText(date)}</div>` +
        `<div>Grid: <strong>squares of 1 km</strong></div>`);
    } catch (err) {
      console.warn(err);
      $("es-stats").innerHTML = `<div class="error">The grid for ${E.fmtDay(date)} could not be read just now.</div>`;
    }
  }
  const forecastText = (date) => (state.run && E.day(date) > state.run ? ` (forecast of the run of ${E.fmtDay(state.run)})` : "");

  function setView(v) {
    state.view = v;
    for (const b of document.querySelectorAll("[data-view]")) b.setAttribute("aria-pressed", String(b.dataset.view === v));
    $("es-muni").hidden = v !== "muni";
    $("es-grid").hidden = v !== "grid";
    if (v === "grid") {
      const first = !lf;
      ensureLf();
      if (!first) lf.invalidateSize();
      if (mb && first) {                                         // carry over the view (Leaflet's zoom is one more)
        const c = mb.getCenter();
        lf.setView([c.lat, c.lng], Math.round(mb.getZoom() + 1));
      }
    } else if (mb) mb.resize();
    load();
  }
  function load() {
    if (!state.date) return;
    if (state.view === "muni" && state.shown.muni !== state.date) showMuni(state.date);
    else if (state.view === "grid" && state.shown.grid !== state.date) showGrid(state.date);
    else $("es-stats").innerHTML = state.stats[state.view] || "";
  }

  for (const b of document.querySelectorAll("[data-view]")) b.addEventListener("click", () => setView(b.dataset.view));
  for (const b of document.querySelectorAll("[data-bg]")) b.addEventListener("click", () => {
    state.bg = b.dataset.bg;
    for (const o of document.querySelectorAll("[data-bg]")) o.setAttribute("aria-pressed", String(o === b));
    if (mb && mb.isStyleLoaded()) for (const k of ["satellite", "light"]) mb.setLayoutProperty("bg-" + k, "visibility", k === state.bg ? "visible" : "none");
    setLfBase();
  });
  $("es-opacity").addEventListener("input", (e) => {
    state.opacity = +e.target.value / 100;
    if (mb && mb.isStyleLoaded()) for (const id of ["muni-high", "muni-low"]) if (mb.getLayer(id)) mb.setPaintProperty(id, "fill-opacity", state.opacity);
    if (grid) grid.setOpacity(state.opacity);
  });
  $("es-date").addEventListener("change", (e) => {
    const v = e.target.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || v < FIRST || (state.last && v > E.iso(state.last))) return;
    state.date = v;
    state.shown = {};
    load();
  });
  E.onResize(() => { if (mb) mb.resize(); if (lf) lf.invalidateSize(); });

  // ---- the series, the newest run, then the map of today (or of the last day of the files) ----
  let series = null, ccaaRows = null;
  E.loadSpain().then(({ rows, run }) => {
    series = rows;
    state.run = run;
    state.last = rows.length ? rows[rows.length - 1].date : null;
    $("es-run").textContent = run
      ? `Newest model run: ${E.fmtDay(run)}. The days after it, to ${E.fmtDay(state.last)}, are its forecasts.`
      : "";
    start();
    drawChart();
    E.onResize(drawChart);
  }).catch((err) => {
    console.warn(err);
    $("es-run").textContent = "";
    E.fail($("es-chart"), err, "The series could not be read just now");
    start();
  });
  function start() {
    const today = E.todayIn(p.tz);
    const last = state.last ? E.iso(state.last) : today;
    state.date = today < FIRST ? FIRST : today > last ? last : today;
    const input = $("es-date");
    input.max = last;
    input.value = state.date;
    load();
  }

  function drawChart() {
    if (!series) return;
    const code = $("es-ccaa").value;
    const name = code ? (CCAA.find((c) => c[0] === code) || [])[1] : null;
    const ref = code && ccaaRows ? ccaaRows.filter((r) => r.code === code) : null;
    const w = E.splitRun(series, state.run);
    $("es-legend").innerHTML =
      `<span class="key"><span class="line" style="border-color:${S.color}"></span>Spain, mean</span>` +
      (w.prov.length ? `<span class="key"><span class="line dash" style="border-color:${S.color}"></span>Forecasts of the newest run</span>` : "") +
      (name ? `<span class="key"><span class="line" style="border-color:#8c8c8c"></span>${E.esc(name)}</span>` : "");
    E.seriesChart($("es-chart"), {
      rows: w.rows, prov: w.prov, color: S.color, height: 260, ref: ref || undefined,
      tip: (r) => `${E.fmtDay(r.date)}\nSpain, mean: ${fmt3(r.mean)}`,
      provText: state.run ? "Forecast of the run of " + E.fmtDay(state.run) : "Forecast",
      mark: state.run ? { date: state.run, text: "Newest run" } : null,
    });
  }
  $("es-ccaa").addEventListener("change", () => {
    if (!$("es-ccaa").value || ccaaRows) { drawChart(); return; }
    $("es-ccaa").disabled = true;
    E.getJSON(S.base + "time_profile_ccaas.json").then((rows) => {
      ccaaRows = rows.filter((r) => r.ma_prob_mean != null).map((r) => ({ code: r.CODNUT2, date: E.day(r.date), mean: +r.ma_prob_mean }));
    }).catch((err) => console.warn(err)).finally(() => { $("es-ccaa").disabled = false; drawChart(); });
  });
})();
