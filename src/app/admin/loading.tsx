import { LoadingSpinner } from "@/components/loading-spinner";

export default function AdminLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-tint">
      <LoadingSpinner label="Loading admin..." />
    </div>
  );
}
