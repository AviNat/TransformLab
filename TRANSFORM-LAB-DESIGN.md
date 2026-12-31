# Transformation Lab: design

A web application where a 7th-grade student moves a polygon on the coordinate plane with transformations, chains them,
changes their order, and discovers properties such as order and inverse: does the order matter, which transformation
undoes another, and what returns the shape to where it started.

Status (2026-12-02): **version 0.1.0 is built, free play only**: `transform-lab.js`; see README.md. The questions
(§5–7) are not built yet. The user's decisions for the build:

- **The list is a vertical stack**, done from top to bottom, so the order is never in doubt. This replaces the
  "strip in the page's direction" in §0 #3 and §4.
- **The shape is an uneven U**: A(1,1) B(5,1) C(5,4) D(4,4) E(4,2) F(2,2) G(2,3) H(1,3). The right arm is taller, so
  the shape has no symmetry. This replaces the flag and the triangle in §3.
- **The image is drawn in blue lines. The original place stays as a grey shade with a dotted outline.**
- **It is Moodle compatible:** a `<div>` + `<script src>` + one-line `mount` snippet, like CoordTransform.
- **Added in 0.3.0:**
  - **Scaling about the origin, ×2 and ×0.5.** This answers §9 question 1 in part. Scaling commutes with the
    rotations and reflections but not with a translation: T(1,1) then ×2 = ×2 then T(2,2). ×2 never returns alone,
    and ×2, R90, ×0.5 returns after 4. This gives new exercises.
  - **A reset all button.**
  - **The stand-alone page `transform-lab.html` is Hebrew only for now.**
- **Changed in 0.4.0** (the user):
  - **No letters A and A′ on the board.** The dot on the first vertex is enough.
  - **No coordinates option or table.**
  - **The polygon is a parameter (`points`, required).** The library has no shape of its own; the page or question
    gives it.
  - **An optional `reference` sequence.**
  - **`onChange(state)` gets the flags** a question checks: `backToStart`, `reverseSame` (null under 2 steps),
    `length` and `matchesReference` (null without a reference). This is the base for the checks in §7.
- **0.4.1:** the grid fits what is on the board, so it shrinks again after a zoom out (×0.5). It zooms smoothly
  during a step.
- **0.5.0** (the user):
  - New captions: "שיקוף ביחס לציר X / Y", "סיבוב 90° ↺", "סיבוב 90° ↻" (this is R270, now animated clockwise),
    "סיבוב 180° ↻ / ↺". This answers §9's clockwise-cards question: 90° clockwise is a card, not 270°.
  - A `kinds` parameter: pan / zoom / rotate / reflect, the groups of cards shown.
- **0.5.1** (the user): 180° is two keys, "סיבוב 180° ↺" (R180) and "סיבוב 180° ↻" (R180C), although they give the same
  result. `transform-lab.html` lists `kinds`.
- **0.6.0** (the user): a `target` parameter, drawn as a green dashed shape, with the flag `matchesTarget`. The
  stand-alone page is also the **question builder**: it shows the result's coordinates and the Moodle snippet with
  that target, both to copy, and can show the target on the page.

The open questions are in section 9.

---

## 0. Decisions proposed

| # | Decision | Why |
|---|---|---|
| 1 | There are four kinds of transformation: **translation** T(a, b), **rotation about the origin** by 90°, 180° or 270° counterclockwise (R90, R180, R270), and **reflection** in the x-axis (Mx) or in the y-axis (My). | This is the 7th-grade content. Every image stays on whole-number grid points, so the student can always read the coordinates. |
| 2 | The polygon is **asymmetric**, and its vertices have names (A, B, C …). Vertex A is also marked with a colour. | A symmetric shape hides transformations. A square looks the same after R90, and an isosceles triangle looks the same after a reflection. With no symmetry, each of the 8 orientations looks different. |
| 3 | A sequence is written as **"first … then …"**, a strip of cards read in the page's direction. The ∘ notation is not used. | g∘f means "f first", which confuses beginners. The order of the cards is the order the transformations are done. |
| 4 | Every transformation is **animated**: a translation slides, a rotation turns about the origin along a visible arc, and a reflection flips over the axis. | Seeing the motion builds the meaning. A reflection that only jumps to the other side looks like a translation. |
| 5 | The app checks answers **by the result**, not by the steps. Any sequence that gives the right image is correct. | Many questions have several right answers (R90 three times = R270). |
| 6 | Two images are compared **vertex by vertex, with the names**. | The shape has no symmetry, so "the same place" always means the same named vertices. A' = A'' is the test. |
| 7 | The first version is a **stand-alone page** (for exploring in class). The question config is JSON, and the same mount function serves STACK-JS later, as in ScratchQ. | It can be tried with students quickly, without Moodle. The Moodle route is already known. |
| 8 | It reuses the **CoordTransform** maths and look: the grid, the axes, minus signs and LTR drawing even on Hebrew or Arabic pages. | The same conventions as the questions teachers already have: counterclockwise rotation, Mx = (x, −y). |

