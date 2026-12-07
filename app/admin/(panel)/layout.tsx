import { requireAdmin } from "@/lib/admin-auth";
import { Shell } from "../sidebar";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin(); // every page and action checks again
  return <Shell>{children}</Shell>;
}
