import { ResultsView } from "@/components/results/ResultsView";

export default function ResultsPage({ params }: { params: { id: string } }) {
  return <ResultsView formId={params.id} />;
}