---

## 1. Goals

The student should be able to:

1. Apply one transformation and say where each vertex goes.
2. Chain transformations and predict the image before they press Run.
3. Find out that the **order of transformations sometimes matters and sometimes doesn't**, and find pairs of each.
4. Find transformations that **return the shape to its start** after 2, 4 or more steps, and some that never do.
5. Find the transformation that **undoes** another, and undo a whole sequence (reverse order, each step undone).
6. Find a **single transformation** that does the same as a sequence (Mx then My = R180).

These are not goals: rotation about other points, dilation, reflection in lines other than the axes (the y = x line
appears only as a discovery, in Level 3), and the formal language of groups.

---

## 2. The mathematics (what the app computes)

The rules for a point (x, y), counterclockwise:

| Card | Name (he) | Rule |
|---|---|---|
| T(a, b) | הזזה | (x + a, y + b) |
| R90 | סיבוב ב-90° | (−y, x) |
| R180 | סיבוב ב-180° | (−x, −y) |
| R270 | סיבוב ב-270° | (y, −x) |
| Mx | שיקוף בציר x | (x, −y) |
| My | שיקוף בציר y | (−x, y) |

Each transformation is stored as a matrix M (one of the 8 rotations or reflections) plus a vector t: p ↦ M·p + t.
A sequence is one such pair, so checks are exact integer arithmetic.

The facts the exercises use, all checked:

| Fact | Example |
|---|---|
| Two reflections in the axes give a rotation by 180° | Mx then My = My then Mx = R180 |
| Rotations commute with each other | R90 then R180 = R180 then R90 = R270 |
| Translations commute with each other | T(2, 0) then T(0, 3) = T(0, 3) then T(2, 0) |
| R180 commutes with Mx and with My | |
| R90 and Mx do **not** commute | Mx then R90 = reflection in y = x; R90 then Mx = reflection in y = −x |
| A translation and a rotation do **not** commute (unless the translation is zero) | R90 then T(3, 0) → (−y + 3, x); T(3, 0) then R90 → (−y, x + 3) |
| Mx commutes with a translation **along the x-axis** only | T(a, 0) and Mx commute; T(0, b) and Mx do not |
| My commutes with a translation along the y-axis only | |
| Order (steps until back at the start) | Mx, My, R180: 2. R90, R270: 4. T(a, b) ≠ 0: never |
| A rotation by 90° plus any translation returns after 4 | "R90 then T(4, 0)" repeated 4 times is back at the start. It is a 90° rotation about another point |
| A reflection plus a translation along the mirror never returns | "Mx then T(3, 0)" (a glide reflection) |
| A reflection plus a translation across the mirror returns after 2 | "Mx then T(0, 4)" is the reflection in y = 2 |
| The inverse of a sequence: reverse the order and undo each step | Undo "R90 then T(2, 1)" with "T(−2, −1) then R270" |
| Orientation: an odd number of reflections gives a mirrored shape | No sequence of rotations and translations can reach a mirrored target |

---

## 3. The shape

The teacher chooses a shape for each question. There are two defaults:

| Shape | Vertices | Use |
|---|---|---|
| **The flag**, an L with unequal arms | A(1,1) B(5,1) C(5,2) D(2,2) E(2,3) F(1,3) | Exploring. It is easy to see which way it faces |
| **The triangle**, a right triangle with legs 3 and 2 | A(1,1) B(4,1) C(1,3) | Questions with coordinates. Only 3 vertices to compute |

