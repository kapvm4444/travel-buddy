import { LoginForm } from "../ui";

export default function AdminLogin() {
  return (
    <div className="px-4 pt-16">
    <main className="mx-auto max-w-sm rounded-xl border border-zinc-200 p-6 shadow-xs">
      <h1 className="mb-4 text-xl font-semibold">Admin sign in</h1>
      <LoginForm />
    </main>
    </div>
  );
}
