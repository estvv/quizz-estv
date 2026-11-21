import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  Category, CategoryWithCount, Flashcard,
  Exercise, ExerciseBrief, ExerciseType, ExercisePayload, FlowchartGraph, ErGraph, Figure,
  SeedCategory, SeedExercise, SeedQuestion, SeedVocab,
} from '../types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = process.env.DB_PATH || path.join(__dirname, '../../data/quizz.db');

const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Fail loudly and early if the data directory is not writable  otherwise the
// first write (seeding a fresh DB, or an ALTER during a migration) throws deep
// inside better-sqlite3 and the only symptom is a 502 from the proxy. This is
// almost always a volume-ownership problem on the host.
try {
  fs.accessSync(dataDir, fs.constants.W_OK);
} catch {
  console.error(
    `FATAL: data directory ${dataDir} is not writable by this process (uid ${process.getuid?.() ?? '?'}). ` +
    `Fix the ownership/permissions of the mounted volume.`
  );
  process.exit(1);
}

export const db = new Database(dbPath);
db.pragma('foreign_keys = ON');

export function initDatabase() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');
  db.exec(schema);
  runMigrations();
  seedIfEmpty();
  migrateToRootedTree();
  console.log('Database initialized');
}

// Ad-hoc "add column if missing" migration, mirroring the pattern used across
// the other *-estv apps (no formal migration framework, just idempotent checks).
function runMigrations() {
  const questionColumns = db.prepare("PRAGMA table_info(questions)").all() as { name: string }[];
  const hasExplanation = questionColumns.some((c) => c.name === 'explanation');
  if (!hasExplanation) {
    db.exec('ALTER TABLE questions ADD COLUMN explanation TEXT');
  }

  const categoryColumns = db.prepare("PRAGMA table_info(categories)").all() as { name: string }[];
  const hasParentId = categoryColumns.some((c) => c.name === 'parent_id');
  if (!hasParentId) {
    db.exec('ALTER TABLE categories ADD COLUMN parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL');
  }

  const hasDiagramSvg = questionColumns.some((c) => c.name === 'diagram_svg');
  if (!hasDiagramSvg) {
    db.exec('ALTER TABLE questions ADD COLUMN diagram_svg TEXT');
  }

  const hasLesson = categoryColumns.some((c) => c.name === 'lesson');
  if (!hasLesson) {
    db.exec('ALTER TABLE categories ADD COLUMN lesson TEXT');
  }

  // Exercise figures (JSON diagrams shown with the prompt / the feedback).
  const exerciseColumns = db.prepare("PRAGMA table_info(exercises)").all() as { name: string }[];
  for (const col of ['figure', 'feedback_figure']) {
    if (!exerciseColumns.some((c) => c.name === col)) {
      db.exec(`ALTER TABLE exercises ADD COLUMN ${col} TEXT`);
    }
  }
}

// Categories used to be a flat list, then a two-level list; they are now a tree
// of any depth rooted at "School" and "Others". A database created before that
// change has its subjects sitting at the top level, so file them under "Others"
// once. `PRAGMA user_version` makes this strictly one-shot: renaming or deleting
// either root afterwards must not resurrect it on the next boot.
const SCHEMA_VERSION = 1;

function migrateToRootedTree() {
  const version = db.pragma('user_version', { simple: true }) as number;
  if (version >= SCHEMA_VERSION) return;

  const migrate = db.transaction(() => {
    const roots = db.prepare('SELECT id, name FROM categories WHERE parent_id IS NULL')
      .all() as { id: number; name: string }[];
    const findRoot = (name: string) => roots.find((r) => r.name.toLowerCase() === name.toLowerCase());

    const othersId = findRoot('Others')?.id ?? createCategory('Others', 'slate').id;
    const schoolId = findRoot('School')?.id ?? createCategory('School', 'blue').id;

    const reparent = db.prepare('UPDATE categories SET parent_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    for (const root of roots) {
      if (root.id === othersId || root.id === schoolId) continue;
      reparent.run(othersId, root.id);
    }

    db.pragma(`user_version = ${SCHEMA_VERSION}`);
  });
  migrate();
}

