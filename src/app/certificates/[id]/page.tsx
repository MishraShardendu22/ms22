import { notFound } from "next/navigation";
import { TrackDetailView } from "@/component/Analytics/TrackDetailView";
import { DetailTreeView } from "@/component/DetailTree";
import {
  certificatesAPI,
  getCachedCertificateById,
  projectsAPI,
} from "@/static/api/api.request";
import type { Project } from "@/static/api/api.types";
import { normalizeCertificate } from "@/utils/detailNormalizers";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const response = await certificatesAPI.getAllCertificates(1, 100);
    const certificates = response.data?.certifications || [];
    return certificates
      .map((cert) => ({ id: String(cert.inline?.id) }))
      .filter((item) =>
        Boolean(item.id && item.id !== "undefined" && item.id !== "null"),
      );
  } catch (error) {
    console.error("Error generating static params for certificates:", error);
    return [];
  }
}

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function CertificateDetailPage({ params }: PageProps) {
  const { id } = await params;

  const response = await getCachedCertificateById(id);

  if (response.status === 404 || !response.data) {
    notFound();
  }

  if (response.status !== 200) {
    throw new Error(`Failed to load certificate ${id}: ${response.status}`);
  }

  const certificate = response.data;

  let resolvedProjects: Project[] = [];
  if (certificate.projects && certificate.projects.length > 0) {
    try {
      const { projects } = await projectsAPI.getProjectsByIds(
        certificate.projects,
      );
      resolvedProjects = projects;
    } catch {
      // Keep certificate page indexable even when related project lookups fail.
      resolvedProjects = [];
    }
  }

  const treeData = normalizeCertificate(certificate, resolvedProjects);

  return (
    <main className="flex-1 min-h-screen bg-transparent">
      <DetailTreeView data={treeData} />
      <TrackDetailView kind="certificate" id={id} title={treeData.title} />
    </main>
  );
}
