import { FormRunner } from "@/components/respondent/FormRunner";

// Public, no-auth respondent experience reachable via the shareable link.
export default function PublicFormPage({ params }: { params: { id: string } }) {
  return <FormRunner formId={params.id} />;
}