const DIACRITICS_RE = new RegExp('[\\u0300-\\u036f]', 'g');

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(DIACRITICS_RE, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

// `slug` is UNIQUE across the whole table, but the same leaf name legitimately
// repeats in different branches  every subject has a "Week 1"  so a bare
// slugify would hit the constraint on the second one. Suffix on collision.
// Nothing reads the slug (routes address categories by id), so the suffix is
// only there to keep the column's guarantee.
function uniqueSlug(name: string): string {
  const base = slugify(name) || 'category';
  const taken = db.prepare('SELECT slug FROM categories WHERE slug LIKE ?')
    .all(`${base}%`) as { slug: string }[];

  const used = new Set(taken.map((row) => row.slug));
  if (!used.has(base)) return base;

  let suffix = 2;
  while (used.has(`${base}-${suffix}`)) suffix++;
  return `${base}-${suffix}`;
}

// --- exercise seeding ---

/** A ready-to-insert exercise, before it gets a category_id and a position. */
interface PreparedExercise {
  type: ExerciseType;
  prompt: string;
  payload: ExercisePayload;
  explanation: string | null;
  diagram_svg: string | null;
  figure: Figure | null;
  feedback_figure: Figure | null;
}

const CHOICE_INDEX: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };

/** Shared by flowchart_build targets and the ```flowchart figures in lessons. */
function validateFlowchartGraph(g: FlowchartGraph, where: string, opts: { decisionsComplete: boolean } = { decisionsComplete: true }): void {
  const kinds = new Set(['start', 'end', 'io', 'process', 'decision']);
  const ids = new Set(g.nodes.map((node) => node.id));
  for (const node of g.nodes) {
    if (!node.id || !kinds.has(node.kind) || typeof node.label !== 'string' || node.label.trim() === '') {
      throw new Error(`seed.json: ${where}  flowchart node needs id, kind, non-empty label`);
    }
  }
  if (ids.size !== g.nodes.length) {
    throw new Error(`seed.json: ${where}  flowchart node ids must be unique`);
  }
  for (const edge of g.edges) {
    if (!ids.has(edge.from) || !ids.has(edge.to)) {
      throw new Error(`seed.json: ${where}  flowchart edge points at an unknown node`);
    }
    if (edge.branch !== undefined && edge.branch !== 'yes' && edge.branch !== 'no') {
      throw new Error(`seed.json: ${where}  flowchart edge "branch" must be "yes" or "no"`);
    }
  }
  // A legend figure may show a bare diamond; a graded target may not.
  if (!opts.decisionsComplete) return;
  for (const node of g.nodes) {
    if (node.kind !== 'decision') continue;
    const out = g.edges.filter((edge) => edge.from === node.id).map((edge) => edge.branch).sort();
    if (out.length !== 2 || out[0] !== 'no' || out[1] !== 'yes') {
      throw new Error(`seed.json: ${where}  decision node "${node.label}" needs exactly one "yes" and one "no" edge`);
    }
  }
}

const ER_KINDS = new Set([
  'entity', 'weak_entity', 'associative_entity',
  'relationship', 'identifying_relationship',
  'attribute', 'key_attribute', 'partial_key_attribute', 'multi_attribute', 'derived_attribute',
  'isa',
]);

/** Shared by er_build targets and the ```er figures embedded in lessons. */
function validateErGraph(g: ErGraph, where: string, opts: { parallelLines: boolean }): void {
  const ids = new Set(g.nodes.map((node) => node.id));
  for (const node of g.nodes) {
    if (!node.id || !ER_KINDS.has(node.kind) || typeof node.label !== 'string' || node.label.trim() === '') {
      throw new Error(`seed.json: ${where}  E-R node needs id, a known kind, and a non-empty label`);
    }
  }
  if (ids.size !== g.nodes.length) {
    throw new Error(`seed.json: ${where}  E-R node ids must be unique`);
  }
  // Lines are undirected, so the same pair may only be joined once — except in
  // a lesson figure, where a recursive relationship shows two lines to the
  // same entity, each with its own role.
  const pairs = new Set<string>();
  for (const edge of g.edges) {
    if (!ids.has(edge.from) || !ids.has(edge.to)) {
      throw new Error(`seed.json: ${where}  E-R line points at an unknown node`);
    }
    if (edge.from === edge.to) {
      throw new Error(`seed.json: ${where}  E-R line joins a node to itself`);
    }
    const pair = [edge.from, edge.to].sort().join('|');
    if (pairs.has(pair) && !opts.parallelLines) {
      throw new Error(`seed.json: ${where}  duplicate E-R line between the same two nodes`);
    }
    pairs.add(pair);
    if (edge.card !== undefined && (typeof edge.card !== 'string' || edge.card.trim() === '')) {
      throw new Error(`seed.json: ${where}  E-R line "card" must be a non-empty string`);
    }
  }
}

