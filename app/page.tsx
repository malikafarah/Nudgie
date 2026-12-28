import { Nudgie } from "@/components/Nudgie";

export default function Home() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-sm content-center p-6">
      <Nudgie className="w-20" />
      <h1 className="text-5xl">Nudgie</h1>
      <p className="mt-2">Coming soon.</p>
    </main>
  );
}
