import { Metadata } from "next";
import { StaffAuthGate } from "@/components/owner/StaffAuthGate";
import { KitchenBoard } from "@/components/owner/KitchenBoard";

export const metadata: Metadata = {
  title: "Live Kitchen Display · Cafewala by Techlifa",
  description: "Real-time cafe kitchen order board with instant status updates.",
};

export default function KitchenPage() {
  return (
    <StaffAuthGate
      title="Kitchen Display"
      subtitle="Live order tickets, sound alerts & one-tap status progression"
    >
      <KitchenBoard />
    </StaffAuthGate>
  );
}
