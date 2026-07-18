import { Builder } from "@/components/builder/Builder";

export default function EditFormPage({ params }: { params: { id: string } }) {
  return <Builder formId={params.id} />;
}