const BLOCK_SHAPES = new Set(['box', 'ellipse', 'diamond', 'cylinder', 'text', 'table', 'note']);

/**
 * A lesson may embed figures as ```er / ```diagram / ```flowchart fenced JSON
 * blocks, and an exercise may carry the same JSON as `figure` (with the
 * prompt) or `feedback_figure` (with the explanation) — see
 * documentation/DIAGRAMS.md. They are checked here so a typo breaks the boot,
 * not a page render weeks later.
 */
function validateFigure(lang: string, spec: any, at: string): void {
  if (!spec || !Array.isArray(spec.nodes) || spec.nodes.length === 0) {
    throw new Error(`seed.json: ${at}  needs a non-empty nodes[]`);
  }
  if (lang === 'er') {
    if (!Array.isArray(spec.edges)) throw new Error(`seed.json: ${at}  needs edges[]`);
    validateErGraph(spec as ErGraph, at, { parallelLines: true });
    return;
  }
  if (lang === 'flowchart') {
    if (!Array.isArray(spec.edges)) throw new Error(`seed.json: ${at}  needs edges[]`);
    validateFlowchartGraph(spec as FlowchartGraph, at, { decisionsComplete: false });
    return;
  }
  if (lang !== 'diagram') throw new Error(`seed.json: ${at}  unknown figure kind "${lang}"`);
  const ids = new Set<string>();
  for (const node of spec.nodes) {
    if (typeof node.id !== 'string' || typeof node.x !== 'number' || typeof node.y !== 'number') {
      throw new Error(`seed.json: ${at}  every diagram node needs id, x and y`);
    }
    if (node.shape !== undefined && !BLOCK_SHAPES.has(node.shape)) {
      throw new Error(`seed.json: ${at}  unknown shape "${node.shape}" on node "${node.id}"`);
    }
    if (node.shape === 'table' && !Array.isArray(node.rows)) {
      throw new Error(`seed.json: ${at}  table node "${node.id}" needs rows[][]`);
    }
    if (ids.has(node.id)) throw new Error(`seed.json: ${at}  duplicate node id "${node.id}"`);
    ids.add(node.id);
  }
  for (const edge of spec.edges ?? []) {
    if (!ids.has(edge.from) || !ids.has(edge.to)) {
      throw new Error(`seed.json: ${at}  edge "${edge.from}" -> "${edge.to}" points at an unknown node`);
    }
  }
}

function validateLessonDiagrams(lesson: string, where: string): void {
  const fence = /```(er|diagram|flowchart)[ \t]*\n([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  let n = 0;
  while ((m = fence.exec(lesson)) !== null) {
    n++;
    const [, lang, body] = m;
    const at = `${where}, ${lang} figure #${n}`;
    let spec: any;
    try {
      spec = JSON.parse(body);
    } catch (e) {
      throw new Error(`seed.json: ${at}  invalid JSON: ${(e as Error).message}`);
    }
    validateFigure(lang, spec, at);
  }
}

