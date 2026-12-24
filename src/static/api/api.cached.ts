import { shared } from "@/lib/sharedData";
import {
  certificatesAPI,
  experiencesAPI,
  projectsAPI,
  TimelineAPI,
  volunteerAPI,
} from "./api.request";
import type { ApiResponse } from "./api.types";

/**
 * Backend data shared by every visitor.
 *
 * Pages that are rendered per request (they read the page number or the device
 * type) take their data from here, so the backend is not asked on every visit.
 * Each list is saved whole and cut into pages afterwards: page numbers from the
 * address never reach the cache key, so made-up ones cannot cause backend calls.
 *
 * Server only: client components use api.request.
 */

const BATCH_SIZE = 100; // the backend falls back to 15 for anything larger

interface Batch<T> {
  items: T[];
  total: number;
}

export async function loadAll<T>(
  loadBatch: (page: number, limit: number) => Promise<Batch<T>>,
): Promise<T[]> {
  const first = await loadBatch(1, BATCH_SIZE);
  const batches = Math.ceil(first.total / BATCH_SIZE);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, batches - 1) }, (_, i) =>
      loadBatch(i + 2, BATCH_SIZE),
    ),
  );
  return [first, ...rest].flatMap((batch) => batch.items);
}

export function unwrap<T>(response: ApiResponse<T>, what: string): T {
  if (response.status !== 200 || !response.data) {
    throw new Error(`The backend returned no ${what}`);
  }
  return response.data;
}

export function pageOf<T>(items: T[], requested: number, perPage: number) {
  const page = Math.max(1, Math.trunc(requested) || 1);
  const totalPages = Math.max(1, Math.ceil(items.length / perPage));
  const start = (page - 1) * perPage;
  return {
    items: items.slice(start, start + perPage),
    totalPages,
    hasNext: page < totalPages,
    hasPrevious: page > 1,
  };
}

export const getSharedProjects = shared("projects", () =>
  loadAll(async (page, limit) => {
    const data = unwrap(
      await projectsAPI.getAllProjects(page, limit),
      "projects",
    );
    return { items: data.projects ?? [], total: data.total };
  }),
);

export const getSharedExperiences = shared("experiences", () =>
  loadAll(async (page, limit) => {
    const data = unwrap(
      await experiencesAPI.getAllExperiences(page, limit),
      "experiences",
    );
    return { items: data.experiences ?? [], total: data.total };
  }),
);

export const getSharedCertificates = shared("certificates", () =>
  loadAll(async (page, limit) => {
    const data = unwrap(
      await certificatesAPI.getAllCertificates(page, limit),
      "certificates",
    );
    return { items: data.certifications ?? [], total: data.total };
  }),
);

export const getSharedVolunteers = shared("volunteers", () =>
  loadAll(async (page, limit) => {
    const data = unwrap(
      await volunteerAPI.getAllVolunteers(page, limit),
      "volunteer experiences",
    );
    return { items: data.volunteer_experiences ?? [], total: data.total };
  }),
);

export const getSharedTimeline = shared("timeline", async () =>
  unwrap(await TimelineAPI.getAllEndpoints(), "timeline"),
);
