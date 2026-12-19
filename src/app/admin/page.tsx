import { Metadata } from "next";
import { StaffAuthGate } from "@/components/owner/StaffAuthGate";
import { AdminDashboard } from "@/components/owner/AdminDashboard";

export const metadata: Metadata = {
  title: "Cafe Admin & QR Studio · Cafewala by Techlifa",
  description:
    "Manage menu items, stock toggles, cafe branding skins, and print-ready table QR cards.",
};

export default function AdminPage() {
  return (
    <StaffAuthGate
      title="Cafe Admin Studio"
      subtitle="Menu CMS, branding skins & print-ready table QR cards"
    >
      <AdminDashboard />
    </StaffAuthGate>
  );
}
