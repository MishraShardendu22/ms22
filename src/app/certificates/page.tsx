import type { Metadata } from "next";
import { EmptyState, ListCard, ServerPageHeader } from "@/component/Section";
import { generatePageMetadata } from "@/lib/metadata";
import { getSharedCertificates, pageOf } from "@/static/api/api.cached";
import type { Certificate } from "@/static/api/api.types";
import { PAGE_ITEMS_PER_PAGE } from "@/static/pagination";

export const revalidate = 3600;

const CERTIFICATES_METADATA = {
  title: "Certifications & Achievements",
  description:
    "Professional certifications, technical credentials, and achievements in software development. View my verified skills and qualifications in programming, cloud technologies, and software engineering.",
  path: "/certificates",
  keywords: [
    "certifications",
    "achievements",
    "professional credentials",
    "technical certifications",
    "developer certifications",
    "programming certificates",
    "cloud certifications",
    "verified skills",
  ],
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string }> | { page?: string };
}): Promise<Metadata> {
  const params = searchParams ? await searchParams : undefined;
  const pageNum = Number.parseInt(params?.page || "1", 10);
  const isPaginated = !Number.isNaN(pageNum) && pageNum > 1;
  return generatePageMetadata({
    ...CERTIFICATES_METADATA,
    noIndex: isPaginated,
  });
}

interface PageProps {
  searchParams: Promise<{
    page?: string;
    filter?: string;
  }>;
}

async function CertificatesContent({ searchParams }: PageProps) {
  const params = await searchParams;
  const currentPage = Math.max(1, Number.parseInt(params.page || "1", 10));

  let certificates: Certificate[] = [];
  let totalPages = 1;
  let total = 0;

  try {
    const all = await getSharedCertificates();
    total = all.length;
    ({ items: certificates, totalPages } = pageOf(
      all,
      currentPage,
      PAGE_ITEMS_PER_PAGE,
    ));
  } catch (error) {
    console.error("Error fetching certificates:", error);
  }

  return (
    <div className="w-full relative z-10">
      {/* Server-rendered Header with Link-based pagination */}
      <ServerPageHeader
        title="Certifications & Awards"
        theme="purple"
        currentPage={currentPage}
        totalPages={totalPages}
        basePath="/certificates"
        resultCount={total}
        resultLabel="certifications"
      />

      {/* Certificates List Surface */}
      {certificates.length > 0 ? (
        <div className="bg-[#161311] border border-[#2f2923] rounded-2xl overflow-hidden divide-y divide-[#2f2923] shadow-xl">
          {certificates.map((certificate) => {
            const certificateId = certificate.inline?.id;
            if (!certificateId) return null;
            const dateRange = certificate.issue_date
              ? certificate.expiry_date
                ? `${certificate.issue_date} - ${certificate.expiry_date}`
                : `Issued: ${certificate.issue_date}`
              : undefined;

            const links: Array<{ label: string; url: string }> = [];
            if (certificate.certificate_url) {
              links.push({
                label: "View Certificate",
                url: certificate.certificate_url,
              });
            }

            return (
              <ListCard
                key={certificateId}
                id={certificateId}
                href={`/certificates/${certificateId}`}
                theme="purple"
                title={certificate.title}
                subtitle={certificate.issuer}
                description={certificate.description}
                dateRange={dateRange}
                technologies={certificate.skills}
                links={links}
                maxTechDisplay={5}
              />
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No certifications found"
          description="No certifications available at the moment"
          theme="purple"
        />
      )}
    </div>
  );
}

export default async function CertificatesPage({ searchParams }: PageProps) {
  return (
    <main className="flex-1 min-h-screen bg-transparent relative">
      <div className="container mx-auto px-4 py-6 relative z-10 max-w-7xl">
        <CertificatesContent searchParams={searchParams} />
      </div>
    </main>
  );
}
