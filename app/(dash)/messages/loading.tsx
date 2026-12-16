import { MessageSquareText } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { Bone, SkeletonPage } from "@/components/Skeleton";

// The messages while they load: the search, the tabs, then the rows.
export default function Loading() {
  return (
    <SkeletonPage>
      <PageHeader
        icon={MessageSquareText}
        title="Messages"
        description="Everything sent with the Contact page's form, newest first. The team is emailed about each one at the Reply-to address in Settings; reply from there or from here, then mark it replied."
      />
      <Bone className="mb-4 h-18 rounded-2xl" />
      <div className="mb-5 flex gap-6 border-b border-ink/10 pb-3">
        {Array.from({ length: 4 }, (_, i) => (
          <Bone key={i} className="h-4 w-20" />
        ))}
      </div>
      <div className="divide-y divide-ink/8 rounded-2xl border border-ink/10 bg-white">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-4">
            <div className="flex-1 space-y-2">
              <Bone className="h-4 w-40" />
              <Bone className="h-3 w-72" />
            </div>
            <Bone className="h-5 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}
