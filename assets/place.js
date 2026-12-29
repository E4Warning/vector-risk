/* A place's page (<place>/index.html, its id in data-place): for a place with a portal, today's estimate, this season
   and the one before as the portal shows them, and for Barcelona the street-level map of the year; for a country
   without estimates of its own, a map of its Mosquito Alert reports. Everything is read live from the portals' public
   files and from the files of Mosquito Alert reports (E.FEEDS). */
(function () {
  "use strict";
  const E = window.E4W;
  const p = E.place(document.body.dataset.place);
  const main = document.getElementById("place");
  E.frame(p ? p.id : "");
  if (!p) { main.innerHTML = '<p class="error">This place is not on the site.</p>'; return; }
  const $ = (id) => document.getElementById(id);

  // ---- the top of the page: where we are, the name and status, what the page shows ----
  function head(lede) {
    const parent = p.parent && E.place(p.parent);
    return `<p class="crumb"><a href="${E.ROOT}">← All places</a>` +
      (parent ? ` · <a href="${E.href(parent)}">${E.esc(parent.name)}</a>` : "") + `</p>` +
      `<div class="place-title"><h1>${E.esc(p.name)}</h1>${E.chip(p.status)}</div>` +
      (p.where ? `<p class="sub">${E.esc(p.where)}</p>` : "") +
      `<p class="lede">${lede}</p>` + (p.warning ? `<div class="warning">${p.warning}</div>` : "");
  }

  if (p.kind === "nowcast") nowcastPage();
  else if (p.kind === "reports") reportsPage();

  // =====================================================================================================
  // A place with a portal
  // =====================================================================================================
  function nowcastPage() {
    const multi = p.measures.length > 1;
    const toggle = multi ? `<div class="controls"><div class="control"><span id="measure-label">Measure</span>` +
      `<div class="toggle" role="group" aria-labelledby="measure-label">` +
      p.measures.map((m, i) => `<button type="button" data-m="${m}" aria-pressed="${i === 0}">${E.MEASURES[m].short}</button>`).join("") +
      `</div></div></div>` : "";
    main.innerHTML = head(p.lede) +
      `<div class="actions"><a class="btn primary ext" href="${p.portal}">Open the portal</a>` +
      `<a class="btn ext" href="${p.portal}about.html">About the estimates</a></div>` +
      `<section class="section" aria-labelledby="today-title"><h2 id="today-title">Today</h2>` +
      `<div class="tiles" id="tiles"><p class="sub">Loading…</p></div><p class="sub" id="today-note"></p></section>` +
      (p.id === "barcelona" ? map20Section() : (p.feed ? feedSection() : "") + slotSection()) +
      `<section class="section" aria-labelledby="days-title"><h2 id="days-title">Day by day</h2>` +
      `<p class="sub" id="days-sub"></p>${toggle}` +
      `<div class="legend-inline" id="days-legend"></div>` +
      `<div class="chart-block" id="block-cur"><h3 class="chart-title" id="cur-title"></h3><div class="chart" id="chart-cur"></div>` +
      `<p class="note" id="cur-note"></p></div>` +
      `<div class="chart-block" id="block-prev" hidden><h3 class="chart-title" id="prev-title"></h3><div class="chart" id="chart-prev"></div>` +
      `<p class="note" id="prev-note"></p></div></section>` +
      `<section class="section" aria-labelledby="about-title"><h2 id="about-title">About these estimates</h2>` +
      p.measures.map((m) => `<p>${E.MEASURES[m].about}</p>`).join("") +
      (p.id === "barcelona" ? `<p>Levels are those of a typical year: a year's own level cannot be known while its season is in ` +
        `progress, so it is left out of the estimates. The timing and the differences between places are not affected.</p>` : "") +
      `<p>How the estimates are made, their data and their licence: the portal's ` +
      `<a class="ext" href="${p.portal}about.html">About page</a>.</p></section>`;

    const base = p.data + "data/";
    const hindcast = p.id === "barcelona";                      // the regions' portals have no hindcast files yet
    Promise.all([
      E.loadNowcast(p),
      hindcast ? E.getCSV(base + "hindcast_citywide.csv").catch((e) => { console.warn(e); return []; }) : [],
      hindcast ? E.getCSV(base + "hindcast_season.csv").catch((e) => { console.warn(e); return []; }) : [],
    ]).then(([nc, hind, hindSeason]) => {
      today(nc);
      seasons(nc, hind, hindSeason);
    }).catch((err) => {
      E.fail($("tiles"), err, "The estimates could not be read just now");
      $("block-cur").hidden = true;
    });
    if (p.id === "barcelona") map20();
    if (p.feed) feedForPlace();
  }

  // Today's estimate of each measure (the provisional day when the weather record has not reached it yet).
  function today(nc) {
    const rows = p.measures.map((m) => [m, E.todayRow(p, nc, m)]).filter(([, r]) => r);
    if (!rows.length) { $("tiles").innerHTML = '<p class="sub">No estimate yet.</p>'; return; }
    const r0 = rows[0][1];
    $("today-title").textContent = r0.isToday ? "Today, " + E.fmtDay(r0.date) : "Newest estimate: " + E.fmtDay(r0.date);
    $("tiles").innerHTML = rows.map(([m, r]) => {
      const M = E.MEASURES[m], f = E.fmtValue(m);
      return `<div class="tile"><div class="title">${M.short}</div><div class="label">${E.esc(p.unit || M.unit)}</div>` +
        `<div class="value"><span class="swatch" style="background:${M.color}"></span>${f(r.mean)}</div>` +
        `<div class="detail">90% interval ${f(r.lo)} to ${f(r.hi)}</div></div>`;
    }).join("");
    $("today-note").textContent = r0.provisional
      ? "Provisional: estimated with forecast-model weather until the weather record reaches this day. Issued " +
        E.fmtDay(nc.latest.issue_date) + "."
      : "Issued " + E.fmtDay(nc.latest.issue_date) + ".";
  }
  function multiTitle(m) { return p.measureLabel && m === "smart_trap_catch" ? p.measureLabel : E.MEASURES[m].label; }

  // This season and the one before, on the same axes, as the portal shows them: Barcelona's from their newest
  // hindcast (estimated again with the newest models) and the days issued after it; a region's as issued.
  function seasons(nc, hind, hindSeason) {
    const years = (nc.latest.years || []).slice();
    const cur = years.length ? years[years.length - 1] : +E.todayIn(p.tz).slice(0, 4);
    const prev = cur - 1;
    const inYear = (rows, y) => rows.filter((r) => r.date && r.date.getUTCFullYear() === y);
    const after = (rows, d) => (d ? rows.filter((r) => r.date > d) : rows);
    const lastDate = (rows) => (rows.length ? rows[rows.length - 1].date : null);
    function season(y) {
      const h = inYear(hind, y);
      if (h.length) {
        const rows = h.concat(after(inYear(nc.series, y), lastDate(h)));
        return { rows, hindcast: true, own: h.filter((r) => r.source !== "issued"),
                 made: (hindSeason.find((s) => s.year === y) || {}).made };
      }
      const rows = inYear(nc.series, y);
      return rows.length ? { rows, hindcast: false } : null;
    }
    const curS = season(cur), prevS = season(prev);
    const prov = after(inYear(nc.prov, cur), curS ? lastDate(curS.rows) : null);
    const first = nc.series.length ? nc.series[0].date : null;
    const fromMonth = first && first.getUTCFullYear() === cur ? first.getUTCMonth() : 0;
    const domain = (y) => [new Date(Date.UTC(y, y === cur ? fromMonth : 0, 1)), new Date(Date.UTC(y, 11, 31))];

    const hasPrev = !!(prevS && prevS.rows.length);
    $("days-sub").textContent = (hasPrev ? "This season and the one before, on the same scale. " : "") +
      "The line is each day's estimate and the band its 90% interval." + (prov.length ? " The dashed stretch at the " +
      "end shows provisional days, estimated with forecast-model weather until the weather record reaches them." : "");
    const note = (y, s) => {
      if (!s) return "";
      // a portal that estimates every day again with each new fit of its model says which (Spain: latest.json's fitted)
      if (!s.hindcast) return nc.latest.fitted
        ? `As published by the portal: every day estimated with the model fitted on ${E.fmtDay(nc.latest.fitted)}.`
        : "As published by the portal.";
      const made = s.made ? E.fmtDay(s.made) : "";
      if (y < cur) return `The nowcast did not yet run in ${y}: these estimates were made afterwards, on ${made}, with the models of that day.`;
      const asof = s.own.length ? E.fmtDay(lastDate(s.own)) : "";
      const issued = s.rows.length > s.own.length;
      return `Estimated again on ${made} with the models of that day, for every day up to ${asof}` +
        (issued ? "; the days after that are as issued each morning since." : ".");
    };
    let measure = p.measures[0];
    function draw() {
      const m = measure, M = E.MEASURES[m], f = E.fmtValue(m);
      const label = multiTitle(m);
      const tip = (r) => `${E.fmtDay(r.date)}\n${E.fill(M.tip, { value: f(r.mean) })}\n90% interval ${f(r.lo)} to ${f(r.hi)}`;
      const curRows = curS ? E.pick(curS.rows, m) : [], curProv = E.pick(prov, m), prevRows = prevS ? E.pick(prevS.rows, m) : [];
      const yMax = d3.max(curRows.concat(curProv, prevRows), (r) => r.hi);
      $("days-legend").innerHTML =
        `<span class="key"><span class="line" style="border-color:${M.color}"></span>${E.esc(label)}</span>` +
        `<span class="key"><span class="band" style="background:${M.color};opacity:.25"></span>90% interval</span>` +
        (curProv.length ? `<span class="key"><span class="line dash" style="border-color:${M.color}"></span>Provisional days</span>` : "");
      $("cur-title").textContent = `${label}, ${p.name}, ${cur}`;
      E.seriesChart($("chart-cur"), { rows: curRows, prov: curProv, color: M.color, tip, xDomain: domain(cur), yMax,
                                      tickFormat: E.tickFormat(m), provText: "Provisional" });
      $("cur-note").textContent = note(cur, curS);
      $("block-prev").hidden = !prevRows.length;
      if (prevRows.length) {
        $("prev-title").textContent = `${label}, ${p.name}, ${prev}`;
        E.seriesChart($("chart-prev"), { rows: prevRows, color: M.color, tip, xDomain: domain(prev), yMax,
                                         tickFormat: E.tickFormat(m) });
        $("prev-note").textContent = note(prev, prevS);
      }
    }
    draw();
    E.onResize(draw);
    for (const b of document.querySelectorAll(".toggle button[data-m]")) {
      b.addEventListener("click", () => {
        measure = b.dataset.m;
        for (const o of document.querySelectorAll(".toggle button[data-m]")) o.setAttribute("aria-pressed", String(o === b));
        draw();
      });
    }
  }

  // ---- Barcelona: the street-level map of the newest year the portal publishes ----
  function map20Section() {
    return `<section class="section" aria-labelledby="m20-title"><h2 id="m20-title">Street-level map</h2>` +
      `<p class="sub" id="m20-sub">Loading…</p>` +
      `<div class="controls" id="m20-controls" hidden><div class="control"><span id="m20-label">Measure</span>` +
      `<div class="toggle" role="group" aria-labelledby="m20-label">` +
      `<button type="button" data-m20="catch" aria-pressed="true">Expected catch</button>` +
      `<button type="button" data-m20="presence" aria-pressed="false">Probability of presence</button></div></div></div>` +
      `<div id="map-20m" class="map" role="region" aria-label="Street-level map of Barcelona"></div>` +
      `<p class="note" id="m20-note"></p></section>`;
  }
  function map20() {
    E.getJSON(p.data + "data/map_20m.json").then((m20) => {
      const years = (m20.by_year || []).slice().sort((a, b) => a.year - b.year);
      const y = years[years.length - 1];
      const drawings = y && y.drawings ? y.drawings : {};
      const measures = ["catch", "presence"].filter((k) => drawings[k]);
      if (!measures.length) { $("m20-sub").textContent = "No street-level map yet."; $("map-20m").hidden = true; return; }
      const map = E.newMap("map-20m", { minZoom: 11 });
      E.icgcTiles(map);
      const images = {};
      for (const k of measures)
        images[k] = L.imageOverlay(p.data + drawings[k].file, drawings[k].bounds, {
          opacity: 0.8, className: "map-20m", interactive: false,
          attribution: `Estimates <a href="${p.portal}">Barcelona mosquito nowcast</a> (CC BY 4.0)` });
      map.fitBounds(drawings[measures[0]].bounds);
      const legend = L.control({ position: "bottomright" });
      legend.onAdd = () => L.DomUtil.create("div", "map-legend");
      legend.addTo(map);
      let measure = measures[0];
      const topText = (k) => { const t = drawings[k].top; return k === "presence" ? E.fmtPct(t, 0) : E.fmtNum(t, t % 1 ? 1 : 0); };
      function show(k) {
        for (const o of measures) if (o !== k && map.hasLayer(images[o])) map.removeLayer(images[o]);
        images[k].addTo(map);
        measure = k;
        const M = E.MEASURES[k];
        legend.getContainer().innerHTML = `<strong>${M.label}</strong><br>mean of ${y.year}'s days` +
          E.rampLegend(E.RAMP[k], "0", topText(k) + "+");
        $("m20-note").innerHTML = `The mean of the days from ${E.fmtDay(y.first_day)} to ${E.fmtDay(y.last_day)}, ` +
          `on squares of 20 m, with the models fitted on ${E.fmtDay(y.models_fitted)}. Values above ${topText(k)} take ` +
          `the darkest colour. The portal's <a class="ext" href="${p.portal}map.html">street-level map</a> adds the ` +
          `neighbourhoods, the means over 400 m cells and the download.`;
        for (const b of document.querySelectorAll("[data-m20]")) b.setAttribute("aria-pressed", String(b.dataset.m20 === k));
      }
      $("m20-sub").textContent = `${y.year}: what each 20 m square of the city would give on an average day of the year.`;
      if (measures.length > 1) {
        $("m20-controls").hidden = false;
        for (const b of document.querySelectorAll("[data-m20]")) b.addEventListener("click", () => show(b.dataset.m20));
      }
      show(measure);
      E.onResize(() => map.invalidateSize());
    }).catch((err) => { $("map-20m").hidden = true; E.fail($("m20-sub"), err, "The map could not be read just now"); });
  }

  // ---- a region's maps of its estimates: its portal's pages where it has them (Girona and Catalonia, from 19 December
  // 2026: their municipalities and fine maps), else (Attica, South East Jamaica and Brazil's cities, whose portals map the
  // estimates by weather cell) a place for finer maps, once there are enough Mosquito Alert reports ----
  function slotSection() {
    const top = `<section class="section" aria-labelledby="maps-title"><h2 id="maps-title">Maps of the estimates</h2>`;
    if (p.maps && p.maps.pages.length)
      return top + `<p>${p.maps.text}</p><div class="actions">` +
        p.maps.pages.map((m) => `<a class="btn ext" href="${p.portal}${m.page}">${E.esc(m.label)}</a>`).join("") +
        `</div></section>`;
    return top + `<div class="slot"><strong>Gathering data</strong><p>The portal's map shows the estimates weather cell by ` +
      `weather cell. Finer maps, place by place, need more Mosquito Alert reports from ${E.esc(p.name)}: they will appear ` +
      `here, and on the portal, once there are enough.</p></div></section>`;
  }

  // ---- Mosquito Alert reports published with a portal's data (a region's, within its outline; a city's, within its
  // circle): every report so far, identified or not: adult mosquitoes, bites and breeding sites ----
  function feedSection() {
    return `<section class="section" aria-labelledby="feed-title"><h2 id="feed-title">Mosquito Alert reports</h2>` +
      `<p class="sub">Every report sent from ${p.circle ? "around " : ""}${E.esc(p.name)} with the Mosquito Alert app so ` +
      `far: adult mosquitoes, bites and breeding sites, including those not yet identified.` +
      (p.area ? ` The area: ${E.esc(p.area)}.` : "") +
      `</p><div class="stats" id="feed-stats"><div>Loading…</div></div>` +
      `<div id="map-feed" class="map" role="region" aria-label="Map of the Mosquito Alert reports"></div>` +
      `<p class="note" id="feed-source"></p></section>`;
  }
  function feedForPlace() {
    Promise.all([E.loadFeed(p.feed), E.loadFeedInfo(p.feed), loadOutline(p)]).then(([all, info, outline]) => {
      const rows = p.circle ? all.filter((r) => E.inCircle(r, p.circle)) : all;
      feedStats($("feed-stats"), rows);
      feedMap("map-feed", rows, { ...areaOf(p), outline });
      $("feed-source").innerHTML = feedSource(p, info) + (outline ? ` Outline: ${p.outline}.` : "");
    }).catch((err) => { $("map-feed").hidden = true; E.fail($("feed-stats"), err, "The reports could not be read just now"); });
  }
  // What a map of reports must show: the place's circle, or its bounds.
  function areaOf(q) { return q.circle ? { circle: q.circle } : { bounds: q.bounds }; }
  // The outline that a region's portal publishes; null for a place without one, or when it cannot be read (the page then
  // does without it). And whether a report lies inside it.
  function loadOutline(q) {
    if (!q.outline) return Promise.resolve(null);
    return E.getJSON(E.dataUrl(q) + "data/geo/area.geojson").catch((e) => { console.warn(e); return null; });
  }
  function inOutline(r, geo) {
    const at = [r.lon, r.lat];
    return geo.features.flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates))
      .some(([outer, ...holes]) => d3.polygonContains(outer, at) && !holes.some((h) => d3.polygonContains(h, at)));
  }
  // The positions' precision is the file's own (reports_ma.json, "digits"); without it, nothing is said about it.
  const PRECISION = { 2: "two decimals of a degree (about 1 km)", 3: "three decimals of a degree (about 100 m)",
                      4: "four decimals of a degree (about 10 m)", 5: "five decimals of a degree (about 1 m)" };
  function feedSource(home, info) {
    const read = info && /^\d{4}-\d{2}-\d{2}/.test(String(info.pulled || "")) ? E.day(info.pulled.slice(0, 10)) : null;
    const prec = info && Object.prototype.hasOwnProperty.call(PRECISION, info.digits) ? PRECISION[info.digits] : null;
    return `Source: <a href="https://www.mosquitoalert.com">Mosquito Alert</a>` +
      (home.portal ? `, through the data of the <a href="${home.portal}">${E.esc(home.name)} portal</a>` : "") +
      `. Every report counted, identified or not` + (prec ? `; positions to ${prec}` : "") + `. Each report is shown ` +
      `on the day it was made.` + (read ? ` Read from Mosquito Alert on ${E.fmtDay(read)}.` : "");
  }
  function feedStats(el, rows) {
    const n = E.countTypes(rows);
    el.innerHTML = rows.length
      ? `<div>Reports: <strong>${E.fmtInt(rows.length)}</strong></div>` +
        Object.keys(E.TYPES).map((t) => `<div>${E.TYPES[t].label}: <strong>${E.fmtInt(n[t])}</strong></div>`).join("") +
        `<div>Newest: <strong>${E.fmtDay(rows[rows.length - 1].date)}</strong></div>`
      : `<div><strong>No reports here yet.</strong></div>`;
  }
  // The reports on a map, each type with its own colour and shape; the legend counts them. opts: circle or bounds, and
  // the outline to draw. On a narrow screen the legend goes under the map, where it hides no reports.
  function feedMap(id, rows, opts) {
    const map = E.newMap(id);
    E.lightTiles(map, true);
    const n = E.countTypes(rows);
    const key = "<strong>Mosquito Alert reports</strong>" + Object.keys(E.TYPES).map((t) =>
      `<div class="key">${E.typeIcon(t, 13)}${E.TYPES[t].label} (${E.fmtInt(n[t])})</div>`).join("");
    if (map.getContainer().clientWidth < 560) {
      map.getContainer().insertAdjacentHTML("afterend", `<div class="map-legend map-legend-below">${key}</div>`);
    } else {
      const legend = L.control({ position: "bottomright" });
      legend.onAdd = () => { const d = L.DomUtil.create("div", "map-legend"); d.innerHTML = key; return d; };
      legend.addTo(map);
    }
    for (const r of rows) {                                       // oldest first, so that the newest lie on top
      const id = E.identification(r, true);
      L.marker([r.lat, r.lon], { keyboard: false, icon: L.divIcon({ className: "report-mark", html: E.typeIcon(r.type),
                                                                 iconSize: [14, 14], iconAnchor: [7, 7] }) })
        .bindTooltip(`${E.TYPES[r.type].one}<br>${E.fmtDay(r.date)}${id ? "<br>" + id : ""}`).addTo(map);
    }
    // Fitted twice: the credits along the bottom are written once the map has a view (on a phone they take three
    // lines), and the area then goes above them.
    const area = opts.circle ? L.latLng(opts.circle.centre).toBounds(opts.circle.radius_km * 2000) : L.latLngBounds(opts.bounds);
    const fit = (bottom) => map.fitBounds(area, { paddingTopLeft: [16, 16], paddingBottomRight: [16, bottom] });
    fit(40);
    fit(Math.max(40, map.attributionControl.getContainer().offsetHeight + 16));
    const line = { color: E.INK2, weight: 1.5, fill: false, interactive: false, dashArray: "5,5" };
    if (opts.circle) L.circle(opts.circle.centre, { ...line, radius: opts.circle.radius_km * 1000 }).addTo(map);
    if (opts.outline) L.geoJSON(opts.outline, { interactive: false, style: line }).addTo(map);
    E.onResize(() => map.invalidateSize());
    return map;
  }
  function takingPart() {
    return `<section class="section" aria-labelledby="join-title"><h2 id="join-title">Taking part</h2>` +
      `<p>Anyone can send reports of mosquitoes, with a photo, from the free Mosquito Alert app. More reports from ` +
      `${E.esc(p.name)} will make estimates possible here: <a class="ext" href="https://www.mosquitoalert.com">mosquitoalert.com</a>.</p>` +
      `</section>`;
  }

  // =====================================================================================================
  // A country without estimates of its own, or a city without any yet: every Mosquito Alert report so far (adult
  // mosquitoes, bites and breeding sites, identified or not), from the country's file: all of the country's (Greece,
  // Jamaica, Brazil), or those within the city's circle; a country's page also lists its places with estimates, with
  // their circles or outlines on the map.
  // =====================================================================================================
  function reportsPage() {
    const home = E.place(p.feed);                       // the place whose file it is: the country
    const whole = !p.circle;
    const kids = (p.children || []).map(E.place).filter(Boolean);
    // a place's own lede when it has one (the countries, which have places with estimates)
    main.innerHTML = head(p.lede || `Mosquito Alert reports from ${whole ? "" : "around "}${E.esc(p.name)} so far: adult ` +
        `mosquitoes, bites and breeding sites, including those not yet identified. Model estimates will come once there are enough reports.`) +
      `<div class="stats" id="stats"><div>Loading…</div></div>` +
      `<div id="map-reports" class="map${p.tall ? " map-tall" : ""}" role="region" aria-label="Map of the Mosquito Alert reports"></div>` +
      (p.area ? `<p class="sub">The area: ${E.esc(p.area)}.</p>` : "") + (whole ? "" : `<p id="context"></p>`) +
      (kids.length ? `<h2>${kids.every((k) => k.circle) ? "Cities" : "Regions"}</h2><ul class="city-list">` +
        kids.map((k) => `<li><a href="${E.href(k)}">${E.esc(k.name)}</a> <span class="sub" data-count="${k.id}"></span></li>`).join("") +
        `</ul>` : "") +
      takingPart() + `<p class="note" id="source"></p>`;
    Promise.all([E.loadFeed(p.feed), E.loadFeedInfo(p.feed), Promise.all(kids.map(loadOutline))]).then(([all, info, outlines]) => {
      const rows = whole ? all : all.filter((r) => E.inCircle(r, p.circle));
      feedStats($("stats"), rows);
      const map = feedMap("map-reports", rows, areaOf(p));
      kids.forEach((k, i) => {
        if (!k.circle && !outlines[i]) return;             // its outline could not be read: its link stands without a count
        const n = all.filter((r) => (k.circle ? E.inCircle(r, k.circle) : inOutline(r, outlines[i]))).length;
        const el = document.querySelector(`[data-count="${k.id}"]`);
        if (el) el.textContent = n ? `${E.fmtInt(n)} report${n === 1 ? "" : "s"}` : "no reports yet";
        // an outline's line is not dashed: along a coast with small islands, the dashes would hide its shape
        const style = { color: E.INK2, weight: 1.2, fillOpacity: 0.04 };
        (k.circle ? L.circle(k.circle.centre, { ...style, dashArray: "4,4", radius: k.circle.radius_km * 1000 })
          : L.geoJSON(outlines[i], { style }))
          .bindTooltip(E.esc(k.name) + (k.area ? ": " + E.esc(k.area) : "")).on("click", () => { location.href = E.href(k); }).addTo(map);
      });
      if (!whole)
        $("context").innerHTML = `In all of <a href="${E.href(home)}">${E.esc(home.name)}</a>: ` +
          `${all.length ? E.fmtInt(all.length) : "no"} report${all.length === 1 ? "" : "s"} so far.`;
      $("source").innerHTML = feedSource(home, info) +
        kids.map((k, i) => (outlines[i] ? ` Outline of ${E.esc(k.name)}: ${k.outline}.` : "")).join("");
    }).catch((err) => { $("map-reports").hidden = true; E.fail($("stats"), err, "The reports could not be read just now"); });
  }
})();