- **Where it starts.** The request says "at the origin". I suggest the shape starts in the first quadrant touching
  (1, 1), not on (0, 0). A vertex on the origin never moves under rotations and reflections, so the images pile up at
  one corner and are hard to tell apart. A teacher can still set `offset: [0, 0]`.
- **The builder rejects symmetric shapes.** It tries all 8 rotations and reflections about the shape's own centre and
  warns when one maps the shape onto itself. Otherwise questions such as "which transformation was done?" have two
  answers.

---

## 4. The screen

```
┌─────────────────────────────────────────────────────────────────────┐
│  Question 3 of 8: find two transformations whose order does not      │
│  matter.                                              [Check] [?]    │
├───────────────────────────────────┬─────────────────────────────────┤
│                                   │  Cards                           │
│        grid −10..10               │  [T ↔ a:[2] b:[0]] [R90] [R180]  │
│        axes, labels               │  [R270] [Mx] [My]                │
│                                   │                                  │
│   original: grey, solid           │  Sequence A: first ... then ...  │
│   steps: faint, numbered 1, 2 …   │  [ Mx ]→[ T(2,0) ]→[ + ]         │
│   result: blue                    │  [▶ Run] [Step] [↺ Reset]        │
│   (compare: B in orange)          │                                  │
│                                   │  Sequence B (compare)            │
│   A' A'' marked on vertex A       │  [ T(2,0) ]→[ Mx ]               │
│                                   │  ✔ The same image!               │
│                                   │                                  │
│                                   │  [⇄ Swap order] [×2 Repeat]      │
│                                   │  Coordinates table (show/hide)   │
└───────────────────────────────────┴─────────────────────────────────┘
```

**The parts of the screen:**

- **Cards.** Six cards with an icon each: an arrow for T, a curved arrow with the angle for rotations, and a mirror
  line on an axis for reflections. T has two small steppers, a and b, from −9 to 9. The question decides which cards
  are available, for example only Mx and My.
- **Sequence strip.** The student drags cards into it, or taps a card to add it at the end. They can drag to
  reorder and use × to remove. The strip runs right to left in Hebrew and Arabic, and the arrows between cards
  follow it.
- **Run.** Plays the steps one after another, with animation. **Step** plays one step at a time.
  - Each step leaves a faint numbered copy, so the path stays visible.
  - The vertex names update: A → A′ → A″. After three steps it shows A₃, because primes become unreadable.
- **⇄ Swap order.** With two cards, it fills sequence B with the same two in the other order. Both results are
  drawn, blue and orange, and the app says whether they coincide.
- **×2 Repeat.** Treats the whole strip as one block and applies it again. A counter shows "3 times".
  - When the shape is back on the original, the original flashes and the app says "Back at the start after 4 times".
  - After 8 repeats with no return it says "Not back after 8 times. Will it ever come back?" It doesn't claim
    "never": that is for the student to reason out.
- **Coordinates table** (it can be hidden). One row per vertex, one column per step:
  `A (1,1) → A′ (−1,1) → A″ (−1,−1)`. It helps students find the rule, such as (x, y) → (−y, x).
- **Predict first.** A question can ask for a prediction before the shape moves. The student either drags a ghost
  shape to where they think it will land, or types the coordinates of A′. Run then shows whether they were right.

**Accessibility and devices:** it works with touch (tablets in class) and with the keyboard (Tab to a card,
Enter adds it). The colours are not the only cue: sequence B is also dashed, and the result has a thicker edge.

---

## 5. Modes

| Mode | What the student does | What the app checks |
|---|---|---|
| **Free play** | Any cards, any sequence, no questions | Nothing |
| **Predict** | Gives the coordinates, or places a ghost shape, then runs | That the prediction equals the image |
| **Build** | Builds a sequence that brings the shape onto a target (dashed outline) | That the result equals the target. The number of cards can be limited ("in at most 2 steps") |
| **Compare** | Builds two sequences and says if they are the same | That the student's answer agrees with the actual comparison |
| **Find** | Answers an open question by building: "a pair that commutes", "something that returns after 4 times" | The property of what they built, so every correct answer counts |
| **Choose / type** | Multiple choice or a number ("how many times?") | The value |

