import { redirect } from "next/navigation";

import { ReviewsDashboard } from "@/components/admin/ReviewsDashboard";
import { isAdminPageSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  if (!(await isAdminPageSession())) redirect("/admin/login");
  return <ReviewsDashboard />;
}
