import { describe, expect, it } from "vitest";
import {
  buildRecords,
  buildSeries,
  buildSplit,
  buildWeekly,
  canonicalExercise,
  fromStart,
  type GymProgram,
  parseCsv,
  parseNutritionDays,
  parseNutritionTarget,
  parseProgram,
  parseWeights,
  parseWorkoutLog,
  splitByProgram,
  trainingStats,
} from "@/lib/gym";

const PROGRAM: GymProgram = {
  site: { sets_per_exercise: 2, pr_rule: "PRs need 10 reps." },
  days: {
    sunday: {
      name: "Push A",
      exercises: ["Flat chest press", "Shoulder press"],
      daily_block: true,
    },
    monday: {
      name: "Pull A",
      exercises: ["Lat pulldown", "Seated cable row"],
      daily_block: true,
      neck: true,
    },
    wednesday: { name: "Rest day", exercises: [] },
  },
  daily_block: ["Pull-ups", "Farmer's carry", "Wrist curl"],
  aliases: {
    "chest press": "Flat chest press",
    "seated row": "Seated cable row",
  },
  alias_prefixes: { "lat pulldown": "Lat pulldown" },
};

const HEADER =
  "date,day,exercise,machine_setting,set_type,set_number,load_kg,load_basis,reps,rir,notes";

describe("parseCsv", () => {
  it("handles quoted fields with commas and escaped quotes", () => {
    expect(parseCsv('a,"b, c","say ""hi"""\r\n1,2,3\n')).toEqual([
      ["a", "b, c", 'say "hi"'],
      ["1", "2", "3"],
    ]);
  });
});

describe("canonicalExercise", () => {
  it("maps old names and grip rows to program.json names", () => {
    expect(canonicalExercise("Chest press", PROGRAM)).toBe("Flat chest press");
    expect(canonicalExercise("Lat pulldown, very-wide grip", PROGRAM)).toBe(
      "Lat pulldown",
    );
    expect(canonicalExercise("Seated row", PROGRAM)).toBe("Seated cable row");
    expect(canonicalExercise("Shoulder press", PROGRAM)).toBe("Shoulder press");
  });

  it("matches record ids loosely against program names", () => {
    expect(canonicalExercise("farmers carry", PROGRAM)).toBe("Farmer's carry");
    expect(canonicalExercise("pull ups", PROGRAM)).toBe("Pull-ups");
  });

  it("keeps names it does not know", () => {
    expect(canonicalExercise("Chest press")).toBe("Chest press");
  });
});

describe("parseProgram and buildSplit", () => {
  it("returns an empty program for bad JSON", () => {
    expect(parseProgram("not json")).toEqual({});
  });

  it("lists days Monday first and marks days without exercises as rest", () => {
    const split = buildSplit(parseProgram(JSON.stringify(PROGRAM)));
    expect(split.map((d) => [d.day, d.name, d.rest])).toEqual([
      ["monday", "Pull A", false],
      ["wednesday", "Rest day", true],
      ["sunday", "Push A", false],
    ]);
    expect(split[0]).toMatchObject({ dailyBlock: true, neck: true });
  });
});

