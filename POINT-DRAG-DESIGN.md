# Drawing the image by dragging points (PolyFigure.drag, 0.5.0; callback, no fields 0.6.0)

A Formulas question: "draw the hexagon after the translation and the rotation". The given shape is drawn on one
grid; the student drags the named vertices of the image onto a second grid. Decisions of the user, 2026-12-18.

## What the student sees

| Part | How |
|---|---|
| The given shape, with vertex names | `PolyFigure.draw(..., show:"original", vertexLabels, grid:true, range:6)` |
| The answer grid | `PolyFigure.drag(...)`. The points A, B, … start **in a row in a tray below the grid, at the right** (2026-12-18: the page's width is what is short, so the tray adds height, not width; the answer part is exactly as wide as the given shape). A dragged point snaps to whole numbers and cannot leave the grid. Arrow keys move the focused point. The reset button (a circular-arrow icon) puts every point back in the row. |
| While drawing | An edge is drawn between neighbouring points that are both on the grid (A–B, …, F–A); the shape is filled when all points are on the grid. |
| After submitting | The points are fixed, no reset. The right shape is drawn **in dotted green on the answer grid only**; the given shape does not change. |

## The answer

- The right place of point *i* is the image of vertex *i* of the given shape: A must go to the image of A.
- **The library knows nothing about Formulas or answer fields** (0.6.0, the user's decision). It gets:
  - `positions` - the points saved earlier, and `submitted` - true in the review;
  - `onChange(correct, state)` - a callback after each move or Reset: `correct` is the number of points in their
    right place, `state` is `{positions, placed, correct, total}` (`positions` holds every point, those still in the
    tray too, with x beyond the grid; `placed` is how many are on the grid).
- Helpers for keeping the points as text: `PolyFigure.encodePositions(P)` → `x0*y0+x1*y1+...` (negatives in
  parentheses) and `PolyFigure.decodePositions(text)`.

## In Formulas: one part, two answers (the user's pattern, 2026-12-18)

The snippet (not the library) connects the drawing to the part with the user's class `formulasPartC` (see the
moodle-applet skill, §2a):

| Field | The snippet writes | Used for |
|---|---|---|
| `{_0}` | the count, e.g. `4` | the grade |
| `{_1}` | the positions, e.g. `(-5)*(-3)+(-5)*2+...` | the drawing: reload and review; not graded |

- The span around `{_0}{_1}` is hidden. Both fields stay empty until a point is on the grid (`s.placed` is 0), so
  Moodle asks for an answer.
- The review: `p1.isReadOnly()` is true, so the snippet passes `submitted:true`.
- The positions are kept as text, not graded: x·y loses the order ((−y)·x = y·(−x)), so a rotation the wrong way
  would get the same value.
- The count is worked out in the browser, so a student who knows how could write a value into the field. Acceptable
  for these questions; a server-side check would need the positions as values (one field per coordinate).

1. Random / global variables as needed; `{mb}` (a random variable) makes the ids unique when several questions share a
   page.
2. The part: answer type **Numerical formula** (`numerical_formula`, accepts `+ * ( )`), two answers. Grade only
   `_0`: a grading criterion such as `_0 == 6`, or `_0/6` for partial marks per point (check on the server how
   Formulas treats a criterion between 0 and 1, and how it handles the second, ungraded answer).
3. The part's text, in the HTML view:

```html
<div style="display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start">
  <div id="given-{mb}"></div>
  <div id="drag-{mb}"></div>
</div>
<span id="pos-{mb}" style="display:none;">{_0}{_1}</span>
<script src="https://lomdot.education.gov.il/mathhatab/jslibs/poly-figure.js?v=0.6.0"></script>
<script>
(function () {
  /* the given shape, on the right */
  PolyFigure.draw("given-{mb}", {
    dpoints: [[-4,1],[5,0],[5,2],[3,2],[3,4],[0,4]],
    show: "original", grid: true, size: 300,
    range: 6,      /* symmetric: -6..6 on both axes */
    style: {original: {line:"solid", color:"#1a6b73", fill:"#d6eef0", width:2}},
    vertexLabels: {original: ["A","B","C","D","E","F"]}
  });

  /* the Formulas part: field 0 the number of correct points (graded), field 1 the positions */
  let p1 = new formulasPartC("pos-{mb}", "numerical_formula");
  let RO = p1.isReadOnly();
  let state = p1.getDefaultValue(1, "");

  function updCB(n, s) {
    p1.setValue(0, n);
    p1.setValue(1, s);
  }

  /* the answer: the student drags the points; empty fields while every point is still in the tray */
  PolyFigure.drag("drag-{mb}", {
    dpoints: [[-4,1],[5,0],[5,2],[3,2],[3,4],[0,4]],
    transform: "T(1,0) R90",
    labels: ["A","B","C","D","E","F"],
    range: 6,      /* the same grid as the given shape */
    size: 300,
    positions: PolyFigure.decodePositions(state),
    submitted: RO,
    onChange: function (n, s) {
      if (s.placed) updCB(n, PolyFigure.encodePositions(s.positions));
      else updCB("", "");
    }
  });
})();
</script>
```

- Random shapes: `dpoints:[[{x0},{y0}],[5,0],...]` - only the start vertex changes.
- **Both grids are symmetric and the same** (user, 2026-12-18): `range: 6` is −6..6 on both axes, so any rotation or
  reflection about the origin stays on the grid and the grid does not give the answer away. Choose the number so the
  shape and its image fit (with random start points: for every start point). Without `range`, `drag` picks a
  symmetric grid that fits the shape and its image.
- In the page the drag grid is left of the given shape (Hebrew, right to left), as in the worksheet.

## Not done

- Not yet tried in a real Formulas question (the fields inside `{_0}`, review detection by `readonly`, autosave:
  the snippet sets the values without input/change events).
- Not uploaded: copy `poly-figure.js` to lomdot, then use `?v=0.6.0` - and never open a `?v=` address before its
  upload (CloudFront keeps what it got).
- To check in Formulas: the partial-marks criterion; whether part 2 can have mark 0; the "correct answer" Formulas
  shows for part 2 in the review.
