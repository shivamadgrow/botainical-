import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "How Botanic Home combines our Chhatarpur flagship nursery with vetted local Delhi NCR partner nurseries.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-semibold text-[#173D2B] sm:text-4xl">
        Rooted in Delhi NCR Horticulture
      </h1>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-[#202820]/85">
        Botanic Home began with a single practical problem: live plants ordered
        online across long-haul couriers often arrive heat-stressed or damaged.
        We built a dual-source botanical marketplace that pairs our own
        Chhatarpur flagship nursery with approved neighbourhood partner nurseries
        across South Delhi, Gurugram, Noida, and Ghaziabad.
      </p>

      <div className="relative mt-8 aspect-[16/8] w-full overflow-hidden rounded-xl border border-[#E5E9E1]">
        <Image
          src="/images/nursery-network.jpg"
          alt="Botanic Home greenhouse nursery in Delhi NCR"
          fill
          sizes="(max-width: 1024px) 100vw, 1024px"
          className="object-cover"
        />
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        <div className="rounded-lg border border-[#E5E9E1] bg-[#EDF3E9]/50 p-5">
          <h2 className="font-serif text-lg font-semibold text-[#173D2B]">
            Own Flagship Nursery
          </h2>
          <p className="mt-2 text-sm text-[#777F75]">
            Maintained directly by our horticulturists in Chhatarpur for indoor
            foliage, custom pots, and organic potting mixes.
          </p>
        </div>
        <div className="rounded-lg border border-[#E5E9E1] bg-[#EDF3E9]/50 p-5">
          <h2 className="font-serif text-lg font-semibold text-[#173D2B]">
            Verified Local Partners
          </h2>
          <p className="mt-2 text-sm text-[#777F75]">
            Approved NCR nurseries fulfil orders in their serviceable pincodes
            when our own stock or delivery fleet does not reach.
          </p>
        </div>
        <div className="rounded-lg border border-[#E5E9E1] bg-[#EDF3E9]/50 p-5">
          <h2 className="font-serif text-lg font-semibold text-[#173D2B]">
            Transparent Fulfilment
          </h2>
          <p className="mt-2 text-sm text-[#777F75]">
            Every order item is strictly tracked by source and pincode so stock
            counts and delivery expectations stay honest.
          </p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/plants"
          className="inline-flex h-10 items-center rounded-md bg-[#173D2B] px-5 text-sm font-medium text-white hover:bg-[#356B45]"
        >
          Browse Plants
        </Link>
        <Link
          href="/partner-with-us"
          className="inline-flex h-10 items-center rounded-md border border-[#E5E9E1] px-5 text-sm font-medium text-[#173D2B] hover:bg-[#EDF3E9]"
        >
          Join Our Nursery Network
        </Link>
      </div>
    </div>
  );
}
