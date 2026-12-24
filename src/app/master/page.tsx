import { Metadata } from "next";
import { StaffAuthGate } from "@/components/owner/StaffAuthGate";
import { MasterDashboard } from "@/components/owner/MasterDashboard";

export const metadata: Metadata = {
  title: "Multi-Cafe Control Hub · Techlifa Technologies",
  description:
    "Create, launch, and manage multiple client cafes from one central Techlifa QR studio.",
};

export default function MasterPage() {
  return (
    <StaffAuthGate
      requireSuperAdmin
      title="Techlifa Multi-Cafe Hub"
      subtitle="Launch new cafes & jump to any cafe's Menu, Admin, or Kitchen"
    >
      <MasterDashboard />
    </StaffAuthGate>
  );
}
