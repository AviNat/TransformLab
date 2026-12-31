/* PolyFigure 0.7.0 - draws a polygon and its image under transformations on a small coordinate system (SVG).
 * No CSS: everything is drawn with SVG attributes, so it can go into any Moodle question text.
 * Same conventions as TransformLab: all transformations are about the origin, done left to right.
 *
 * Served from https://lomdot.education.gov.il/mathhatab/jslibs/poly-figure.js ; demo: poly-figure-test.html
 *
 * In a Moodle question:
 *   <div id="fig1"></div>
 *   <script src="https://lomdot.education.gov.il/mathhatab/jslibs/poly-figure.js?v=0.5.0"></script>
 *   <script>PolyFigure.draw("fig1", {label:"א.", dpoints:[[1,1],[2,0],[2,3]], transform:"R90 T(2,-1)", show:"result"});</script>
 * - Put the version in the address: poly-figure.js?v=0.5.0 - browsers and the server's cache keep an old copy
 *   after an upload (seen 2026-12-08: the browser still got 0.3.0 after 0.4.0 was uploaded).  Change ?v= when
 *   a question needs a newer version.  PolyFigure.version in the console (F12) shows which copy is running.
 * - Close the src script with its own </script>: otherwise everything up to the next </script> (the div, the call)
 *   is swallowed and nothing shows, with no error.
 * - Keep < > out of the call (Moodle escapes them).  & is fine in labels: "&amp;#8544;" is decoded too.
 * - The host can be a div or a span, e.g. one per table cell; draw() again on the same host replaces the chart.
 * - A wrong option (e.g. show:"target", an unknown transformation) throws "PolyFigure: ..." - see the console (F12).
 *
 * PolyFigure.draw(hostId, options) - hostId is an element id (or the element itself).  Options:
 *   label:     "א."        text in the top right corner; Hebrew / Arabic is written right to left, anything else
 *                          left to right.  HTML character codes work (0.3.0): "&#8544;" = Ⅰ, "&#x2162;" = Ⅲ,
 *                          "A&prime;" = A′ - codes only, tags such as <b> do not work inside an SVG drawing.
 *   dpoints:   [[x,y], [dx,dy], ...]   the first vertex, then each vertex as an offset from the FIRST one
 *                          (as in TransformLab): [[1,1],[2,0],[2,3]] = (1,1), (3,1), (3,4).
 *   points:    [[x,y], ...]           the vertices themselves, instead of dpoints.
 *                          One vertex is drawn as a dot, two as a segment, three or more as a polygon.
 *   transform: "T(2,-1) R90 Mx S0.5"  one or more, done LEFT TO RIGHT, separated by spaces (or + ; ,):
 *                T(a,b)          translate by (a, b)
 *                R90 R180 R270   rotate counterclockwise about the origin (R270 = 90° clockwise)
 *                Mx              reflect in the x axis (y -> -y)
 *                My              reflect in the y axis (x -> -x)
 *                S2 S0.5 S(1.5)  scale about the origin
 *              An array works too: ["T(2,-1)", "R90"].  Empty or left out = no transformation.
 *   show:      "result"    "original" | "result" | "both" - which shape(s) to draw
 *   style:     { original: {line, color, fill, width, labelColor}, result: {...} } - give only what changes:
 *                line        "solid" | "dashed" | "dotted" | an SVG dash array such as "4 2"
 *                color       the outline colour;  fill: a colour or "none";  width: outline width (1.5)
 *                labelColor  the colour of the vertex names (dark grey)
 *              Defaults: original dashed grey, no fill; result solid cyan (#22b3c9), light cyan fill (#e2f6f9).
 *   vertexLabels: { original: ["A","B"], result: ["M"] }   (0.2.0) names for the vertices, in vertex order, until
 *              the list runs out ("" or null skips a vertex).  Each name is drawn outside its corner (also at an
 *              inner corner), only for a shape that is shown.  HTML character codes work, as in label.
 *   labels:    ["A","B"]   (0.7.0) the same, shorter: names for the shape shown - the original with show:"original",
 *              otherwise the result.  Partial lists work.  vertexLabels for that shape, if given, wins.
 *   dots:      false       (0.7.0) true: a dark dot at each vertex of the shapes shown; or a colour, e.g. "#1f5fbf"
 *   range:     5           the axes go from -5 to 5; default: fits the shown shapes plus 1, at least 3.
 *              6.5         -6.5..6.5: the grid and the numbers go to 6, with half a unit before the arrow heads.
 *              {xMin:-4, xMax:6, yMin:-2, yMax:6}   (0.5.0) a different range on each side; 0 must be inside.
 *                          Parts of a shape outside the range are cut off.
 *   size:      150         width = height in pixels
 *   grid:      false       true: light lines at every unit and numbers on the axes (0.4.0) - every unit, or every
 *                          2 / 5 / 10 when the units are small; the last number before an arrow head is left out
 *   numbers:   true        with the grid; false keeps the grid without the numbers
 *   axisLabels: true       (0.4.0) "x" and "y" beside the arrow heads; false hides them
 *   frame:     true        a light rounded frame around the chart
 * Returns { original: [[x,y],...], result: [[x,y],...] } - e.g. for the answer key.
 * Also: PolyFigure.parse(transform), PolyFigure.apply(points, transform), PolyFigure.fromDeltas(dpoints),
 * PolyFigure.version.
 *
 * Versions: 0.1.0 the chart · 0.2.0 vertexLabels · 0.3.0 HTML character codes in labels ·
 *           0.4.0 x / y beside the arrows, numbers on the axes with the grid ·
 *           0.4.1 the newer copy wins when the library is loaded twice on a page ·
 *           0.5.0 range {xMin,xMax,yMin,yMax}; PolyFigure.drag - the student drags the image's vertices ·
 *           0.6.0 drag knows no answer fields: onChange(correct, state), positions and submitted come from the page ·
 *           0.7.0 draw: dots at the vertices, labels (short for vertexLabels).
 *
 * PolyFigure.drag(hostId, options) - the student drags each named point to a grid point.
 *   PolyFigure.drag("drag", {dpoints:[[-4,1],[5,0],[5,2],[3,2],[3,4],[0,4]], transform:"T(1,0) R90",
 *     labels:["A","B","C","D","E","F"], range:{xMin:-6,xMax:4,yMin:-4,yMax:6},
 *     positions:saved, submitted:false, onChange:function (correct, state) { ... }});
 *   dpoints / points, transform   the GIVEN shape and the transformation (as in draw): the right place of point i
 *              is the image of vertex i, so A goes to the image of A.  The given shape itself is not drawn here.
 *   labels:    ["A","B",...]   the names of the points (default A, B, C ...)
 *   range:     as in draw; default symmetric, fits the shape and its image plus 1, at least 5.
 *              The points start in a row in a tray below the grid, at the right; a dragged point snaps to whole
 *              numbers and stays on the grid.  Arrow keys move the focused point.  A Reset button puts them back.
 *              Edges are drawn between neighbouring points on the grid; the shape is filled when all are on it.
 *   onChange:  function (correct, state), called after each change (a move, Reset):
 *                correct  the number of points in their right place (A on the image of A)
 *                state    { positions:[[x,y],...] every point, those still in the tray too (y below the grid),
 *                           placed: how many points are on the grid, correct, total }
 *              The library keeps nothing itself: the page stores what it needs (e.g. in answer fields).
 *   positions: [[x,y],...] the points saved earlier, one per point (otherwise they start in the tray)
 *   submitted: true - the review: the points are fixed, no Reset, and the right shape is drawn in dotted green
 *              (feedback:false leaves it out)
 *   lang:      "he" / "ar" / "en" (default: the page's lang);  texts: {reset:"..."} replaces a text
 *   size:      360         the grid's largest side in pixels, as in draw (the tray is added below it, so a draw
 *              and a drag with the same size and range have the same grid)
 * Returns { getState(), correct(), setPositions(P), reset(), target, submitted, element }.
 * PolyFigure.encodePositions([[-2,3],[5,1]]) -> "(-2)*3+5*1" and decodePositions(text) -> [[-2,3],[5,1]] (null if
 *   empty): helpers for keeping the points as text.
 */
