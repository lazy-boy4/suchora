import { ProductEditorClient } from "@/components/admin/ProductEditorClient";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProductEditorClient productId={id} />;
}