---

## 6. Exercises

There are four levels. In each row, "Answer" is what the app accepts. A teacher picks and orders the exercises in
the builder.

### Level 1: one transformation (easy)

| # | Question | Mode | Answer |
|---|---|---|---|
| 1.1 | Reflect the triangle in the y-axis. In which quadrant is it now? What are the coordinates of A′? | Predict, then choose or type | Quadrant II; A′(−1, 1) |
| 1.2 | Move the triangle so that A lands on (−3, 2). What are a and b? | Build | T(−4, 1) |
| 1.3 | Before you press Run: where will B go after R90? Type its coordinates. | Predict | B(4, 1) → (−1, 4) |
| 1.4 | The blue shape is the image. Which one transformation was done? | Choose (6 cards) | Depends on the question. The shape has no symmetry, so there is exactly one answer |
| 1.5 | Rotate by 180°. What happens to each coordinate of each vertex? | Type the rule (choose from 4 options) | (x, y) → (−x, −y) |

### Level 2: two transformations and order (medium)

| # | Question | Mode | Answer |
|---|---|---|---|
| 2.1 | Do Mx and then My. Now do My and then Mx. Did you get the same result? | Compare | Yes |
| 2.2 | Which one card does the same as "Mx then My"? | Choose | R180 |
| 2.3 | Do T(3, 0) then R90, and R90 then T(3, 0). Same result? | Compare | No |
| 2.4 | Find two **different** transformations where the order does not matter. | Find (commutes) | Many: Mx & My, R90 & R180, T & T, Mx & T(a, 0), R180 & Mx … |
| 2.5 | Find two transformations where the order **does** matter. | Find (does not commute) | Many: R90 & Mx, R90 & T(1, 0) … |
| 2.6 | The shape was rotated by R90. Which one card brings it back? | Build, one card | R270 |
| 2.7 | Bring the shape back to the start with **only R90 cards**. How many did you need? | Build + type | 3 |
| 2.8 | Bring the shape to the target in **at most 2 steps**. | Build | Depends on the target. Any 2-step answer counts |

### Level 3: repeating and returning (harder)

| # | Question | Mode | Answer |
|---|---|---|---|
| 3.1 | Which cards bring the shape back after applying them **twice**? Tick them all. | Choose many (check with ×2) | Mx, My, R180 |
| 3.2 | How many times must you repeat R90 to get back to the start? And R270? | Type | 4, 4 |
| 3.3 | Repeat T(2, 1). Does the shape ever come back? Explain. | Choose + free text (teacher grades) | Never: each step moves it 2 right and 1 up |
| 3.4 | Find a card that comes back after 4 times but **not** after 2. | Find (order 4) | R90 or R270 |
| 3.5 | Make the block "Mx then R90". How many repeats bring it back? Which line is it a mirror in? | Repeat + choose | 2. The line y = x (a reflection, although neither card is a reflection in that line) |
| 3.6 | Now "R90 then Mx". Is it the same block as in 3.5? | Compare | No: the mirror is y = −x. Order matters |
| 3.7 | Is there a card, or a block of cards, that comes back after **exactly 3** times? | Choose yes/no + explain | Not with these cards: the rotations come back after 1, 2 or 4. A discussion question: 120° would work |

### Level 4: challenges (complex)

| # | Question | Mode | Answer |
|---|---|---|---|
| 4.1 | Undo the sequence "R90 then T(2, 1)" with two cards. | Build | T(−2, −1) then R270. The order is the surprise ("socks and shoes") |
| 4.2 | Repeat "T(4, 0) then R90". A translation alone never comes back. Does this block? After how many times? | Repeat + type | Yes, after 4. The block (x, y) → (−y, x + 4) is a 90° rotation about the point (−2, 2) |
| 4.3 | Find **all** translations T(a, b) that commute with Mx. | Find, several answers + choose the rule | b = 0 (along the x-axis) |
| 4.4 | "Mx then T(0, 4)": how many times to come back? And "Mx then T(3, 0)"? | Repeat + type | 2. Never (a glide reflection) |
| 4.5 | Reach the mirrored target using **only rotations and translations**. | Build, then "impossible" | Impossible: the target is mirrored, so it needs an odd number of reflections |
| 4.6 | Reach the target in the **fewest** steps. | Build, scored by steps | Full marks at the minimum, part marks above it |
| 4.7 | A friend says: "two reflections always make a rotation". Check it with Mx and My, and with Mx and Mx. | Free text, with Compare | Mx and My give R180. Mx and Mx give "R0", no change, which is a rotation by 0°. Discussion |

