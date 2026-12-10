import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  Cloud,
  Droplets,
  Heart,
  SlidersHorizontal,
  Sprout,
  Wind,
  X,
} from "lucide-react";
import {
  getPublishedCategories,
  getPublishedPlantCareArticles,
  getPublishedProducts,
} from "@/lib/services/catalogue.service";
import { ProductCard } from "@/components/storefront/product-card";
import { formatINR } from "@/lib/utils";
import { NewsletterForm } from "@/components/storefront/newsletter-form";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, products, articles] = await Promise.all([
    getPublishedCategories(),
    getPublishedProducts(),
    getPublishedPlantCareArticles(),
  ]);

  // Showcase the exact 4 Botanic Home collection plants first if present
  const preferredOrder = [
    "rubber-plant-burgundy-ficus",
    "monstera-deliciosa-indoor-plant",
    "heartleaf-philodendron-hanging-plant",
    "crassula-ovata-jade-gifting-plant",
  ];
  const sortedCollection = [...products].sort((a, b) => {
    const ia = preferredOrder.indexOf(a.slug);
    const ib = preferredOrder.indexOf(b.slug);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return 0;
  });
  const ourCollection = sortedCollection.slice(0, 4);
  const plantOfMonth =
    products.find((p) => p.slug === "monstera-deliciosa-indoor-plant") ??
    products[0];

  return (
    <div className="flex flex-col bg-gradient-to-b from-white via-[#F1F7EC] to-[#F1F7EC] overflow-x-hidden">
      {/* Desktop Hero (Exact Botanic Home Figma Layout) */}
      <section className="relative mx-auto hidden w-full max-w-[1200px] items-center justify-between px-10 lg:flex lg:h-[610px]">
        {/* Green Stats Band (.band) */}
        <div className="font-serif absolute bottom-5 left-[20%] right-[calc(50%-50vw)] z-[1] flex h-[125px] items-center bg-[#A9BC9B] text-center text-[15px] font-medium text-[#17210F]">
          <div className="flex w-[clamp(440px,calc(80vw-375px),585px)] items-center justify-between pl-[clamp(18px,2.5vw,44px)] pr-[clamp(16px,2vw,28px)]">
            <div className="shrink-0">
              <b className="block text-[38px] font-normal tracking-[1px]">150+</b>
              Orders Everyday
            </div>
            <div className="shrink-0">
              <b className="block text-[38px] font-normal tracking-[1px]">2450+</b>
              Products Sold
            </div>
            <div className="shrink-0">
              <b className="block text-[38px] font-normal tracking-[1px]">180+</b>
              Plant Collection
            </div>
          </div>
        </div>

        {/* Left Jade Bush Cutout (.bush) */}
        <div className="pointer-events-none absolute bottom-[26px] left-[-30px] z-[3] h-[150px] w-[160px]">
          <Image
            src="/images/cozy-bush.webp"
            alt="Jade plant"
            fill
            quality={95}
            sizes="200px"
            className="object-contain drop-shadow-[0_12px_12px_rgba(40,70,30,.18)]"
          />
        </div>

        {/* Left Hero Typography (.txt) */}
        <div className="relative z-[2] -mt-[90px] w-[520px]">
          <h1 className="font-serif text-[42px] font-medium leading-[1.25] text-[#17210F]">
            Bring Nature&apos;s Beauty
            <br />
            into your{" "}
            <em className="text-[66px] font-medium not-italic text-[#4C8F1F]">
              Home.
            </em>
          </h1>
          <p className="my-[22px] mb-[28px] max-w-[440px] text-[15px] leading-[1.7] text-[#2E3B25]">
            Botanic Home curates a collection of beautiful and easy-to-care-for
            indoor plants, designed to add nature&apos;s serenity to your living
            space across Delhi NCR. We offer unique plant varieties and stylish
            pots from our flagship and verified partner nurseries.
          </p>
          <Link
            href="#coll"
            className="inline-block rounded-[28px] bg-[#3F7D1F] px-10 py-[14px] text-sm font-bold text-white transition-colors hover:bg-[#336718]"
          >
            Shop Now
          </Link>
        </div>

        {/* Right Hero Plant Art Composition (.art) */}
        <div className="relative z-[2] h-[590px] w-[560px] flex-none">
          <div className="absolute left-[40px] -top-[20px] h-[310px] w-[220px]">
            <Image
              src="/images/cozy-hang.webp"
              alt="Hanging philodendron"
              fill
              priority
              quality={95}
              sizes="260px"
              className="object-contain drop-shadow-[0_12px_12px_rgba(40,70,30,.18)]"
            />
          </div>

          <div className="absolute left-[165px] top-[104px] z-[2] h-[490px] w-[380px]">
            <Image
              src="/images/cozy-rubber.webp"
              alt="Rubber plant"
              fill
              priority
              quality={95}
              sizes="480px"
              className="object-contain drop-shadow-[0_12px_12px_rgba(40,70,30,.18)]"
            />
          </div>

          {/* Floating Feature Chips (.chip) */}
          <div
            style={{ left: 255, top: 40 }}
            className="absolute z-[4] flex items-center gap-2 whitespace-nowrap rounded-[24px] border border-[#DDE8D2] bg-white/92 py-[6px] pl-2 pr-4"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E3F0D5] text-[#2F6B14]">
              <Cloud className="h-[15px] w-[15px]" />
            </span>
            <div>
              <b className="block text-[12px] text-[#17210F]">Calm Weather</b>
              <small className="block text-[10px] text-[#44543A]">
                Up To 5°
              </small>
            </div>
          </div>

          <div
            style={{ right: -10, top: 170 }}
            className="absolute z-[4] flex items-center gap-2 whitespace-nowrap rounded-[24px] border border-[#DDE8D2] bg-white/92 py-[6px] pl-2 pr-4"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E3F0D5] text-[#2F6B14]">
              <Droplets className="h-[15px] w-[15px]" />
            </span>
            <div>
              <b className="block text-[12px] text-[#17210F]">
                Balance Humidity
              </b>
              <small className="block text-[10px] text-[#44543A]">
                Up To 12%
              </small>
            </div>
          </div>

          <div
            style={{ left: 30, top: 265 }}
            className="absolute z-[4] flex items-center gap-2 whitespace-nowrap rounded-[24px] border border-[#DDE8D2] bg-white/92 py-[6px] pl-2 pr-4"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E3F0D5] text-[#2F6B14]">
              <Wind className="h-[15px] w-[15px]" />
            </span>
            <div>
              <b className="block text-[12px] text-[#17210F]">Fresh Air</b>
              <small className="block text-[10px] text-[#44543A]">
                About 70% More
              </small>
            </div>
          </div>

          <Link
            href="/plants"
            className="absolute left-5 top-[440px] flex items-center gap-3.5 text-[13px] text-[#7C8C70] hover:text-[#17210F]"
          >
            <span>01</span>
            <span className="w-[50px] border-t border-[#C9D6BF]" />
            <span>Next ›</span>
          </Link>
        </div>
      </section>

      {/* Mobile Curated Hero (Exact Botanic Home Mobile View) */}
      <section className="mx-auto w-full max-w-md px-5 pt-4 pb-8 lg:hidden">
        <div className="rounded-[36px] bg-gradient-to-br from-[#E9EEE3] to-[#DCE5D2] p-5 shadow-md">
          <h1 className="font-serif text-[36px] font-medium leading-[1.15] tracking-[-0.5px] text-[#17210F]">
            Bring Nature&apos;s Beauty into your{" "}
            <span className="text-[#4C8F1F]">Home.</span>
          </h1>

          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            <Link
              href="/plants"
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#1C1C1C] px-4 text-xs font-medium text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
            </Link>
            <Link
              href="/plants?sort=popularity"
              className="inline-flex h-10 shrink-0 items-center gap-1 rounded-full border border-[#BBC9AE] bg-white/45 px-4 text-xs font-medium text-[#17210F]"
            >
              Fresh Picks <X className="h-3.5 w-3.5 opacity-60" />
            </Link>
            <Link
              href="/plants/indoor-plants"
              className="inline-flex h-10 shrink-0 items-center gap-1 rounded-full border border-[#BBC9AE] bg-white/45 px-4 text-xs font-medium text-[#17210F]"
            >
              Indoor <X className="h-3.5 w-3.5 opacity-60" />
            </Link>
            <Link
              href="/plants?tag=Pet-Friendly"
              className="inline-flex h-10 shrink-0 items-center rounded-full border border-[#BBC9AE] bg-white/45 px-4 text-xs font-medium text-[#17210F]"
            >
              Pet-Friendly
            </Link>
          </div>

          {plantOfMonth ? (
            <div className="relative mt-5 h-[390px]">
              <div className="absolute left-[12%] right-[12%] top-0 h-[14%] rounded-t-[40px] bg-[#7FB05A]" />
              <div className="absolute left-[4%] right-[4%] top-[5%] h-[36%] rounded-t-[34px] bg-[#2F6B14]" />
              <span className="absolute left-6 top-[9%] z-[3] flex items-center gap-2 rounded-[24px] bg-white/22 px-4 py-2 text-xs font-medium text-white">
                <Sprout className="h-4 w-4" />
                Plant of
                <br />
                the Month
              </span>
              <Link
                href={`/product/${plantOfMonth.slug}`}
                aria-label="Save Plant of the Month"
                style={{ right: 80 }}
                className="absolute top-[8%] z-[3] flex h-11 w-11 items-center justify-center rounded-full bg-white/22 text-white"
              >
                <Heart className="h-4 w-4" />
              </Link>
              <Link
                href={`/product/${plantOfMonth.slug}`}
                aria-label="Open plant"
                className="absolute right-5 top-[8%] z-[3] flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#17210F]"
              >
                <ArrowUpRight className="h-5 w-5" />
              </Link>
              <div className="absolute inset-x-0 bottom-0 top-[36%] rounded-[34px] bg-gradient-to-b from-[#EEF2E8] to-[#E3EADB]" />
              <Link
                href={`/product/${plantOfMonth.slug}`}
                className="absolute inset-x-[12%] top-[9%] z-[2] h-[68%]"
              >
                <Image
                  src={plantOfMonth.images[0]?.url ?? "/images/cozy-mon.webp"}
                  alt={plantOfMonth.name}
                  fill
                  quality={95}
                  sizes="380px"
                  className="object-contain drop-shadow-[0_12px_12px_rgba(40,70,30,.18)]"
                />
              </Link>
              <div className="absolute bottom-5 left-6 right-6 z-[3] flex items-end justify-between">
                <div>
                  <b className="block text-[22px] font-medium leading-[1.15] text-[#17210F]">
                    {plantOfMonth.name}
                  </b>
                  <small className="mt-1 block text-[13px] text-[#3C4A32]">
                    Low-maintenance plant
                  </small>
                </div>
                <span className="text-[24px] font-medium text-[#17210F]">
                  {formatINR(plantOfMonth.minPrice)}
                </span>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Our Collection (Exact 4-Card Grid from Botanic Home) */}
      <section
        id="coll"
        className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-8 lg:px-10 lg:pb-16"
      >
        <div className="mb-6 flex items-end justify-between">
          <h2 className="font-serif text-[30px] font-medium text-[#17210F]">
            Our Collection
          </h2>
          <Link
            href="/plants"
            className="text-sm font-semibold text-[#3F7D1F] hover:underline"
          >
            View all plants →
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {ourCollection.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Shop by Category & Delhi NCR Nursery Network */}
      <section className="mx-auto w-full max-w-[1200px] px-4 pb-12 sm:px-8 lg:px-10">
        <div className="rounded-[26px] bg-white p-6 shadow-[0_6px_24px_rgba(60,90,40,.06)] sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#17210F]">
                Shop by Category
              </h2>
              <p className="mt-1 text-sm text-[#44543A]">
                Fulfilled across verified Delhi NCR pincodes from our Chhatarpur
                greenhouse and local partner nurseries.
              </p>
            </div>
            <Link
              href="/partner-with-us"
              className="rounded-full bg-[#D6F0BF] px-4 py-2 text-xs font-semibold text-[#17210F] hover:bg-[#C6E8A8]"
            >
              Become a Partner Nursery
            </Link>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/plants/${cat.slug}`}
                className="group rounded-[18px] bg-gradient-to-b from-[#EEF4E8] to-[#E1EBD8] p-4 transition-transform hover:-translate-y-0.5"
              >
                <div className="relative mb-3 h-28 w-full overflow-hidden rounded-xl bg-white/60">
                  <Image
                    src={cat.imageUrl}
                    alt={cat.name}
                    fill
                    sizes="200px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <p className="font-serif text-base font-medium text-[#17210F]">
                  {cat.name}
                </p>
                <p className="mt-0.5 text-xs text-[#44543A] line-clamp-2">
                  {cat.description}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Plant Care Blogs & Seasonal Notes */}
      <section className="mx-auto w-full max-w-[1200px] px-4 pb-14 sm:px-8 lg:px-10">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="font-serif text-2xl font-medium text-[#17210F]">
            Plant Care Blogs
          </h2>
          <Link
            href="/plant-care"
            className="text-sm font-semibold text-[#3F7D1F] hover:underline"
          >
            All guides →
          </Link>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {articles.map((article) => (
            <Link
              key={article.id}
              href={`/plant-care/${article.slug}`}
              className="group overflow-hidden rounded-[22px] bg-white p-4 shadow-[0_6px_24px_rgba(60,90,40,.07)]"
            >
              <div className="relative aspect-[16/10] overflow-hidden rounded-[16px] bg-[#EEF4E8]">
                <Image
                  src={article.imageUrl}
                  alt={article.title}
                  fill
                  sizes="380px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <p className="mt-3 text-xs font-semibold text-[#4C8F1F]">
                {article.category} • {article.readMinutes} min read
              </p>
              <h3 className="mt-1 font-serif text-lg font-medium text-[#17210F]">
                {article.title}
              </h3>
              <p className="mt-1 text-xs text-[#44543A] line-clamp-2">
                {article.excerpt}
              </p>
            </Link>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-[22px] bg-white p-6 shadow-[0_6px_24px_rgba(60,90,40,.07)] md:flex-row md:items-center">
          <div>
            <h3 className="font-serif text-xl font-medium text-[#17210F]">
              Seasonal Delhi NCR Plant Care Notes
            </h3>
            <p className="text-xs text-[#44543A]">
              Practical watering &amp; shade reminders tailored to North Indian
              seasons.
            </p>
          </div>
          <NewsletterForm />
        </div>
      </section>
    </div>
  );
}
