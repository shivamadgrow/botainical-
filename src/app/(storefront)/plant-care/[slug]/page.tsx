import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getPlantCareArticleBySlug } from "@/lib/services/catalogue.service";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/plant-care/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPlantCareArticleBySlug(slug);
  if (!article) return { title: "Guide Not Found" };
  return {
    title: article.title,
    description: article.excerpt,
    alternates: { canonical: `/plant-care/${article.slug}` },
  };
}

export default async function PlantCareArticlePage({
  params,
}: PageProps<"/plant-care/[slug]">) {
  const { slug } = await params;
  const article = await getPlantCareArticleBySlug(slug);
  if (!article) notFound();

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link
        href="/plant-care"
        className="text-xs font-semibold text-[#356B45] hover:text-[#173D2B]"
      >
        ← Back to all plant care guides
      </Link>
      <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-[#356B45]">
        {article.category} • {article.readMinutes} min read
      </p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-[#173D2B] sm:text-4xl">
        {article.title}
      </h1>
      <p className="mt-3 text-base text-[#777F75]">{article.excerpt}</p>

      <div className="relative mt-8 aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#E5E9E1]">
        <Image
          src={article.imageUrl}
          alt={article.title}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 768px"
          className="object-cover"
        />
      </div>

      <div className="mt-8 space-y-4 text-base leading-relaxed text-[#202820]">
        <p>{article.content}</p>
        <p>
          Need tailored advice for your balcony orientation or indoor lighting?
          Write to our nursery horticulturists at{" "}
          <span className="font-semibold text-[#173D2B]">
            care@vanaurancr.in
          </span>{" "}
          with a photo of your space.
        </p>
      </div>
    </article>
  );
}
