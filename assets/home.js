/* The home page: the places on two maps, Europe and the Americas, each drawn as the area it covers, and a card for each,
   grouped by country; each card reads today's estimate and the last 30 days live from the place's portal or feed, or,
   for a place without estimates yet, its Mosquito Alert reports. */
(function () {
  "use strict";
  const E = window.E4W;
  E.frame("home");
  const $ = (id) => document.getElementById(id);

  // ---- the two maps ----
  // Every place is drawn as the area it covers, at its real size (equal-area projections), from the boundaries in
  // assets/geo (credited under the maps; README.md says where they come from and how they were made). The shade deepens
  // with the level, from the country to the city, so that the nesting shows: Spain, Catalonia within it, the province of
  // Girona within Catalonia, and Barcelona. Areas too small to find at a map's scale are drawn again, larger, in a panel
  // joined to where they are. Every area and its name link to the place's page; the names are the keyboard's links, one
  // for each place, in the order of the menu.
  const AREAS = {
    // level: 0 country, 1 region, 2 province, 3 city; what: the area, for screen readers and the tooltips (a city
    // defined by a circle says it in its `area`)
    spain: { level: 0, what: "every municipality, with the Balearic and Canary Islands, Ceuta and Melilla" },
    catalonia: { level: 1, what: "the autonomous community" },
    girona: { level: 2, what: "the province of Girona" },
    barcelona: { level: 3, what: "the municipality" },
    attica: { level: 1, what: "the region, in Greece" },
    jamaica: { level: 0, what: "the whole island" },
    kingston: { level: 3 },
    brazil: { level: 0, what: "the whole country" },
    brasilia: { level: 3 },
    "rio-de-janeiro": { level: 3 },
    "sao-paulo": { level: 3 },
  };
  const describe = (p) => `${p.name}: ${AREAS[p.id].what || p.area}`;
  const R_KM = 6371.0088;                         // the Earth's mean radius, as E.km
  const circleOf = (c) => d3.geoCircle().center([c.centre[1], c.centre[0]]).radius(c.radius_km / R_KM * 180 / Math.PI)
    .precision(2)();
  // Each map: its projection, the points its overview must show (fit), the places it draws (from the largest), its
  // panels of the small areas (each with its centre, the points it must show, its land and its places; [place, layer]
  // draws a place with a more detailed layer), and two layouts, for a wide and a narrow frame: the frame's width to
  // height, and where the overview and each panel go, as fractions of the frame: [left, top, right, bottom] and [left,
  // top, width, height]. Names: a place's (a link) or the background's (text), at [longitude, latitude], nudged by dx, dy
  // pixels; `wide` or `narrow` change them in one layout. A place's name stands in the panel when it has one.
  const MAPS = [
    {
      id: "europe", file: "assets/geo/europe.json", el: "map-europe",
      projection: () => d3.geoConicEqualArea().parallels([32, 42]).rotate([-3, 0]),
      fit: [[-18.2, 27.6], [-9.3, 43.8], [3.35, 42.9], [24.1, 37.2], [24.1, 38.35], [26.2, 37.8]],   // the Canaries to Attica
      draw: ["spain", "attica", "catalonia", "girona", "barcelona"],
      insets: [{
        id: "cat", centre: [1.75, 41.7], fit: [[0.16, 40.52], [3.33, 42.86]], land: "land_cat", scale: "right",
        draw: [["spain", "spain_cat"], "catalonia", "girona", "barcelona"],
      }],
      wide: { aspect: 1.6, fit: [0.02, 0.035, 0.98, 0.8], insets: { cat: [0.335, 0.5, 0.33, 0.47] } },
      narrow: { aspect: 0.9, fit: [0.02, 0.02, 0.98, 0.46], insets: { cat: [0.21, 0.455, 0.77, 0.525] } },
      labels: [
        { name: "spain", ll: [-3.9, 39.9] },
        { name: "catalonia", inset: "cat", ll: [1.15, 41.78] },
        { name: "girona", inset: "cat", ll: [2.6, 42.1] },
        { name: "barcelona", inset: "cat", ll: [2.2, 41.36], dx: 8, dy: 8, anchor: "start" },
        { name: "attica", ll: [23.75, 37.25], dy: 9, narrow: { ll: [23.4, 37.6], dx: -4, dy: 10, anchor: "end" } },
        { text: "Canary Islands", ll: [-18.1, 29.75], anchor: "start", cls: "ctx" },
        { text: "Greece", ll: [22.2, 39.6], cls: "country" },
        { text: "Mediterranean Sea", ll: [17.3, 34.9], cls: "sea" },
        { text: "Atlantic Ocean", ll: [-14.5, 37.0], cls: "sea" },
        { text: "France", inset: "cat", ll: [2.55, 42.76], cls: "country" },
      ],
    },
    {
      id: "americas", file: "assets/geo/americas.json", el: "map-americas",
      projection: () => d3.geoAzimuthalEqualArea().rotate([56, 7]),
      fit: [[-80.2, 19.8], [-74.0, 5.3], [-34.8, -7.2], [-53.4, -33.75], [-70.0, -33.75]],   // Jamaica and Brazil
      draw: ["brazil", "jamaica", "kingston", "brasilia", "rio-de-janeiro", "sao-paulo"],
      insets: [
        { id: "jam", centre: [-77.3, 18.1], fit: [[-78.4, 17.45], [-76.18, 18.53]], scale: "left",
          draw: ["jamaica", "kingston"] },
        { id: "rs", centre: [-44.9, -23.2], fit: [[-47.5, -24.55], [-42.5, -22.2], [-47.5, -22.2], [-42.5, -24.55]],
          scale: "right", draw: [["brazil", "brazil_rs"], "rio-de-janeiro", "sao-paulo"] },
      ],
      wide: { aspect: 1, fit: [0.02, 0.03, 0.72, 0.97],
              insets: { jam: [0.555, 0.03, 0.425, 0.25], rs: [0.632, 0.69, 0.348, 0.28] } },
      narrow: { aspect: 0.667, fit: [0.03, 0.02, 0.97, 0.72],
                insets: { jam: [0.47, 0.02, 0.51, 0.2], rs: [0.3, 0.745, 0.68, 0.24] } },
      labels: [
        { name: "jamaica", inset: "jam", ll: [-77.65, 18.25] },
        { name: "kingston", inset: "jam", ll: [-76.79, 17.58] },
        { name: "brazil", ll: [-51.5, -10.0] },
        { name: "brasilia", ll: [-47.88, -15.2], dy: -6 },
        { name: "rio-de-janeiro", inset: "rs", ll: [-42.78, -22.5], dy: -6, anchor: "end" },
        { name: "sao-paulo", inset: "rs", ll: [-46.63, -23.98], dy: 10 },
        { text: "Caribbean Sea", ll: [-70.5, 14.6], cls: "sea" },
        { text: "Atlantic Ocean", ll: [-41.0, 2.0], cls: "sea" },
      ],
    },
  ];

  // TopoJSON (as written by mapshaper: quantized, delta-encoded arcs) to GeoJSON, a FeatureCollection for each object
  function topoToGeo(topo) {
    const t = topo.transform;
    const arcs = topo.arcs.map((arc) => {
      let x = 0, y = 0;
      return arc.map((p) => (t ? [(x += p[0]) * t.scale[0] + t.translate[0], (y += p[1]) * t.scale[1] + t.translate[1]] : p));
    });
    const ring = (ids) => {
      const pts = [];
      for (const i of ids) {
        const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i];
        for (let k = pts.length ? 1 : 0; k < a.length; k++) pts.push(a[k]);    // an arc starts where the last ended
      }
      return pts;
    };
    const geom = (g) => (g.type === "Polygon" ? { type: "Polygon", coordinates: g.arcs.map(ring) }
      : g.type === "MultiPolygon" ? { type: "MultiPolygon", coordinates: g.arcs.map((p) => p.map(ring)) } : null);
    const out = {};
    for (const [name, o] of Object.entries(topo.objects)) {
      const gs = o.type === "GeometryCollection" ? o.geometries : [o];
      out[name] = { type: "FeatureCollection",
                    features: gs.map((g) => ({ type: "Feature", properties: {}, geometry: geom(g) })).filter((f) => f.geometry) };
    }
    return out;
  }

  function svgEl(parent, tag, attrs, text) {
    const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in attrs || {}) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.append(e);
    return e;
  }
  // a round distance for a scale bar of about `px` pixels, at `kmPerPx`
  function niceKm(kmPerPx, px) {
    const raw = kmPerPx * px, mag = 10 ** Math.floor(Math.log10(raw));
    return [1, 2, 2.5, 5, 10].map((m) => m * mag).filter((d) => d <= raw).pop();
  }
  // whether the segment from (x1, y1) to (x2, y2) crosses the rectangle r = [left, top, right, bottom] (Liang-Barsky)
  function crosses(x1, y1, x2, y2, r) {
    const p = [x1 - x2, x2 - x1, y1 - y2, y2 - y1], q = [x1 - r[0], r[2] - x1, y1 - r[1], r[3] - y1];
    let t0 = 0, t1 = 1;
    for (let i = 0; i < 4; i++) {
      if (p[i] === 0) { if (q[i] < 0) return false; continue; }
      const t = q[i] / p[i];
      if (p[i] < 0) { if (t > t1) return false; t0 = Math.max(t0, t); } else { if (t < t0) return false; t1 = Math.min(t1, t); }
    }
    return true;
  }

  // One map in its frame. Side by side, both maps take the wide layout and Europe's height (H); one above the other, a
  // map takes the wide layout from 560 px.
  function drawMap(def, geo, H) {
    const box = $(def.el);
    const W = Math.floor(box.clientWidth);
    if (!W) return;
    const lay = H || W >= 560 ? def.wide : def.narrow;
    H = H || Math.round(W / lay.aspect);
    box.style.height = H + box.offsetHeight - box.clientHeight + "px";       // with its border
    const svg = svgEl(null, "svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, class: "hm-svg" });
    const defs = svgEl(svg, "defs");
    const shadow = svgEl(defs, "filter", { id: def.id + "-shadow", x: "-10%", y: "-10%", width: "120%", height: "130%" });
    svgEl(shadow, "feDropShadow", { dx: 0, dy: 1.5, stdDeviation: 2.5, "flood-color": "#0d2236", "flood-opacity": 0.22 });
    // the layers, from the bottom: the overview (sea, land, the areas, where the panels are), the lines to the panels,
    // the background's names, the panels, the outlines shown on hover, the places' names
    const deco = { "aria-hidden": "true" };
    const base = svgEl(svg, "g", deco), leaders = svgEl(svg, "g", { ...deco, class: "hm-leaders" });
    const ctxTop = svgEl(svg, "g", { ...deco, class: "hm-ctx" }), panels = svgEl(svg, "g", deco);
    const hl = svgEl(svg, "g", { ...deco, class: "hm-hl" }), names = svgEl(svg, "g", { class: "hm-names" });

    const proj = def.projection().fitExtent([[lay.fit[0] * W, lay.fit[1] * H], [lay.fit[2] * W, lay.fit[3] * H]],
                                            { type: "MultiPoint", coordinates: def.fit });
    const views = [{ id: null, path: d3.geoPath(proj), proj }];
    const shape = (pid, layer) => (layer ? geo[layer] : E.place(pid).circle ? circleOf(E.place(pid).circle) : geo[pid]);
    // the areas of one view, each a link for the mouse (the keyboard has the names), and its outline for hover and focus
    function areas(g, view, list) {
      for (const item of list) {
        const [pid, layer] = Array.isArray(item) ? item : [item, null];
        const p = E.place(pid), s = shape(pid, layer), d = view.path(s);
        const a = svgEl(g, "a", { href: E.href(p), class: `hm-area lv${AREAS[pid].level}${p.circle ? " hm-circle" : ""}`,
                                  "data-place": pid, tabindex: -1 });
        svgEl(a, "title", null, describe(p));
        svgEl(a, "path", { d });
        svgEl(hl, "path", { d, "data-place": pid, "clip-path": view.clip || null });
      }
    }

    svgEl(base, "rect", { width: W, height: H, class: "hm-sea" });
    svgEl(base, "path", { d: views[0].path(geo.land), class: "hm-land" });
    areas(base, views[0], def.draw);

    // the panels: each with its own projection, its frame, where it is on the overview, and two lines joining them
    for (const inset of def.insets) {
      const r = lay.insets[inset.id];
      const x = Math.round(r[0] * W) + 0.5, y = Math.round(r[1] * H) + 0.5, w = Math.round(r[2] * W), h = Math.round(r[3] * H);
      const pad = 10;
      const ip = d3.geoAzimuthalEqualArea().rotate([-inset.centre[0], -inset.centre[1]])
        .fitExtent([[x + pad, y + pad], [x + w - pad, y + h - pad]], { type: "MultiPoint", coordinates: inset.fit });
      const clipId = `${def.id}-clip-${inset.id}`;
      svgEl(svgEl(defs, "clipPath", { id: clipId }), "rect", { x, y, width: w, height: h, rx: 7 });
      const view = { id: inset.id, path: d3.geoPath(ip), proj: ip, rect: [x, y, w, h], clip: `url(#${clipId})` };
      views.push(view);
      const frame = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
      const corners = frame.map((c) => proj(ip.invert(c)));
      svgEl(base, "path", { d: "M" + corners.join("L") + "Z", class: "hm-locator" });
      // the lines: the edges of the hull of both rectangles that go from one to the other
      const hull = d3.polygonHull(corners.concat(frame));
      const fromLocator = (q) => corners.includes(q);
      hull.forEach((q, i) => {
        const n = hull[(i + 1) % hull.length];
        if (fromLocator(q) !== fromLocator(n)) svgEl(leaders, "line", { x1: q[0], y1: q[1], x2: n[0], y2: n[1] });
      });
      const g = svgEl(panels, "g", { class: "hm-panel", "data-inset": inset.id });
      svgEl(g, "rect", { x, y, width: w, height: h, rx: 7, class: "hm-panel-bg", filter: `url(#${def.id}-shadow)` });
      const inner = svgEl(g, "g", { "clip-path": view.clip });
      svgEl(inner, "rect", { x, y, width: w, height: h, class: "hm-sea" });
      if (inset.land) svgEl(inner, "path", { d: view.path(geo[inset.land]), class: "hm-land" });
      areas(inner, view, inset.draw);
      view.ctx = svgEl(inner, "g", { class: "hm-ctx" });
      // a scale bar, measured at the panel's centre, in a corner of sea
      const c = ip.invert([x + w / 2, y + h / 2]), c0 = ip(c), c1 = ip([c[0] + 1, c[1]]);
      const kmPerPx = E.km(c[1], c[0], c[1], c[0] + 1) / Math.hypot(c1[0] - c0[0], c1[1] - c0[1]);
      const km = niceKm(kmPerPx, Math.min(70, w * 0.3)), len = km / kmPerPx, right = inset.scale === "right";
      const sb = svgEl(g, "g", { class: "hm-scale", transform: `translate(${right ? x + w - 10 - len : x + 10},${y + h - 9})` });
      svgEl(sb, "path", { d: `M0,-4V0H${len}V-4` });
      svgEl(sb, "text", { x: right ? -5 : len + 5, "text-anchor": right ? "end" : "start" }, `${E.fmtInt(km)} km`);
      svgEl(g, "rect", { x, y, width: w, height: h, rx: 7, class: "hm-panel-edge" });
    }

    // the names
    for (const l0 of def.labels) {
      const l = { ...l0, ...(lay === def.narrow ? l0.narrow : l0.wide) };
      const v = views.find((u) => u.id === (l.inset || null)), at = v.proj(l.ll);
      const pos = { x: at[0] + (l.dx || 0), y: at[1] + (l.dy || 0), dy: "0.35em", "text-anchor": l.anchor || "middle" };
      if (l.name) {
        const p = E.place(l.name);
        const a = svgEl(names, "a", { href: E.href(p), "data-place": p.id, class: `lv${AREAS[p.id].level}`, "aria-label": describe(p) });
        svgEl(a, "title", null, describe(p));
        svgEl(a, "text", pos, p.name);
      } else {
        svgEl(v.ctx || ctxTop, "text", { ...pos, class: "hm-t-" + l.cls }, l.text);
      }
    }

    // hover and focus: every drawing of the place, in the overview and the panels, with its name
    const hot = (pid, on) => svg.querySelectorAll(`[data-place="${pid}"]`).forEach((e) => e.classList.toggle("hot", on));
    const place = (ev) => { const t = ev.target.closest && ev.target.closest("[data-place]"); return t && t.dataset.place; };
    for (const [type, on] of [["pointerover", true], ["pointerout", false], ["focusin", true], ["focusout", false]])
      svg.addEventListener(type, (ev) => { const pid = place(ev); if (pid) hot(pid, on); });

    box.replaceChildren(svg);
    // the background's names on the overview, once their sizes are known: moved a little where a line to a panel, a
    // panel or the frame's edge would cut them (a sea's name staying in the sea), or left out
    const lines = [...leaders.children].map((l) => ["x1", "y1", "x2", "y2"].map((k) => +l.getAttribute(k)));
    const rects = views.slice(1).map((v) => [v.rect[0], v.rect[1], v.rect[0] + v.rect[2], v.rect[1] + v.rect[3]]);
    const solid = [geo.land, ...def.draw.map((pid) => shape(pid))];
    const wet = ([x, y]) => !solid.some((f) => d3.geoContains(f, proj.invert([x, y])));
    for (const t of [...ctxTop.children]) {
      const b = t.getBBox(), sea = t.classList.contains("hm-t-sea");
      const fits = ([dx, dy]) => {
        const r = [b.x + dx - 2, b.y + dy - 1, b.x + b.width + dx + 2, b.y + b.height + dy + 1];
        if (r[0] < 3 || r[1] < 3 || r[2] > W - 3 || r[3] > H - 3) return false;
        if (rects.some((q) => r[0] < q[2] + 4 && r[2] > q[0] - 4 && r[1] < q[3] + 4 && r[3] > q[1] - 4)) return false;
        if (lines.some((s) => crosses(...s, r))) return false;
        return !sea || [[r[0] + 3, r[1] + 3], [r[2] - 3, r[1] + 3], [r[0] + 3, r[3] - 3], [r[2] - 3, r[3] - 3],
                        [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]].every(wet);
      };
      const tries = [[0, 0]];
      for (const d of [5, 10, 15, 20, 25, 30]) tries.push([0, d], [0, -d], [2 * d, 0], [-2 * d, 0], [d, d], [-d, d], [d, -d], [-d, -d]);
      const move = tries.find(fits);
      if (!move) t.remove();
      else if (move[0] || move[1]) { t.setAttribute("x", +t.getAttribute("x") + move[0]); t.setAttribute("y", +t.getAttribute("y") + move[1]); }
    }
    if (/[?&]debug-map\b/.test(location.search)) {                    // on this computer: the overview's fitted box
      (window.__hm = window.__hm || {})[def.id] = { proj, views, W, H };
      svgEl(svg, "rect", { x: lay.fit[0] * W, y: lay.fit[1] * H, width: (lay.fit[2] - lay.fit[0]) * W,
                           height: (lay.fit[3] - lay.fit[1]) * H, fill: "none", stroke: "red", "stroke-dasharray": "4 3" });
    }
  }

  Promise.all(MAPS.map((m) => fetch(E.ROOT + m.file).then((r) => {
    if (!r.ok) throw new Error(m.file + " (" + r.status + ")");
    return r.json();
  }).then(topoToGeo))).then((geos) => {
    const all = () => {
      const [a, b] = MAPS.map((m) => $(m.el));
      const together = Math.abs(a.getBoundingClientRect().top - b.getBoundingClientRect().top) < 2;
      const H = together ? Math.round(a.clientWidth / MAPS[0].wide.aspect) : null;
      MAPS.forEach((m, i) => drawMap(m, geos[i], H));
    };
    all();
    E.onResize(all);
  }).catch((err) => {
    console.warn(err);
    for (const m of MAPS) $(m.el).innerHTML = '<p class="error hm-error">The map could not be drawn just now.</p>';
  });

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
    if (p.feed) {                                   // Jamaica, the Brazilian cities: their Mosquito Alert reports too
      try {
        const all = await E.loadFeed(p.feed);
        const rows = p.circle ? all.filter((r) => E.inCircle(r, p.circle)) : all;
        if (rows.length) {
          const line = document.createElement("div");
          line.className = "when feed-line";
          line.textContent = `Mosquito Alert reports from ${p.circle ? "around " : ""}${p.name} so far: ${E.fmtInt(rows.length)}, the newest on ` +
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
  // a place without estimates yet: every Mosquito Alert report so far, from its country's file (a city's within its circle)
  async function fillFeed(p) {
    const el = body(p);
    try {
      const all = await E.loadFeed(p.feed);
      const rows = p.circle ? all.filter((r) => E.inCircle(r, p.circle)) : all;
      el.innerHTML =
        `<div class="measure">Mosquito Alert reports so far</div>` +
        `<div class="count">${rows.length ? E.fmtInt(rows.length) : "None yet"}</div>` +
        `<div class="when">${rows.length ? E.typesText(rows) + " · newest " + E.fmtDay(rows[rows.length - 1].date) : "No reports here yet"}</div>`;
    } catch (err) {
      E.fail(el, err, "The reports could not be read just now");
    }
  }
  for (const p of E.PLACES) {
    if (p.kind === "nowcast") fillNowcast(p);
    else if (p.kind === "spain") fillSpain(p);
    else if (p.feed) fillFeed(p);
  }
})();
