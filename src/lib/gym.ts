/**
 * Gym progress data, read from the public gym-progression-tracker repository.
 *
 * The repository is updated after every workout. This module fetches the raw
 * CSV/JSON files through the GitHub contents API (authenticated with the
 * server-side GITHUB_TOKEN when present, so the rate limit is not a concern),
 * caches them for 5 minutes, and turns the per-set log into chart-ready series.
 *
 * Nothing about the program lives here: the split, exercise names, name
 * aliases and the page's text all come from the repository's program.json.
 */

import { keepLastGoodPage } from "@/lib/keepLastGoodPage";

export const GYM_REPO = "MishraShardendu22/gym-progression-tracker";
export const GYM_REPO_URL = `https://github.com/${GYM_REPO}`;
export const GYM_CACHE_TAG = "gym-data";
const REVALIDATE_SECONDS = 300;

export interface GymSet {
  date: string;
  exercise: string;
  setType: string;
  setNumber: string;
  load: number | null;
  loadBasis: string;
  reps: number | null;
}

export interface SessionPoint {
  date: string;
  topLoad: number;
  repsAtTop: number;
  volume: number;
  sets: number;
}

export interface ExerciseSeries {
  name: string;
  loadBasis: string;
  points: SessionPoint[];
}

export interface PersonalRecord {
  exercise: string;
  type: string;
  load: string;
  unit: string;
  reps: string;
  date: string;
}

export interface WeeklyVolume {
  weekStart: string;
  volume: number;
  sets: number;
}

/** The parts of program.json this page reads. */
export interface GymProgram {
  site?: {
    tagline?: string;
    /** First day the page counts; earlier log rows are ignored. */
    start_date?: string;
    sets_per_exercise?: number;
    /** Fewest reps a set needs to count as a load PR. */
    pr_min_reps?: number;
    pr_rule?: string;
    /** Where the day-by-day body weight lives (a CSV with date and weight_kg). */
    weight_source?: { repo?: string; path?: string };
    /** Daily totals (a CSV with date, kcal and protein_g) and the JSON file with their targets. */
    nutrition_source?: { repo?: string; path?: string; targets_path?: string };
  };
  days?: Record<
    string,
    {
      name?: string;
      exercises?: string[];
      daily_block?: boolean;
      neck?: boolean;
      forearm?: string;
      plyometric?: string;
      isometric?: string[];
    }
  >;
  daily_block?: string[];
  aliases?: Record<string, string>;
  alias_prefixes?: Record<string, string>;
}

export interface SplitDay {
  day: string;
  name: string;
  exercises: string[];
  dailyBlock: boolean;
  neck: boolean;
  rest: boolean;
}

export interface NutritionDay {
  date: string;
  kcal: number;
  protein: number;
  /** Some food of that day was not counted. */
  partial: boolean;
}

export interface NutritionTarget {
  kcal: number;
  proteinMin: number;
  proteinMax: number;
}

export interface Nutrition {
  days: NutritionDay[];
  target: NutritionTarget;
}

export interface WeightPoint {
  date: string;
  kg: number;
}

export interface GymData {
  sets: GymSet[];
  series: ExerciseSeries[];
  /** Exercises no longer in the program; their old charts are kept. */
  retiredSeries: ExerciseSeries[];
  records: PersonalRecord[];
  /** Records of exercises no longer in the program. */
  retiredRecords: PersonalRecord[];
  weekly: WeeklyVolume[];
  setsPerDay: Record<string, number>;
  site: NonNullable<GymProgram["site"]>;
  split: SplitDay[];
  dailyBlock: string[];
  weights: WeightPoint[];
  nutrition: Nutrition | null;
  firstDate: string;
  lastDate: string;
  sessionCount: number;
  workingSetCount: number;
  totalVolume: number;
}

export function parseProgram(text: string): GymProgram {
  try {
    const parsed = JSON.parse(text) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as GymProgram) : {};
  } catch {
    return {};
  }
}

