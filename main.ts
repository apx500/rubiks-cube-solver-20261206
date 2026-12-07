// Rubik's Cube solver for make.fun's rubiks-cube-solver-01 (run 20261129), built for @nur-arifin.
//
// Strategy: Herbert Kociemba's two-phase search (the kit's cube.mjs / twophase.mjs, MIT, see NOTICE)
// is run far past its first solution, and run six ways per cube — the cube and its inverse, each under
// the three choices of which physical axis is the two-phase U/D axis — keeping the shortest solution
// found. The house baseline takes the first solution of a single view (at most 22 moves); searching on
// for shorter ones across all six views is what beats it. Every search is bounded by a node count,
// never by the clock, so two executions of this program write byte-identical output.
//
// The axis change is a whole-cube rotation of the facelet string plus a renaming of the colours back
// to the standard centres; a solution found in the rotated frame is mapped back by the inverse
// renaming before it is written out, and every candidate is verified against the original cube
// before it can be kept, so a wrong mapping can never produce a wrong answer.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const FACES = 'URFDLB';
const INPUT = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUTPUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// --- facelet geometry, for rotating a facelet string in space -----------------------------------
// Each of the 54 facelets gets a cubie position (x, y, z) and an outward normal, from the net in
// cube.mjs's header: U's rows run back-to-front, R's columns front-to-back, D's rows front-to-back,
// L's columns back-to-front and B's columns right-to-left.
function faceletGeometry() {
  const geo: { p: number[]; n: number[] }[] = new Array(54);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const i = r * 3 + c;
      geo[9 * 0 + i] = { p: [c - 1, 1, r - 1], n: [0, 1, 0] }; // U
      geo[9 * 1 + i] = { p: [1, 1 - r, 1 - c], n: [1, 0, 0] }; // R
      geo[9 * 2 + i] = { p: [c - 1, 1 - r, 1], n: [0, 0, 1] }; // F
      geo[9 * 3 + i] = { p: [c - 1, -1, 1 - r], n: [0, -1, 0] }; // D
      geo[9 * 4 + i] = { p: [-1, 1 - r, c - 1], n: [-1, 0, 0] }; // L
      geo[9 * 5 + i] = { p: [1 - c, 1 - r, -1], n: [0, 0, -1] }; // B
    }
  }
  return geo;
}
const GEO = faceletGeometry();
const GEO_INDEX = new Map(GEO.map((g, i) => [g.p.join(',') + '|' + g.n.join(','), i]));
const FACE_NORMAL: Record<string, number[]> = {
  U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1],
};
const NORMAL_FACE: Record<string, string> = Object.fromEntries(
  Object.entries(FACE_NORMAL).map(([f, n]) => [n.join(','), f]),
);

// The three rotations that choose the two-phase axis: keep U on top, or bring F or R to the top.
const AXIS_ROTATIONS: ((v: number[]) => number[])[] = [
  (v) => v,
  ([x, y, z]) => [x, z, -y], // F centre moves to U
  ([x, y, z]) => [-y, x, z], // R centre moves to U
];

/** Rotate a facelet string by R and rename colours so the centres are standard again. */
function rotateFacelets(s: string, rotate: (v: number[]) => number[]) {
  const rename: Record<string, string> = {};
  for (const f of FACES) rename[f] = NORMAL_FACE[rotate(FACE_NORMAL[f]).join(',')];
  const out = new Array(54);
  for (let i = 0; i < 54; i++) {
    const j = GEO_INDEX.get(rotate(GEO[i].p).join(',') + '|' + rotate(GEO[i].n).join(','))!;
    out[j] = rename[s[i]];
  }
  // Moves found in the rotated frame are named by the renamed faces; the map back is the inverse.
  const renameBack: Record<string, string> = {};
  for (const f of FACES) renameBack[rename[f]] = f;
  return { facelets: out.join(''), renameBack };
}

/** The inverse cube state: the state that undoes `cube` (cubie permutations inverted, twists negated). */
function inverseCube(cube: InstanceType<typeof Cube>) {
  const inv = new Cube();
  const invCp = new Array(8);
  const invEp = new Array(12);
  for (let i = 0; i < 8; i++) invCp[cube.cp[i]] = i;
  for (let i = 0; i < 12; i++) invEp[cube.ep[i]] = i;
  inv.cp = invCp;
  inv.ep = invEp;
  for (let to = 0; to < 8; to++) inv.co[to] = (3 - cube.co[invCp[to]]) % 3;
  for (let to = 0; to < 12; to++) inv.eo[to] = cube.eo[invEp[to]] % 2;
  return inv;
}

