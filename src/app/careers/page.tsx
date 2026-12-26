import Image from "next/image";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { buttonVariants } from "@/components/ui/button";
import { MapPin, Briefcase, ArrowRight } from "lucide-react";

interface JobListing {
  id: string | number;
  title: string;
  department: string;
  location: string;
  type: string;
}

const jobs: JobListing[] = [];

const values = [
  {
    title: "Craftsmanship",
    description:
      "Attention to detail in every customer conversation, bottle check, and parcel.",
  },
  {
    title: "Curiosity",
    description:
      "A genuine interest in perfumery, hospitality, and modern Bangladeshi retail.",
  },
  {
    title: "Integrity",
    description:
      "Clear ownership, honest communication, and pride in dependable service.",
  },
];

export default function CareersPage() {
  return (
    <div className="min-h-screen dark">
      <Header />
      <main className="pt-20">
        <section className="py-24 lg:py-32 bg-card">
          <div className="container mx-auto px-4 lg:px-8 text-center">
            <p className="text-xs font-sans-luxury uppercase tracking-[0.35em] text-bronze mb-4">
              Join Our Team
            </p>
            <h1 className="font-display text-4xl md:text-6xl font-medium mb-6">
              Careers at Suchora
            </h1>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
              We collaborate with thoughtful storytellers, retail advisors, and
              operations specialists who care about fine fragrance and
              hospitality.
            </p>
          </div>
        </section>

        <section className="py-16 lg:py-24 bg-background">
          <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
            <div className="text-center mb-12">
              <h2 className="font-display text-3xl font-medium mb-4">
                What We Value
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                Our day-to-day standards guide how we serve customers and work
                together.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {values.map((value) => (
                <div
                  key={value.title}
                  className="p-6 border border-border bg-card"
                >
                  <h3 className="font-display text-xl font-medium mb-3">
                    {value.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {value.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 lg:py-24 bg-card">
          <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="font-display text-3xl font-medium mb-6">
                  Working With Us
                </h2>
                <div className="space-y-5">
                  <div>
                    <h3 className="font-medium mb-1">
                      Focused Team Environment
                    </h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      Direct collaboration across product curation, e-commerce
                      operations, and clienteling without rigid bureaucracy.
                    </p>
                  </div>
                  <div>
                    <h3 className="font-medium mb-1">Fragrance Education</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      Hands-on training on scent families, raw notes, and
                      personal consultation techniques.
                    </p>
                  </div>
                  <div>
                    <h3 className="font-medium mb-1">Team Allowance</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      Staff discounts across released editions and previews of
                      upcoming launches.
                    </p>
                  </div>
                </div>
              </div>
              <div className="relative aspect-[4/3] bg-muted border border-bronze/20 overflow-hidden">
                <Image
                  src="/images/product-midnight.jpg"
                  alt="Suchora Midnight fragrance display"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 lg:py-24 bg-background">
          <div className="container mx-auto px-4 lg:px-8">
            <h2 className="font-display text-3xl font-medium mb-12 text-center">
              Open Positions
            </h2>

            <div className="max-w-4xl mx-auto space-y-4">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="bg-card border border-border p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-accent/50 transition-colors group"
                >
                  <div>
                    <h3 className="font-display text-lg font-medium mb-2">
                      {job.title}
                    </h3>
                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Briefcase className="h-4 w-4" aria-hidden="true" />
                        {job.department}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="h-4 w-4" aria-hidden="true" />
                        {job.location}
                      </span>
                      <span>{job.type}</span>
                    </div>
                  </div>
                  <Link
                    href={`/contact?subject=${encodeURIComponent(`Application: ${job.title}`)}`}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className: "gap-2 self-start md:self-center",
                    })}
                  >
                    Apply Now
                    <ArrowRight
                      className="h-4 w-4 group-hover:translate-x-1 transition-transform"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              ))}
            </div>

            {jobs.length === 0 && (
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-6">
                  No scheduled openings right now, though we welcome
                  introductions year-round.
                </p>
                <Link
                  href="/contact?subject=General%20Career%20Application"
                  className={buttonVariants({
                    variant: "outline",
                    size: "default",
                  })}
                >
                  Submit General Application
                </Link>
              </div>
            )}
          </div>
        </section>

        <section className="py-16 lg:py-24 bg-card">
          <div className="container mx-auto px-4 lg:px-8 text-center max-w-2xl">
            <h2 className="font-display text-3xl font-medium mb-4">
              Don&apos;t See Your Role?
            </h2>
            <p className="text-muted-foreground mb-8">
              Share a note about your background through our contact desk and we
              will keep it on file as the team grows.
            </p>
            <Link
              href="/contact?subject=Career%20Portfolio%20%26%20Resume"
              className={buttonVariants({ variant: "luxury", size: "lg" })}
            >
              Submit Your Resume
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
