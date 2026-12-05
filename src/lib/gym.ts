/**
 * Gym progress data, read from the public gym-progression-tracker repository.
 *
 * The repository is updated after every workout. This module fetches the raw
 * CSV/JSON files through the GitHub contents API (authenticated with the
 * server-side GITHUB_TOKEN when present, so the rate limit is not a concern),
 * caches them for 30 minutes, and turns the per-set log into chart-ready series.
 */

export const GYM_REPO = "MishraShardendu22/gym-progression-tracker";
export const GYM_REPO_URL = `https://github.com/${GYM_REPO}`;
export const GYM_CACHE_TAG = "gym-data";
const REVALIDATE_SECONDS = 1800;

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

export interface GymData {
  sets: GymSet[];
  series: ExerciseSeries[];
  records: PersonalRecord[];
  weekly: WeeklyVolume[];
  setsPerDay: Record<string, number>;
  schedule: Record<string, string>;
  firstDate: string;
  lastDate: string;
  sessionCount: number;
  workingSetCount: number;
  totalVolume: number;
}

/** Old exercise names in the log mapped to the canonical names in EXERCISES.md. */
const ALIASES: Record<string, string> = {
  "chest press": "Flat chest press",
  "flat chest press": "Flat chest press",
  "incline press": "Incline chest press",
  "incline chest press": "Incline chest press",
  "seated row": "Seated cable row",
  "seated cable row": "Seated cable row",
  "abdominal machine": "Abdominal crunch",
  "abdominal crunch": "Abdominal crunch",
  "leg press": "Wide-stance leg press",
  "wide-stance leg press": "Wide-stance leg press",
  "romanian deadlift": "Dumbbell RDL",
  "dumbbell romanian deadlift": "Dumbbell RDL",
  "lateral raise": "Cable lateral raise",
  "cable lateral raise": "Cable lateral raise",
  "side-lying leg raise": "Side leg raise",
  "standing side leg raise": "Side leg raise",
  "leg side raise": "Side leg raise",
  "leg side exercise": "Side leg raise",
  "biceps curl": "Biceps curl",
};

export function canonicalExercise(raw: string): string {
  const name = raw.trim();
  const lower = name.toLowerCase();
  if (lower.startsWith("lat pulldown")) return "Lat pulldown";
  if (lower.startsWith("neck isometric")) return "Neck isometric";
  return ALIASES[lower] ?? name;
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
 * Parse workout-log.csv into sets. Lat pulldown is logged one row per grip
 * (set 1.1/1.2/1.3); those rows are merged into one working set with the
 * grip reps summed, matching how the sets are performed.
 */
export function parseWorkoutLog(text: string): GymSet[] {
  const merged = new Map<string, GymSet>();
  const out: GymSet[] = [];
  for (const r of rowsToObjects(text)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date ?? "")) continue;
    const exercise = canonicalExercise(r.exercise ?? "");
    const set: GymSet = {
      date: r.date,
      exercise,
      setType: (r.set_type ?? "").trim(),
      setNumber: (r.set_number ?? "").trim(),
      load: toNumber(r.load_kg),
      loadBasis: (r.load_basis ?? "").trim(),
      reps: toNumber(r.reps),
    };
    const gripSet =
      exercise === "Lat pulldown" && /^\d+\.\d+$/.test(set.setNumber);
    if (gripSet) {
      const key = `${set.date}|${set.setNumber.split(".")[0]}`;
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

/** Exercises charted for load progression, in display order. */
const CHARTED = [
  "Flat chest press",
  "Incline chest press",
  "Shoulder press",
  "Lat pulldown",
  "Seated cable row",
  "Wide-stance leg press",
  "Dumbbell RDL",
  "Calf raise",
  "Biceps curl",
  "Triceps",
  "Pectoral fly",
  "Abdominal crunch",
  "Back extension",
  "Farmer's carry",
];

export function buildSeries(sets: GymSet[]): ExerciseSeries[] {
  const byExercise = new Map<string, Map<string, GymSet[]>>();
  for (const s of sets) {
    if (s.load === null || s.reps === null || s.reps <= 0) continue;
    if (s.setType === "warm-up" || s.setType === "near_failure") continue;
    const days = byExercise.get(s.exercise) ?? new Map<string, GymSet[]>();
    const list = days.get(s.date) ?? [];
    list.push(s);
    days.set(s.date, list);
    byExercise.set(s.exercise, days);
  }

  const series: ExerciseSeries[] = [];
  for (const name of CHARTED) {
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

export function parseRecords(text: string): PersonalRecord[] {
  return rowsToObjects(text)
    .filter((r) => r.exercise)
    .map((r) => ({
      exercise: prettyExerciseId(r.exercise),
      type: r.pr_type ?? "",
      load: r.load_value ?? "",
      unit: (r.load_unit ?? "").replaceAll("_", " "),
      reps: r.reps_or_rounds ?? "",
      date: r.date ?? "",
    }));
}

function prettyExerciseId(id: string): string {
  const special: Record<string, string> = {
    chest_press: "Flat chest press",
    incline_press: "Incline chest press",
    seated_row: "Seated cable row",
    abdominal_machine: "Abdominal crunch",
    leg_press: "Leg press (stance not recorded)",
    dumbbell_romanian_deadlift: "Dumbbell RDL",
    farmers_carry: "Farmer's carry",
    pull_ups: "Pull-ups",
  };
  if (special[id]) return special[id];
  const text = id.replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function summarize(
  sets: GymSet[],
  recordsText: string,
  stateText: string,
): GymData {
  const dates = [...new Set(sets.map((s) => s.date))].sort();
  const setsPerDay: Record<string, number> = {};
  for (const s of sets) setsPerDay[s.date] = (setsPerDay[s.date] ?? 0) + 1;

  let schedule: Record<string, string> = {};
  try {
    const state = JSON.parse(stateText) as {
      weekly_schedule?: Record<string, string>;
    };
    schedule = state.weekly_schedule ?? {};
  } catch {
    schedule = {};
  }

  return {
    sets,
    series: buildSeries(sets),
    records: parseRecords(recordsText),
    weekly: buildWeekly(sets),
    setsPerDay,
    schedule,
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

async function fetchRepoFile(path: string): Promise<string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.raw+json",
    "User-Agent": "MishraShardendu22-Portfolio",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const token = process.env.GITHUB_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(
    `https://api.github.com/repos/${GYM_REPO}/contents/${path}?ref=main`,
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

export async function getGymData(): Promise<GymData | null> {
  try {
    const [log, records, state] = await Promise.all([
      fetchRepoFile("workout-log.csv"),
      fetchRepoFile("personal-records.csv"),
      fetchRepoFile("current-state.json"),
    ]);
    return summarize(parseWorkoutLog(log), records, state);
  } catch (error) {
    console.error("Error fetching gym data:", error);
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
