# TransformLab

A 7th-grade student applies transformations to a polygon on the coordinate plane. The page or the question gives the
polygon (`points`); the stand-alone page uses an uneven U. The transformations are:

- a translation;
- a rotation about the origin: 90° or 180°, counterclockwise (↺) or clockwise (↻). The two 180° keys give the same
  result, but they turn different ways;
- a reflection in the X-axis or the Y-axis;
- scaling about the origin, ×2 or ×0.5.

The student puts them in a list that is done from top to bottom, and can:

- reorder or remove them;
- repeat the whole list;
- compare the result with the reverse order.

The design is in [TRANSFORM-LAB-DESIGN.md](TRANSFORM-LAB-DESIGN.md). This version is 0.25.0 (an empty list in `readOnly` / `lockSteps` says "לא הוגדרו טרנספורמציות"; 0.24.0 `showTarget:false`: the target is not drawn and gives no message, but `matchesTarget` still checks it - pass `showTarget:RO` for the feedback page; page setting `SHOW_TARGET`; 0.23.0 `hideResult` hides the target too, until the result is shown; 0.22.0 `dtarget`: the target as a start vertex + offsets, like `dpoints`, page setting `DTARGET`; 0.21.0 `noPlay`: no ▶ Play / Next step, page settings `HIDE_RESULT` / `NO_PLAY`, and a table of the mode combinations on the builder page; 0.20.0 `hideResult` keeps ▶ Play / Next step, Reset all hides again; 0.19.0 a **?** help button and window in Hebrew, Arabic and English, `help`; 0.18.0 `showCoord`: the "(x, y)" labels on / off, page setting `SHOW_COORD`; 0.17.0 one reset button: "Clear the list" removed, **איפוס הכול** empties the list and sets the repeat to 1; 0.16.0 for a narrow Moodle question: the default grid is −8…8, drawn to 8.5; the board is at most 440 px and shrinks so the controls stay beside it - on its left in Hebrew / Arabic; `tests/narrow-shot.html` is a 680 px question for a look; 0.15.0 compact transformation cards; 0.14.0 `dpoints`: the shape as a start vertex + offsets from it; page setting `DPOINTS`; 0.13.0 `noRepeat`: no repeat field, page setting `NO_REPEAT`; 0.12.0 `points` can be one point, `[[3,2]]` or `[3,2]`: drawn as a dot with its coordinates; 0.11.1 `hideResult`: the image and ▶ Play wait for `reveal()`; 0.10.0 `lockSteps`: reorder only). The page's `LOCK_STEPS = true` puts `lockSteps:true` and the
steps into the question code; to build a "fix the order" question, put the steps in the right order, press **הצגה
כיעד**, then mix the order: the code gets the mixed steps and the shown target. Version 0.9.2: When rotation keys are shown, a note under the keys says that rotations are about the origin
("* פעולת הסיבוב מתבצעת סביב ראשית הצירים"; hidden in read-only mode). Every text of the lab is in Hebrew, Arabic and
English (a test checks that no key is missing). There is no grading inside
the lab yet, but `onChange` gives a question the flags it needs (see [The state and the flags](#the-state-and-the-flags)).

| File | What it is |
|---|---|
| `transform-lab.js` | The library: the maths, the board (SVG) and the panel. One file, no dependencies, no external CSS. |
| `transform-lab.html` | **The stand-alone page**, for class. It has one lab and is **Hebrew only for now**. The library itself still has he, ar and en. The page gives the uneven U as `points`, and lists all four `kinds`: remove one to hide its keys. Under the lab is **בניית שאלה למודל**, a builder for a Moodle question (part of the page, not of the library): see [The page as a question builder](#the-page-as-a-question-builder). It loads the library from **the local copy** (`transform-lab.js` in its folder) first, and **from lomdot** only when there is no local copy (a `document.write` fallback, so the order of the scripts is kept). The builder says which copy and which version the page runs. The student's work (the list, the repeat and the options) is saved in the browser's **localStorage**, key `transformLab.state.v1`, and comes back after a reload. The lab's **איפוס הכול** (reset all) starts again. Bad saved data gives an empty lab. |
| `transform-lab-test.html` | A demo page with three labs (he, en, ar), each pasted the way a Moodle question holds it. It loads the **local** copy. The English one has a reference sequence and logs the state to the console. |
| `tests/core-tests.js` | `node tests/core-tests.js`: the maths, covering every fact in the design's table §2, and the flags. |
| `tests/ui-tests.html` | `node tests/run-page.mjs tests/ui-tests.html`: the page in headless Edge. It checks the list, playing, reordering, repeat, compare, the flags and `onChange`, Hebrew, and that nothing submits Moodle's quiz form. |
| `tests/page-tests.html` | `node tests/run-page.mjs tests/page-tests.html`: the stand-alone page in a frame. It checks Hebrew only, saving and restoring after a reload, Reset all, and bad saved data. It runs with the local copy, and checks that the page says so. |
| `tests/run-page.mjs` | The test runner, the same as in ScratchQ: a small static server plus Edge over DevTools. |
| `poly-figure.js` | **PolyFigure**, a separate small library: a static drawing of a polygon and its image (`draw`), and since 0.5.0 an answer in which the student drags the image's vertices to grid points (`drag`); since 0.6.0 it knows no answer fields: it calls `onChange(correct, state)` and the snippet stores the count and the positions in two Formulas parts; 0.7.0 adds `dots` and `labels` to `draw`. Its options are in the comment at the top. Design and Formulas setup: [POINT-DRAG-DESIGN.md](POINT-DRAG-DESIGN.md). |
| `poly-figure-test.html`, `poly-drag-demo.html` | Demos of `draw` and of a `drag` question (a check box switches to the review). |
| `tests/drag-tests.html` | `node tests/run-page.mjs tests/drag-tests.html`: `drag` in headless Edge - snapping, the grid's edge, the keyboard, the answer field, a reload, Reset, the review, Arabic; the fields are wired by the page as in the snippet; `draw`'s dots, labels and range 6.5. `tests/tri-shot.html` is a picture of a triangle with dots (`SHOT=file.png`). |

## On the screen

- **The board.**
  - The original place is a grey shade with a dotted outline. The shape after the transformations is drawn in blue.
  - The first vertex is marked with a dot (grey on the original, red on the image, orange on the reverse order), so
    the student can see turns and flips. There are no letters (0.4.0).
  - The grid fits the shapes on the board: the original, the image, the steps when shown, and the reverse order.
    It grows with ×2 and shrinks again after ×0.5 (0.4.1). While a step plays, it zooms smoothly and always holds
    the moving shape. It is never smaller than `minRange`, and it always reads left to right, also on Hebrew and
    Arabic pages.
- **The list.**
  - It is stacked vertically and numbered. A ↓ between the steps shows the order: the top step is done first.
  - Each step has ▲ ▼ to move it earlier or later, and ✕ to remove it.
  - A translation has two boxes, x and y, each −9 to 9.
- **Adding a step** animates it from the current result:
  - a translation slides;
  - a rotation turns about the origin, in the direction its arrow shows;
  - a reflection flips over its axis;
  - scaling grows or shrinks the shape from the origin. With ×0.5 the vertices can land on half points.
- **The buttons:**
  - **▶ Play** runs the whole list from the original place, one step after another, and highlights the current step.
  - **Next step** runs one step at a time.
  - **Reset all** (red) goes back to the start: an empty list, the repeat at 1, and every option off. (Until 0.16.0 there
    was also a "Clear the list" button, which emptied only the list; 0.17.0 removed it, the user's decision.)
- **"Do the whole list n times"** (1–8). When the result is back on the original, it says *"The shape is back in its
  original place!"*
- **The options:**
  - **Show every step** draws faint numbered outlines of the intermediate shapes.
  - **Compare with the reverse order** draws the reversed list's result as an orange dashed outline, and says
    whether it is the same.

  The coordinates table was removed in 0.4.0.

## In a Moodle question

Paste into the question text, in the HTML (source) view:

```html
<div id="tl1"></div>
<script src="https://lomdot.education.gov.il/mathhatab/jslibs/transform-lab.js"></script>
<script>TransformLab.mount("tl1",{language:"he",points:[[1,1],[5,1],[5,4],[4,4],[4,2],[2,2],[2,3],[1,3]]});</script>
```

- **One line per `<script>`, with no `<`, `>` or `&` inside it.** Moodle turns line breaks into `<br />` and escapes
  those characters.
- **The id must be unique on the quiz page:** `tl1`, `tl2` … With several questions on one page, each has its own
  `<script src>`. A second copy of the library does nothing.
- **Inside the quiz form, nothing submits it.** Every button is `type="button"`, and Enter in a number box is ignored.
- **The address:** check the version there with `TransformLab.version`; the snippet always loads this address, not a local copy. Any address that serves the file works, GitHub
  Pages too. For testing, `src="transform-lab.js"` loads the local copy, as the demo page does.
- **Language:** without `language`, the lab takes the page's `lang` (Moodle sets it to the student's language).
- **No answer is saved yet.** A reload starts again. With questions, `onChange` will write the state into a STACK
  input (STACK-JS), the way ScratchQ does.

Not yet tried in a real Moodle question.

## The page as a question builder

Under the lab, `transform-lab.html` has a section **בניית שאלה למודל**. It is the page's own code; the library only
gives it `result()`.

1. Build in the lab the list the student should find.
2. **הקואורדינטות של התוצאה** shows the result, e.g. `[[-1,1],[-5,1],...]`, rounded to 0.001. It changes with every
   change in the lab. **העתקת הקואורדינטות** copies it.
3. **הקוד לשאלה במודל** is the whole snippet with `points`, `kinds` and this `target`, ready to paste in the question
   text (HTML view). **העתקת הקוד** copies it. The mount line has no `<`, `>` or `&`.
4. **הצגה כיעד בדף הזה** shows the current result as the green target on this page, so you can check how the student
   will see it. It stays after a reload (localStorage key `transformLab.target.v1`) until **הסרת היעד**.

A second section, **הפרמטרים שהמעבדה מעבירה לפונקציה onChange(state)**, shows exactly the object the **last
call** to the callback received (the page records it inside `onChange`), which is what a Moodle question will get: a
table with the checked values first (`backToStart`, `reverseSame`, `length`, `matchesReference`, `matchesTarget`),
then the student's work (`steps`, `repeat`, the options), with true green, false red, null grey and the meaning in
Hebrew, and the whole object as JSON. Until the first change it says the callback was not called yet: `onChange` is
not called on mount.

The page's settings are at the top of its script: `POINTS`, `KINDS`, `TARGET` (a target to show, or `null`),
`SHOW_STEPS` and `COMPARE` (`false`, `true`, `"always"` or `"never"`, see `showSteps` and `compare` below; a value
other than `false` goes into the snippet too), `FEEDBACK` (`false` hides the messages, on the page and in the
snippet), `READ_ONLY` (`true` puts `readOnly:true` and the code of the list built on the page, e.g. `steps:"1+11210"`, into the snippet only; the page itself
stays editable) and `LIBRARY` (the address in the snippet).

## Configuration

| Key | Value |
|---|---|
| `points` | **Required** (0.4.0). The polygon, `[[x,y],...]`, at least 3 vertices, or **one point** (0.12.0): `[[3,2]]` or `[3,2]`. A point is drawn as a dot with its coordinates "(x, y)" next to it (the original, the image and the reverse order), and the messages say "הנקודה"; its `target` can be `[x,y]`. Two points are an error. Without `points` the lab shows an error. Give a shape with no symmetry: otherwise different transformations can look the same, and the console warns. |
| `dpoints` | Instead of `points` (0.14.0): the first pair is the start vertex `[x,y]`, and each other pair is that vertex's offset **from the start vertex** (not from the previous one). `dpoints:[[3,5],[1,0],[1,1],[0,1]]` is the square `[[3,5],[4,5],[4,6],[3,6]]`. Giving both `points` and `dpoints` is an error. On the page: `DPOINTS` (null = use `POINTS`); the question code then has `dpoints` too. |
| `language` | `"he"`, `"ar"` or `"en"`. Default: the page's `lang`. |
| `kinds` | Which groups of cards are shown (0.5.0): any of `"pan"` (translation), `"zoom"` (×2, ×0.5), `"rotate"` (the four rotations), `"reflect"` (X and Y). Default: all. An unknown name shows an error. |
| `cards` | Single cards, for a finer choice. Default: all of `["T","R90","R270","R180","R180C","Mx","My","S2","S05"]`, in this order. R90 = 90° counterclockwise, **R270 = 90° clockwise** (shown and animated that way), R180 = 180° counterclockwise, R180C = 180° clockwise, S2 = ×2, S05 = ×0.5. With `kinds` too, a card is shown only if both allow it. |
| `steps` | The list at the start, e.g. `["Mx",{type:"T",a:2,b:0}]`, or its **code** (0.9.0), e.g. `"5+11210"`: see [The code](#the-code-for-a-formulas-answer-field). A code with `(...)*n` sets the repeat too. |
| `repeat` | 1–8: how many times the list is done. Default 1. |
| `target` | Optional (0.6.0). Where the shape should end, `[[x,y],...]`: one point per vertex, in the order of `points` (else an error). Drawn as a **green dashed shape** with a green dot on the first vertex, and "Target" in the legend. When the result is on it, the lab says *"The shape is on the target!"*. The stand-alone page makes it. |
| `reference` | Optional. A sequence of steps, done once, e.g. `["R90",{type:"T",a:1,b:0}]`, or its code, e.g. `"1+11110"`. The state then says whether the student's list gives the same result. It is not drawn. |
| `maxSteps` | Default 8. |
| `offset` | `[x,y]`: moves the shape first. |
| `size` | The board's largest width in pixels. Default 440. Since 0.16.0 it shrinks (down to 260) so the controls stay beside it; only when even that does not fit do they go below. |
| `minRange` | The grid is at least −n..n, drawn to ±(n+0.5) so the last tick shows. Default 8 (since 0.16.0); it grows when a shape goes further. |
| `duration` | Milliseconds per animated step. Default 700. 0 = no animation. The animation is also off when the device asks for reduced motion. |
| `showSteps` | Draw every step (0.7.0): `false` (default) / `true` = a checkbox, off / on at the start; `"always"` / `"never"` = fixed by the question, no checkbox. |
| `compare` | Draw and check the reverse order, with the same four values. With `"never"`, the state still gives `reverseSame`. **איפוס הכול** does not change a fixed option. |
| `readOnly` | `true` (0.8.0): `steps` (and `repeat`) are shown on the board and in the list, and cannot be changed: no cards, no ▲ ▼ ✕, a translation's x and y as text, the repeat greyed, no Reset or options. ▶ Play and Next step stay (0.9.0). The messages stay unless `feedback` is false. |
| `lockSteps` | `true` (0.10.0): the given `steps` can only be **reordered** with ▲ ▼. No cards, no ✕, a translation's x and y as text, the repeat greyed; the heading says "שנו את סדר הביצוע בעזרת ▲ ▼". **איפוס הכול** goes back to the order the lab started with. For "fix the order" exercises, with a `target`. |
| `help` | (0.19.0) A **?** button in the panel's top corner opens a help window over the lab, in the lab's language (Hebrew text by the user; Arabic and English translations). It shows only the items that fit the question: the shown kinds of cards, the translation boxes only with the translation card, reorder-only with `lockSteps`, no Play with `hideResult`, the checkboxes only when shown, the target only with a target. ✕, "סגירה", Escape or a click outside closes it. Default: on, but off in `readOnly`; `false` = no button, `true` = also in `readOnly`. |
| `showCoord` | `true` / `false` (0.18.0): write "(x, y)" next to the point, or, for a polygon, next to its marked vertex (the first in `points`, the one with the dot) in the original and in the image (at rest, not while it moves; 0.18.1 - before, every vertex). Since 0.18.2 the label is placed outside the shape along the bisector of the vertex's two edges - also at an inner corner, such as the inside of a U - on a white background. Default: on for one point, off for a polygon. On the page: `SHOW_COORD` (null = the default). |
| `noRepeat` | `true` (0.13.0): no "repeat ... times" field; the repeat is always 1, even if `repeat`, a code such as `"(1+5)*3"`, or `setRepeat` gives another. On the page: `NO_REPEAT = true` (the page and the question code). |
| `hideResult` | `true`: only the original is drawn, with no messages, until the student presses ▶ Play (the whole process to the end) or Next step (one step at a time), or the page calls the api's `reveal()`. **Reset all** hides the image again; with `readOnly` it stays for this. Any change to the list (a new order with `lockSteps`) also hides it, so each new order is a new prediction. For "predict, then play" (0.11.0; 0.20.0). |
| `noPlay` | `true` (0.21.0): no ▶ Play / Next step. With `hideResult`, the image appears only on `reveal()`, so the student works the result out with no help (and with `readOnly`, Reset all is hidden too). Without `hideResult`, the image follows each change, with no animation. The builder page has a table of all the combinations of `readOnly` / `lockSteps` / `hideResult` / `noPlay`. |
| `feedback` | `false` (0.8.0): no messages ("back in its original place", "on the target", the reverse order…). The flags in the state are still given. Default true. |
| `onChange` | `function(state)`, called after each change by the student. `state` = `getState()`, below. |

`mount` returns `{ version, element, getSteps, setSteps, getCode, getRepeat, setRepeat, getState, result, play, destroy }`.

## The state and the flags

`getState()`, which `onChange` also receives after each change, is:

| Key | Value |
|---|---|
| `steps`, `repeat`, `showSteps`, `compare` | The list and the options, with the same keys as the configuration. A saved state is passed back to `mount` to continue; `mount` ignores the flags. |
| `backToStart` | `true` when the result (the list done `repeat` times) is the shape in its original place. `false` for an empty list. |
| `reverseSame` | `true` when the reversed list gives the same result, `false` when not. `null` for fewer than 2 steps, where reversing means nothing. It does not depend on the Compare option. |
| `length` | The number of steps in the list (not times `repeat`). |
| `matchesReference` | `true` when the result is the same as the reference's. `null` without a reference. The student's `repeat` counts; the reference is done once. |
| `matchesTarget` | `true` when the result is on the target, vertex by vertex. `null` without a target. |
| `code` | The list and the repeat as a short arithmetic expression for a Formulas answer field (0.9.0), e.g. `"2+0+4+2"`. Pass it back as `steps` to show the student's list. |

### The code for a Formulas answer field

Each step is its index in this table, and the steps are joined by `+`, top step first:

| T | R90 | R270 (90° ↻) | R180 | R180C (180° ↻) | Mx | My | S2 | S05 |
|---|---|---|---|---|---|---|---|---|
| 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |

- A translation by (0,0), as a new translation starts (0.9.0), is `0`. A translation by (x,y) is the five-digit number
  `1xxyy`, with xx = x+10 and yy = y+10: T(2,−3) = `11207`, T(−9,0) = `10110`.
- A repeat of n > 1 is `(…)*n`: R90, Mx done twice = `(1+5)*2`.
- An empty list is `""`.
- `TransformLab.core.encodeSteps(steps, repeat)` and `decodeSteps(code)` (gives `{steps, repeat}`) do it outside a
  lab. A bad code is an error. `lab.getCode()` gives the lab's code, and `lab.setSteps(code)` takes one.
- The code has no `<`, `>` or `&`, so it can go in a Moodle snippet.

Results are compared vertex by vertex, so for a shape with no symmetry the same result means the same
transformation. For example, with the reference `["R180"]`, the list Mx, My matches.

`onChange` is not called when the lab is mounted. Call `getState()` for the first state.

`TransformLab.core` holds the maths without the DOM: `applyStep`, `applySteps`, `stages`, `sameShape`, `commute`,
`returnsAfter`, `isSymmetric` and `flags(points, steps, repeat, reference)`, which gives the flags above (`flags(points, steps, repeat, reference, target)`).

## Conventions

- Rotations are about the origin. The step names stay counterclockwise angles (R90, R180, R270), so R270 is the card
  "90° ↻". R180C is "180° ↻". Mx = (x, −y) and My = (−x, y), the same as in CoordTransform.
- The Hebrew captions (the user, 2026-12-02): "שיקוף ביחס לציר X / Y", "סיבוב 90° ↺", "סיבוב 90° ↻",
  "סיבוב 180° ↺", "סיבוב 180° ↻" (two keys, 0.5.1).
- The dot marks the first vertex of `points`.
- Raise `VERSION` in `transform-lab.js` with every change. Check which copy a page runs with `TransformLab.version`
  in the browser console.

## Not done

- The questions and grading (design §5–7), saving the state in STACK, and a builder.
- Dragging steps to reorder them. ▲ ▼ do it for now.