/** Every exercise program.json names, in split order, then the daily block. */
export function programExercises(program: GymProgram): string[] {
  const days = Object.values(program.days ?? {});
  const names = days.flatMap((d) => d.exercises ?? []);
  const extras = days.flatMap((d) =>
    [d.forearm, d.plyometric, ...(d.isometric ?? [])].filter((n): n is string =>
      Boolean(n),
    ),
  );
  return [...new Set([...names, ...(program.daily_block ?? []), ...extras])];
}

/**
 * Split named items (charts, records) into exercises the program still has and
 * ones it dropped. Without a readable program, everything counts as current.
 */
export function splitByProgram<T>(
  items: T[],
  program: GymProgram,
  nameOf: (item: T) => string,
): { current: T[]; retired: T[] } {
  const names = new Set(programExercises(program));
  if (names.size === 0) return { current: items, retired: [] };
  return {
    current: items.filter((i) => names.has(nameOf(i))),
    retired: items.filter((i) => !names.has(nameOf(i))),
  };
}

/** Lowercase, drop apostrophes, treat "-" and "_" as spaces. */
function nameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[-_\s]+/g, " ")
    .trim();
}

/**
 * Map a logged name to the name program.json
 * uses: prefixes first ("Lat pulldown, wide grip"), then aliases for old names,
 * then a loose match against the program's own exercise names.
 */
export function canonicalExercise(
  raw: string,
  program: GymProgram = {},
): string {
  const name = raw.trim();
  const lower = name.toLowerCase();
  for (const [prefix, target] of Object.entries(program.alias_prefixes ?? {})) {
    if (lower.startsWith(prefix.toLowerCase())) return target;
  }
  for (const [alias, target] of Object.entries(program.aliases ?? {})) {
    if (nameKey(alias) === nameKey(name)) return target;
  }
  const key = nameKey(name);
  return programExercises(program).find((n) => nameKey(n) === key) ?? name;
}

/** Minimal RFC 4180 CSV parser (quoted fields, escaped quotes, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

function toNumber(value: string | undefined): number | null {
  if (!value) return null;
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : null;
}

function rowsToObjects(text: string): Record<string, string>[] {
  const [header, ...body] = parseCsv(text);
  if (!header) return [];
  return body.map((cells) =>
    Object.fromEntries(header.map((h, i) => [h.trim(), cells[i] ?? ""])),
  );
}

/**
 * Parse workout-log.csv into sets. Older rows split one set into parts
 * numbered 1.1/1.2/1.3 (lat pulldown grips); those are merged into one
 * working set with the reps summed, matching how the set is performed.
 */
export function parseWorkoutLog(
  text: string,
  program: GymProgram = {},
): GymSet[] {
  const merged = new Map<string, GymSet>();
  const out: GymSet[] = [];
  for (const r of rowsToObjects(text)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date ?? "")) continue;
    const exercise = canonicalExercise(r.exercise ?? "", program);
    const set: GymSet = {
      date: r.date,
      exercise,
      setType: (r.set_type ?? "").trim(),
      setNumber: (r.set_number ?? "").trim(),
      load: toNumber(r.load_kg),
      loadBasis: (r.load_basis ?? "").trim(),
      reps: toNumber(r.reps),
    };
    if (/^\d+\.\d+$/.test(set.setNumber)) {
      const key = `${set.date}|${exercise}|${set.setNumber.split(".")[0]}`;
      const existing = merged.get(key);
      if (existing) {
        existing.reps = (existing.reps ?? 0) + (set.reps ?? 0);
        continue;
      }
      set.setNumber = set.setNumber.split(".")[0];
      merged.set(key, set);
    }
    out.push(set);
  }
  return out;
}

/** Loads that are not the lifted weight (bodyweight, weight added to bodyweight). */
const UNCHARTED_BASIS = new Set(["bodyweight", "added weight"]);

/**
 * One chart per exercise with a logged load on at least two days. Program
 * exercises come first in split order; anything else follows by name.
 */