describe("parseWorkoutLog", () => {
  const log = [
    HEADER,
    '2026-12-03,Thursday,"Lat pulldown, very-wide grip",,working,1.1,45,machine stack,5,0,',
    '2026-12-03,Thursday,"Lat pulldown, wide grip",,working,1.2,45,machine stack,4,0,',
    '2026-12-03,Thursday,"Lat pulldown, close grip",,working,1.3,45,machine stack,4,0,',
    "2026-12-03,Thursday,Seated knee raises,,working,1,bodyweight,bodyweight,50,0,",
    "2026-11-01,Sunday,Chest press,3,unspecified,1,18.75,machine stack,10,,",
    "2026-12-03,Thursday,Chest press,3,working,1,41.25,machine stack,8,0,",
    "2026-12-03,Thursday,Chest press,3,working,2,41.25,machine stack,9,0,",
  ].join("\n");
  const sets = parseWorkoutLog(log, PROGRAM);

  it("merges lat pulldown grip rows into one working set", () => {
    const pulldown = sets.filter((s) => s.exercise === "Lat pulldown");
    expect(pulldown).toHaveLength(1);
    expect(pulldown[0]).toMatchObject({ load: 45, reps: 13, setNumber: "1" });
  });

  it("keeps bodyweight loads as null", () => {
    const knee = sets.find((s) => s.exercise === "Seated knee raises");
    expect(knee?.load).toBeNull();
    expect(knee?.reps).toBe(50);
  });

  it("builds a per-session top-set series", () => {
    const chest = buildSeries(sets, PROGRAM).find(
      (s) => s.name === "Flat chest press",
    );
    expect(chest?.points).toEqual([
      {
        date: "2026-11-01",
        topLoad: 18.75,
        repsAtTop: 10,
        volume: 187.5,
        sets: 1,
      },
      {
        date: "2026-12-03",
        topLoad: 41.25,
        repsAtTop: 9,
        volume: 701.25,
        sets: 2,
      },
    ]);
  });

  it("orders charts by the split and skips bodyweight loads", () => {
    const more = parseWorkoutLog(
      [
        HEADER,
        "2026-11-01,Sunday,Calf raise,,working,1,40,machine stack,10,,",
        "2026-11-02,Monday,Calf raise,,working,1,45,machine stack,10,,",
        "2026-11-01,Sunday,Seated row,,working,1,40,machine stack,10,,",
        "2026-11-02,Monday,Seated row,,working,1,45,machine stack,10,,",
        "2026-11-01,Sunday,Pull-ups,,working,1,5,added weight,6,,",
        "2026-11-02,Monday,Pull-ups,,working,1,5,added weight,6,,",
      ].join("\n"),
      PROGRAM,
    );
    expect(buildSeries([...sets, ...more], PROGRAM).map((s) => s.name)).toEqual(
      ["Flat chest press", "Seated cable row", "Calf raise"],
    );
  });

  it("groups weeks starting on Sunday and fills empty weeks", () => {
    const weeks = buildWeekly(sets);
    expect(weeks.map((w) => w.weekStart)).toEqual([
      "2026-11-01",
      "2026-11-08",
      "2026-11-15",
      "2026-11-22",
      "2026-11-29",
    ]);
    expect(weeks[1]).toEqual({ weekStart: "2026-11-08", volume: 0, sets: 0 });
  });
});

describe("splitByProgram", () => {
  const program: GymProgram = {
    days: {
      monday: {
        exercises: ["Lat pulldown"],
        forearm: "Wrist curl",
        plyometric: "Push-up",
        isometric: ["Plank"],
      },
    },
  };
  const make = (name: string) => ({ name, loadBasis: "", points: [] });
  const all = ["Lat pulldown", "Wrist curl", "Push-up", "Plank", "Triceps"].map(
    make,
  );

  it("moves exercises the program dropped to retired", () => {
    const { current, retired } = splitByProgram(all, program, (s) => s.name);
    expect(current.map((s) => s.name)).toEqual([
      "Lat pulldown",
      "Wrist curl",
      "Push-up",
      "Plank",
    ]);
    expect(retired.map((s) => s.name)).toEqual(["Triceps"]);
  });

  it("keeps everything current when the program can't be read", () => {
    expect(splitByProgram(all, {}, (s) => s.name)).toEqual({
      current: all,
      retired: [],
    });
  });
});

