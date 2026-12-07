import { TripProvider } from "@/components/trip";

export default function TripLayout({ children }: { children: React.ReactNode }) {
  return <TripProvider>{children}</TripProvider>;
}
