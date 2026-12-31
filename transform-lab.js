/*
 * TransformLab 0.10.0 - the student applies transformations to a polygon on the coordinate plane: translation,
 * rotation about the origin (90 or 180, counterclockwise or clockwise), reflection in the x / y axis, and scaling about
 * the origin by 2 or by 0.5 (S2, S05). The transformations are a list, done from top to bottom; the student adds,
 * removes and reorders them, repeats the whole list, and compares it with the reverse order.
 * Design: TRANSFORM-LAB-DESIGN.md.
 *
 * In a Moodle question (see README.md) - each script on one line, no < > & inside it:
 *   <div id="tl1"></div>
 *   <script src="https://lomdot.education.gov.il/mathhatab/jslibs/transform-lab.js"></script>
 *   <script>TransformLab.mount("tl1",{language:"he",points:[[1,1],[5,1],[5,4],[4,4],[4,2],[2,2],[2,3],[1,3]]});</script>
 *
 * config:
 *   points:      [[x,y], ...]                 REQUIRED (0.4.0): the polygon, given by the page / question
 *   dpoints:     [[x,y], [dx,dy], ...]        instead of points (0.14.0): the start vertex, then each vertex as an
 *                                             offset from the start: [[3,5],[1,0],[1,1],[0,1]] is a unit square
 *   dtarget:     [[x,y], [dx,dy], ...]        instead of target (0.22.0), the same way
 *   language:    "he" | "ar" | "en"           default: the page's lang
 *   offset:      [x, y]                       moves the shape first
 *   kinds:       ["pan","zoom","rotate","reflect"]   the groups of cards shown (default all; 0.5.0)
 *   cards:       ["T","R90","R270","R180","R180C","Mx","My","S2","S05"]   single cards (default all);
 *                R270 = 90 clockwise, R180C = 180 clockwise
 *   steps:       ["Mx", {type:"T",a:2,b:0}]   the list at the start - or its code (0.9.0), e.g. "5+11210" or "(1+5)*2":
 *                each step is its index in T=0 R90=1 R270=2 R180=3 R180C=4 Mx=5 My=6 S2=7 S05=8, joined by +;
 *                a translation other than (0,0) is 1xxyy, xx = x+10, yy = y+10; (...)*n is the repeat.
 *                getState().code gives it, for a Formulas answer field; reference takes a code too
 *   repeat:      1..8                         how many times the whole list is done
 *   reference:   ["R90",{type:"T",a:1,b:0}]   optional: a sequence (done once) to compare the student's with
 *   target:      [[x,y], ...]                 optional (0.6.0): where the shape should end, vertex by vertex in the
 *                                             order of points; drawn as a green dashed shape
 *   maxSteps:    default 8
 *   size:        the board's width in pixels, default 440
 *   minRange:    the grid is at least -minRange..minRange, drawn to ±(minRange+0.5) (default 8 since 0.16.0);
 *                it grows to hold every shape
 *   duration:    ms per step of the animation (default 700; 0 = none)
 *   showSteps:   false | true | "always" | "never"   draw every step (0.7.0): false / true = a checkbox, off / on
 *                                             at the start; "always" / "never" = fixed, no checkbox
 *   compare:     false | true | "always" | "never"   draw and check the reverse order, the same way
 *   readOnly:    true = the given steps are shown, on the board and in the list, and cannot be changed: no cards,
 *                ▲ ▼ ✕, values, clear, reset or options; ▶ Play and Next step stay (0.8.0, the list since 0.9.0)
 *   lockSteps:   true = the given steps can only be reordered with ▲ ▼: no cards, ✕, values, clear or repeat;
 *                Reset all goes back to the given order (0.10.0)
 *   showCoord:   true / false - write "(x, y)" next to the point, or next to the marked (first) vertex of the
 *                original and the image (0.18.0; first vertex only 0.18.1). Default: on for one point, off for a polygon
 *   help:        a "?" button in the panel's corner opens a help window, in the lab's language, with only the
 *                items that fit the question (0.19.0). Default on, off in readOnly; false = no button, true = also
 *                in readOnly
 *   noRepeat:    true = no "repeat ... times" field; the repeat stays 1 (0.13.0)
 *   hideResult:  true = only the original is drawn until ▶ Play (the whole process to the end) or Next step
 *                (one step at a time), or until the page calls reveal(). Reset all - shown in readOnly too - and
 *                any change to the list hide the image again. For "predict, then play" (0.11.0; 0.20.0 the user).
 *                The target is hidden with the image (0.23.0)
 *   showTarget:  false = the target is not drawn and there is no "reached the target" message; it is still checked
 *                (matchesTarget). For the attempt; the feedback page passes showTarget:true (0.24.0)
 *   noPlay:      true = no ▶ Play / Next step (0.21.0). With hideResult the image shows only on reveal(): the
 *                student works the result out with no help. Without it the image follows each change, with no animation
 *   feedback:    false = no messages under the board / panel (default true; 0.8.0)
 *   onChange:    function(state) - after every change by the student; state = getState()
 *
 * Returns { version, element, getSteps, setSteps, getRepeat, setRepeat, getState, result, play, destroy }.
 * getState() = {steps, repeat, showSteps, compare,                 - the same keys as the config, so a saved
 *               backToStart, reverseSame, length, matchesReference, matchesTarget, code} state is passed back to mount to continue
 *   backToStart:      the result is the shape in its original place (false for an empty list)
 *   reverseSame:      the reversed list gives the same result (null for fewer than 2 steps)
 *   length:           the number of steps in the list
 *   matchesReference: the result is the reference's result (null without a reference)
 *   matchesTarget:    the result is the target (null without a target)
 * TransformLab.core holds the maths (no DOM), also for node: applyStep, applySteps, stages, sameShape, commute,
 * returnsAfter, isSymmetric, flags.
 */