(function (root) {
  "use strict";
  var VERSION = "0.7.0";
  /* loaded twice on one page (e.g. two questions, ?v= of different versions): the newer copy wins */
  var newer = function (a, b) {
    a = String(a).split(".").map(Number); b = String(b).split(".").map(Number);
    for (var i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
    return false;
  };
  if (root.PolyFigure && !newer(VERSION, root.PolyFigure.version)) return;
  var NS = "http://www.w3.org/2000/svg", uid = 0;
  var STYLE = {
    original: { line: "dashed", color: "#9aa0a6", fill: "none", width: 1.5 },
    result: { line: "solid", color: "#22b3c9", fill: "#e2f6f9", width: 1.5 }
  };
  var DASH = { solid: null, dashed: "6 4", dotted: "1.5 3" };

  function fail(msg) { throw new Error("PolyFigure: " + msg); }

  function fromDeltas(d) {
    if (!d || !d.length) fail("dpoints is empty");
    var s = d[0];
    return d.map(function (p, i) { return i ? [s[0] + p[0], s[1] + p[1]] : [s[0], s[1]]; });
  }

  var NUM = "(-?\\d*\\.?\\d+)";
  var TOKEN = new RegExp("^(?:T\\(\\s*" + NUM + "\\s*,\\s*" + NUM + "\\s*\\)|R(90|180|270)|M([xy])|S\\(?\\s*" + NUM + "\\s*\\)?)", "i");

  /* "T(2,-1) R90" -> [{type:"T",a:2,b:-1}, {type:"R",angle:90}] */
  function parse(t) {
    if (Array.isArray(t)) t = t.join(" ");
    var s = String(t == null ? "" : t), out = [];
    for (;;) {
      s = s.replace(/^[\s+;,]+/, "");
      if (!s) return out;
      var m = TOKEN.exec(s);
      if (!m) fail("unknown transformation at \"" + s + "\"");
      if (m[1] !== undefined) out.push({ type: "T", a: +m[1], b: +m[2] });
      else if (m[3]) out.push({ type: "R", angle: +m[3] });
      else if (m[4]) out.push({ type: "M", axis: m[4].toLowerCase() });
      else out.push({ type: "S", k: +m[5] });
      s = s.slice(m[0].length);
    }
  }

  function step(st, p) {
    var x = p[0], y = p[1];
    if (st.type === "T") return [x + st.a, y + st.b];
    if (st.type === "S") return [x * st.k, y * st.k];
    if (st.type === "M") return st.axis === "x" ? [x, -y] : [-x, y];
    if (st.angle === 90) return [-y, x];
    if (st.angle === 180) return [-x, -y];
    return [y, -x];
  }

  function apply(points, t) {
    var steps = typeof t === "object" && t && !Array.isArray(t) ? t : parse(t);
    return points.map(function (p) {
      var q = [+p[0], +p[1]];
      steps.forEach(function (st) { q = step(st, q); });
      return [Math.round(q[0] * 1e9) / 1e9, Math.round(q[1] * 1e9) / 1e9];
    });
  }

  function svg(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  /* HTML character codes in labels (0.3.0): "&#8544;" -> "Ⅰ", "&prime;" -> "′".  Done until nothing changes, because
     Moodle may store a script's & as &amp; ("&amp;#8544;").  A textarea only decodes - it never runs or builds HTML. */
  function decode(s) {
    s = String(s);
    if (s.indexOf("&") < 0) return s;
    var ta = document.createElement("textarea");
    for (var i = 0; i < 3; i++) {
      ta.innerHTML = s;
      if (ta.value === s) break;
      s = ta.value;
    }
    return s;
  }

  function merge(base, extra) {
    var o = {}, k;
    for (k in base) o[k] = base[k];
    for (k in extra || {}) o[k] = extra[k];
    return o;
  }

  function unit(x, y) { var l = Math.sqrt(x * x + y * y); return l ? [x / l, y / l] : [0, 0]; }

  function inside(P, x, y) {
    for (var i = 0, j = P.length - 1, c = false; i < P.length; j = i++)
      if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
    return c;
  }

  /* screen direction pointing away from the polygon at vertex i: the bisector of the corner, flipped at an inner corner */
  function outward(P, i) {
    var n = P.length, v = P[i];
    if (n === 1) return unit(1, -1);
    if (n === 2) { var o = P[1 - i]; return unit(v[0] - o[0], v[1] - o[1]); }
    var a = P[(i + n - 1) % n], b = P[(i + 1) % n];
    var u1 = unit(v[0] - a[0], v[1] - a[1]), u2 = unit(v[0] - b[0], v[1] - b[1]);
    var d = unit(u1[0] + u2[0], u1[1] + u2[1]);
    if (!d[0] && !d[1]) d = [-u1[1], u1[0]];          /* a straight angle: perpendicular */
    if (inside(P, v[0] + d[0] * 2, v[1] + d[1] * 2)) d = [-d[0], -d[1]];
    return d;
  }

  /* range: a number R (-R..R on both axes) or {xMin, xMax, yMin, yMax} (0.5.0), 0 inside */
  function toRange(r) {
    if (typeof r === "number" || typeof r === "string") { var n = +r; return { xMin: -n, xMax: n, yMin: -n, yMax: n }; }
    var o = { xMin: +r.xMin, xMax: +r.xMax, yMin: +r.yMin, yMax: +r.yMax };
    if (!(o.xMin < 0 && o.xMax > 0 && o.yMin < 0 && o.yMax > 0)) fail("range needs xMin < 0 < xMax and yMin < 0 < yMax");
    return o;
  }

  /* the empty coordinate system: frame, grid, axes, numbers.  extra = room below the grid, in units (the tray of
     drag).  Returns the svg, the mapping X / Y, the unit u, the size W x H and a group g clipped to the grid. */
  function board(host, B, opt, size, extra, label) {
    extra = extra || 0;
    var pad = 12, sx = B.xMax - B.xMin, sy = B.yMax - B.yMin;
    /* size is the grid's; extra (the tray) is added below it, so draw and drag with one size have the same grid
       and the same width (the page's width is what is short) */
    var u = (size - 2 * pad) / Math.max(sx, sy);
    var W = +(sx * u + 2 * pad).toFixed(2), H = +((sy + extra) * u + 2 * pad).toFixed(2);
    var X = function (x) { return +(pad + (x - B.xMin) * u).toFixed(2); };
    var Y = function (y) { return +(pad + (B.yMax - y) * u).toFixed(2); };
    var cx = X(0), cy = Y(0), gr = X(B.xMax) + pad, gb = Y(B.yMin) + pad;   /* right and bottom ends of the grid area */

    while (host.firstChild) host.removeChild(host.firstChild);
    var root = svg("svg", { xmlns: NS, width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img",
      "aria-label": label || "coordinate system" }, host);
    if (opt.frame !== false) svg("rect", { x: 0.5, y: 0.5, width: W - 1, height: H - 1, rx: 6, fill: "#ffffff", stroke: "#e3e5ea" }, root);

    var i;
    if (opt.grid) {
      for (i = Math.ceil(B.xMin); i <= B.xMax; i++) if (i) svg("line", { x1: X(i), y1: Y(B.yMin), x2: X(i), y2: Y(B.yMax), stroke: "#eceef2", "stroke-width": 1 }, root);
      for (i = Math.ceil(B.yMin); i <= B.yMax; i++) if (i) svg("line", { x1: X(B.xMin), y1: Y(i), x2: X(B.xMax), y2: Y(i), stroke: "#eceef2", "stroke-width": 1 }, root);
    }

    /* axes with arrow heads at the positive ends */
    var ax = "#8f95b2", a0 = pad / 2, a1 = gr - pad / 2, b1 = gb - pad / 2;
    svg("line", { x1: a0, y1: cy, x2: a1 - 4, y2: cy, stroke: ax, "stroke-width": 1.2 }, root);
    svg("line", { x1: cx, y1: b1, x2: cx, y2: a0 + 4, stroke: ax, "stroke-width": 1.2 }, root);
    svg("polygon", { points: [a1, cy, a1 - 8, cy - 3.5, a1 - 8, cy + 3.5].join(" "), fill: ax }, root);
    svg("polygon", { points: [cx, a0, cx - 3.5, a0 + 8, cx + 3.5, a0 + 8].join(" "), fill: ax }, root);

    /* 0.4.0: x / y beside the arrow heads */
    var txt = function (x, y, s, a) {
      return svg("text", merge({ x: x, y: y, "font-family": "Arial, sans-serif", direction: "ltr" }, a), root).textContent = s;
    };
    if (opt.axisLabels !== false) {
      var it = { "font-size": 13, "font-style": "italic", "font-family": "Times New Roman, serif", fill: "#5f6680", "text-anchor": "end" };
      txt(a1 - 2, cy - 6, "x", it);
      txt(cx - 6, a0 + 9, "y", it);
    }

    /* 0.4.0: with the grid, numbers on the axes - every unit, or every 2 / 5 / 10 when the units are small;
       the last number before an arrow head (or the end of the axis) is left out */
    if (opt.grid && opt.numbers !== false) {
      var stepN = [1, 2, 5, 10, 20, 50].filter(function (k) { return k * u >= 16; })[0] || 100;
      var num = { "font-size": 10, fill: "#6b7086" }, n;
      for (n = stepN; n < B.xMax; n += stepN) txt(X(n), cy + 11, String(n), merge(num, { "text-anchor": "middle" }));
      for (n = -stepN; n > B.xMin; n -= stepN) txt(X(n), cy + 11, String(n), merge(num, { "text-anchor": "middle" }));
      for (n = stepN; n < B.yMax; n += stepN) txt(cx - 4, Y(n) + 3, String(n), merge(num, { "text-anchor": "end" }));
      for (n = -stepN; n > B.yMin; n -= stepN) txt(cx - 4, Y(n) + 3, String(n), merge(num, { "text-anchor": "end" }));
      txt(cx - 4, cy + 11, "0", merge(num, { "text-anchor": "end" }));
    }

    /* shapes, clipped to the drawing area */
    var clip = "polyfig-clip-" + (++uid);
    svg("rect", { x: pad, y: pad, width: gr - 2 * pad, height: gb - 2 * pad }, svg("clipPath", { id: clip }, svg("defs", {}, root)));
    var g = svg("g", { "clip-path": "url(#" + clip + ")" }, root);
    return { root: root, g: g, X: X, Y: Y, u: u, W: W, H: H, pad: pad };
  }

  function draw(hostId, opt) {
    opt = opt || {};
    var host = typeof hostId === "string" ? document.getElementById(hostId) : hostId;
    if (!host) fail("no element with id \"" + hostId + "\"");
    var pts = opt.dpoints ? fromDeltas(opt.dpoints) : opt.points;
    if (!pts || !pts.length) fail("give dpoints (or points)");
    pts = pts.map(function (p) { return [+p[0], +p[1]]; });
    var res = apply(pts, opt.transform);
    var show = opt.show || "result";
    if (show !== "original" && show !== "result" && show !== "both") fail("show must be original, result or both");
    var shapes = [];
    if (show !== "result") shapes.push({ which: "original", p: pts, st: merge(STYLE.original, (opt.style || {}).original) });
    if (show !== "original") shapes.push({ which: "result", p: res, st: merge(STYLE.result, (opt.style || {}).result) });

    var R = opt.range;
    if (!R) {
      R = 0;
      shapes.forEach(function (s) { s.p.forEach(function (p) { R = Math.max(R, Math.abs(p[0]), Math.abs(p[1])); }); });
      R = Math.max(3, Math.ceil(R) + 1);
    }
    var size = opt.size || 150;
    var label = opt.label == null || opt.label === "" ? "" : decode(opt.label);
    var bd = board(host, toRange(R), opt, size, 0, label);
    var root = bd.root, g = bd.g, X = bd.X, Y = bd.Y, W = bd.W;
    shapes.forEach(function (s) {
      var st = s.st, dash = st.line in DASH ? DASH[st.line] : st.line;
      var line = { stroke: st.color, "stroke-width": st.width, "stroke-dasharray": dash,
        "stroke-linecap": st.line === "dotted" ? "round" : null, "stroke-linejoin": "round" };
      if (s.p.length === 1) svg("circle", { cx: X(s.p[0][0]), cy: Y(s.p[0][1]), r: 4, fill: st.fill === "none" ? "#ffffff" : st.color, stroke: st.color, "stroke-width": st.width }, g);
      else svg(s.p.length === 2 ? "polyline" : "polygon", merge(line, {
        points: s.p.map(function (p) { return X(p[0]) + "," + Y(p[1]); }).join(" "),
        fill: s.p.length === 2 ? "none" : st.fill }), g);
    });

    /* dots at the vertices (0.7.0): true = dark, or a colour; on top of the shapes, not cut at the grid's edge */
    if (opt.dots) {
      var dotColor = typeof opt.dots === "string" ? opt.dots : "#202124";
      shapes.forEach(function (s) {
        s.p.forEach(function (p) { svg("circle", { cx: X(p[0]), cy: Y(p[1]), r: 3.5, fill: dotColor }, root); });
      });
    }

    /* vertex labels (0.2.0): in vertex order until the list runs out, placed outside the corner.
       labels (0.7.0): the same for the shape shown - the original with show:"original", otherwise the result */
    var vl = merge({}, opt.vertexLabels), main = show === "original" ? "original" : "result";
    if (opt.labels && !vl[main]) vl[main] = opt.labels;
    var gap = opt.dots ? 14 : 11;
    shapes.forEach(function (s) {
      var names = vl[s.which] || [], P = s.p.map(function (p) { return [X(p[0]), Y(p[1])]; });
      names.slice(0, P.length).forEach(function (name, i) {
        if (name == null || name === "") return;
        var d = outward(P, i);
        name = decode(name);
        svg("text", { x: +(P[i][0] + d[0] * gap).toFixed(2), y: +(P[i][1] + d[1] * gap).toFixed(2), "font-size": 12,
          "font-family": "Arial, sans-serif", fill: s.st.labelColor || "#202124", "text-anchor": "middle",
          "dominant-baseline": "central", direction: /[֐-ۿ]/.test(name) ? "rtl" : "ltr" }, root).textContent = name;
      });
    });

    if (label) {
      var rtl =/[֐-ۿ]/.test(label);
      svg("text", { x: W - 10, y: 22, "font-size": 15, "font-family": "Arial, sans-serif", fill: "#202124",
        direction: rtl ? "rtl" : "ltr", "text-anchor": rtl ? "start" : "end" }, root).textContent = label;
    }
    return { original: pts, result: res };
  }

  /* ---------------- drag (0.5.0): the student moves the vertices of the image to grid points ---------------- */

  var TEXTS = {
    he: { reset: "איפוס", label: "גררו כל נקודה למקומה" },
    ar: { reset: "إعادة ضبط", label: "اسحبوا كلّ نقطة إلى مكانها" },
    en: { reset: "Reset", label: "Drag each point to its place" }
  };
  var DRAG = { line: "#1a7f8e", fill: "#e2f6f9", dot: "#0b5d6b", active: "#e8710a", target: "#188038" };
  var TRAY = 1.4;   /* units of room below the grid for the row of points */

  /* -2 -> "(-2)": a negative number in parentheses, so "x*y" stays a valid formula */
  function fmt(v) { v = Math.round(v * 1e6) / 1e6; return v < 0 ? "(" + v + ")" : String(v); }

  /* helpers for keeping the points as text: [[-2,3],[5,1]] <-> "(-2)*3+5*1" */
  function encodePositions(P) {
    return P.map(function (p) { return fmt(p[0]) + "*" + fmt(p[1]); }).join("+");
  }
  function decodePositions(s) {
    var re = /\(?(-?\d*\.?\d+)\)?\*\(?(-?\d*\.?\d+)\)?/g, out = [], k;
    s = String(s == null ? "" : s).replace(/\s+/g, "");
    while ((k = re.exec(s))) out.push([+k[1], +k[2]]);
    return out.length ? out : null;
  }

  function same(a, b) { return Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6; }

  function drag(hostId, opt) {
    opt = opt || {};
    var host = typeof hostId === "string" ? document.getElementById(hostId) : hostId;
    if (!host) fail("no element with id \"" + hostId + "\"");
    var pts = opt.dpoints ? fromDeltas(opt.dpoints) : opt.points;
    if (!pts || !pts.length) fail("give dpoints (or points) - the given shape");
    pts = pts.map(function (p) { return [+p[0], +p[1]]; });
    var target = apply(pts, opt.transform), n = pts.length;
    var names = (opt.labels || []).map(function (s) { return s == null ? "" : decode(s); });
    while (names.length < n) names.push(String.fromCharCode(65 + names.length));

    var B = opt.range;
    if (!B) {
      var R = 0;
      pts.concat(target).forEach(function (p) { R = Math.max(R, Math.abs(p[0]), Math.abs(p[1])); });
      B = Math.max(5, Math.ceil(R) + 1);
    }
    B = toRange(B);
    var lo = [Math.ceil(B.xMin), Math.ceil(B.yMin)], hi = [Math.floor(B.xMax), Math.floor(B.yMax)];

    var lang = String(opt.lang || document.documentElement.lang || "en").slice(0, 2).toLowerCase();
    var T = merge(TEXTS[lang] || TEXTS.en, opt.texts);
    var done = !!opt.submitted;

    /* the start: a row in the tray below the grid, at the right (the tray adds height, not width).
       u0 is board's unit: the row's y is the middle of the tray */
    var size = opt.size || 360, u0 = (size - 24) / Math.max(B.xMax - B.xMin, B.yMax - B.yMin);
    var gap = n > 1 ? Math.min(1.3, (B.xMax - B.xMin - 1.2) / (n - 1)) : 1;
    var rowY = Math.round((B.yMin - 11 / u0 - TRAY / 2) * 1e6) / 1e6;
    var start = [];
    for (var i = 0; i < n; i++) start.push([Math.round((B.xMax - 0.9 - (n - 1 - i) * gap) * 1e6) / 1e6, rowY]);
    /* positions: the points saved earlier (one per point; otherwise the start) */
    var P = opt.positions && opt.positions.length === n ? opt.positions.map(function (p) { return [+p[0], +p[1]]; })
      : start.map(function (p) { return p.slice(); });
    var placed = function (p) { return p[1] >= B.yMin - 1e-9; };

    while (host.firstChild) host.removeChild(host.firstChild);
    var wrap = document.createElement("div");
    wrap.style.display = "inline-block";
    wrap.style.direction = "ltr";
    host.appendChild(wrap);
    var bd = board(wrap, B, merge(opt, { grid: opt.grid !== false }), size, TRAY, T.label);
    var svgEl = bd.root, X = bd.X, Y = bd.Y, u = bd.u;
    svgEl.style.touchAction = "none";
    svgEl.style.userSelect = "none";
    svgEl.style.maxWidth = "100%";
    svgEl.style.height = "auto";
    /* the tray */
    svg("rect", { x: 4, y: Y(B.yMin) + bd.pad + 2, width: bd.W - 8, height: bd.H - Y(B.yMin) - bd.pad - 6, rx: 6,
      fill: "#f6f7f9", stroke: "#e3e5ea" }, svgEl);

    var edges = svg("g", {}, bd.g);
    var dots = [], active = null;
    names.slice(0, n).forEach(function (name, i) {
      var gi = svg("g", { tabindex: done ? null : 0, role: done ? null : "button", "aria-label": name, style: done ? null : "cursor:grab;outline:none" }, svgEl);
      var ring = svg("circle", { r: 10, fill: "none", stroke: DRAG.active, "stroke-width": 2, visibility: "hidden" }, gi);
      var hit = svg("circle", { r: 14, fill: "#ffffff", "fill-opacity": 0 }, gi);
      var dot = svg("circle", { r: 3.5, fill: DRAG.dot }, gi);
      var t = svg("text", { "font-size": 13, "font-family": "Arial, sans-serif", fill: "#202124", "text-anchor": "end",
        direction: /[֐-ۿ]/.test(name) ? "rtl" : "ltr" }, gi);
      t.textContent = name;
      dots.push({ g: gi, dot: dot, ring: ring, hit: hit, text: t });
      if (done) return;
      gi.addEventListener("pointerdown", function (ev) {
        ev.preventDefault();
        active = { i: i, from: P[i].slice() };
        try { svgEl.setPointerCapture(ev.pointerId); } catch (e) { /* synthetic events in tests */ }
        try { gi.focus(); } catch (e) { /* old browsers */ }
        render();
      });
      gi.addEventListener("focus", function () { ring.setAttribute("visibility", "visible"); });
      gi.addEventListener("blur", function () { ring.setAttribute("visibility", "hidden"); });
      gi.addEventListener("keydown", function (ev) {
        var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
        if (!d) return;
        ev.preventDefault();
        var from = P[i].slice();
        P[i] = placed(P[i]) ? clamp([P[i][0] + d[0], P[i][1] + d[1]]) : clamp([Math.round(P[i][0]), B.yMin]);
        render();
        if (!same(from, P[i])) commit();
      });
    });

    /* the review: the right shape, drawn last - above the student's shape and points, so nothing covers it */
    if (done && opt.feedback !== false) {
      svg(n === 1 ? "circle" : n === 2 ? "polyline" : "polygon", n === 1 ? { cx: X(target[0][0]), cy: Y(target[0][1]), r: 7, fill: "none",
        stroke: DRAG.target, "stroke-width": 2, "stroke-dasharray": "2 3", "pointer-events": "none" } : {
        points: target.map(function (p) { return X(p[0]) + "," + Y(p[1]); }).join(" "), fill: "none",
        stroke: DRAG.target, "stroke-width": 2, "stroke-dasharray": "1.5 4", "stroke-linecap": "round", "stroke-linejoin": "round",
        "pointer-events": "none" }, svgEl);
    }

    function clamp(p) {
      return [Math.min(hi[0], Math.max(lo[0], Math.round(p[0]))), Math.min(hi[1], Math.max(lo[1], Math.round(p[1])))];
    }
    function fromEvent(ev) {
      var r = svgEl.getBoundingClientRect();
      var px = (ev.clientX - r.left) * bd.W / r.width, py = (ev.clientY - r.top) * bd.H / r.height;
      return clamp([B.xMin + (px - bd.pad) / u, B.yMax - (py - bd.pad) / u]);
    }
    if (!done) {
      svgEl.addEventListener("pointermove", function (ev) {
        if (!active) return;
        ev.preventDefault();
        P[active.i] = fromEvent(ev);
        render();
      });
      var end = function () {
        if (!active) return;
        var a = active;
        active = null;
        render();
        if (!same(a.from, P[a.i])) commit();
      };
      svgEl.addEventListener("pointerup", end);
      svgEl.addEventListener("pointercancel", end);
    }

    function render() {
      while (edges.firstChild) edges.removeChild(edges.firstChild);
      var all = P.every(placed);
      if (all && n > 2) svg("polygon", { points: P.map(function (p) { return X(p[0]) + "," + Y(p[1]); }).join(" "),
        fill: DRAG.fill, stroke: "none" }, edges);
      for (var i = 0; i < n && n > 1; i++) {
        var j = (i + 1) % n;
        if (j === 0 && n === 2) break;
        if (placed(P[i]) && placed(P[j])) svg("line", { x1: X(P[i][0]), y1: Y(P[i][1]), x2: X(P[j][0]), y2: Y(P[j][1]),
          stroke: DRAG.line, "stroke-width": 2, "stroke-linecap": "round" }, edges);
      }
      dots.forEach(function (d, i) {
        var x = X(P[i][0]), y = Y(P[i][1]), on = active && active.i === i;
        [d.dot, d.ring, d.hit].forEach(function (c) { c.setAttribute("cx", x); c.setAttribute("cy", y); });
        d.dot.setAttribute("r", on ? 7 : 3.5);   /* small at rest; the dragged point (orange) stays large */
        d.dot.setAttribute("fill", on ? DRAG.active : DRAG.dot);
        /* on the grid: above left of the point; in the tray: right of it */
        var inTray = !placed(P[i]);
        d.text.setAttribute("text-anchor", inTray ? "start" : "end");
        d.text.setAttribute("x", inTray ? x + 9 : x - 7);
        d.text.setAttribute("y", inTray ? y + 4.5 : y - 7);
      });
      /* the point being moved is drawn last, above the others */
      if (active) svgEl.appendChild(dots[active.i].g);
    }

    function count() {
      var c = 0;
      for (var i = 0; i < n; i++) if (placed(P[i]) && same(P[i], target[i])) c++;
      return c;
    }
    /* positions: every point, those in the tray too (y below the grid);  placed: how many are on the grid */
    function state() {
      return { positions: P.map(function (p) { return p.slice(); }), placed: P.filter(placed).length,
        correct: count(), total: n };
    }
    /* after each change: onChange(correct, state) - the page decides what to keep and where */
    function commit() {
      if (typeof opt.onChange === "function") opt.onChange(count(), state());
    }

    if (!done) {
      var btn = document.createElement("button");
      btn.type = "button";
      /* an icon (a circular arrow, like a restart symbol); the text is its name and tooltip */
      btn.title = T.reset;
      btn.setAttribute("aria-label", T.reset);
      btn.style.cssText = "display:block;margin:6px 0 0 0;padding:4px;line-height:0;cursor:pointer;background:#ffffff;" +
        "border:1px solid #c8ccd2;border-radius:6px;color:#3c4043";
      var ico = svg("svg", { width: 22, height: 22, viewBox: "0 0 24 24", "aria-hidden": "true" }, btn);
      svg("path", { fill: "currentColor", d: "M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 " +
        "3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z" }, ico);
      btn.addEventListener("click", function () {
        P = start.map(function (p) { return p.slice(); });
        render();
        commit();
      });
      wrap.appendChild(btn);
    }
    render();

    return {
      version: VERSION, element: svgEl, submitted: done, target: target,
      getState: state, correct: count,
      setPositions: function (Q) { P = Q.map(function (p) { return [+p[0], +p[1]]; }); render(); commit(); },
      reset: function () { P = start.map(function (p) { return p.slice(); }); render(); commit(); }
    };
  }

  root.PolyFigure = { version: VERSION, draw: draw, drag: drag, parse: parse, apply: apply, fromDeltas: fromDeltas,
    encodePositions: encodePositions, decodePositions: decodePositions };
})(typeof window !== "undefined" ? window : globalThis);
