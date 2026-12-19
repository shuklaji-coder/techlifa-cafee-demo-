import { Metadata } from "next";
import { notFound } from "next/navigation";
import { MenuExperience } from "@/components/customer/MenuExperience";
import { loadServerCafeBundle } from "@/lib/server-cafe";

interface CafePageProps {
  params: Promise<{ cafeSlug: string }>;
  searchParams: Promise<{ table?: string }>;
}

const RESERVED_SLUGS = new Set(["api", "kitchen", "admin", "offline"]);

export async function generateMetadata({
  params,
  searchParams,
}: CafePageProps): Promise<Metadata> {
  const { cafeSlug } = await params;
  if (cafeSlug.includes(".") || RESERVED_SLUGS.has(cafeSlug)) {
    return { title: "Not Found" };
  }
  const { table } = await searchParams;
  const { cafe } = await loadServerCafeBundle(cafeSlug);
  const tableNo = table?.trim() || "";
  return {
    title: tableNo ? `${cafe.name} · Table ${tableNo} Menu` : `${cafe.name} · Digital Menu`,
    description: cafe.tagline,
  };
}

export default async function CafeMenuPage({
  params,
  searchParams,
}: CafePageProps) {
  const { cafeSlug } = await params;
  if (cafeSlug.includes(".") || RESERVED_SLUGS.has(cafeSlug)) {
    notFound();
  }
  const { table } = await searchParams;
  const tableNumber = table?.trim() || "";
  const { cafe, categories, items } = await loadServerCafeBundle(cafeSlug);

  return (
    <MenuExperience
      initialCafe={cafe}
      initialCategories={categories}
      initialItems={items}
      tableNumber={tableNumber}
    />
  );
}
