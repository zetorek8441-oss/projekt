import { SkeletonRows } from "@/components/fleet/primitives";

export default function Loading() {
  return (
    <div className="space-y-6">
      <div className="skeleton h-12 w-1/2" />
      <SkeletonRows rows={6} />
    </div>
  );
}