**A suggested lesson flow** (2 lessons):
1. Lesson 1:
   - Free play, about 5 minutes.
   - Level 1: 1.1, 1.3, 1.4.
   - Level 2: 2.1, 2.2, 2.3, 2.4.
2. Lesson 2:
   - Warm up with 2.6 and 2.7.
   - Level 3: 3.1, 3.2, 3.3, 3.5, 3.6.
   - One challenge for the fast ones: 4.1 or 4.2.

---

## 7. Checking and feedback

- **Same image:** every named vertex lands on the same point. The arithmetic is exact (integers).
- **Commutes:** the app runs both orders and compares the images. **Order n:** it repeats the block up to 8 times.
  **Undoes:** it runs the sequence and then the student's answer, and checks that the shape is back at the start.
- **"Find" questions:**
  - Any example with the property is accepted.
  - An example the question rules out is refused with a reason, for example "the same card twice" in 2.4.
  - A question can ask for 2 or 3 different examples. Two examples are different only if their images differ:
    R90 three times is not different from R270.
- **Feedback helps; it doesn't just say "wrong":**
  - For a prediction: "B′ is at (1, −4). You wrote (−1, 4). Check the sign of each coordinate."
  - For a wrong card in 1.4, it draws the image of the chosen card next to the target.
- **Score:** each question has points. "Find" and "Build" questions with several parts give partial credit. Free-text
  explanations go to the teacher (in Moodle: a manually graded part).

---

## 8. Architecture

```
transform-core.js   transformations as (M, t), sequences, compare, order, inverse, symmetry test (no DOM)
transform-view.js   the SVG grid and the shapes (from CoordTransform), animation, names A′ A″
transform-lab.js    the cards, the strip, compare, repeat, the questions; mount(element, config, options)
transform-lab.html  stand-alone page: free play + a question set from a JSON file
```

- **Question config:**
  ```js
  { shape, offset, cards: ["Mx", "My", "T"], translateRange, mode, task, target, maxSteps, points, language }
  ```
  `task` is, for example, `{ type: "commute", count: 2 }`, `{ type: "order", n: 4 }` or `{ type: "undo", sequence: [...] }`.
- **Saved state:** the sequences and the answers, the same idea as ScratchQ (`v: 1` JSON, base64 in STACK).
- **Later:**
  - A builder with tabs like the other builders: the shape, the cards, the task and the texts.
  - A STACK-JS mount (score + state inputs).
- **Languages:** the UI and the feedback in he, ar and en. The drawing is always LTR. Card names are symbols (T, R90,
  Mx), shown with the local words in a tooltip.
- **Tests:** a node test of transform-core with every fact in the table in section 2, plus a page test for the UI,
  the same pattern as ScratchQ and CoordTransform.

---

## 9. Open questions (for the user / a math teacher)

1. **"Rotate" appears twice in the request:** "pan; rorate, reflect (relative to x y axes) and rotate". Was the
   second meant to be something else? Possible meanings: rotation about another point, or dilation (הגדלה). Neither
   is included yet.
2. **The rotation direction:** is the textbook's positive direction counterclockwise, as in CoordTransform? Should
   clockwise cards also appear ("R90 clockwise" = R270)? This could be a nice question in itself.
3. **Reflection in y = x:** should it be a card, or only a discovery (3.5)? I suggest the discovery for 7th grade.
4. **Where the shape starts:** at (1, 1) in quadrant I (proposed), or with a vertex at the origin?
5. **Where it runs first:** a stand-alone page in class, or straight into Moodle (STACK)?
6. **Free-text explanations** (3.3, 3.7, 4.7): keep them, which means teacher grading, or turn them into
   multiple-choice reasons?
