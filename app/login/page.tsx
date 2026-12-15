import { redirect } from "next/navigation";

export default async function LoginRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const params = await searchParams;
  const target = new URL("https://students.dualedgecareers.com/login");

  if (params.redirect) {
    const redirectUrl = params.redirect.startsWith("/")
      ? `https://dualedgecareers.com${params.redirect}`
      : params.redirect;
    target.searchParams.set("redirect", redirectUrl);
  }

  redirect(target.toString());
}
