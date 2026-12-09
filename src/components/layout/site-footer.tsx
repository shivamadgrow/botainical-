import Link from "next/link";
import { Mail, MapPin, Phone, Sprout } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-[#17210F] pb-24 text-white lg:pb-0">
      <div className="mx-auto max-w-[1200px] px-6 py-14 sm:px-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link
              href="/"
              className="flex items-center gap-1.5 font-serif text-2xl font-medium text-white"
            >
              <Sprout className="h-7 w-7 text-[#7BE05A]" />
              <span>
                Cozy <b className="font-medium text-[#7BE05A]">Greenery</b>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-white/75">
              Curated indoor &amp; outdoor plants fulfilled from our flagship
              Chhatarpur nursery and verified Delhi NCR partner nurseries.
            </p>
            <div className="space-y-1.5 text-xs text-white/70">
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#7BE05A]" />
                Chhatarpur Main Nursery Road, New Delhi 110074
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#7BE05A]" />
                care@vanaurancr.in
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#7BE05A]" />
                +91 11 4000 8120
              </p>
            </div>
          </div>

          <div>
            <h4 className="font-serif text-base font-medium text-white">
              Shop Categories
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li>
                <Link href="/plants" className="hover:text-[#D6F0BF]">
                  All Plants &amp; Supplies
                </Link>
              </li>
              <li>
                <Link
                  href="/plants/indoor-plants"
                  className="hover:text-[#D6F0BF]"
                >
                  Indoor Plants
                </Link>
              </li>
              <li>
                <Link
                  href="/plants/outdoor-plants"
                  className="hover:text-[#D6F0BF]"
                >
                  Outdoor Plants
                </Link>
              </li>
              <li>
                <Link
                  href="/plants/flowering-plants"
                  className="hover:text-[#D6F0BF]"
                >
                  Flowering Plants
                </Link>
              </li>
              <li>
                <Link
                  href="/plants/pots-and-planters"
                  className="hover:text-[#D6F0BF]"
                >
                  Pots &amp; Planters
                </Link>
              </li>
              <li>
                <Link
                  href="/plants/gardening-essentials"
                  className="hover:text-[#D6F0BF]"
                >
                  Gardening Essentials
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-base font-medium text-white">
              Community &amp; Network
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li>
                <Link href="/plant-care" className="hover:text-[#D6F0BF]">
                  Plant Care Blogs
                </Link>
              </li>
              <li>
                <Link href="/bulk-orders" className="hover:text-[#D6F0BF]">
                  Corporate &amp; Bulk Orders
                </Link>
              </li>
              <li>
                <Link href="/partner-with-us" className="hover:text-[#D6F0BF]">
                  Partner With Us
                </Link>
              </li>
              <li>
                <Link
                  href="/partner-with-us/register"
                  className="hover:text-[#D6F0BF]"
                >
                  Nursery Registration
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#D6F0BF]">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#D6F0BF]">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-base font-medium text-white">
              Policies &amp; Account
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li>
                <Link href="/account/orders" className="hover:text-[#D6F0BF]">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link href="/shipping-policy" className="hover:text-[#D6F0BF]">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/return-refund-policy"
                  className="hover:text-[#D6F0BF]"
                >
                  Return &amp; Refund Policy
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="hover:text-[#D6F0BF]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms-and-conditions"
                  className="hover:text-[#D6F0BF]"
                >
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/15 pt-6 text-xs text-white/60 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Cozy Greenery — Delhi NCR Nursery Marketplace.</p>
          <p>Delivery limited to active verified Delhi NCR pincodes.</p>
        </div>
      </div>
    </footer>
  );
}
