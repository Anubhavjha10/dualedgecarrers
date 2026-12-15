import { redirect } from "next/navigation";
import { buildStudentRouteRedirectUrl } from "@/lib/config/portal-links";

export default async function StudentPortalRedirectPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  redirect(buildStudentRouteRedirectUrl(slug, query));
}
