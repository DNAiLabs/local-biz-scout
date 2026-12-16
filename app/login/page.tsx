import LoginForm from "./LoginForm";
export const metadata = { title: "Sign in · Local Biz Scout", robots: { index: false } };
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  const next = sp.next && sp.next.startsWith("/dashboard") ? sp.next : "/dashboard";
  return <LoginForm next={next} />;
}
