import { CollectionEditorClient } from "@/components/admin/CollectionEditorClient";

export default async function EditCollectionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CollectionEditorClient collectionId={id} />;
}
