import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export default function CollectionsLoading() {
  return (
    <div className="min-h-screen dark">
      <Header />
      <main className="pt-20">
        <section className="py-20 lg:py-28 bg-midnight-surface border-b border-bronze/15">
          <div className="container mx-auto px-4 lg:px-8 space-y-6 text-center animate-pulse">
            <div className="h-3 w-40 mx-auto bg-background/40" />
            <div className="h-14 w-72 mx-auto max-w-full bg-background/40" />
          </div>
        </section>
        <section className="py-16 bg-background">
          <div className="container mx-auto px-4 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8 animate-pulse">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[4/5] bg-midnight-surface border border-bronze/15"
              />
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