/** Throws (aborting the boot) if a payload does not match its declared type. */
function validateExercisePayload(type: ExerciseType, payload: ExercisePayload, where: string): void {
  const nonEmptyStrings = (v: unknown): v is string[] =>
    Array.isArray(v) && v.length > 0 && v.every((s) => typeof s === 'string' && s.trim() !== '');

  if (type === 'mcq') {
    const p = payload as { choices?: unknown; correct?: unknown };
    if (!nonEmptyStrings(p.choices) || (p.choices as string[]).length < 2) {
      throw new Error(`seed.json: ${where}  mcq needs at least 2 non-empty choices`);
    }
    if (typeof p.correct !== 'number' || !Number.isInteger(p.correct) ||
        p.correct < 0 || p.correct >= (p.choices as string[]).length) {
      throw new Error(`seed.json: ${where}  mcq "correct" must index into "choices"`);
    }
    return;
  }

  if (type === 'vocab') {
    const p = payload as { ko?: unknown; rr?: unknown; fr?: unknown; hint?: unknown };
    if (typeof p.ko !== 'string' || p.ko.trim() === '') {
      throw new Error(`seed.json: ${where}  vocab needs "ko"`);
    }
    if (typeof p.rr !== 'string' || p.rr.trim() === '') {
      throw new Error(`seed.json: ${where}  vocab needs "rr"`);
    }
    if (!nonEmptyStrings(p.fr)) {
      throw new Error(`seed.json: ${where}  vocab needs a non-empty "fr" list`);
    }
    if (!nonEmptyStrings(p.hint)) {
      throw new Error(`seed.json: ${where}  vocab needs a non-empty "hint" list`);
    }
    return;
  }

  if (type === 'order_steps') {
    const p = payload as { items?: unknown; solution?: unknown };
    if (!nonEmptyStrings(p.items) || (p.items as string[]).length < 2) {
      throw new Error(`seed.json: ${where}  order_steps needs at least 2 steps`);
    }
    const n = (p.items as string[]).length;
    const sol = p.solution;
    if (!Array.isArray(sol) || sol.length !== n ||
        [...sol].sort((a, b) => a - b).some((v, i) => v !== i)) {
      throw new Error(`seed.json: ${where}  order_steps "solution" must be a permutation of 0..${n - 1}`);
    }
    return;
  }

  if (type === 'matching') {
    const p = payload as { left?: unknown; right?: unknown; solution?: unknown };
    if (!nonEmptyStrings(p.left) || (p.left as string[]).length < 2) {
      throw new Error(`seed.json: ${where}  matching needs at least 2 pairs`);
    }
    if (!nonEmptyStrings(p.right)) {
      throw new Error(`seed.json: ${where}  matching needs a non-empty "right" list`);
    }
    const left = p.left as string[];
    const right = p.right as string[];
    const sol = p.solution;
    if (new Set(right).size !== right.length) {
      throw new Error(`seed.json: ${where}  matching right-side options must be distinct`);
    }
    if (!Array.isArray(sol) || sol.length !== left.length ||
        !sol.every((v) => Number.isInteger(v) && v >= 0 && v < right.length) ||
        new Set(sol).size !== sol.length) {
      throw new Error(`seed.json: ${where}  matching "solution" must map each left item to a distinct right index`);
    }
    return;
  }

  if (type === 'write_algorithm') {
    const p = payload as { steps?: unknown };
    if (!Array.isArray(p.steps) || p.steps.length < 1 ||
        !p.steps.every((line) => nonEmptyStrings(line))) {
      throw new Error(`seed.json: ${where}  write_algorithm "steps" must be a list of non-empty form lists`);
    }
    return;
  }

  if (type === 'flowchart_build') {
    const g = (payload as { target?: FlowchartGraph }).target;
    if (!g || !Array.isArray(g.nodes) || g.nodes.length < 2 || !Array.isArray(g.edges)) {
      throw new Error(`seed.json: ${where}  flowchart_build needs target.nodes (>=2) and target.edges`);
    }
    validateFlowchartGraph(g, where);
    return;
  }

  if (type === 'er_build') {
    const g = (payload as { target?: ErGraph }).target;
    if (!g || !Array.isArray(g.nodes) || g.nodes.length < 2 || !Array.isArray(g.edges)) {
      throw new Error(`seed.json: ${where}  er_build needs target.nodes (>=2) and target.edges`);
    }
    // The canvas cannot draw two lines between the same pair, so a target
    // must not ask for one.
    validateErGraph(g, where, { parallelLines: false });
    return;
  }

  const p = payload as { accept?: unknown; normalize?: unknown };
  if (!nonEmptyStrings(p.accept)) {
    throw new Error(`seed.json: ${where}  type_answer needs a non-empty "accept" list`);
  }
  if (p.normalize !== undefined && p.normalize !== 'loose' && p.normalize !== 'romaja') {
    throw new Error(`seed.json: ${where}  type_answer "normalize" must be "loose" or "romaja"`);
  }
}

