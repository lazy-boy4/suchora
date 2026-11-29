"use client";

import { useRouter } from "next/navigation";
import { DiscountFormModal } from "@/components/admin/DiscountFormModal";

export default function NewDiscountPage() {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <DiscountFormModal
        open={true}
        onOpenChange={(open) => {
          if (!open) router.push("/admin/discounts");
        }}
        onSuccess={() => router.push("/admin/discounts")}
      />
    </div>
  );
}