const invertMove = (m: number) => ((m / 3) | 0) * 3 + [2, 1, 0][m % 3];

/**
 * Search one view of one cube and return its solution mapped back to the original cube's moves
 * (or null) plus the search nodes spent. `maxLength` caps the solution length worth finding
 * (pass best-so-far minus one when only an improvement counts, which prunes the search hard).
 */
function searchView(
  original: InstanceType<typeof Cube>,
  viewFacelets: string,
  renameBack: Record<string, string>,
  inverted: boolean,
  nodes: number,
  maxLength: number,
): { moves: number[] | null; spent: number } {
  const view = Cube.fromFacelets(viewFacelets);
  if (view === null) return { moves: null, spent: 0 };
  const { moves, nodes: spent } = solve(view, { maxLength, nodes, first: false });
  if (!moves) return { moves: null, spent };
  let mapped = moves.map((m: number) => FACES.indexOf(renameBack[FACES[(m / 3) | 0]]) * 3 + (m % 3));
  if (inverted) mapped = [...mapped].reverse().map(invertMove);
  // Keep a candidate only when it really solves the original cube.
  return { moves: original.clone().apply(mapped).isSolved() ? mapped : null, spent };
}

/** The shared node pool for the deep sweeps over the whole set (see the main flow). */
const DEEP_POOL_NODES = 200_000_000;
let deepPool = DEEP_POOL_NODES;

type View = { facelets: string; renameBack: Record<string, string>; inverted: boolean };

/** The six views of one cube: the cube and its inverse, each under the three axis rotations. */
function viewsOf(original: InstanceType<typeof Cube>): View[] {
  const views: View[] = [];
  for (const inverted of [false, true]) {
    const base = inverted ? inverseCube(original).toFacelets() : original.toFacelets();
    for (const rotate of AXIS_ROTATIONS) {
      const { facelets, renameBack } = rotateFacelets(base, rotate);
      views.push({ facelets, renameBack, inverted });
    }
  }
  return views;
}

/** First pass for one cube: every view at a moderate node budget, keeping the shortest solution. */
function firstPass(original: InstanceType<typeof Cube>, views: View[]): number[] {
  let best: number[] | null = null;
  for (const v of views) {
    const { moves: found } = searchView(original, v.facelets, v.renameBack, v.inverted, 3_000_000, 22);
    if (found && (!best || found.length < best.length)) best = found;
  }
  if (best) return best;
  // Unreachable in practice (the first view always finds a solution), but never answer empty:
  // fall back to the baseline's own recipe, a first solution of at most 22 moves.
  const { moves } = solve(original, { maxLength: 22, first: true });
  return moves ?? [];
}

/**
 * One deep sweep over the set's long cubes (19+ moves) through the views `pick` selects, in
 * instance order: a far larger node budget per view, capped at best-1 so only a strictly shorter
 * solution counts — the cap prunes the search, and a cube's sweep stops at its first improvement.
 * All deep work draws on the shared pool, so the total work — and therefore the output — is
 * fixed by the inputs alone, never by the clock. The pool is sized to keep the whole run well
 * inside the 60-second wall.
 */
function deepSweep(
  entries: { cube: InstanceType<typeof Cube>; views: View[]; best: number[] }[],
  pick: (v: View) => boolean,
) {
  for (const e of entries) {
    if (e.best.length < 19) continue;
    for (const v of e.views) {
      if (!pick(v) || deepPool <= 0) continue;
      const budget = Math.min(20_000_000, deepPool);
      const { moves: found, spent } = searchView(e.cube, v.facelets, v.renameBack, v.inverted, budget, e.best.length - 1);
      deepPool -= spent;
      if (found && found.length < e.best.length) {
        e.best = found;
        break;
      }
    }
  }
}

initTables();
const entries = readdirSync(INPUT).sort().map((id) => {
  const cube = Cube.fromFacelets(readFileSync(join(INPUT, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const views = viewsOf(cube);
  return { id, cube, views, best: firstPass(cube, views) };
});
// Deep sweeps, inverse views first: on scramble-drawn cubes the improvements the first pass
// misses are found overwhelmingly in the inverse views (the inverse of a scramble is itself a
// short sequence, and its two-phase forms differ from the cube's own), so they get the pool
// first; the direct views are swept with whatever pool remains.
deepSweep(entries, (v) => v.inverted);
deepSweep(entries, (v) => !v.inverted);
for (const e of entries) {
  mkdirSync(join(OUTPUT, e.id), { recursive: true });
  writeFileSync(join(OUTPUT, e.id, 'solution.txt'), e.best.map(moveName).join(' ') + '\n');
}
