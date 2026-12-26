import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export default function ShopLoading() {
  return (
    <div className="min-h-screen dark">
      <Header />
      <main className="pt-20">
        <section className="py-20 lg:py-28 bg-midnight-surface border-b border-bronze/15">
          <div className="container mx-auto px-4 lg:px-8 space-y-6 animate-pulse">
            <div className="h-3 w-32 bg-background/40" />
            <div className="h-14 w-80 max-w-full bg-background/40" />
            <div className="h-4 w-96 max-w-full bg-background/40" />
          </div>
        </section>
        <section className="py-16 bg-background">
          <div className="container mx-auto px-4 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-12 animate-pulse">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-4">
                <div className="aspect-[3/4] bg-midnight-surface" />
                <div className="h-3 w-20 mx-auto bg-midnight-surface" />
                <div className="h-6 w-40 mx-auto bg-midnight-surface" />
                <div className="h-4 w-24 mx-auto bg-midnight-surface" />
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
