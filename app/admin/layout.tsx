export const metadata = { title: "Admin" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-white text-base text-zinc-950 [color-scheme:light] [&_h1]:[font-family:var(--font-inter),system-ui] [&_h2]:[font-family:var(--font-inter),system-ui]">
      {children}
    </div>
  );
}
