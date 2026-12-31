/* node tests/core-tests.js - the maths of TransformLab (the facts of TRANSFORM-LAB-DESIGN.md §2) */
"use strict";
const TL = require("../transform-lab.js");
const C = TL.core;
let passed = 0, failed = 0;
function ok(cond, name) {
  if (cond) passed++; else { failed++; console.log("FAIL " + name); }
}
/* the uneven U - from 0.4.0 the shape comes from the page, not the library */
const U = [[1, 1], [5, 1], [5, 4], [4, 4], [4, 2], [2, 2], [2, 3], [1, 3]];
ok(!C.U_SHAPE, "the library has no shape of its own");
ok(!C.isSymmetric(U), "the uneven U has no symmetry");
const T = (a, b) => ({ type: "T", a, b });
const P = [3, 1];
const eq = (p, q) => p[0] === q[0] && p[1] === q[1];

/* the rules for one point */
ok(eq(C.applyStep(T(2, -1), P), [5, 0]), "T(2,-1)");
ok(eq(C.applyStep({ type: "R90" }, P), [-1, 3]), "R90: (x,y) -> (-y,x)");
ok(eq(C.applyStep({ type: "R180" }, P), [-3, -1]), "R180");
ok(eq(C.applyStep({ type: "R270" }, P), [1, -3]), "R270");
ok(eq(C.applyStep({ type: "Mx" }, P), [3, -1]), "Mx: (x,-y)");
ok(eq(C.applyStep({ type: "My" }, P), [-3, 1]), "My: (-x,y)");

/* the animation ends where the step ends, and a reflection is flat on its axis half way */
["R90", "R180", "R270", "Mx", "My"].forEach(type => {
  const q = C.partialStep({ type }, P, 1), r = C.applyStep({ type }, P);
  ok(Math.abs(q[0] - r[0]) < 1e-9 && Math.abs(q[1] - r[1]) < 1e-9, "partial(1) = the step: " + type);
});
ok(C.partialStep({ type: "Mx" }, P, 0.5)[1] === 0, "Mx half way: on the x-axis");

/* the shape */
ok(!C.isSymmetric(U), "the uneven U has no symmetry");
ok(C.isSymmetric([[0, 0], [2, 0], [2, 2], [0, 2]]), "a square has");
ok(C.isSymmetric([[0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]]), "an L with equal arms has (about the diagonal)");
ok(C.isSymmetric([[0, 0], [4, 0], [4, 3], [3, 3], [3, 1], [1, 1], [1, 3], [0, 3]]), "an even U has");
ok(!C.isSymmetric([[1, 1], [4, 1], [1, 3]]), "the 3-2 right triangle has none");

/* order and commuting */
ok(C.sameShape(C.applySteps(U, [{ type: "Mx" }, { type: "My" }]), C.applySteps(U, [{ type: "R180" }])), "Mx then My = R180");
ok(C.commute(U, { type: "Mx" }, { type: "My" }), "Mx, My commute");
ok(C.commute(U, { type: "R90" }, { type: "R180" }), "rotations commute");
ok(C.commute(U, T(2, 0), T(0, 3)), "translations commute");
ok(C.commute(U, { type: "R180" }, { type: "Mx" }), "R180, Mx commute");
ok(!C.commute(U, { type: "R90" }, { type: "Mx" }), "R90, Mx do not");
ok(!C.commute(U, { type: "R90" }, T(3, 0)), "R90, T do not");
ok(C.commute(U, { type: "Mx" }, T(3, 0)), "Mx, T(a,0) commute");
ok(!C.commute(U, { type: "Mx" }, T(0, 3)), "Mx, T(0,b) do not");
ok(C.commute(U, { type: "My" }, T(0, 3)), "My, T(0,b) commute");
ok(C.applySteps(U, [{ type: "Mx" }, { type: "R90" }]).every((p, i) => eq(p, [U[i][1], U[i][0]])), "Mx then R90 = reflection in y = x");
ok(C.applySteps(U, [{ type: "R90" }, { type: "Mx" }]).every((p, i) => eq(p, [-U[i][1], -U[i][0]])), "R90 then Mx = reflection in y = -x");

/* back at the start */
ok(C.returnsAfter(U, [{ type: "Mx" }]) === 2, "Mx: 2");
ok(C.returnsAfter(U, [{ type: "R180" }]) === 2, "R180: 2");
ok(C.returnsAfter(U, [{ type: "R90" }]) === 4, "R90: 4");
ok(C.returnsAfter(U, [{ type: "R270" }]) === 4, "R270: 4");
/* R180C: 180 clockwise - the same result as R180, a different path */
ok(C.sameShape(C.applySteps(U, [{ type: "R180C" }]), C.applySteps(U, [{ type: "R180" }])), "R180C = R180");
{ const a = C.partialStep({ type: "R180" }, [1, 0], 0.5), b = C.partialStep({ type: "R180C" }, [1, 0], 0.5);
  ok(Math.abs(a[1] - 1) < 1e-9 && Math.abs(b[1] + 1) < 1e-9, "R180 turns up through (0,1), R180C down through (0,-1)"); }