export function buildSeries(
  sets: GymSet[],
  program: GymProgram = {},
): ExerciseSeries[] {
  const byExercise = new Map<string, Map<string, GymSet[]>>();
  for (const s of sets) {
    if (s.load === null || s.reps === null || s.reps <= 0) continue;
    if (s.setType === "warm-up" || s.setType === "near_failure") continue;
    if (UNCHARTED_BASIS.has(s.loadBasis.toLowerCase())) continue;
    const days = byExercise.get(s.exercise) ?? new Map<string, GymSet[]>();
    const list = days.get(s.date) ?? [];
    list.push(s);
    days.set(s.date, list);
    byExercise.set(s.exercise, days);
  }

  const series: ExerciseSeries[] = [];
  const order = programExercises(program);
  const rank = (n: string) => {
    const i = order.indexOf(n);
    return i === -1 ? order.length : i;
  };
  const names = [...byExercise.keys()].sort(
    (a, b) => rank(a) - rank(b) || a.localeCompare(b),
  );
  for (const name of names) {
    const days = byExercise.get(name);
    if (!days) continue;
    const points: SessionPoint[] = [...days.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, list]) => {
        const topLoad = Math.max(...list.map((s) => s.load ?? 0));
        const repsAtTop = Math.max(
          ...list.filter((s) => s.load === topLoad).map((s) => s.reps ?? 0),
        );
        const volume = list.reduce(
          (sum, s) => sum + (s.load ?? 0) * (s.reps ?? 0),
          0,
        );
        return { date, topLoad, repsAtTop, volume, sets: list.length };
      });
    if (points.length < 2) continue;
    const basis = [...days.values()].flat().at(-1)?.loadBasis ?? "";
    series.push({ name, loadBasis: basis, points });
  }
  return series;
}

function weekStartSunday(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return d.toISOString().slice(0, 10);
}

/** Volume counts machine-stack, per-dumbbell, per-hand and per-leg loads as logged. */
export function buildWeekly(sets: GymSet[]): WeeklyVolume[] {
  const weeks = new Map<string, WeeklyVolume>();
  for (const s of sets) {
    const weekStart = weekStartSunday(s.date);
    const w = weeks.get(weekStart) ?? { weekStart, volume: 0, sets: 0 };
    w.sets += 1;
    if (s.load !== null && s.reps !== null) w.volume += s.load * s.reps;
    weeks.set(weekStart, w);
  }
  const sorted = [...weeks.values()].sort((a, b) =>
    a.weekStart.localeCompare(b.weekStart),
  );
  // Fill weeks with nothing logged so gaps in training stay visible
  const filled: WeeklyVolume[] = [];
  for (const w of sorted) {
    let prev = filled.at(-1);
    while (prev) {
      const next = new Date(`${prev.weekStart}T00:00:00Z`);
      next.setUTCDate(next.getUTCDate() + 7);
      const nextStart = next.toISOString().slice(0, 10);
      if (nextStart >= w.weekStart) break;
      prev = { weekStart: nextStart, volume: 0, sets: 0 };
      filled.push(prev);
    }
    filled.push(w);
  }
  return filled;
}

/** Unit label for a record, from the set's load basis. */
function recordUnit(basis: string): string {
  const b = basis.toLowerCase();
  if (b === "bodyweight") return "bodyweight";
  for (const part of ["dumbbell", "hand", "leg", "side"]) {
    if (b.includes(part)) return `kg per ${part}`;
  }
  return "kg";
}

/**
 * Personal records worked out from the log: per exercise, the heaviest load
 * done for at least pr_min_reps reps (more reps break a tie, the first day
 * it was done is shown). Bodyweight exercises count the most reps.
 */
export function buildRecords(
  sets: GymSet[],
  program: GymProgram = {},
): PersonalRecord[] {
  const minReps = program.site?.pr_min_reps ?? 1;
  const best = new Map<string, GymSet>();
  for (const s of [...sets].sort((a, b) => a.date.localeCompare(b.date))) {
    if (s.setType === "warm-up" || s.reps === null || s.reps <= 0) continue;
    const basis = s.loadBasis.toLowerCase();
    if (basis === "added weight") continue;
    const bodyweight = basis === "bodyweight";
    if (!bodyweight && (s.load === null || s.reps < minReps)) continue;
    const prev = best.get(s.exercise);
    const better = !prev
      ? true
      : bodyweight
        ? s.reps > (prev.reps ?? 0)
        : (s.load ?? 0) > (prev.load ?? 0) ||
          ((s.load ?? 0) === (prev.load ?? 0) && s.reps > (prev.reps ?? 0));
    if (better) best.set(s.exercise, s);
  }
  const order = programExercises(program);
  const rank = (n: string) => {
    const i = order.indexOf(n);
    return i === -1 ? order.length : i;
  };
  return [...best.values()]
    .sort(
      (a, b) =>
        rank(a.exercise) - rank(b.exercise) ||
        a.exercise.localeCompare(b.exercise),
    )
    .map((s) => ({
      exercise: s.exercise,
      type: s.loadBasis.toLowerCase() === "bodyweight" ? "reps_pr" : "load_pr",
      load: s.load === null ? "" : String(s.load),
      unit: recordUnit(s.loadBasis),
      reps: String(s.reps),
      date: s.date,
    }));
}

