import { Settings } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { Bone, SkeletonPage } from "@/components/Skeleton";

// The settings while they load: the Sending card, then Waitlist notices.
export default function Loading() {
  return (
    <SkeletonPage>
      <PageHeader
        icon={Settings}
        title="Settings"
        description="Who the website's and the admin's emails come from, where replies go, and who on the team hears about the waitlist."
      />
      <div className="space-y-8">
        <section className="rounded-2xl border border-ink/10 bg-white p-5 md:p-7">
          <Bone className="h-4 w-24" />
          <Bone className="mt-2 mb-6 h-4 w-80" />
          <div className="grid gap-5 md:grid-cols-2">
            <Bone className="h-16 rounded-lg" />
            <Bone className="h-16 rounded-lg" />
            <Bone className="h-16 rounded-lg md:col-span-2" />
          </div>
        </section>
        <section className="rounded-2xl border border-ink/10 bg-white p-5 md:p-7">
          <Bone className="h-4 w-36" />
          <Bone className="mt-2 mb-6 h-4 w-96" />
          <Bone className="h-11 rounded-lg" />
        </section>
      </div>
    </SkeletonPage>
  );
}