function questionToExercise(q: SeedQuestion): PreparedExercise {
  return {
    type: 'mcq',
    prompt: q.question_text,
    payload: {
      choices: [q.choice_a, q.choice_b, q.choice_c, q.choice_d],
      correct: CHOICE_INDEX[q.correct_choice] ?? 0,
    },
    explanation: q.explanation ?? null,
    diagram_svg: q.diagram_svg ?? null,
    figure: q.figure ?? null,
    feedback_figure: q.feedback_figure ?? null,
  };
}

function seedExerciseToExercise(e: SeedExercise): PreparedExercise {
  let payload: ExercisePayload;
  switch (e.type) {
    case 'mcq':
      payload = { choices: e.choices, correct: e.correct, ...(e.hint ? { hint: e.hint } : {}) };
      break;
    case 'type_answer':
      payload = {
        accept: e.accept,
        ...(e.placeholder ? { placeholder: e.placeholder } : {}),
        ...(e.hint ? { hint: e.hint } : {}),
        ...(e.normalize ? { normalize: e.normalize } : {}),
      };
      break;
    case 'order_steps': {
      // The order in seed.json is the answer. Shuffle for display, keep the
      // permutation that maps a display slot back to the correct step.
      const order = shuffle(e.steps.map((_, i) => i));
      const items = order.map((i) => e.steps[i]);
      const solution = e.steps.map((_, i) => order.indexOf(i));
      payload = { items, solution };
      break;
    }
    case 'write_algorithm':
      payload = { steps: e.steps, ...(e.hint ? { hint: e.hint } : {}) };
      break;
    case 'matching': {
      // Same idea as order_steps: shuffle the right column for display and
      // keep, for each left item, where its partner landed.
      const answers = e.pairs.map(([, r]) => r);
      const right = shuffle([...answers, ...(e.distractors ?? [])]);
      payload = { left: e.pairs.map(([l]) => l), right, solution: answers.map((r) => right.indexOf(r)) };
      break;
    }
    case 'flowchart_build':
      payload = { target: e.target, ...(e.hint ? { hint: e.hint } : {}) };
      break;
    case 'er_build':
      payload = { target: e.target, ...(e.hint ? { hint: e.hint } : {}) };
      break;
  }
  return {
    type: e.type,
    prompt: e.prompt,
    payload,
    explanation: e.explanation ?? null,
    diagram_svg: e.diagram_svg ?? null,
    figure: e.figure ?? null,
    feedback_figure: e.feedback_figure ?? null,
  };
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * One vocab word  two exercises:
 *  1. `vocab`: given the hangeul, type the French (graded) + the romanisation
 *     (optional bonus). An "Indice" button reveals the 4 choices below.
 *  2. `mcq`: "Que veut dire X ?" with 4 French choices.
 *
 * Both need 3 French distractors from the rest of the deck; a deck with fewer
 * than 4 words simply gets fewer options.
 */
function expandVocab(vocab: SeedVocab[]): PreparedExercise[] {
  const out: PreparedExercise[] = [];

  for (const w of vocab) {
    // 맥주 = maek-ju = [mèk-tjou] = bière  the romanisation is cut at syllable
    // boundaries and followed by a rough French phonetic, both precomputed by
    // scripts/build-korean-seed.py; older entries without them degrade to `rr`.
    const phon = w.phon ? ` = [${w.phon}]` : '';
    const triple = `${w.ko} = ${w.rr_syl ?? w.rr}${phon} = ${w.fr[0]}`;
    const distractors = shuffle(
      vocab.filter((o) => o.ko !== w.ko).map((o) => o.fr[0])
    ).slice(0, 3);
    const choices = shuffle([w.fr[0], ...distractors]);

    out.push({
      type: 'vocab',
      prompt: `Que veut dire « ${w.ko} » ?`,
      payload: {
        ko: w.ko,
        rr: w.rr,
        ...(w.rr_accept ? { rr_accept: w.rr_accept } : {}),
        fr: w.fr,
        hint: choices,
      },
      explanation: triple,
      diagram_svg: null,
      figure: null,
      feedback_figure: null,
    });

    if (choices.length >= 2) {
      out.push({
        type: 'mcq',
        prompt: `Que veut dire « ${w.ko} » ?`,
        payload: { choices, correct: choices.indexOf(w.fr[0]) },
        explanation: triple,
        diagram_svg: null,
      figure: null,
      feedback_figure: null,
      });
    }
  }
  return out;
}

function seedIfEmpty() {
  const { c } = db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number };
  if (c > 0) return;

  const seedPath = path.join(__dirname, 'seed.json');
  if (!fs.existsSync(seedPath)) return;

  const seed: SeedCategory[] = JSON.parse(fs.readFileSync(seedPath, 'utf-8'));

  const insertCategory = db.prepare('INSERT INTO categories (name, slug, color, parent_id, lesson) VALUES (?, ?, ?, ?, ?)');
  const insertExercise = db.prepare(`INSERT INTO exercises
    (category_id, type, prompt, payload, explanation, diagram_svg, figure, feedback_figure, position)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const insertFlashcard = db.prepare('INSERT INTO flashcards (category_id, front, back, position) VALUES (?, ?, ?, ?)');

  let exerciseCount = 0;

  const seedAll = db.transaction((categories: SeedCategory[]) => {
    // Repeated passes: each pass inserts every category whose `parent` (a key,
    // not an id) is already in. That resolves a tree of any depth regardless of
    // declaration order in the file.
    const idByKey = new Map<string, number>();
    let remaining = [...categories];

    while (remaining.length > 0) {
      const ready = remaining.filter((cat) => !cat.parent || idByKey.has(cat.parent));
      if (ready.length === 0) {
        const names = remaining.map((c) => `${c.name} (parent: ${c.parent})`).join(', ');
        throw new Error(`seed.json: unknown or cyclic parent for ${names}`);
      }

      for (const cat of ready) {
        const slug = uniqueSlug(cat.name);
        const parentId = cat.parent ? idByKey.get(cat.parent)! : null;
        if (cat.lesson) validateLessonDiagrams(cat.lesson, `category "${cat.name}"`);
        const result = insertCategory.run(cat.name, slug, cat.color ?? 'slate', parentId, cat.lesson ?? null);
        const categoryId = result.lastInsertRowid as number;
        idByKey.set(cat.key ?? cat.name, categoryId);

        // `questions[]` (legacy sugar), then `exercises[]`, then `vocab[]`  all
        // land in the one `exercises` table, positioned in that order.
        const prepared: PreparedExercise[] = [
          ...(cat.questions ?? []).map(questionToExercise),
          ...(cat.exercises ?? []).map(seedExerciseToExercise),
          ...expandVocab(cat.vocab ?? []),
        ];

        prepared.forEach((ex, index) => {
          const where = `category "${cat.name}", exercise "${ex.prompt}"`;
          validateExercisePayload(ex.type, ex.payload, where);
          if (ex.figure) validateFigure(ex.figure.kind, ex.figure.spec, `${where}, figure`);
          if (ex.feedback_figure) validateFigure(ex.feedback_figure.kind, ex.feedback_figure.spec, `${where}, feedback figure`);
          insertExercise.run(
            categoryId, ex.type, ex.prompt, JSON.stringify(ex.payload),
            ex.explanation, ex.diagram_svg,
            ex.figure ? JSON.stringify(ex.figure) : null,
            ex.feedback_figure ? JSON.stringify(ex.feedback_figure) : null,
            index,
          );
          exerciseCount++;
        });

        (cat.flashcards ?? []).forEach((f, index) => {
          insertFlashcard.run(categoryId, f.front, f.back, index);
        });
      }

      const inserted = new Set(ready);
      remaining = remaining.filter((cat) => !inserted.has(cat));
    }
  });
  seedAll(seed);
  console.log(`Seeded ${seed.length} categories, ${exerciseCount} exercises from seed.json`);
}

// --- categories ---

// Correlated subqueries rather than joins: two LEFT JOINs onto the same row
// would multiply each other's rows and inflate both counts. `lesson` is never in
// the column list  only the flag  so the long body stays out of every list.
const CATEGORY_COLUMNS = `
  c.id, c.name, c.slug, c.color, c.parent_id, c.created_at, c.updated_at,
  (SELECT COUNT(*) FROM exercises e WHERE e.category_id = c.id) AS question_count,
  (SELECT COUNT(*) FROM flashcards f WHERE f.category_id = c.id) AS flashcard_count,
  (c.lesson IS NOT NULL AND TRIM(c.lesson) != '') AS has_lesson
`;

// SQLite has no boolean type, so has_lesson arrives as 0/1.
function toCategoryWithCount(row: any): CategoryWithCount {
  return { ...row, has_lesson: row.has_lesson === 1 };
}

// Natural order: numbers inside names compare by value, so "Week 2" comes
// before "Week 10" (SQLite's NOCASE collation would put "Week 10" first).
const nameCollator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });

export function getCategories(): CategoryWithCount[] {
  const rows = db.prepare(`SELECT ${CATEGORY_COLUMNS} FROM categories c`).all() as { name: string }[];
  return rows.sort((a, b) => nameCollator.compare(a.name, b.name)).map(toCategoryWithCount);
}

export function getCategoryById(id: number): CategoryWithCount | undefined {
  const row = db.prepare(`SELECT ${CATEGORY_COLUMNS} FROM categories c WHERE c.id = ?`).get(id);
  return row ? toCategoryWithCount(row) : undefined;
}

/** The Markdown body, fetched on its own so it never rides along in a list. */
export function getCategoryLesson(id: number): string | null | undefined {
  const row = db.prepare('SELECT lesson FROM categories WHERE id = ?').get(id) as { lesson: string | null } | undefined;
  return row ? row.lesson : undefined;
}

// Only migrateToRootedTree still creates categories at runtime  it adds the
// two roots to a database that predates them. Everything else comes from
// seed.json at first boot; the HTTP API is read-only.
function createCategory(name: string, color: string): Category {
  const slug = uniqueSlug(name);
  const result = db.prepare('INSERT INTO categories (name, slug, color, parent_id) VALUES (?, ?, ?, NULL)').run(name, slug, color);
  return db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid) as Category;
}

// --- exercises ---

interface ExerciseRow extends Omit<Exercise, 'payload' | 'figure' | 'feedback_figure'> {
  payload: string;
  figure: string | null;
  feedback_figure: string | null;
}

function toExercise(row: ExerciseRow): Exercise {
  return {
    ...row,
    payload: JSON.parse(row.payload),
    figure: row.figure ? JSON.parse(row.figure) : null,
    feedback_figure: row.feedback_figure ? JSON.parse(row.feedback_figure) : null,
  };
}

export function getExercisesBrief(categoryId: number): ExerciseBrief[] {
  return db.prepare(
    'SELECT id, category_id, type, prompt FROM exercises WHERE category_id = ? ORDER BY position, id'
  ).all(categoryId) as ExerciseBrief[];
}

export function getExercisesFullByCategory(categoryId: number): Exercise[] {
  const rows = db.prepare('SELECT * FROM exercises WHERE category_id = ? ORDER BY position, id')
    .all(categoryId) as ExerciseRow[];
  return rows.map(toExercise);
}

export function getExercisesFullByIds(ids: number[]): Exercise[] {
  if (ids.length === 0) return [];
  const placeholders = ids.map(() => '?').join(',');
  const rows = db.prepare(`SELECT * FROM exercises WHERE id IN (${placeholders})`).all(...ids) as ExerciseRow[];
  const byId = new Map(rows.map((r) => [r.id, toExercise(r)]));
  return ids.map((id) => byId.get(id)).filter((e): e is Exercise => e !== undefined);
}

export function getExerciseById(id: number): Exercise | undefined {
  const row = db.prepare('SELECT * FROM exercises WHERE id = ?').get(id) as ExerciseRow | undefined;
  return row ? toExercise(row) : undefined;
}

// --- flashcards ---

export function getFlashcards(categoryId: number): Flashcard[] {
  return db.prepare('SELECT * FROM flashcards WHERE category_id = ? ORDER BY position, id')
    .all(categoryId) as Flashcard[];
}

export function getFlashcardById(id: number): Flashcard | undefined {
  return db.prepare('SELECT * FROM flashcards WHERE id = ?').get(id) as Flashcard | undefined;
}

