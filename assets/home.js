/* The home page: every place on two maps and in a card each, grouped by country; each card reads today's estimate and
   the last 30 days live from the place's portal or feed, or, for a place in preparation, its Mosquito Alert reports. */
(function () {
  "use strict";
  const E = window.E4W;
  E.frame("home");
  const $ = (id) => document.getElementById(id);

  // ---- the two maps: Europe and the Americas; a dot per place, its status by colour and fill, its name beside it ----
  const DOT = {
    operational: { color: "#1a7f37", fill: "#1a7f37" },
    experimental: { color: "#b07d00", fill: "#e0a800" },
    preparation: { color: "#6e7781", fill: "#ffffff" },
  };
  function placeMap(id, region) {
    const places = E.PLACES.filter((p) => p.map === region);
    const map = E.newMap(id, { worldCopyJump: false, zoomControl: false });
    // zoom buttons on the right: on the left they covered the names of the places near the edge (Jamaica)
    L.control.zoom({ position: "topright" }).addTo(map);
    E.lightTiles(map);
    for (const p of places) {
      const d = DOT[p.status];
      const icon = L.divIcon({
        className: "",
        iconSize: null,
        html: `<a class="map-dot ${p.side === "left" ? "left" : ""}" href="${E.href(p)}" title="${E.esc(p.name)}: ${E.STATUS[p.status].label}"` +
              (p.dotShift ? ` style="margin-left:${p.dotShift}px"` : "") + `>` +
              `<i style="border-color:${d.color};background:${d.fill}"></i><span>${E.esc(p.name)}</span></a>`,
      });
      L.marker([p.lat, p.lon], { icon, keyboard: false }).addTo(map);
    }
    // room for the names: they stand beside the dots, up to about 100 px to the left or right
    const b = L.latLngBounds(places.map((p) => [p.lat, p.lon]));
    map.fitBounds(b, { maxZoom: region === "europe" ? 5 : 4, paddingTopLeft: [70, 30], paddingBottomRight: [105, 30] });
    return map;
  }
  const style = document.createElement("style");
  style.textContent =
    ".map-dot{position:absolute;display:flex;align-items:center;gap:5px;transform:translate(-7px,-50%);white-space:nowrap;" +
    "text-decoration:none;color:#191919;font-size:12.5px;font-weight:600;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 2px #fff}" +
    ".map-dot.left{flex-direction:row-reverse;transform:translate(calc(-100% + 7px),-50%)}" +
    ".map-dot i{flex:none;width:14px;height:14px;border-radius:50%;border:2.5px solid;box-sizing:border-box;box-shadow:0 0 0 1.5px #fff}" +
    ".map-dot:hover span{text-decoration:underline}";
  document.head.append(style);
  const maps = [placeMap("map-europe", "europe"), placeMap("map-americas", "americas")];
  E.onResize(() => maps.forEach((m) => m.invalidateSize()));

  // ---- the cards ----
  function card(p) {
    const el = document.createElement("article");
    el.className = "card";
    el.id = "card-" + p.id;
    const where = p.where ? `<div class="where">${E.esc(p.where)}</div>` : "";
    const portal = p.portal ? `<a class="ext" href="${p.portal}">Open the portal</a>` : "";
    const report = p.kind === "spain" ? `<a class="ext" href="${E.SPAIN.report}">Daily report</a>` : "";
    el.innerHTML =
      `<h3><a href="${E.href(p)}">${E.esc(p.name)}</a> ${E.chip(p.status)}</h3>${where}` +
      `<p class="desc">${p.desc}</p><div class="body"><p class="sub">Loading…</p></div>` +
      `<div class="links"><a href="${E.href(p)}">${p.kind === "reports" ? "Map of reports" : "Details"}</a>${portal}${report}</div>`;
    return el;
  }
  // by country, in the menu's order; each card keeps its status
  for (const c of E.COUNTRIES) {
    const h = document.createElement("h2");
    h.className = "group-title";
    h.id = "country-" + c.id;
    h.textContent = c.name;
    const box = document.createElement("div");
    box.className = "cards";
    box.setAttribute("role", "list");
    box.setAttribute("aria-labelledby", h.id);
    for (const p of c.places.map(E.place).filter(Boolean)) {
      const el = card(p);
      el.setAttribute("role", "listitem");
      box.append(el);
    }
    $("places").append(h, box);
  }
  const body = (p) => document.querySelector(`#card-${p.id} .body`);

  // a place with a portal: today's estimate, its interval, the last 30 days
  async function fillNowcast(p) {
    const el = body(p);
    try {
      const nc = await E.loadNowcast(p);
      const m = p.measures[0], M = E.MEASURES[m];
      const row = E.todayRow(p, nc, m);
      if (!row) throw new Error("no estimate");
      const to = row.date, from = E.addDays(to, -29);
      const w = E.window(nc, m, from, to);
      const f = E.fmtValue(m);
      el.innerHTML =
        `<div class="measure">${p.measureLabel || M.label}</div>` +
        `<div class="value">${f(row.mean)}<small>${E.esc(p.unit || M.unit)}</small></div>` +
        `<div class="when">${E.whenText(row)} · 90% interval ${f(row.lo)} to ${f(row.hi)}</div>` +
        `<div class="spark"></div><div class="spark-label">The last 30 days${w.prov.length ? "; provisional days dashed" : ""}</div>`;
      E.sparkline(el.querySelector(".spark"), w.rows, w.prov, M.color, `${p.measureLabel || M.label}, ${p.name}, the last 30 days`);
    } catch (err) {
      E.fail(el, err, "The estimates could not be read just now");
    }
    if (p.feed) {                                   // Jamaica: its Mosquito Alert reports too
      try {
        const rows = await E.loadFeed(p.feed);
        if (rows.length) {
          const line = document.createElement("div");
          line.className = "when feed-line";
          line.textContent = `Mosquito Alert reports from ${p.name} so far: ${E.fmtInt(rows.length)}, the newest on ` +
            E.fmtDay(rows[rows.length - 1].date) + ".";
          el.append(line);
        }
      } catch (err) {
        console.warn(err);
      }
    }
  }
  // Spain: today's mean for Spain from the Mosquito Alert model's feed
  async function fillSpain(p) {
    const el = body(p);
    try {
      const { rows, run } = await E.loadSpain();
      const today = E.todayIn(p.tz);
      let row = rows.find((r) => E.iso(r.date) === today) || rows.filter((r) => E.iso(r.date) <= today).pop();
      if (!row) throw new Error("no estimate");
      const isToday = E.iso(row.date) === today;
      const from = E.addDays(row.date, -29);
      const w = E.splitRun(rows.filter((r) => r.date >= from && r.date <= row.date), run);
      const fc = run && row.date > run ? ` (forecast from the model run of ${E.fmtDay(run)})` : "";
      el.innerHTML =
        `<div class="measure">${E.SPAIN.label}</div>` +
        `<div class="value">${E.fmtCatch(row.mean)}<small>${E.SPAIN.unit}</small></div>` +
        `<div class="when">${isToday ? "Today, " : ""}${E.fmtDay(row.date)}${fc}</div>` +
        `<div class="spark"></div><div class="spark-label">The last 30 days${w.prov.length ? "; the run's forecasts dashed" : ""}</div>`;
      E.sparkline(el.querySelector(".spark"), w.rows, w.prov, E.SPAIN.color, `${E.SPAIN.label}, Spain, the last 30 days`);
    } catch (err) {
      E.fail(el, err, "The estimates could not be read just now");
    }
  }
  // a place in preparation whose reports come with a portal's data (Kingston, from Jamaica's): every report so far
  async function fillFeed(p) {
    const el = body(p);
    try {
      const rows = (await E.loadFeed(p.feed)).filter((r) => E.inCircle(r, p.circle));
      el.innerHTML =
        `<div class="measure">Mosquito Alert reports so far</div>` +
        `<div class="count">${rows.length ? E.fmtInt(rows.length) : "None yet"}</div>` +
        `<div class="when">${rows.length ? E.typesText(rows) + " · newest " + E.fmtDay(rows[rows.length - 1].date) : "No reports here yet"}</div>`;
    } catch (err) {
      E.fail(el, err, "The reports could not be read just now");
    }
  }
  // a place in preparation: its Mosquito Alert reports so far
  async function fillReports(p) {
    const el = body(p);
    try {
      const r = await E.loadReports(p.id);
      el.innerHTML =
        `<div class="measure">Mosquito Alert reports so far</div>` +
        `<div class="count">${r.reports ? E.fmtInt(r.reports) : "None yet"}</div>` +
        `<div class="when">${r.reports ? E.reportsText(r) + " · newest " + E.fmtDay(r.last_day) : "No reports of these species here yet"}</div>`;
    } catch (err) {
      E.fail(el, err, "The reports could not be read just now");
    }
  }
  for (const p of E.PLACES) {
    if (p.kind === "nowcast") fillNowcast(p);
    else if (p.kind === "spain") fillSpain(p);
    else if (p.feed) fillFeed(p);
    else fillReports(p);
  }
})();