/** Log rows on or after program.json's site.start_date (all rows when unset). */
export function fromStart(sets: GymSet[], program: GymProgram = {}): GymSet[] {
  const start = program.site?.start_date ?? "";
  return start ? sets.filter((s) => s.date >= start) : sets;
}

/** Display order: the training week starts on Monday. */
const WEEKDAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

/** The week from program.json, Monday first. A day with no exercises is a rest day. */
export function buildSplit(program: GymProgram): SplitDay[] {
  const days = program.days ?? {};
  return WEEKDAYS.filter((d) => days[d]).map((d) => {
    const exercises = days[d].exercises ?? [];
    return {
      day: d,
      name: days[d].name ?? "",
      exercises,
      dailyBlock: Boolean(days[d].daily_block),
      neck: Boolean(days[d].neck),
      rest: exercises.length === 0,
    };
  });
}

/** body-weight.csv rows (date, weight_kg), one per date (the last row wins), oldest first. */
export function parseWeights(text: string): WeightPoint[] {
  const byDate = new Map<string, number>();
  for (const r of rowsToObjects(text)) {
    const date = (r.date ?? "").trim();
    const kg = toNumber(r.weight_kg);
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && kg !== null && kg > 0) {
      byDate.set(date, kg);
    }
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, kg]) => ({ date, kg }));
}

/** daily-totals.csv rows, one per date (the last row wins), oldest first. */
export function parseNutritionDays(text: string): NutritionDay[] {
  const byDate = new Map<string, NutritionDay>();
  for (const r of rowsToObjects(text)) {
    const date = (r.date ?? "").trim();
    const kcal = toNumber(r.kcal);
    const protein = toNumber(r.protein_g);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !kcal || protein === null) {
      continue;
    }
    const partial = /^partial\b/i.test((r.notes ?? "").trim());
    byDate.set(date, { date, kcal, protein, partial });
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** `targets` of the nutrition repository: kcal, and protein_g as a number or a [min, max] range. */
export function parseNutritionTarget(text: string): NutritionTarget | null {
  const targets = JSON.parse(text)?.targets;
  const protein = [targets?.protein_g].flat().map(Number);
  const target = {
    kcal: Number(targets?.kcal),
    proteinMin: Math.min(...protein),
    proteinMax: Math.max(...protein),
  };
  return Object.values(target).every((v) => Number.isFinite(v) && v > 0)
    ? target
    : null;
}

export function summarize(
  allSets: GymSet[],
  program: GymProgram,
  weights: WeightPoint[] = [],
  nutrition: Nutrition | null = null,
): GymData {
  const sets = fromStart(allSets, program);
  const charts = splitByProgram(
    buildSeries(sets, program),
    program,
    (s) => s.name,
  );
  const records = splitByProgram(
    buildRecords(sets, program),
    program,
    (r) => r.exercise,
  );
  const dates = [...new Set(sets.map((s) => s.date))].sort();
  const setsPerDay: Record<string, number> = {};
  for (const s of sets) setsPerDay[s.date] = (setsPerDay[s.date] ?? 0) + 1;

  return {
    sets,
    series: charts.current,
    retiredSeries: charts.retired,
    records: records.current,
    retiredRecords: records.retired,
    weekly: buildWeekly(sets),
    setsPerDay,
    site: program.site ?? {},
    split: buildSplit(program),
    dailyBlock: program.daily_block ?? [],
    weights,
    nutrition,
    firstDate: dates[0] ?? "",
    lastDate: dates.at(-1) ?? "",
    sessionCount: dates.length,
    workingSetCount: sets.filter((s) => s.setType !== "warm-up").length,
    totalVolume: sets.reduce(
      (sum, s) => sum + (s.load ?? 0) * (s.reps ?? 0),
      0,
    ),
  };
}

async function fetchRepoFile(
  path: string,
  repo: string = GYM_REPO,
): Promise<string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.raw+json",
    "User-Agent": "MishraShardendu22-Portfolio",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const token = process.env.GITHUB_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(
    `https://api.github.com/repos/${repo}/contents/${path}`,
    {
      headers,
      next: { revalidate: REVALIDATE_SECONDS, tags: [GYM_CACHE_TAG] },
    },
  );
  if (!res.ok) {
    throw new Error(`GitHub returned ${res.status} for ${path}`);
  }
  return res.text();
}

