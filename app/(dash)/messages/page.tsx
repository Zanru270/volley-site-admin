import type { Metadata } from "next";
import { MessageSquareText } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { appSupabase } from "@/lib/appSupabase";
import { Card, PageHeader } from "@/components/ui";
import MessagesList, { type ContactMessage } from "./MessagesList";

export const metadata: Metadata = { title: "Messages" };

const DESCRIPTION =
  "Everything sent with the Contact page's form, newest first. The team is emailed about each one at the Reply-to address in Settings; reply from there or from here, then mark it replied.";

/* The website's Contact form messages, read from the Volley app's project
   (lib/appSupabase.ts), where the website saves them. */
export default async function MessagesPage() {
  await requireAdmin();
  const app = appSupabase();
  const header = <PageHeader icon={MessageSquareText} title="Messages" description={DESCRIPTION} />;
  if (!app)
    return (
      <>
        {header}
        <Card title="Not connected yet">
          <p className="text-sm leading-relaxed text-ink/70">
            Messages are kept in the Volley app&rsquo;s database. Add its address and service role key to this
            admin&rsquo;s settings, then reload.
          </p>
        </Card>
      </>
    );
  const { data, error } = await app.from("contact_messages").select("*").order("created_at", { ascending: false });
  if (error)
    return (
      <>
        {header}
        <Card title="Not set up yet">
          <p className="text-sm leading-relaxed text-ink/70">
            The Volley app&rsquo;s database needs its messages table first: run its migration{" "}
            <code className="rounded bg-bone px-1">028_website_contact_messages.sql</code> once, in Supabase&rsquo;s SQL
            editor for that project. Until then the Contact form can&rsquo;t save anything.
          </p>
        </Card>
      </>
    );
  return (
    <>
      {header}
      <MessagesList messages={data as ContactMessage[]} />
    </>
  );
}
