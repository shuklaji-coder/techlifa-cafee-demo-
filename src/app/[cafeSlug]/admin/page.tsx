import { Metadata } from "next";
import { notFound } from "next/navigation";
import { StaffAuthGate } from "@/components/owner/StaffAuthGate";
import { AdminDashboard } from "@/components/owner/AdminDashboard";
import { isValidCafeSlug } from "@/lib/cafe-slugs";
import { loadServerCafeBundle } from "@/lib/server-cafe";

interface CafeAdminPageProps {
  params: Promise<{ cafeSlug: string }>;
}

export async function generateMetadata({
  params,
}: CafeAdminPageProps): Promise<Metadata> {
  const { cafeSlug } = await params;
  if (!isValidCafeSlug(cafeSlug)) {
    return { title: "Not Found" };
  }
  const { cafe } = await loadServerCafeBundle(cafeSlug);
  return {
    title: `${cafe.name} · Cafe Admin Studio`,
    description:
      "Manage menu items, stock toggles, cafe branding skins, and print-ready table QR cards.",
  };
}

export default async function CafeAdminPage({ params }: CafeAdminPageProps) {
  const { cafeSlug } = await params;
  if (!isValidCafeSlug(cafeSlug)) {
    notFound();
  }

  return (
    <StaffAuthGate
      cafeSlug={cafeSlug}
      title="Cafe Admin Studio"
      subtitle={`Managing /${cafeSlug} · Menu CMS, branding & QR cards`}
    >
      <AdminDashboard cafeSlug={cafeSlug} />
    </StaffAuthGate>
  );
}