ok(C.flags(U, [{ type: "R180" }, { type: "R180C" }], 1).backToStart === true, "R180 then R180C: back");
/* R270 is shown as 90 clockwise: half way it is at -45 degrees */
{ const h = C.partialStep({ type: "R270" }, [1, 0], 0.5); ok(Math.abs(h[0] - Math.SQRT1_2) < 1e-9 && Math.abs(h[1] + Math.SQRT1_2) < 1e-9, "R270 animates clockwise"); }
ok(C.returnsAfter(U, [T(2, 1)]) === 0, "T: never");
ok(C.returnsAfter(U, [T(4, 0), { type: "R90" }]) === 4, "T(4,0) then R90: 4");
ok(eq(C.applySteps([[-2, 2]], [T(4, 0), { type: "R90" }])[0], [-2, 2]), "T(4,0) then R90 turns about (-2, 2)");
ok(C.returnsAfter(U, [{ type: "Mx" }, T(0, 4)]) === 2, "Mx then T(0,4): 2");
ok(C.returnsAfter(U, [{ type: "Mx" }, T(3, 0)]) === 0, "glide reflection: never");
ok(C.returnsAfter(U, [{ type: "Mx" }, { type: "R90" }]) === 2, "Mx then R90: 2");
ok(C.sameShape(C.applySteps(U, [{ type: "R90" }, T(2, 1), T(-2, -1), { type: "R270" }]), U), "undo: reverse order, each undone");
ok(C.sameShape(C.applySteps(U, [{ type: "R90" }], 4), U), "repeat 4 times");
ok(C.stages(U, [{ type: "Mx" }, T(1, 0)], 3).length === 7, "stages: 1 + 2 x 3");

/* scaling about the origin */
const S2 = { type: "S2" }, S05 = { type: "S05" };
ok(eq(C.applyStep(S2, P), [6, 2]) && eq(C.applyStep(S05, P), [1.5, 0.5]), "S2, S05: (2x, 2y), (0.5x, 0.5y)");
ok(eq(C.partialStep(S2, P, 1), [6, 2]) && eq(C.partialStep(S2, P, 0), [3, 1]), "S2 animation: from 1 to 2");
ok(C.sameShape(C.applySteps(U, [S2, S05]), U), "S2 then S05: back");
ok(C.commute(U, S2, { type: "R90" }) && C.commute(U, S2, { type: "Mx" }), "scaling commutes with rotations and reflections");
ok(!C.commute(U, S2, T(1, 0)), "scaling and a translation do not commute");
ok(C.sameShape(C.applySteps(U, [T(1, 1), S2]), C.applySteps(U, [S2, T(2, 2)])), "T(1,1) then S2 = S2 then T(2,2)");
ok(C.returnsAfter(U, [S2]) === 0, "S2 alone: never back");
ok(C.returnsAfter(U, [S2, { type: "R90" }, S05]) === 4, "S2, R90, S05: 4");

/* steps from the config */
ok(JSON.stringify(C.normalizeStep({ type: "T", a: 15, b: "-3" })) === '{"type":"T","a":9,"b":-3}', "T is clamped to -9..9");
ok(C.normalizeStep("Mx").type === "Mx", "a step as a string");
let threw = false;
try { C.normalizeStep("R45"); } catch (e) { threw = true; }
ok(threw, "an unknown step is refused");

/* the flags a question checks (0.4.0) */
let f = C.flags(U, [{ type: "R90" }], 4);
ok(f.backToStart === true && f.reverseSame === null && f.length === 1 && f.matchesReference === null, "flags: R90 x4 back; one step; no reference");
f = C.flags(U, [], 1);
ok(f.backToStart === false && f.length === 0, "flags: an empty list is not back");
f = C.flags(U, [{ type: "R90" }, { type: "Mx" }], 1);
ok(f.reverseSame === false && f.backToStart === false, "flags: R90, Mx reversed differs");
f = C.flags(U, [{ type: "Mx" }, { type: "My" }], 1, [{ type: "R180" }]);
ok(f.reverseSame === true && f.matchesReference === true && f.length === 2, "flags: Mx, My = R180 (reference), and commutes");
f = C.flags(U, [{ type: "Mx" }, { type: "My" }], 2, [{ type: "R180" }]);
ok(f.backToStart === true && f.matchesReference === false, "flags: repeat counts for the student, not the reference");
f = C.flags(U, [T(1, 1), { type: "S2" }], 1, [{ type: "S2" }, T(2, 2)]);
ok(f.matchesReference === true && f.reverseSame === false, "flags: T(1,1), x2 = x2, T(2,2)");

console.log("passed " + passed + ", failed " + failed);
process.exit(failed ? 1 : 0);
