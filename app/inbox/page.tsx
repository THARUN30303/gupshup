import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { InboxWorkspace } from "@/components/inbox/InboxWorkspace";

export const dynamic = "force-dynamic";

export default async function InboxPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return <InboxWorkspace agentEmail={user.email ?? "Support Agent"} />;
}
