import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { getPublishedPlantCareArticles } from "@/lib/services/catalogue.service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Plant Care Guides for Delhi NCR",
  description:
    "Seasonal watering, summer heat protection, and repotting guides tailored to Delhi NCR homes and balconies.",
  alternates: { canonical: "/plant-care" },
};

export default async function PlantCareIndexPage() {
  const articles = await getPublishedPlantCareArticles();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#356B45]">
          Botanical Library
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[#173D2B] sm:text-4xl">
          Delhi NCR Plant Care Guides
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#777F75]">
          North India experiences extreme summer heat, monsoon humidity, and
          crisp winter nights. Our horticulturists share practical care notes
          built specifically for NCR balconies and apartments.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {articles.map((article) => (
          <Link
            key={article.id}
            href={`/plant-care/${article.slug}`}
            className="group overflow-hidden rounded-lg border border-[#E5E9E1] bg-white transition-shadow hover:shadow-md"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F4F0E6]">
              <Image
                src={article.imageUrl}
                alt={article.title}
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div className="p-5">
              <p className="text-xs font-semibold text-[#356B45]">
                {article.category} • {article.readMinutes} min read
              </p>
              <h2 className="mt-2 font-serif text-xl font-semibold text-[#173D2B] group-hover:text-[#356B45]">
                {article.title}
              </h2>
              <p className="mt-2 text-sm text-[#777F75]">{article.excerpt}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