(function (global) {
  "use strict";

  /* the script tag is in every question: a second copy on the page keeps the first */
  if (global.TransformLab && global.TransformLab.version) {
    if (typeof module !== "undefined" && module.exports) module.exports = global.TransformLab;
    return;
  }

  var VERSION = "0.25.0";
  var SVGNS = "http://www.w3.org/2000/svg";
  var MINUS = "−";

  /* the polygon comes from the page (config.points, 0.4.0) - the library has no shape of its own */
  /* S2 / S05: scaling about the origin by 2 and by 0.5 (2026-12-02, the user) */
  /* R180C: 180 clockwise (0.5.1) - the same result as R180, a key of its own */
  var TYPES = ["T", "R90", "R270", "R180", "R180C", "Mx", "My", "S2", "S05"];
  var KIND = { T: "move", R90: "turn", R180: "turn", R180C: "turn", R270: "turn", Mx: "flip", My: "flip", S2: "scale", S05: "scale" };
  /* R270 is shown as 90 clockwise (0.5.0), so it turns -90 in the animation; the result is the same */
  var ANGLE = { R90: 90, R180: 180, R180C: -180, R270: -90 };
  /* the config's names for the groups of cards (kinds, 0.5.0) */
  var KIND_NAME = { pan: "move", zoom: "scale", rotate: "turn", reflect: "flip" };
  var FACTOR = { S2: 2, S05: 0.5 };
  var COLOR = { image: "#1565c0", original: "#6b7785", steps: "#7fa7d6", reversed: "#e07b00", mark: "#d32f2f", target: "#2e7d32" };

  /* ---------------------------------------------------------------- the maths (no DOM) */

  function clampInt(v, lo, hi, dflt) {
    var n = Math.round(Number(v));
    if (v === "" || v === null || v === undefined || !isFinite(n)) return dflt;
    return Math.max(lo, Math.min(hi, n));
  }

  function normalizeStep(s) {
    if (typeof s === "string") s = { type: s };
    if (!s || TYPES.indexOf(s.type) < 0) throw new Error("TransformLab: unknown transformation " + JSON.stringify(s));
    return s.type === "T" ? { type: "T", a: clampInt(s.a, -9, 9, 0), b: clampInt(s.b, -9, 9, 0) } : { type: s.type };
  }

  /* the list as a short arithmetic expression, for a Formulas answer field (0.9.0): each step is its index in TYPES
     (T=0, R90=1, R270=2, R180=3, R180C=4, Mx=5, My=6, S2=7, S05=8), joined by "+"; a translation by (a,b) other than
     (0,0) is 1xxyy with xx = a+10, yy = b+10 (T(2,-3) = 11207); the repeat is (...)*n. Empty list = "". */
  function encodeSteps(steps, repeat) {
    var s = steps.map(normalizeStep).map(function (st) {
      if (st.type !== "T") return String(TYPES.indexOf(st.type));
      if (!st.a && !st.b) return "0";
      return String(10000 + (st.a + 10) * 100 + (st.b + 10));
    }).join("+");
    return s && repeat > 1 ? "(" + s + ")*" + repeat : s;
  }
  function decodeSteps(code) {
    var text = String(code === undefined || code === null ? "" : code).replace(/\s+/g, ""), repeat = 1, m;
    if (!text) return { steps: [], repeat: 1 };
    if ((m = /^\((.*)\)\*(\d+)$/.exec(text))) { text = m[1]; repeat = clampInt(m[2], 1, 8, 1); }
    var steps = text.split("+").map(function (term) {
      var n = /^\d+$/.test(term) ? Number(term) : NaN;
      if (n >= 1 && n < TYPES.length) return { type: TYPES[n] };
      if (n === 0) return { type: "T", a: 0, b: 0 };
      var a = Math.floor((n - 10000) / 100) - 10, b = n % 100 - 10;
      if (n >= 10000 && n < 20000 && a >= -9 && a <= 9 && b >= -9 && b <= 9) return { type: "T", a: a, b: b };
      throw new Error("TransformLab: bad step code " + JSON.stringify(term) + " in " + JSON.stringify(String(code)));
    });
    return { steps: steps, repeat: repeat };
  }

  function applyStep(step, p) {
    var x = p[0], y = p[1];
    switch (step.type) {
      case "T": return [x + (step.a || 0), y + (step.b || 0)];
      case "R90": return [-y, x];
      case "R180": case "R180C": return [-x, -y];
      case "R270": return [y, -x];
      case "Mx": return [x, -y];
      case "My": return [-x, y];
      case "S2": case "S05": return [x * FACTOR[step.type], y * FACTOR[step.type]];
    }
    throw new Error("TransformLab: unknown transformation " + step.type);
  }

  /* a point part of the way (s from 0 to 1): a translation slides, a rotation turns about the origin,
     a reflection flips over its axis (the shape is flat on the axis half way) */
  function partialStep(step, p, s) {
    var x = p[0], y = p[1];
    if (step.type === "T") return [x + (step.a || 0) * s, y + (step.b || 0) * s];
    if (step.type === "Mx") return [x, y * (1 - 2 * s)];
    if (step.type === "My") return [x * (1 - 2 * s), y];
    if (FACTOR[step.type]) { var f = 1 + (FACTOR[step.type] - 1) * s; return [x * f, y * f]; }
    var r = ANGLE[step.type] * s * Math.PI / 180, c = Math.cos(r), n = Math.sin(r);
    return [x * c - y * n, x * n + y * c];
  }

  function mapPoints(step, pts) { return pts.map(function (p) { return applyStep(step, p); }); }

  /* stages[0] is the shape, stages[k] the shape after k steps (the list done `repeat` times) */
  function stages(points, steps, repeat) {
    var cur = points.map(function (p) { return [p[0], p[1]]; }), out = [cur], r, i;
    for (r = 0; r < (repeat || 1); r++) {
      for (i = 0; i < steps.length; i++) { cur = mapPoints(steps[i], cur); out.push(cur); }
    }
    return out;
  }

  function applySteps(points, steps, repeat) { var s = stages(points, steps, repeat); return s[s.length - 1]; }

  /* is (x, y) inside the polygon - ray casting */
  function insidePolygon(pts, x, y) {
    var inside = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  /* a unit vector from vertex k out of the polygon (0.18.2): along the bisector of its two edges, flipped when that
     points inside (an inner corner, as in a U); a straight vertex takes the edge's normal */
  function outward(pts, k) {
    var n = pts.length, p = pts[k], a = pts[(k + n - 1) % n], b = pts[(k + 1) % n];
    function unit(x, y) { var l = Math.sqrt(x * x + y * y) || 1; return [x / l, y / l]; }
    var e1 = unit(a[0] - p[0], a[1] - p[1]), e2 = unit(b[0] - p[0], b[1] - p[1]);
    var d = unit(e1[0] + e2[0], e1[1] + e2[1]);
    if (Math.abs(e1[0] + e2[0]) < 1e-9 && Math.abs(e1[1] + e2[1]) < 1e-9) d = [-e2[1], e2[0]];
    if (insidePolygon(pts, p[0] + d[0] * 0.05, p[1] + d[1] * 0.05)) d = [-d[0], -d[1]];
    return d;
  }

  /* vertex by vertex: the shape has no symmetry, so the same place means the same named vertices */
  function sameShape(p, q) {
    if (p.length !== q.length) return false;
    for (var i = 0; i < p.length; i++) {
      if (Math.abs(p[i][0] - q[i][0]) > 1e-9 || Math.abs(p[i][1] - q[i][1]) > 1e-9) return false;
    }
    return true;
  }

  function commute(points, s1, s2) { return sameShape(applySteps(points, [s1, s2]), applySteps(points, [s2, s1])); }

  /* how many times the list must be done to bring the shape back; 0 = not within max */
  function returnsAfter(points, steps, max) {
    var cur = points, n;
    for (n = 1; n <= (max || 8); n++) {
      cur = applySteps(cur, steps);
      if (sameShape(cur, points)) return n;
    }
    return 0;
  }

  /* does a rotation or reflection about the shape's own centre map its vertex set onto itself? */
  function isSymmetric(points) {
    var cx = 0, cy = 0, ops, key, set = {};
    points.forEach(function (p) { cx += p[0]; cy += p[1]; });
    cx /= points.length; cy /= points.length;
    function k(x, y) { return Math.round(x * 1000) + "," + Math.round(y * 1000); }
    points.forEach(function (p) { set[k(p[0] - cx, p[1] - cy)] = true; });
    ops = [function (x, y) { return [-y, x]; }, function (x, y) { return [-x, -y]; }, function (x, y) { return [y, -x]; },
      function (x, y) { return [x, -y]; }, function (x, y) { return [-x, y]; }, function (x, y) { return [y, x]; },
      function (x, y) { return [-y, -x]; }];
    return ops.some(function (op) {
      return points.every(function (p) { var q = op(p[0] - cx, p[1] - cy); key = k(q[0], q[1]); return set[key]; });
    });
  }

  /* the flags a question checks: the list `steps` done `repeat` times on `points`, and an optional reference
     sequence (done once). The shape has no symmetry, so the same vertices mean the same transformation. */
  function flags(points, steps, repeat, reference, target) {
    var res = applySteps(points, steps, repeat);
    return {
      backToStart: steps.length > 0 && sameShape(res, points),
      reverseSame: steps.length > 1 ? sameShape(res, applySteps(points, steps.slice().reverse(), repeat)) : null,
      length: steps.length,
      matchesReference: reference ? sameShape(res, applySteps(points, reference)) : null,
      matchesTarget: target ? sameShape(res, target) : null
    };
  }

  var core = { TYPES: TYPES, normalizeStep: normalizeStep, applyStep: applyStep, partialStep: partialStep,
    stages: stages, applySteps: applySteps, sameShape: sameShape, commute: commute, returnsAfter: returnsAfter,
    isSymmetric: isSymmetric, flags: flags, encodeSteps: encodeSteps, decodeSteps: decodeSteps,
    insidePolygon: insidePolygon, outward: outward };

  /* ---------------------------------------------------------------- texts */

  var TEXT = {
    en: {
      T: "Translation", R90: "Rotation 90° ↺", R180: "Rotation 180° ↺", R180C: "Rotation 180° ↻", R270: "Rotation 90° ↻",
      Mx: "Reflection in the X-axis", My: "Reflection in the Y-axis",
      tipT: "Moves the shape: x by a, y by b",
      tipR90: "Counterclockwise, about the origin (0, 0)", tipR270: "Clockwise, about the origin (0, 0)",
      tipR180: "Counterclockwise, about the origin (0, 0)", tipR180C: "Clockwise, about the origin (0, 0)",
      tipMx: "(x, y) → (x, −y)", tipMy: "(x, y) → (−x, y)",
      S2: "Scale ⁦×2⁩", S05: "Scale ⁦×0.5⁩",
      tipS2: "(x, y) → (2x, 2y), away from the origin", tipS05: "(x, y) → (0.5x, 0.5y), towards the origin",
      add: "Add a transformation:", order: "Done in this order, from top to bottom:",
      empty: "No transformations yet - add one with the buttons above.", emptyGiven: "No transformations were given",
      up: "Move up (earlier)", down: "Move down (later)", remove: "Remove",
      play: "▶ Play", next: "Next step", clear: "Clear the list",
      reset: "Reset all", tipReset: "Empty the list, do it once, and turn the options off",
      repeat1: "Do the whole list", repeat2: "times",
      showSteps: "Show every step", compare: "Compare with the reverse order",
      back: "The shape is back in its original place!",
      same: "The reverse order gives the same result.", different: "The reverse order gives a different result.",
      stepOf: "Step {k} of {n}", max: "Up to {n} transformations.",
      lOriginal: "Original place", lImage: "After the transformations", lSteps: "Each step", lReversed: "Reverse order",
      lTarget: "Target", hit: "The shape is on the target!",
      backPoint: "The point is back in its original place!", hitPoint: "The point is on the target!",
      originNote: "* Every rotation is about the origin",
      orderLocked: "Change the order with ▲ ▼ (top step first):", tipResetLocked: "Back to the order you started with", tipResetHide: "Hide the result and start again"
    },
    he: {
      T: "הזזה", R90: "סיבוב 90° ↺", R180: "סיבוב 180° ↺", R180C: "סיבוב 180° ↻", R270: "סיבוב 90° ↻",
      Mx: "שיקוף ביחס לציר X", My: "שיקוף ביחס לציר Y",
      tipT: "מזיזה את הצורה: x ב-a, ו-y ב-b",
      tipR90: "נגד כיוון השעון, סביב ראשית הצירים (0, 0)", tipR270: "עם כיוון השעון, סביב ראשית הצירים (0, 0)",
      tipR180: "נגד כיוון השעון, סביב ראשית הצירים (0, 0)", tipR180C: "עם כיוון השעון, סביב ראשית הצירים (0, 0)",
      tipMx: "(x, y) → (x, −y)", tipMy: "(x, y) → (−x, y)",
      S2: "הגדלה ⁦×2⁩", S05: "הקטנה ⁦×0.5⁩",
      tipS2: "(x, y) → (2x, 2y), מראשית הצירים והלאה", tipS05: "(x, y) → (0.5x, 0.5y), לכיוון ראשית הצירים",
      add: "הוספת טרנספורמציה:", order: "סדר הביצוע, מלמעלה למטה:",
      empty: "עוד אין טרנספורמציות - הוסיפו בעזרת הכפתורים למעלה.", emptyGiven: "לא הוגדרו טרנספורמציות",
      up: "להעלות (לבצע קודם)", down: "להוריד (לבצע אחר כך)", remove: "מחיקה",
      play: "▶ הפעלה", next: "הצעד הבא", clear: "ניקוי הרשימה",
      reset: "איפוס הכול", tipReset: "מחיקת הרשימה, ביצוע פעם אחת, וכיבוי האפשרויות",
      repeat1: "ביצוע כל הרשימה", repeat2: "פעמים",
      showSteps: "הצגת כל הצעדים", compare: "השוואה לסדר ההפוך",
      back: "הצורה חזרה למקומה המקורי!",
      same: "הסדר ההפוך נותן אותה תוצאה.", different: "הסדר ההפוך נותן תוצאה אחרת.",
      stepOf: "צעד {k} מתוך {n}", max: "אפשר עד {n} טרנספורמציות.",
      lOriginal: "המקום המקורי", lImage: "אחרי הטרנספורמציות", lSteps: "כל צעד", lReversed: "בסדר ההפוך",
      lTarget: "היעד", hit: "הצורה הגיעה ליעד!",
      backPoint: "הנקודה חזרה למקומה המקורי!", hitPoint: "הנקודה הגיעה ליעד!",
      originNote: "* פעולת הסיבוב מתבצעת סביב ראשית הצירים",
      orderLocked: "שנו את סדר הביצוע בעזרת ▲ ▼ (מלמעלה למטה):", tipResetLocked: "חזרה לסדר שבו התחלתם", tipResetHide: "הסתרת התוצאה והתחלה מחדש"
    },
    ar: {
      T: "إزاحة", R90: "دوران 90° ↺", R180: "دوران 180° ↺", R180C: "دوران 180° ↻", R270: "دوران 90° ↻",
      Mx: "انعكاس بالنسبة لمحور X", My: "انعكاس بالنسبة لمحور Y",
      tipT: "تُزيح الشكل: x بمقدار a، وy بمقدار b",
      tipR90: "عكس اتجاه عقارب الساعة، حول نقطة الأصل (0, 0)", tipR270: "مع اتجاه عقارب الساعة، حول نقطة الأصل (0, 0)",
      tipR180: "عكس اتجاه عقارب الساعة، حول نقطة الأصل (0, 0)", tipR180C: "مع اتجاه عقارب الساعة، حول نقطة الأصل (0, 0)",
      tipMx: "(x, y) → (x, −y)", tipMy: "(x, y) → (−x, y)",
      S2: "تكبير ⁦×2⁩", S05: "تصغير ⁦×0.5⁩",
      tipS2: "(x, y) → (2x, 2y)، بعيدًا عن نقطة الأصل", tipS05: "(x, y) → (0.5x, 0.5y)، نحو نقطة الأصل",
      add: "إضافة تحويل:", order: "ترتيب التنفيذ، من الأعلى إلى الأسفل:",
      empty: "لا توجد تحويلات بعد - أضيفوا تحويلًا بواسطة الأزرار في الأعلى.", emptyGiven: "لم تُحدَّد تحويلات",
      up: "نقل إلى الأعلى (يُنفَّذ قبل)", down: "نقل إلى الأسفل (يُنفَّذ بعد)", remove: "حذف",
      play: "▶ تشغيل", next: "الخطوة التالية", clear: "مسح القائمة",
      reset: "إعادة ضبط الكل", tipReset: "حذف القائمة، التنفيذ مرة واحدة، وإلغاء الخيارات",
      repeat1: "تنفيذ القائمة كلها", repeat2: "مرات",
      showSteps: "عرض كل الخطوات", compare: "مقارنة بالترتيب المعكوس",
      back: "عاد الشكل إلى مكانه الأصلي!",
      same: "الترتيب المعكوس يعطي النتيجة نفسها.", different: "الترتيب المعكوس يعطي نتيجة مختلفة.",
      stepOf: "الخطوة {k} من {n}", max: "يمكن إضافة حتى {n} تحويلات.",
      lOriginal: "المكان الأصلي", lImage: "بعد التحويلات", lSteps: "كل خطوة", lReversed: "بالترتيب المعكوس",
      lTarget: "الهدف", hit: "وصل الشكل إلى الهدف!",
      backPoint: "عادت النقطة إلى مكانها الأصلي!", hitPoint: "وصلت النقطة إلى الهدف!",
      originNote: "* يتمّ الدوران حول نقطة أصل المحاور",
      orderLocked: "غيّروا ترتيب التنفيذ بواسطة ▲ ▼ (من الأعلى إلى الأسفل):", tipResetLocked: "العودة إلى الترتيب الذي بدأتم به", tipResetHide: "إخفاء النتيجة والبدء من جديد"
    }
  };

  /* the help window (0.19.0, the user's Hebrew text): HTML of the library's own, chosen by what the question shows -
     <b> bold, <em> the red words. {kinds} = the shown kinds of transformations */
  var HELP = {
    he: {
      title: "עזרה", close: "סגירה", tip: "עזרה - איך משתמשים ביישומון",
      intro: "ביישומון הזה בודקים איך צורה במערכת צירים משתנה כאשר מפעילים עליה טרנספורמציה אחת או רצף של טרנספורמציות.",
      add: "<b>מוסיפים פעולות:</b> לוחצים על כפתורי ההוספה — {kinds}.",
      move: "הזזה", turn: "סיבוב סביב ראשית הצירים (90 או 180 מעלות, עם כיוון השעון או נגד כיוון השעון)",
      flip: "שיקוף ביחס לציר ה-x או לציר ה-y", scale: "הגדלה פי 2 או הקטנה פי 2 ביחס לראשית הצירים", and: "ו",
      pan: "<b>מגדירים הזזה:</b> כשמוסיפים <b>הזזה</b>, נפתחים שדות ל-x ול-y — רושמים בהם <b>בכמה יחידות להזיז</b> " +
        "(<b>חיובי:</b> <em>ימינה או למעלה</em>; <b>שלילי:</b> <em>שמאלה או למטה</em>).",
      order: "<b>משנים סדר או מוחקים:</b> הפעולות מתבצעות מלמעלה למטה; בכרטיס של כל פעולה משתמשים בחצים ▲ / ▼ " +
        "כדי לשנות את המיקום שלה ברשימה, וב-✕ כדי למחוק אותה.",
      orderLocked: "<b>משנים סדר:</b> הפעולות מתבצעות מלמעלה למטה; בכרטיס של כל פעולה משתמשים בחצים ▲ / ▼ " +
        "כדי לשנות את המיקום שלה ברשימה.",
      orderFixed: "<b>הפעולות</b> מתבצעות לפי הסדר, מלמעלה למטה.",
      repeat: "<b>חוזרים על הרשימה:</b> בשדה <b>ביצוע כל הרשימה … פעמים</b> קובעים כמה פעמים לבצע את כל הרשימה ברצף.",
      play: "<b>מריצים ובודקים:</b> לוחצים על <b>הפעלה</b> כדי לראות את התוצאה, או על <b>הצעד הבא</b> כדי להתקדם שלב־שלב.",
      steps: "סימון <b>הצגת כל הצעדים</b> מראה גם את מצבי הביניים.",
      compare: "סימון <b>השוואה לסדר ההפוך</b> מראה גם את התוצאה של אותן פעולות בסדר ההפוך (מלמטה למעלה).",
      target: "<b>היעד:</b> המקום המסומן בירוק מקווקו הוא היעד.",
      reset: "<b>מתחילים מחדש:</b> <b>איפוס הכול</b> מנקה את הרשימה כדי לבדוק רצף חדש או סדר אחר.",
      resetLocked: "<b>מתחילים מחדש:</b> <b>איפוס הכול</b> מחזיר את הפעולות לסדר שבו התחלתם."
    },
    ar: {
      title: "مساعدة", close: "إغلاق", tip: "مساعدة - كيف نستعمل التطبيق",
      intro: "في هذا التطبيق نفحص كيف يتغيّر شكل في هيئة المحاور عندما نُطبِّق عليه تحويلًا واحدًا أو سلسلة من التحويلات.",
      add: "<b>نُضيف عمليات:</b> نضغط على أزرار الإضافة — {kinds}.",
      move: "الإزاحة", turn: "الدوران حول نقطة أصل المحاور (90 أو 180 درجة، مع اتجاه عقارب الساعة أو عكس اتجاه عقارب الساعة)",
      flip: "الانعكاس بالنسبة لمحور x أو لمحور y", scale: "التكبير ×2 أو التصغير ×0.5 بالنسبة لنقطة الأصل", and: "و",
      pan: "<b>نُحدِّد الإزاحة:</b> عندما نُضيف <b>إزاحة</b> تظهر خانتان لـ x ولـ y — نكتب فيهما <b>بكم وحدة نُزيح</b> " +
        "(<b>موجب:</b> <em>إلى اليمين أو إلى الأعلى</em>؛ <b>سالب:</b> <em>إلى اليسار أو إلى الأسفل</em>).",
      order: "<b>نُغيِّر الترتيب أو نحذف:</b> تُنفَّذ العمليات من الأعلى إلى الأسفل؛ في بطاقة كل عملية نستعمل السهمين ▲ / ▼ " +
        "لتغيير موقعها في القائمة، و✕ لحذفها.",
      orderLocked: "<b>نُغيِّر الترتيب:</b> تُنفَّذ العمليات من الأعلى إلى الأسفل؛ في بطاقة كل عملية نستعمل السهمين ▲ / ▼ " +
        "لتغيير موقعها في القائمة.",
      orderFixed: "<b>العمليات</b> تُنفَّذ بالترتيب، من الأعلى إلى الأسفل.",
      repeat: "<b>نُكرِّر القائمة:</b> في خانة <b>تنفيذ القائمة كلها … مرات</b> نُحدِّد كم مرة تُنفَّذ القائمة كلها على التوالي.",
      play: "<b>نُشغِّل ونفحص:</b> نضغط على <b>تشغيل</b> لرؤية النتيجة، أو على <b>الخطوة التالية</b> للتقدّم خطوة بعد خطوة.",
      steps: "اختيار <b>عرض كل الخطوات</b> يُظهر أيضًا المراحل الوسطية.",
      compare: "اختيار <b>مقارنة بالترتيب المعكوس</b> يُظهر أيضًا نتيجة العمليات نفسها بالترتيب المعكوس (من الأسفل إلى الأعلى).",
      target: "<b>الهدف:</b> المكان المُحدَّد بالأخضر المُتقطِّع هو الهدف.",
      reset: "<b>نبدأ من جديد:</b> <b>إعادة ضبط الكل</b> تمسح القائمة لفحص سلسلة جديدة أو ترتيب آخر.",
      resetLocked: "<b>نبدأ من جديد:</b> <b>إعادة ضبط الكل</b> تُعيد العمليات إلى الترتيب الذي بدأتم به."
    },
    en: {
      title: "Help", close: "Close", tip: "Help - how to use the lab",
      intro: "In this lab you check how a shape on the coordinate plane changes when one transformation, or a sequence of transformations, is applied to it.",
      add: "<b>Add transformations:</b> press the add buttons — {kinds}.",
      move: "translation", turn: "rotation about the origin (90 or 180 degrees, clockwise or counterclockwise)",
      flip: "reflection in the x-axis or the y-axis", scale: "scaling ×2 or ×0.5 about the origin", and: "and ",
      pan: "<b>Set a translation:</b> when you add a <b>translation</b>, boxes for x and y open — write <b>how many units to move</b> " +
        "(<b>positive:</b> <em>right or up</em>; <b>negative:</b> <em>left or down</em>).",
      order: "<b>Reorder or remove:</b> the transformations are done from top to bottom; on each card use the arrows ▲ / ▼ " +
        "to change its place in the list, and ✕ to remove it.",
      orderLocked: "<b>Reorder:</b> the transformations are done from top to bottom; on each card use the arrows ▲ / ▼ " +
        "to change its place in the list.",
      orderFixed: "<b>The transformations</b> are done in order, from top to bottom.",
      repeat: "<b>Repeat the list:</b> in <b>Do the whole list … times</b>, set how many times the whole list is done in a row.",
      play: "<b>Run and check:</b> press <b>Play</b> to see the result, or <b>Next step</b> to go one step at a time.",
      steps: "Ticking <b>Show every step</b> also shows the shapes in between.",
      compare: "Ticking <b>Compare with the reverse order</b> also shows the result of the same transformations in the reverse order (bottom to top).",
      target: "<b>The target:</b> the place marked in dashed green is the target.",
      reset: "<b>Start again:</b> <b>Reset all</b> empties the list, to try a new sequence or another order.",
      resetLocked: "<b>Start again:</b> <b>Reset all</b> puts the transformations back in the order you started with."
    }
  };

  function fmt(n) {
    n = Math.round(n * 1000) / 1000;
    if (n === 0) return "0";
    return n < 0 ? MINUS + (-n) : String(n);
  }
  function pointText(p) { return "(" + fmt(p[0]) + ", " + fmt(p[1]) + ")"; }

  /* ---------------------------------------------------------------- styles (once per page) */

  var CSS = [
    /* the panel stays beside the board (on its left in he / ar) and the board shrinks; below only when very narrow (0.16.0) */
    ".tlab{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start;font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#1d2b36;line-height:1.4;margin:8px 0}",
    ".tlab *{box-sizing:border-box}",
    /* help (0.19.0): a ? in the panel's top corner, and a window over the lab */
    ".tlab{position:relative}",
    ".tlab-panel{position:relative}",
    ".tlab .tlab-help-btn{position:absolute;top:0;inset-inline-end:0;width:26px;height:26px;padding:0;border-radius:50%;font-weight:bold;font-size:15px;line-height:1;color:#1565c0;border-color:#1565c0}",
    ".tlab-panel>.tlab-label:first-of-type{padding-inline-end:32px}",
    ".tlab-help{position:absolute;inset:0;z-index:5;background:rgba(29,43,54,.25);display:flex;align-items:flex-start;justify-content:center;padding:10px}",
    ".tlab-help-box{background:#fff;border:1px solid #8aa0b4;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,.2);max-width:560px;width:100%;max-height:100%;overflow:auto;padding:12px 16px}",
    ".tlab-help-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}",
    ".tlab-help-head h3{margin:0;font-size:17px}",
    ".tlab-help p{margin:0 0 8px}",
    ".tlab-help ul{margin:0 0 10px;padding-inline-start:20px}",
    ".tlab-help li{margin:0 0 6px}",
    ".tlab-help em{font-style:normal;font-weight:bold;color:#c62828}",
    ".tlab-board{direction:ltr;flex:1 1 280px;min-width:260px;max-width:100%}",
    ".tlab-board svg{display:block;width:100%;height:auto;border:1px solid #c9d3dd;border-radius:6px;background:#fff}",
    ".tlab-legend{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;margin-top:6px;color:#3d4b57}",
    ".tlab-legend span{display:inline-flex;align-items:center;gap:5px}",
    ".tlab-legend i{display:inline-block;width:26px;height:0;border-top-width:3px}",
    ".tlab-panel{flex:0 1 250px;min-width:220px;max-width:320px}",
    ".tlab-label{font-weight:bold;margin:2px 0 6px}",
    ".tlab-cards{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px}",
    /* compact cards, also when a theme makes buttons wide (0.15.0) */
    ".tlab .tlab-cards button{flex:0 0 auto;width:auto;min-width:0;max-width:100%;font-size:13px;padding:3px 7px;white-space:nowrap}",
    ".tlab button{font:inherit;font-size:14px;border:1px solid #8aa0b4;background:#fff;border-radius:6px;padding:4px 10px;cursor:pointer;color:#1d2b36;line-height:1.3;margin:0}",
    ".tlab button:hover:not(:disabled){background:#eaf2fb}",
    ".tlab button:disabled{opacity:.4;cursor:default}",
    ".tlab button.tlab-move{border-inline-start:5px solid #2e7d32}",
    ".tlab button.tlab-turn{border-inline-start:5px solid #7b1fa2}",
    ".tlab button.tlab-flip{border-inline-start:5px solid #e65100}",
    ".tlab button.tlab-scale{border-inline-start:5px solid #00838f}",
    ".tlab button.tlab-reset{border-color:#b3261e;color:#b3261e}",
    ".tlab-item.tlab-scale{border-inline-start:5px solid #00838f}",
    ".tlab-x{direction:ltr;unicode-bidi:isolate}",
    ".tlab-list{margin:0 0 10px;padding:0}",
    ".tlab-item{display:flex;align-items:center;gap:6px;flex-wrap:wrap;border:1px solid #c3ced8;border-radius:8px;padding:5px 8px;background:#f8fbfd}",
    ".tlab-item.tlab-move{border-inline-start:5px solid #2e7d32}",
    ".tlab-item.tlab-turn{border-inline-start:5px solid #7b1fa2}",
    ".tlab-item.tlab-flip{border-inline-start:5px solid #e65100}",
    ".tlab-item.tlab-active{background:#e3eefb;box-shadow:0 0 0 2px #1565c0}",
    ".tlab-arrow{text-align:center;color:#7a8a99;font-size:15px;line-height:1.2}",
    ".tlab-num{flex:none;width:22px;height:22px;border-radius:50%;background:#1565c0;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:13px;font-weight:bold}",
    ".tlab-name{flex:1 1 auto}",
    ".tlab-ab{display:inline-flex;align-items:center;gap:3px;direction:ltr}",
    ".tlab input[type=number]{width:3.4em;font:inherit;font-size:14px;padding:1px 2px;border:1px solid #8aa0b4;border-radius:4px;text-align:center;background:#fff;color:#1d2b36;margin:0;height:auto}",
    ".tlab-tools{display:inline-flex;gap:3px}",
    ".tlab .tlab-tools button{padding:1px 7px;font-size:13px}",
    ".tlab-note{font-size:13px;color:#4a5a68;margin:-4px 0 10px}",
    ".tlab-empty{color:#5d6b77;font-style:italic;padding:6px 0}",
    ".tlab-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0}",
    ".tlab-opts label{display:flex;align-items:center;gap:6px;margin:3px 0;cursor:pointer;font-weight:normal}",
    ".tlab-opts input{margin:0}",
    ".tlab-msg{min-height:1.5em;margin:8px 0;font-weight:bold}",
    ".tlab-good{color:#1b7f3b}.tlab-bad{color:#b3261e}.tlab-info{color:#3d4b57;font-weight:normal}"
  ].join("\n");

  function addStyle() {
    if (document.getElementById("tlab-style")) return;
    var s = document.createElement("style");
    s.id = "tlab-style";
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  /* ---------------------------------------------------------------- DOM helpers */

  function el(tag, cls, text, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function button(text, title, parent, fn, cls) {
    var b = el("button", cls || "", text, parent);
    b.type = "button";                       // inside Moodle's quiz form: never a submit button
    if (title) { b.title = title; b.setAttribute("aria-label", title); }
    b.addEventListener("click", fn);
    return b;
  }
  function svgEl(name, attrs, parent) {
    var e = document.createElementNS(SVGNS, name), k;
    for (k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function pageLanguage(host) {
    var n = host, l;
    while (n && n.getAttribute) {
      l = n.getAttribute("lang");
      if (l) return l.slice(0, 2).toLowerCase();
      n = n.parentNode;
    }
    return "en";
  }

  /* ---------------------------------------------------------------- the lab */

  function mount(target, config) {
    var host = typeof target === "string" ? document.getElementById(target) : target;
    if (!host) { console.error("TransformLab: no element with id \"" + target + "\""); return null; }
    try {
      return createLab(host, config || {});
    } catch (e) {
      console.error(e);
      host.textContent = String(e.message || e);
      host.style.color = "#b3261e";
      return null;
    }
  }

  function createLab(host, cfg) {
    var lang = cfg.language || pageLanguage(host);
    if (!TEXT[lang]) lang = "en";
    var t = TEXT[lang];
    var rtl = lang === "he" || lang === "ar";

    /* dpoints (0.14.0): the first pair is the start vertex, the others are offsets from it -
       dpoints:[[3,5],[1,0],[1,1],[0,1]] = points:[[3,5],[4,5],[4,6],[3,6]] */
    /* dtarget (0.22.0): the same for the target */
    function fromDeltas(dkey, key) {
      if (cfg[dkey] === undefined) return;
      if (cfg[key] !== undefined) throw new Error("TransformLab: give " + key + " or " + dkey + ", not both");
      var d = cfg[dkey];
      if (!Array.isArray(d) || !Array.isArray(d[0])) throw new Error("TransformLab: " + dkey + " is [[x,y],[dx,dy],...]");
      var d0 = d[0], o = {};
      o[key] = d.map(function (p, i) {
        return i === 0 ? p : [Number(d0[0]) + Number(p && p[0]), Number(d0[1]) + Number(p && p[1])];
      });
      cfg = Object.assign({}, cfg, o);
    }
    fromDeltas("dpoints", "points");
    fromDeltas("dtarget", "target");
    if (!Array.isArray(cfg.points)) throw new Error("TransformLab: points is required, e.g. points:[[1,1],[5,1],[5,4],[1,3]]");
    /* one point (0.12.0): points:[[3,2]] or points:[3,2] */
    var rawPoints = typeof cfg.points[0] === "number" ? [cfg.points] : cfg.points;
    var points = rawPoints.map(function (p, i) {
      var x = Number(p && p[0]), y = Number(p && p[1]);
      if (!isFinite(x) || !isFinite(y)) throw new Error("TransformLab: vertex " + (i + 1) + " is not a point");
      return [x, y];
    });
    if (points.length === 2 || !points.length) throw new Error("TransformLab: points is one point, or a polygon of at least 3 vertices");
    var single = points.length === 1;
    /* showCoord (0.18.0): the "(x, y)" labels - default on for one point, off for a polygon */
    var showCoord = typeof cfg.showCoord === "boolean" ? cfg.showCoord : single;
    if (cfg.offset) points = points.map(function (p) { return [p[0] + Number(cfg.offset[0] || 0), p[1] + Number(cfg.offset[1] || 0)]; });
    /* the target: absolute coordinates, one per vertex of points (0.6.0) */
    var target = null;
    if (cfg.target) {
      if (single && typeof cfg.target[0] === "number") cfg.target = [cfg.target];   /* target:[x,y] for one point */
      if (!Array.isArray(cfg.target) || cfg.target.length !== points.length) {
        throw new Error("TransformLab: target needs " + points.length + " vertices, like points");
      }
      target = cfg.target.map(function (p, i) {
        var x = Number(p && p[0]), y = Number(p && p[1]);
        if (!isFinite(x) || !isFinite(y)) throw new Error("TransformLab: target vertex " + (i + 1) + " is not a point");
        return [x, y];
      });
    }
    if (!single && isSymmetric(points)) console.warn("TransformLab: the shape has a symmetry - some transformations will look the same.");

    /* kinds: which groups of cards are shown - "pan", "zoom", "rotate", "reflect" (0.5.0); cards: single cards */
    var kinds = cfg.kinds ? cfg.kinds.map(function (k) {
      if (!KIND_NAME[k]) throw new Error("TransformLab: unknown kind " + JSON.stringify(k) + " - use pan, zoom, rotate, reflect");
      return KIND_NAME[k];
    }) : null;
    var cards = (cfg.cards || TYPES).filter(function (c) { return TYPES.indexOf(c) >= 0 && (!kinds || kinds.indexOf(KIND[c]) >= 0); });
    var maxSteps = clampInt(cfg.maxSteps, 1, 12, 8);
    /* steps: a list, or a code such as "2+0+4+2" or "(1+5)*2" (0.9.0); the code's repeat unless repeat is given */
    var coded = typeof cfg.steps === "string" ? decodeSteps(cfg.steps) : null;
    var steps = (coded ? coded.steps : cfg.steps || []).map(normalizeStep).slice(0, maxSteps);
    var repeat = clampInt(cfg.repeat, 1, 8, coded ? coded.repeat : 1);
    var size = clampInt(cfg.size, 200, 900, 440);           /* the largest width; it shrinks to fit beside the panel (0.16.0) */
    var minRange = clampInt(cfg.minRange, 3, 20, 8);        /* 0.16.0: -8..8, drawn to 8.5 */
    var reduced = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var duration = reduced ? 0 : (cfg.duration === undefined ? 700 : Math.max(0, Number(cfg.duration) || 0));
    var reference = typeof cfg.reference === "string" ? decodeSteps(cfg.reference).steps
      : cfg.reference ? cfg.reference.map(normalizeStep) : null;
    /* showSteps / compare (0.7.0): false / true = a checkbox, off / on at the start;
       "always" / "never" = fixed by the question, no checkbox */
    function optionMode(name, v) {
      if (v === "always" || v === "never") return v;
      if (v === undefined || v === null || typeof v === "boolean") return v ? "on" : "off";
      throw new Error("TransformLab: " + name + " is true, false, \"always\" or \"never\", not " + JSON.stringify(v));
    }
    var mode = { steps: optionMode("showSteps", cfg.showSteps), compare: optionMode("compare", cfg.compare) };
    var opt = { steps: mode.steps === "on" || mode.steps === "always", compare: mode.compare === "on" || mode.compare === "always" };
    function fixedOption(k) { return mode[k] === "always" || mode[k] === "never"; }
    /* readOnly (0.8.0): only the board - the given steps are shown, no controls; feedback: false hides the messages */
    var readOnly = cfg.readOnly === true;
    /* lockSteps (0.10.0): the given steps can only be reordered (▲ ▼) - no adding, removing or changing values */
    var locked = !readOnly && cfg.lockSteps === true;
    var fixedValues = readOnly || locked;
    var feedback = cfg.feedback !== false;
    /* noRepeat (0.13.0): no repeat field, the repeat is 1 */
    var noRepeat = cfg.noRepeat === true;
    if (noRepeat) repeat = 1;
    /* hideResult (0.11.0): the image waits for ▶ Play / Next step */
    /* 0.20.0 (the user): ▶ Play / Next step stay, they show the process and the end; Reset all, or any change to
       the list, hides the image again */
    var hideMode = cfg.hideResult === true, hidden = hideMode;
    /* noPlay (0.21.0): no ▶ Play / Next step - with hideResult the student works out the result with no help */
    var noPlay = cfg.noPlay === true;
    /* showTarget (0.24.0): false = the target is not drawn and no "reached the target" message - it is only for
       checking (matchesTarget); the feedback page passes true to show it */
    var showTarget = cfg.showTarget !== false;

    var S = [], N = 0, reversed = null, shown = 0, raf = null, active = -1;

    addStyle();
    host.innerHTML = "";
    var root = el("div", "tlab", null, host);
    root.setAttribute("dir", rtl ? "rtl" : "ltr");
    root.setAttribute("lang", lang);
    /* Enter in a number box would submit Moodle's quiz form */
    root.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target && e.target.tagName === "INPUT") { e.preventDefault(); e.target.blur(); }
    });

    /* the board */
    var board = el("div", "tlab-board", null, root);
    board.style.maxWidth = size + "px";             /* shrinks to fit beside the panel (0.16.0) */
    var svg = svgEl("svg", { viewBox: "0 0 " + size + " " + size, width: size, height: size, role: "img" }, board);
    var legend = el("div", "tlab-legend", null, board);
    legend.setAttribute("dir", rtl ? "rtl" : "ltr");

    /* the panel */
    var panel = el("div", "tlab-panel", null, root);
    el("div", "tlab-label", t.add, panel);
    var cardsBox = el("div", "tlab-cards", null, panel);
    var addButtons = cards.map(function (type) {
      return button("+ " + t[type], tipOf(type), cardsBox, function () { addStep(type); }, "tlab-" + KIND[type]);
    });
    /* a note under the cards when a rotation card is shown (0.9.2, the user) */
    var originNote = cards.some(function (c) { return KIND[c] === "turn"; }) ? el("div", "tlab-note", t.originNote, panel) : null;
    var orderLabel = el("div", "tlab-label", t.order, panel);
    var list = el("div", "tlab-list", null, panel);

    var repeatRow = el("div", "tlab-row", null, panel);
    el("span", null, t.repeat1, repeatRow);
    var repeatInput = el("input", null, null, repeatRow);
    repeatInput.type = "number"; repeatInput.min = "1"; repeatInput.max = "8"; repeatInput.step = "1";
    repeatInput.value = String(repeat);
    repeatInput.setAttribute("aria-label", t.repeat1 + " … " + t.repeat2);
    el("span", null, t.repeat2, repeatRow);
    repeatInput.addEventListener("input", function () {
      var v = clampInt(repeatInput.value, 1, 8, null);
      if (v !== null && v !== repeat) { repeat = v; changed(); }
    });
    repeatInput.addEventListener("change", function () { repeatInput.value = String(repeat); });
    if (noRepeat) { repeatRow.style.display = "none"; repeatInput.disabled = true; }

    var controls = el("div", "tlab-row", null, panel);
    var playBtn = button(t.play, null, controls, play);
    var nextBtn = button(t.next, null, controls, nextStep);
    if (noPlay) playBtn.style.display = nextBtn.style.display = "none";
    /* 0.17.0: no "clear the list" button - Reset all empties the list too, and the repeat (the user) */
    /* everything back to the start: the list, the repeat and the options */
    var startSteps = steps.map(function (s) { return normalizeStep(s); }), startRepeat = repeat;
    var resetBtn = button(t.reset, readOnly ? t.tipResetHide : locked ? t.tipResetLocked : t.tipReset, controls, function () {
      /* locked / readOnly: back to the given order and repeat; otherwise an empty list */
      steps = fixedValues ? startSteps.map(function (s) { return normalizeStep(s); }) : [];
      repeat = fixedValues ? startRepeat : 1; repeatInput.value = String(repeat);
      Object.keys(opt).forEach(function (k) { if (!fixedOption(k)) { opt[k] = false; optionBoxes[k].checked = false; } });
      changed(true);
    }, "tlab-reset");

    var opts = el("div", "tlab-opts", null, panel), optionBoxes = {};
    function option(key, text) {
      if (fixedOption(key)) return;          /* set by the question: no checkbox */
      var l = el("label", null, null, opts), c = el("input", null, null, l);
      optionBoxes[key] = c;
      c.type = "checkbox"; c.checked = opt[key];
      el("span", null, text, l);
      c.addEventListener("change", function () { opt[key] = c.checked; stopAnimation(); compute(); render(); notify(); });
    }
    option("steps", t.showSteps);
    option("compare", t.compare);
    if (!opts.children.length) opts.style.display = "none";

    /* help (0.19.0): the ? button and its window; help: false = no button. Not in readOnly (no controls there),
       unless help: true */
    var helpBtn = null, helpWin = null;
    if (cfg.help === true || (cfg.help !== false && !readOnly)) {
      var h = HELP[lang] || HELP.en;
      helpBtn = button("?", h.tip, panel, openHelp, "tlab-help-btn");
      helpBtn.setAttribute("aria-haspopup", "dialog");
      panel.insertBefore(helpBtn, panel.firstChild);
    }
    function helpItems() {
      var h = HELP[lang] || HELP.en, items = [];
      if (!fixedValues) {
        var names = [], seen = {};
        cards.forEach(function (c) { var k = KIND[c]; if (!seen[k]) { seen[k] = true; names.push(h[k]); } });
        var list = names.length < 2 ? names.join("") :
          names.slice(0, -1).join(", ") + " " + h.and + names[names.length - 1];
        if (names.length) items.push(h.add.replace("{kinds}", list));
        if (cards.indexOf("T") >= 0) items.push(h.pan);
        items.push(h.order);
      } else if (steps.length > 1) items.push(locked ? h.orderLocked : h.orderFixed);   /* order means nothing for one step */
      if (!fixedValues && !noRepeat) items.push(h.repeat);
      if (!noPlay) items.push(h.play);
      if (!readOnly && !fixedOption("steps")) items.push(h.steps);
      if (!readOnly && !fixedOption("compare")) items.push(h.compare);
      if (target && showTarget && !hideMode) items.push(h.target);
      if (!readOnly) items.push(locked ? h.resetLocked : h.reset);
      return items;
    }
    function openHelp() {
      if (helpWin) return;
      var h = HELP[lang] || HELP.en;
      helpWin = el("div", "tlab-help", null, root);
      var box = el("div", "tlab-help-box", null, helpWin);
      box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", h.title);
      var head = el("div", "tlab-help-head", null, box);
      el("h3", null, h.title, head);
      var x = button("✕", h.close, head, closeHelp);
      el("p", null, h.intro, box);
      var ul = el("ul", null, null, box);
      /* the library's own texts, not the page's: safe as HTML */
      helpItems().forEach(function (s) { el("li", null, null, ul).innerHTML = s; });
      button(h.close, null, box, closeHelp);
      helpWin.addEventListener("click", function (e) { if (e.target === helpWin) closeHelp(); });
      helpWin.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); closeHelp(); } });
      x.focus();
    }
    function closeHelp() {
      if (!helpWin) return;
      helpWin.parentNode.removeChild(helpWin); helpWin = null;
      if (helpBtn) helpBtn.focus();
    }

    var msg = el("div", "tlab-msg", null, panel);
    msg.setAttribute("aria-live", "polite");
    if (!feedback) msg.style.display = "none";
    /* readOnly (0.9.0): the list is shown, with ▶ Play and Next step; nothing can be added, moved, removed or changed */
    if (readOnly) {
      root.classList.add("tlab-readonly");
      /* with hideResult, Reset all stays: it hides the result again (0.20.0) */
      [cardsBox, cardsBox.previousSibling, hideMode && !noPlay ? null : resetBtn, opts, originNote].forEach(function (x) { if (x) x.style.display = "none"; });
      repeatInput.disabled = true;
    }
    if (locked) {
      root.classList.add("tlab-locked");
      [cardsBox, cardsBox.previousSibling, originNote].forEach(function (x) { if (x) x.style.display = "none"; });
      repeatInput.disabled = true;
      orderLabel.textContent = t.orderLocked;
    }

    function tipOf(type) {
      return t[type] + " - " + t["tip" + type];
    }

    /* ---- the list of transformations, top = first */
    function renderList() {
      list.innerHTML = "";
      orderLabel.style.display = fixedValues && steps.length < 2 ? "none" : "";   /* no "order" for a single given step */
      /* no steps: "add with the cards", or with readOnly / lockSteps "no transformations were given" (0.25.0, the user) */
      if (!steps.length) el("div", "tlab-empty", fixedValues ? t.emptyGiven : t.empty, list);
      steps.forEach(function (s, i) {
        if (i > 0) el("div", "tlab-arrow", "↓", list).setAttribute("aria-hidden", "true");
        var item = el("div", "tlab-item tlab-" + KIND[s.type], null, list);
        item.setAttribute("data-step", String(i));
        el("span", "tlab-num", String(i + 1), item);
        var name = el("span", "tlab-name", t[s.type], item);
        name.title = tipOf(s.type);
        if (s.type === "T" && fixedValues) {
          el("span", "tlab-ab tlab-x", "x: " + String(s.a).replace("-", MINUS) + "  y: " + String(s.b).replace("-", MINUS), item);
        } else if (s.type === "T") {
          var ab = el("span", "tlab-ab", null, name.parentNode);
          ["a", "b"].forEach(function (k) {
            el("span", null, k === "a" ? "x:" : "y:", ab);
            var inp = el("input", null, null, ab);
            inp.type = "number"; inp.min = "-9"; inp.max = "9"; inp.step = "1"; inp.value = String(s[k]);
            inp.setAttribute("aria-label", t.T + " " + (k === "a" ? "x" : "y"));
            inp.addEventListener("input", function () {
              var v = clampInt(inp.value, -9, 9, null);
              if (v !== null && v !== s[k]) { s[k] = v; changed(false); }
            });
            inp.addEventListener("change", function () { inp.value = String(s[k]); });
          });
        }
        if (readOnly) return;
        var tools = el("span", "tlab-tools", null, item);
        button("▲", t.up, tools, function () { move(i, -1); }).disabled = i === 0;
        button("▼", t.down, tools, function () { move(i, 1); }).disabled = i === steps.length - 1;
        if (!locked) button("✕", t.remove, tools, function () { steps.splice(i, 1); changed(true); });
      });
      var full = steps.length >= maxSteps;
      addButtons.forEach(function (b) { b.disabled = full; b.title = full ? t.max.replace("{n}", maxSteps) : b.getAttribute("aria-label"); });
      playBtn.disabled = nextBtn.disabled = !steps.length;
    }

    function addStep(type) {
      if (steps.length >= maxSteps) return;
      steps.push(normalizeStep(type === "T" ? { type: "T", a: 0, b: 0 } : type));   /* a translation starts at (0,0) (0.9.0) */
      changed(true);
      /* show the new step moving */
      if (duration && steps.length && !hideMode && !noPlay) animate(N - 1, N);
    }
    function move(i, d) {
      var j = i + d, x = steps[i];
      if (j < 0 || j >= steps.length) return;
      steps[i] = steps[j]; steps[j] = x;
      changed(true);
    }

    function changed(structure) {
      stopAnimation();
      hidden = hideMode;                 /* hideResult: a new list is a new prediction - the image waits again */
      if (structure !== false) renderList();
      compute();
      shown = hidden ? 0 : N;
      render();
      notify();
    }
    function notify() {
      if (typeof cfg.onChange === "function") {
        try { cfg.onChange(api.getState()); } catch (e) { console.error(e); }
      }
    }

    /* ---- the stages and the grid's size */
    function compute() {
      S = stages(points, steps, repeat);
      N = S.length - 1;
      reversed = opt.compare && steps.length > 1 ? applySteps(points, steps.slice().reverse(), repeat) : null;
    }

    /* the grid's size fits what is on the board, so it shrinks again after a zoom out (0.4.1):
       the half-width of the view for a list of shapes, at least minRange, at most 40 */
    function fit(shapes) {
      var r = 0;
      shapes.forEach(function (pts) { pts.forEach(function (p) { r = Math.max(r, Math.abs(p[0]), Math.abs(p[1])); }); });
      return Math.min(40, Math.max(minRange + 0.5, r + 0.5));   /* +0.5: the last tick is inside the board (0.16.0) */
    }
    /* the view when stage k is shown at rest: the original, stage k, the steps before it, the reverse order */
    function restView(k) {
      var shapes = target && showTarget && !hidden ? [points, target] : [points], i;
      if (k > 0) shapes.push(S[k]);
      if (opt.steps) for (i = 1; i < k; i++) shapes.push(S[i]);
      if (reversed && k === N) shapes.push(reversed);
      return fit(shapes);
    }

    /* ---- drawing */
    function render(moving, view) {
      var R = view || restView(shown), pad = 0.9, c = size / (2 * R + 2 * pad), G = Math.floor(R + 1e-9);
      var fs = Math.max(9, Math.min(13, c * 0.5));
      function X(x) { return ((x + R + pad) * c).toFixed(2); }
      function Y(y) { return ((R + pad - y) * c).toFixed(2); }
      function poly(pts) { return pts.map(function (p) { return X(p[0]) + "," + Y(p[1]); }).join(" "); }
      function text(x, y, s, anchor, color, size2, weight) {
        var e = svgEl("text", { x: x, y: y, "text-anchor": anchor || "middle", fill: color || "#44515c",
          "font-size": size2 || fs, "font-family": "Arial, Helvetica, sans-serif", "dominant-baseline": "middle" }, svg);
        if (weight) e.setAttribute("font-weight", weight);
        e.textContent = s;
        return e;
      }
      /* the first vertex is marked with a dot, so turns and flips are seen (no letters, 0.4.0) */
      function mark(pts, color) {
        svgEl("circle", { cx: X(pts[0][0]), cy: Y(pts[0][1]), r: Math.max(3, c * 0.13), fill: color }, svg);
      }
      var i, tick = R <= 10 ? 1 : R <= 20 ? 2 : 5;

      while (svg.firstChild) svg.removeChild(svg.firstChild);
      svgEl("rect", { x: 0, y: 0, width: size, height: size, fill: "#fff" }, svg);
      for (i = -G; i <= G; i++) {
        var major = i % tick === 0 && i !== 0;
        svgEl("line", { x1: X(i), y1: Y(-R), x2: X(i), y2: Y(R), stroke: major && tick > 1 ? "#d4dbe3" : "#e6ebf0", "stroke-width": 1 }, svg);
        svgEl("line", { x1: X(-R), y1: Y(i), x2: X(R), y2: Y(i), stroke: major && tick > 1 ? "#d4dbe3" : "#e6ebf0", "stroke-width": 1 }, svg);
      }
      /* the axes with arrowheads */
      var ah = Math.max(5, c * 0.25);
      svgEl("line", { x1: X(-R - 0.5), y1: Y(0), x2: X(R + 0.6), y2: Y(0), stroke: "#333", "stroke-width": 1.5 }, svg);
      svgEl("line", { x1: X(0), y1: Y(-R - 0.5), x2: X(0), y2: Y(R + 0.6), stroke: "#333", "stroke-width": 1.5 }, svg);
      var ex = Number(X(R + 0.6)), ey = Number(Y(0));
      svgEl("polygon", { points: ex + "," + ey + " " + (ex - ah * 1.6) + "," + (ey - ah * 0.7) + " " + (ex - ah * 1.6) + "," + (ey + ah * 0.7), fill: "#333" }, svg);
      ex = Number(X(0)); ey = Number(Y(R + 0.6));
      svgEl("polygon", { points: ex + "," + ey + " " + (ex - ah * 0.7) + "," + (ey + ah * 1.6) + " " + (ex + ah * 0.7) + "," + (ey + ah * 1.6), fill: "#333" }, svg);
      text(X(R + 0.55), Y(0.45), "x", "middle", "#333", fs + 2, "bold");
      text(X(0.45), Y(R + 0.55), "y", "middle", "#333", fs + 2, "bold");
      for (i = -G; i <= G; i++) {
        if (i === 0 || i % tick) continue;
        text(X(i), Y(-0.45), fmt(i), "middle");
        text(X(-0.2), Y(i), fmt(i), "end");
      }
      text(X(-0.3), Y(-0.45), "0", "middle");

      /* a single point (0.12.0): a circle in the shape's colours instead of a polygon, with its coordinates */
      var r1 = Math.max(4, c * 0.2);
      function dot(pts, fill, stroke, dash, label) {
        svgEl("circle", { cx: X(pts[0][0]), cy: Y(pts[0][1]), r: r1, fill: fill, stroke: stroke, "stroke-width": 2,
          "stroke-dasharray": dash || "none", "class": "tlab-point" }, svg);
        if (label && showCoord) text(Number(X(pts[0][0])) + r1 + 3, Number(Y(pts[0][1])) - r1 - 4, pointText(pts[0]), "start", stroke, fs, "bold")
          .setAttribute("direction", "ltr");
      }
      /* showCoord on a polygon: the marked (first) vertex's "(x, y)" only (0.18.1, the user), pushed out from the
         centre, on a white halo */
      function vertexLabels(pts, color) {
        if (!showCoord || single) return;
        var p = pts[0], d = outward(pts, 0), dx = d[0], dy = d[1];
        var size3 = fs;   /* the same size as the axes' numbers */
        /* away from the corner along the outward direction; a label above / below moves half a line more */
        var lx = Number(X(p[0])) + dx * c * 0.4;
        var ly = Number(Y(p[1])) - dy * c * 0.4 - (dy > 0.3 ? size3 * 0.5 : dy < -0.3 ? -size3 * 0.5 : 0);
        var e = text(lx, ly, pointText(p), dx > 0.3 ? "start" : dx < -0.3 ? "end" : "middle", color, size3, "bold");
        e.setAttribute("direction", "ltr");
        e.setAttribute("class", "tlab-coord");
        /* a white background behind the label (0.18.2) */
        try {
          var b = e.getBBox();
          if (b.width) svg.insertBefore(svgEl("rect", { x: b.x - 2, y: b.y - 1, width: b.width + 4, height: b.height + 2, rx: 3,
            fill: "#fff", "fill-opacity": 0.9, "class": "tlab-coord-bg" }), e);
        } catch (err) { /* not rendered: no background */ }
      }

      /* the original place: a grey shade with a dotted outline */
      if (single) dot(points, "#c4cbd3", COLOR.original, null, true);
      else {
        svgEl("polygon", { points: poly(points), fill: "#9aa5b1", "fill-opacity": 0.28, stroke: COLOR.original,
          "stroke-width": 2, "stroke-dasharray": "1 4", "stroke-linecap": "round", "stroke-linejoin": "round" }, svg);
        mark(points, COLOR.original);
      }

      var upTo = moving ? shown : Math.min(shown, N);
      if (opt.steps) {
        for (i = 1; i < upTo; i++) {
          var cx = 0, cy = 0;
          if (single) {
            dot(S[i], "#fff", COLOR.steps, "3 2");
            text(Number(X(S[i][0][0])) - r1 - 3, Number(Y(S[i][0][1])) - r1 - 3, String(i), "end", COLOR.steps, fs + 1, "bold");
            continue;
          }
          svgEl("polygon", { points: poly(S[i]), fill: "none", stroke: COLOR.steps, "stroke-width": 1.3, "stroke-dasharray": "5 4" }, svg);
          S[i].forEach(function (q) { cx += q[0]; cy += q[1]; });
          text(X(cx / S[i].length), Y(cy / S[i].length), String(i), "middle", COLOR.steps, fs + 1, "bold");
        }
      }
      /* the target: a green dashed shape, under the image - with hideResult, only with the result (0.23.0) */
      if (hidden || !showTarget) { /* no target */ }
      else if (target && single) {
        svgEl("circle", { cx: X(target[0][0]), cy: Y(target[0][1]), r: r1 * 1.8, fill: COLOR.target, "fill-opacity": 0.1,
          stroke: COLOR.target, "stroke-width": 2.4, "stroke-dasharray": "5 3" }, svg);
      } else if (target) {
        svgEl("polygon", { points: poly(target), fill: COLOR.target, "fill-opacity": 0.1, stroke: COLOR.target,
          "stroke-width": 2.4, "stroke-dasharray": "7 4", "stroke-linejoin": "round" }, svg);
        mark(target, COLOR.target);
      }
      if (reversed && !moving && shown === N) {
        if (single) dot(reversed, "#fff", COLOR.reversed, "4 2", true);
        else {
          svgEl("polygon", { points: poly(reversed), fill: COLOR.reversed, "fill-opacity": 0.08, stroke: COLOR.reversed,
            "stroke-width": 2.2, "stroke-dasharray": "8 5", "stroke-linejoin": "round" }, svg);
          mark(reversed, COLOR.reversed);
        }
      }
      var img = moving || S[upTo];
      if ((moving || upTo > 0) && single) dot(img, COLOR.image, COLOR.image, null, !moving);
      else if (moving || upTo > 0) {
        svgEl("polygon", { points: poly(img), fill: COLOR.image, "fill-opacity": 0.13, stroke: COLOR.image,
          "stroke-width": 2.6, "stroke-linejoin": "round" }, svg);
        mark(img, COLOR.mark);
      }
      /* the labels last, over every shape: the original, and the image at rest */
      vertexLabels(points, COLOR.original);
      if (!moving && upTo > 0) vertexLabels(img, COLOR.image);
      svg.setAttribute("aria-label", t.lImage + ": " + img.map(pointText).join(" "));

      renderLegend();
      if (!moving) renderMessage();
    }

    function renderLegend() {
      legend.innerHTML = "";
      function item(text, border) {
        var s = el("span", null, null, legend), i = el("i", null, null, s);
        i.style.borderTop = border;
        el("span", null, text, s);
      }
      item(t.lOriginal, "3px dotted " + COLOR.original);
      item(t.lImage, "3px solid " + COLOR.image);
      if (opt.steps) item(t.lSteps, "2px dashed " + COLOR.steps);
      if (reversed) item(t.lReversed, "3px dashed " + COLOR.reversed);
      if (target && showTarget && !hidden) item(t.lTarget, "3px dashed " + COLOR.target);
    }

    function renderMessage() {
      msg.className = "tlab-msg";
      msg.textContent = "";
      if (!N || hidden) return;
      if (shown < N) { msg.className += " tlab-info"; msg.textContent = t.stepOf.replace("{k}", shown).replace("{n}", N); return; }
      var parts = [];
      if (sameShape(S[N], points)) parts.push(["good", single ? t.backPoint : t.back]);
      if (target && showTarget && sameShape(S[N], target)) parts.push(["good", single ? t.hitPoint : t.hit]);
      if (reversed) parts.push(sameShape(reversed, S[N]) ? ["good", t.same] : ["bad", t.different]);
      parts.forEach(function (p) { el("div", "tlab-" + p[0], p[1], msg); });
    }


    /* ---- animation */
    function setActive(i) {
      if (active === i) return;
      active = i;
      Array.prototype.forEach.call(list.querySelectorAll(".tlab-item"), function (it) {
        it.classList.toggle("tlab-active", Number(it.getAttribute("data-step")) === i);
      });
    }
    function stopAnimation() {
      if (raf !== null && global.cancelAnimationFrame) global.cancelAnimationFrame(raf);
      raf = null;
      setActive(-1);
    }
    /* stage `from` to stage `to`, one step after another */
    function animate(from, to) {
      stopAnimation();
      if (!duration || !global.requestAnimationFrame) { shown = to; render(); return; }
      var k = from, t0 = null;
      shown = k;
      function frame(ts) {
        if (t0 === null) t0 = ts;
        var s = Math.max(0, Math.min(1, (ts - t0) / duration));
        var step = steps[k % steps.length];
        setActive(k % steps.length);
        var e = 0.5 - 0.5 * Math.cos(Math.PI * s);
        var pts = S[k].map(function (p) { return partialStep(step, p, e); });
        /* the view zooms smoothly from the view before the step to the one after it, and always holds the moving
           shape too (a rotation's path goes outside both ends) */
        var v0 = restView(k), v1 = restView(k + 1);
        render(pts, Math.max(v0 + (v1 - v0) * e, fit([pts])));
        msg.className = "tlab-msg tlab-info";
        msg.textContent = t.stepOf.replace("{k}", k + 1).replace("{n}", N);
        if (s < 1) { raf = global.requestAnimationFrame(frame); return; }
        k++; shown = k;
        if (k < to) { t0 = ts + 250; raf = global.requestAnimationFrame(frame); return; }
        raf = null; setActive(-1); render();
      }
      raf = global.requestAnimationFrame(frame);
    }
    function play() { if (N) { hidden = false; shown = 0; animate(0, N); } }
    function nextStep() {
      if (!N) return;
      hidden = false;
      var from = raf !== null ? shown : (shown >= N ? 0 : shown);
      if (raf !== null) { stopAnimation(); }
      if (from >= N) from = 0;
      shown = from;
      animate(from, from + 1);
    }

    var api = {
      version: VERSION,
      element: root,
      getSteps: function () { return steps.map(function (s) { return s.type === "T" ? { type: "T", a: s.a, b: s.b } : { type: s.type }; }); },
      /* a list, or a code such as "(1+5)*2" - a code also sets the repeat */
      setSteps: function (list2) {
        if (typeof list2 === "string") { var d = decodeSteps(list2); list2 = d.steps; repeat = noRepeat ? 1 : d.repeat; repeatInput.value = String(repeat); }
        steps = (list2 || []).map(normalizeStep).slice(0, maxSteps); changed(true);
      },
      getCode: function () { return encodeSteps(steps, repeat); },
      getRepeat: function () { return repeat; },
      setRepeat: function (n) { repeat = noRepeat ? 1 : clampInt(n, 1, 8, 1); repeatInput.value = String(repeat); changed(false); },
      /* what a page saves and gives back as config to continue (steps, repeat and the options),
         and the flags a question checks (0.4.0) - mount ignores them */
      getState: function () {
        var f = flags(points, steps, repeat, reference, target);
        return { steps: api.getSteps(), repeat: repeat, showSteps: opt.steps, compare: opt.compare,
          backToStart: f.backToStart, reverseSame: f.reverseSame, length: f.length, matchesReference: f.matchesReference,
          matchesTarget: f.matchesTarget, code: encodeSteps(steps, repeat) };
      },
      result: function () { return S[N].map(function (p) { return [p[0], p[1]]; }); },
      play: play,
      /* hideResult: draw the image now, without the animation */
      reveal: function () { if (hidden) { stopAnimation(); hidden = false; shown = N; render(); } },
      destroy: function () { stopAnimation(); host.innerHTML = ""; }
    };

    renderList();
    compute();
    shown = hidden ? 0 : N;
    render();
    return api;
  }

  var TransformLab = { version: VERSION, mount: mount, core: core, _texts: TEXT, _help: HELP };   // _texts: for the tests
  global.TransformLab = TransformLab;
  if (typeof module !== "undefined" && module.exports) module.exports = TransformLab;
})(typeof window !== "undefined" ? window : globalThis);
