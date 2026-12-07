import { FilePreview } from "@/components/file-preview";
import { InstallHint, PullToRefresh } from "@/components/gestures";
import { MeProvider } from "@/components/me";
import { Offline } from "@/components/offline";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="tb-app mx-auto min-h-dvh max-w-[480px] md:max-w-none">
      <Offline />
      <PullToRefresh />
      <InstallHint />
      <MeProvider>{children}</MeProvider>
      <FilePreview />
    </div>
  );
}
