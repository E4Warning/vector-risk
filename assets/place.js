/* A place's page (<place>/index.html, its id in data-place): for a place with a portal, today's estimate, this season
   and the one before as the portal shows them, and for Barcelona the street-level map of the year; for a place in
   preparation, a map of its Mosquito Alert reports. Everything is read live from the portal's public files or from
   this site's report files (scripts/update_reports.py). */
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
      if (!s.hindcast) return "As published by the portal.";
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

  // ---- a region's maps of its estimates: a place for them, once they are ready ----
  function slotSection() {
    return `<section class="section" aria-labelledby="maps-title"><h2 id="maps-title">Maps of the estimates</h2>` +
      `<div class="slot"><strong>In preparation</strong><p>Maps of the estimates for ${E.esc(p.name)} are being prepared. ` +
      `They will appear here, and on the portal, once they are ready.</p></div></section>`;
  }

  // ---- Mosquito Alert reports published with a portal's data (Jamaica's): every report so far, identified or not:
  // adult mosquitoes, bites and breeding sites ----
  function feedSection() {
    const kids = (p.children || []).map(E.place).filter(Boolean);
    return `<section class="section" aria-labelledby="feed-title"><h2 id="feed-title">Mosquito Alert reports</h2>` +
      `<p class="sub">Every report sent from ${E.esc(p.name)} with the Mosquito Alert app so far: adult mosquitoes, ` +
      `bites and breeding sites, including those not yet identified.` +
      (kids.length ? " " + kids.map((k) => `<a href="${E.href(k)}">${E.esc(k.name)}</a>`).join(", ") +
        (kids.length > 1 ? " have pages" : " has a page") + " of " + (kids.length > 1 ? "their" : "its") + " own." : "") +
      `</p><div class="stats" id="feed-stats"><div>Loading…</div></div>` +
      `<div id="map-feed" class="map" role="region" aria-label="Map of the Mosquito Alert reports"></div>` +
      `<p class="note" id="feed-source"></p></section>`;
  }
  function feedForPlace() {
    Promise.all([E.loadFeed(p.feed), E.loadFeedInfo(p.feed)]).then(([rows, info]) => {
      feedStats($("feed-stats"), rows);
      feedMap("map-feed", rows, { bounds: p.bounds });
      $("feed-source").innerHTML = feedSource(p, info);
    }).catch((err) => { $("map-feed").hidden = true; E.fail($("feed-stats"), err, "The reports could not be read just now"); });
  }
  function feedSource(home, info) {
    const read = info && /^\d{4}-\d{2}-\d{2}/.test(String(info.pulled || "")) ? E.day(info.pulled.slice(0, 10)) : null;
    return `Source: <a href="https://www.mosquitoalert.com">Mosquito Alert</a>, through the data of the ` +
      `<a href="${home.portal}">${E.esc(home.name)} portal</a>. Every report counted, identified or not; positions ` +
      `rounded to two decimals of a degree (about 1 km). Each report is shown on the day it was made.` +
      (read ? ` Read from Mosquito Alert on ${E.fmtDay(read)}.` : "");
  }
  function feedStats(el, rows) {
    const n = E.countTypes(rows);
    el.innerHTML = rows.length
      ? `<div>Reports: <strong>${E.fmtInt(rows.length)}</strong></div>` +
        Object.keys(E.TYPES).map((t) => `<div>${E.TYPES[t].label}: <strong>${E.fmtInt(n[t])}</strong></div>`).join("") +
        `<div>Newest: <strong>${E.fmtDay(rows[rows.length - 1].date)}</strong></div>`
      : `<div><strong>No reports here yet.</strong></div>`;
  }
  // The reports on a map, each type with its own colour and shape; the legend counts them. opts: circle or bounds.
  function feedMap(id, rows, opts) {
    const map = E.newMap(id);
    E.lightTiles(map, true);
    const n = E.countTypes(rows);
    const legend = L.control({ position: "bottomright" });
    legend.onAdd = () => {
      const d = L.DomUtil.create("div", "map-legend");
      d.innerHTML = "<strong>Mosquito Alert reports</strong>" + Object.keys(E.TYPES).map((t) =>
        `<div class="key">${E.typeIcon(t, 13)}${E.TYPES[t].label} (${E.fmtInt(n[t])})</div>`).join("");
      return d;
    };
    legend.addTo(map);
    for (const r of rows) {                                       // oldest first, so that the newest lie on top
      const id = E.identification(r, true);
      L.marker([r.lat, r.lon], { keyboard: false, icon: L.divIcon({ className: "report-mark", html: E.typeIcon(r.type),
                                                                 iconSize: [14, 14], iconAnchor: [7, 7] }) })
        .bindTooltip(`${E.TYPES[r.type].one}<br>${E.fmtDay(r.date)}${id ? "<br>" + id : ""}`).addTo(map);
    }
    const FRAME = { paddingTopLeft: [16, 16], paddingBottomRight: [16, 40] };
    if (opts.circle) {
      map.fitBounds(L.latLng(opts.circle.centre).toBounds(opts.circle.radius_km * 2000), FRAME);
      L.circle(opts.circle.centre, { color: E.INK2, weight: 1.5, fill: false, interactive: false, dashArray: "5,5",
                                     radius: opts.circle.radius_km * 1000 }).addTo(map);
    } else {
      map.fitBounds(opts.bounds, FRAME);
    }
    E.onResize(() => map.invalidateSize());
    return map;
  }
  function takingPart() {
    return `<section class="section" aria-labelledby="join-title"><h2 id="join-title">Taking part</h2>` +
      `<p>Anyone can send reports of mosquitoes, with a photo, from the free Mosquito Alert app. More reports from ` +
      `${E.esc(p.name)} will make estimates possible here: <a class="ext" href="https://www.mosquitoalert.com">mosquitoalert.com</a>.</p>` +
      `</section>`;
  }

  // A place in preparation whose reports come with a portal's data (Kingston, within its circle of Jamaica's reports).
  function feedPage() {
    const home = E.place(p.feed);
    main.innerHTML = head(`Mosquito Alert reports from around ${E.esc(p.name)} so far: adult mosquitoes, bites and ` +
        `breeding sites, including those not yet identified. Model estimates will come once there are enough reports.`) +
      `<div class="stats" id="stats"><div>Loading…</div></div>` +
      `<div id="map-reports" class="map" role="region" aria-label="Map of the Mosquito Alert reports"></div>` +
      `<p class="sub">The area: ${E.esc(p.area)}.</p><p id="context"></p>` + takingPart() + `<p class="note" id="source"></p>`;
    Promise.all([E.loadFeed(p.feed), E.loadFeedInfo(p.feed)]).then(([all, info]) => {
      const rows = all.filter((r) => E.inCircle(r, p.circle));
      feedStats($("stats"), rows);
      feedMap("map-reports", rows, { circle: p.circle });
      $("context").innerHTML = `In all of <a href="${E.href(home)}">${E.esc(home.name)}</a>: ` +
        `${all.length ? E.fmtInt(all.length) : "no"} report${all.length === 1 ? "" : "s"} so far.`;
      $("source").innerHTML = feedSource(home, info);
    }).catch((err) => { $("map-reports").hidden = true; E.fail($("stats"), err, "The reports could not be read just now"); });
  }

  // =====================================================================================================
  // A place in preparation: its Mosquito Alert reports
  // =====================================================================================================
  function reportsPage() {
    if (p.feed) { feedPage(); return; }
    const kids = (p.children || []).map(E.place);
    main.innerHTML = head(`Mosquito Alert reports of <em>Aedes aegypti</em> and <em>Aedes albopictus</em> ` +
        `${p.country ? "in " : "around "}${E.esc(p.name)} so far. Model estimates will come once there are enough reports.`) +
      `<div class="stats" id="stats"><div>Loading…</div></div>` +
      `<div id="map-reports" class="map" role="region" aria-label="Map of the Mosquito Alert reports"></div>` +
      `<p class="sub" id="reports-area"></p><p id="context"></p>` +
      (kids.length ? `<h2>Cities</h2><ul class="city-list">` +
        kids.map((k) => `<li><a href="${E.href(k)}">${E.esc(k.name)}</a> <span class="sub" data-count="${k.id}"></span></li>`).join("") +
        `</ul>` : "") +
      takingPart() + `<p class="note" id="source"></p>`;

    E.loadReports(p.id).then((r) => {
      const map = drawReports(r);
      // Brazil's cities: their circles on the map, and their counts in the list
      for (const k of kids)
        E.loadReports(k.id).then((kr) => {
          const el = document.querySelector(`[data-count="${k.id}"]`);
          if (el) el.textContent = kr.reports ? `${E.fmtInt(kr.reports)} report${kr.reports === 1 ? "" : "s"}` : "no reports yet";
          const s = kr.area_shape || {};
          if (s.centre)
            L.circle(s.centre, { radius: s.radius_km * 1000, color: E.INK2, weight: 1.2, dashArray: "4,4", fillOpacity: 0.04 })
              .bindTooltip(`${E.esc(k.name)}: ${E.esc(kr.area)}`).on("click", () => { location.href = E.href(k); }).addTo(map);
        }).catch((e) => console.warn(e));
    }).catch((err) => { $("map-reports").hidden = true; E.fail($("stats"), err, "The reports could not be read just now"); });
  }

  // The reports on a map (positions rounded to about 100 m, as in the file), the area's outline or circle, the counts.
  function drawReports(r) {
    const rows = r.rows.map((x) => Object.fromEntries(r.columns.map((c, i) => [c, x[i]])));
    $("stats").innerHTML = r.reports
      ? `<div>Reports: <strong>${E.fmtInt(r.reports)}</strong></div>` +
        Object.keys(E.SPECIES).map((s) => `<div><em>${E.SPECIES[s].name}</em>: <strong>${E.fmtInt(r.by_species[s] || 0)}</strong></div>`).join("") +
        `<div>Newest: <strong>${E.fmtDay(r.last_day)}</strong></div>` +
        (r.first_day !== r.last_day ? `<div>First: <strong>${E.fmtDay(r.first_day)}</strong></div>` : "")
      : `<div><strong>No reports of <em>Aedes aegypti</em> or <em>Aedes albopictus</em> here yet.</strong></div>`;
    $("reports-area").textContent = "The area: " + r.area + ".";
    if (r.context) {
      const c = E.PLACES.find((q) => q.name === r.context.name);
      const n = r.context.reports;
      $("context").innerHTML = `In all of ${c ? `<a href="${E.href(c)}">${E.esc(c.name)}</a>` : E.esc(r.context.name)}: ` +
        `${n ? E.fmtInt(n) : "no"} such report${n === 1 ? "" : "s"} so far.`;
    }
    $("source").innerHTML = `Source: <a href="https://www.mosquitoalert.com">Mosquito Alert</a>. ${E.esc(r.rule)} ` +
      `Each report is shown on the day it was made. Read from Mosquito Alert on ${E.fmtDay(r.pulled.slice(0, 10))}.`;

    const map = E.newMap("map-reports");
    E.lightTiles(map, true);
    const shape = r.area_shape || {};
    const line = { color: E.INK2, weight: 1.5, fill: false, interactive: false };
    const legend = L.control({ position: "bottomright" });
    legend.onAdd = () => {
      const d = L.DomUtil.create("div", "map-legend");
      d.innerHTML = "<strong>Mosquito Alert reports</strong>" + Object.keys(E.SPECIES).map((k) =>
        `<div class="key"><span class="dot" style="background:${E.SPECIES[k].color}"></span>` +
        `<em>${E.SPECIES[k].name}</em> (${E.fmtInt(r.by_species[k] || 0)})</div>`).join("");
      return d;
    };
    legend.addTo(map);
    for (const x of rows) {
      const s = E.SPECIES[x.species];
      if (!s) continue;
      L.circleMarker([x.lat, x.lon], { radius: 6, color: "#fff", weight: 1.5, fillColor: s.color, fillOpacity: 0.95 })
        .bindTooltip(`<em>${s.name}</em><br>${E.fmtDay(x.date)}<br>identified by ` +
                     (x.source === "expert" ? "Mosquito Alert's experts" : "Mosquito Alert's AI, with high confidence"))
        .addTo(map);
    }
    // room at the foot for the map credit, which would otherwise cover the reports at the area's southern edge
    const FRAME = { paddingTopLeft: [16, 16], paddingBottomRight: [16, 40] };
    if (shape.centre) {
      map.fitBounds(L.latLng(shape.centre).toBounds(shape.radius_km * 2000), FRAME);
      L.circle(shape.centre, { ...line, radius: shape.radius_km * 1000, dashArray: "5,5" }).addTo(map);
    } else if (shape.outline) {
      map.setView([p.lat, p.lon], 4);
      E.getJSON(E.ROOT + shape.outline).then((g) => {
        map.fitBounds(L.geoJSON(g, { style: line, interactive: false }).addTo(map).getBounds(), FRAME);
      }).catch((err) => console.warn(err));
    }
    E.onResize(() => map.invalidateSize());
    return map;
  }
})();