describe("buildRecords and fromStart", () => {
  const program: GymProgram = {
    ...PROGRAM,
    site: { start_date: "2026-11-22", pr_min_reps: 10 },
  };
  const sets = parseWorkoutLog(
    [
      HEADER,
      "2026-11-01,Sunday,Chest press,3,working,1,50,machine stack,10,,",
      "2026-11-22,Sunday,Chest press,3,working,1,40,machine stack,12,,",
      "2026-11-29,Sunday,Chest press,3,working,1,45,machine stack,9,,",
      "2026-12-06,Sunday,Chest press,3,working,1,40,machine stack,13,,",
      "2026-11-23,Monday,Pull-ups,,working,1,,bodyweight,6,,",
      "2026-11-30,Monday,Pull-ups,,working,1,,bodyweight,7,,",
      "2026-11-24,Tuesday,Farmer's carry,,working,1,20,per hand,1,,",
    ].join("\n"),
    program,
  );

  it("drops rows before the start date", () => {
    expect(fromStart(sets, program).map((s) => s.date)).not.toContain(
      "2026-11-01",
    );
    expect(fromStart(sets)).toHaveLength(sets.length);
  });

  it("takes the heaviest load with enough reps, then the most reps", () => {
    const records = buildRecords(fromStart(sets, program), program);
    expect(records).toEqual([
      {
        exercise: "Flat chest press",
        type: "load_pr",
        load: "40",
        unit: "kg",
        reps: "13",
        date: "2026-12-06",
      },
      {
        exercise: "Pull-ups",
        type: "reps_pr",
        load: "",
        unit: "bodyweight",
        reps: "7",
        date: "2026-11-30",
      },
    ]);
  });
});

describe("parseWeights", () => {
  it("keeps one weight per date, the last row winning, oldest first", () => {
    expect(
      parseWeights(
        "date,day,weight_kg,notes\n2026-12-09,Wednesday,49.7,\n2026-12-07,Monday,49.6,\n2026-12-09,Wednesday,49.8,corrected\n2026-12-10,Thursday,,\n",
      ),
    ).toEqual([
      { date: "2026-12-07", kg: 49.6 },
      { date: "2026-12-09", kg: 49.8 },
    ]);
  });
});

describe("nutrition", () => {
  it("keeps one total per date, oldest first, and marks partial days", () => {
    expect(
      parseNutritionDays(
        "date,day,kcal,protein_g,carbs_g,fat_g,notes\n2026-12-09,Wednesday,3000,120,1,1,estimates\n\n2026-12-07,Monday,2600.5,130,1,1,partial: snacks not counted\n2026-12-09,Wednesday,3100,125,1,1,corrected\n2026-12-10,Thursday,,,,,\n",
      ),
    ).toEqual([
      { date: "2026-12-07", kcal: 2600.5, protein: 130, partial: true },
      { date: "2026-12-09", kcal: 3100, protein: 125, partial: false },
    ]);
  });

  it("reads a protein range or a single number", () => {
    const parse = (protein_g: unknown) =>
      parseNutritionTarget(
        JSON.stringify({ targets: { kcal: 3000, protein_g } }),
      );
    expect(parse([110, 120])).toEqual({
      kcal: 3000,
      proteinMin: 110,
      proteinMax: 120,
    });
    expect(parse(115)).toMatchObject({ proteinMin: 115, proteinMax: 115 });
    expect(parse(undefined)).toBeNull();
    expect(parseNutritionTarget("{}")).toBeNull();
  });
});

describe("trainingStats", () => {
  const sets = {
    "2026-11-22": 10,
    "2026-11-23": 12,
    "2026-11-24": 8,
    "2026-11-30": 6,
    "2026-12-01": 9,
    "2026-12-05": 14,
  };

  it("counts streaks, ignoring an unlogged today", () => {
    const s = trainingStats(sets, "2026-11-22", "2026-12-06");
    expect(s).toMatchObject({
      daysTrained: 6,
      daysTracked: 15,
      currentStreak: 1,
      longestStreak: 3,
      daysThisWeek: 0,
    });
    expect(s.avgSetsPerDay).toBeCloseTo(59 / 6);
  });

  it("counts this week from Sunday", () => {
    expect(trainingStats(sets, "2026-11-22", "2026-12-05").daysThisWeek).toBe(
      3,
    );
  });
});