/** The weight chart is optional: a missing or unreadable file only hides it. */
async function getWeights(program: GymProgram): Promise<WeightPoint[]> {
  const source = program.site?.weight_source;
  if (!source?.repo || !source.path) return [];
  try {
    return parseWeights(await fetchRepoFile(source.path, source.repo));
  } catch (error) {
    console.warn("Body weight not loaded:", error);
    return [];
  }
}

/** Optional like the weight chart: without days or targets it is not shown. */
async function getNutrition(program: GymProgram): Promise<Nutrition | null> {
  const source = program.site?.nutrition_source;
  if (!source?.repo || !source.path || !source.targets_path) return null;
  try {
    const [totals, targets] = await Promise.all([
      fetchRepoFile(source.path, source.repo),
      fetchRepoFile(source.targets_path, source.repo),
    ]);
    const days = parseNutritionDays(totals);
    const target = parseNutritionTarget(targets);
    return target && days.length > 0 ? { days, target } : null;
  } catch (error) {
    console.warn("Nutrition not loaded:", error);
    return null;
  }
}

export async function getGymData(): Promise<GymData | null> {
  try {
    const [log, programText] = await Promise.all([
      fetchRepoFile("workout-log.csv"),
      fetchRepoFile("program.json"),
    ]);
    const program = parseProgram(programText);
    const [weights, nutrition] = await Promise.all([
      getWeights(program),
      getNutrition(program),
    ]);
    return summarize(
      parseWorkoutLog(log, program),
      program,
      weights,
      nutrition,
    );
  } catch (error) {
    console.error("Error fetching gym data:", error);
    keepLastGoodPage(error);
    return null;
  }
}

export interface TrainingStats {
  daysTrained: number;
  daysTracked: number;
  currentStreak: number;
  longestStreak: number;
  daysThisWeek: number;
  avgSetsPerDay: number;
}

function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Consistency numbers for the calendar. The current streak counts back from
 * today, or from yesterday when today has nothing logged yet (the day isn't over).
 */
export function trainingStats(
  setsPerDay: Record<string, number>,
  firstDate: string,
  today: string,
): TrainingStats {
  const trained = (d: string) => (setsPerDay[d] ?? 0) > 0;
  const days = Object.keys(setsPerDay).filter(trained).sort();

  let longest = 0;
  let run = 0;
  let prev = "";
  for (const d of days) {
    run = prev && shiftDate(prev, 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }

  let current = 0;
  let cursor = trained(today) ? today : shiftDate(today, -1);
  while (trained(cursor)) {
    current++;
    cursor = shiftDate(cursor, -1);
  }

  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  let daysThisWeek = 0;
  for (let i = 0; i <= weekday; i++) {
    if (trained(shiftDate(today, -i))) daysThisWeek++;
  }

  const daysTracked = firstDate
    ? Math.round(
        (Date.parse(`${today}T00:00:00Z`) -
          Date.parse(`${firstDate}T00:00:00Z`)) /
          86_400_000,
      ) + 1
    : 0;
  const totalSets = days.reduce((sum, d) => sum + setsPerDay[d], 0);

  return {
    daysTrained: days.length,
    daysTracked,
    currentStreak: current,
    longestStreak: longest,
    daysThisWeek,
    avgSetsPerDay: days.length ? totalSets / days.length : 0,
  };
}
