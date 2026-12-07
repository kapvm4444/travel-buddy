// shadcn default look (zinc, black and white) for the admin panel only (D-062).

export const btn =
  "inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md border border-zinc-200 bg-white px-3 text-sm font-medium shadow-xs hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-zinc-950";
export const btnPrimary =
  "inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md bg-zinc-900 px-3 text-sm font-medium text-white shadow-xs hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-zinc-950";
export const input =
  "h-9 min-w-0 rounded-md border border-zinc-200 bg-white px-3 text-sm shadow-xs focus-visible:outline-2 focus-visible:outline-zinc-950";

export const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

export function PageTitle({ title, text }: { title: string; text?: string }) {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {text && <p className="text-sm text-zinc-500">{text}</p>}
    </div>
  );
}

export function Panel({ title, text, children }: { title?: string; text?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-zinc-200 bg-white shadow-xs">
      {title && (
        <header className="border-b border-zinc-200 px-4 py-3">
          <h2 className="font-semibold">{title}</h2>
          {text && <p className="text-sm text-zinc-500">{text}</p>}
        </header>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs">
      <p className="text-sm font-medium text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
      {hint && <p className="text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

export function Table({ head, children, empty }: { head: string[]; children: React.ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-200">
            {head.map((h) => (
              <th key={h} className="h-10 px-4 font-medium whitespace-nowrap text-zinc-500">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:px-4 [&_td]:py-3 [&_td]:align-middle [&_tr]:border-b [&_tr]:border-zinc-200 [&_tr:hover]:bg-zinc-50 [&_tr:last-child]:border-0">
          {children}
        </tbody>
      </table>
      {empty && <p className="p-4 text-sm text-zinc-500">Nothing here yet.</p>}
    </div>
  );
}

export function Badge({ children, tone = "plain" }: { children: React.ReactNode; tone?: "plain" | "dark" | "red" }) {
  const tones = { plain: "border-zinc-200 text-zinc-700", dark: "border-zinc-900 bg-zinc-900 text-white", red: "border-red-600 bg-red-600 text-white" };
  return <span className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${tones[tone]}`}>{children}</span>;
}
