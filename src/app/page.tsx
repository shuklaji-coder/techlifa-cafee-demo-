import { Metadata } from "next";
import { MenuExperience } from "@/components/customer/MenuExperience";
import { loadServerCafeBundle } from "@/lib/server-cafe";
import { DEFAULT_CAFE_SLUG } from "@/lib/firebase/config";

interface HomePageProps {
  searchParams: Promise<{ table?: string }>;
}

export async function generateMetadata({
  searchParams,
}: HomePageProps): Promise<Metadata> {
  const { table } = await searchParams;
  const { cafe } = await loadServerCafeBundle(DEFAULT_CAFE_SLUG);
  const tableNo = table?.trim() || "";
  return {
    title: tableNo ? `${cafe.name} · Table ${tableNo} Menu` : `${cafe.name} · Digital Menu`,
    description: cafe.tagline,
  };
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const { table } = await searchParams;
  const tableNumber = table?.trim() || "";
  const { cafe, categories, items } =
    await loadServerCafeBundle(DEFAULT_CAFE_SLUG);

  return (
    <MenuExperience
      initialCafe={cafe}
      initialCategories={categories}
      initialItems={items}
      tableNumber={tableNumber}
    />
  );
}
