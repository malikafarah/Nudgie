import { AuthGate } from "@/components/AuthGate";
import { AutoPlanner } from "@/components/AutoPlanner";
import { DataProvider } from "@/components/DataProvider";
import { Nav } from "@/components/Nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <DataProvider>
        <AutoPlanner />
        <Nav />
        <main className="max-w-5xl px-4 pt-6 pb-28 md:ml-56 md:px-10 md:pb-12">
          {children}
        </main>
      </DataProvider>
    </AuthGate>
  );
}
