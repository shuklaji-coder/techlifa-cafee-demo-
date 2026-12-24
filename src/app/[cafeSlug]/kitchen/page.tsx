import { Metadata } from "next";
import { notFound } from "next/navigation";
import { StaffAuthGate } from "@/components/owner/StaffAuthGate";
import { KitchenBoard } from "@/components/owner/KitchenBoard";
import { isValidCafeSlug } from "@/lib/cafe-slugs";
import { loadServerCafeBundle } from "@/lib/server-cafe";

interface CafeKitchenPageProps {
  params: Promise<{ cafeSlug: string }>;
}

export async function generateMetadata({
  params,
}: CafeKitchenPageProps): Promise<Metadata> {
  const { cafeSlug } = await params;
  if (!isValidCafeSlug(cafeSlug)) {
    return { title: "Not Found" };
  }
  const { cafe } = await loadServerCafeBundle(cafeSlug);
  return {
    title: `${cafe.name} · Live Kitchen Display`,
    description: "Real-time cafe kitchen order board with instant status updates.",
  };
}

export default async function CafeKitchenPage({
  params,
}: CafeKitchenPageProps) {
  const { cafeSlug } = await params;
  if (!isValidCafeSlug(cafeSlug)) {
    notFound();
  }

  return (
    <StaffAuthGate
      cafeSlug={cafeSlug}
      title="Kitchen Display"
      subtitle={`Live ticket board for /${cafeSlug}`}
    >
      <KitchenBoard cafeSlug={cafeSlug} />
    </StaffAuthGate>
  );
}
