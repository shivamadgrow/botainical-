import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  IndianRupee,
  MapPin,
  PackageCheck,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui";

export const metadata: Metadata = {
  title: "Partner Your Nursery With Botanic Home Delhi NCR",
  description:
    "Join Botanic Home's verified Delhi NCR partner nursery network. List stock, fulfil nearby pincodes, and receive transparent settlements.",
  alternates: { canonical: "/partner-with-us" },
};

const FAQS = [
  {
    q: "How does order allocation work?",
    a: "When a customer orders in a pincode served by your nursery and our flagship nursery is out of stock or does not cover that delivery zone, our allocation engine routes the fulfilment to approved local partners based on stock, delivery SLA, and priority.",
  },
  {
    q: "How are commissions and payouts handled?",
    a: "Each delivered fulfilment records the exact gross total, agreed commission percentage, and net payable inside your Partner Dashboard. Settlements are batch-processed with UTR references.",
  },
  {
    q: "What documents do we need to register?",
    a: "Basic nursery details, address proof or GST/PAN verification, nursery photographs, serviceable Delhi NCR pincodes, and bank account details for payouts.",
  },
];

export default function PartnerWithUsPage() {
  return (
    <div className="flex flex-col">
      <section className="bg-[#173D2B] py-16 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-5 lg:col-span-7">
            <Badge variant="accent">Delhi NCR Nursery Partner Network</Badge>
            <h1 className="font-display text-4xl font-semibold leading-tight sm:text-5xl">
              Grow your local nursery sales across Delhi NCR.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-white/85">
              Connect your Gurugram, Noida, Ghaziabad, Faridabad, or Delhi
              nursery to verified local plant buyers without compromising your
              own inventory control or margins.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/partner-with-us/register"
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-[#E99A58] px-6 text-sm font-semibold text-[#202820] hover:bg-[#DF8B44]"
              >
                Apply as a Partner Nursery
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/partner/dashboard"
                className="inline-flex h-12 items-center rounded-lg border border-white/25 px-6 text-sm font-medium text-white hover:bg-white/10"
              >
                Partner Sign In
              </Link>
            </div>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-white/15 lg:col-span-5">
            <Image
              src="/images/nursery-network.jpg"
              alt="Delhi NCR partner nursery greenhouse"
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="font-display text-3xl font-semibold text-[#173D2B]">
          How the Partner Programme Works
        </h2>
        <div className="mt-8 grid gap-6 md:grid-cols-4">
          {[
            {
              icon: ShieldCheck,
              title: "1. Apply & Verify",
              desc: "Submit business details, nursery photos, and serviceable Delhi NCR pincodes for admin review.",
            },
            {
              icon: PackageCheck,
              title: "2. Manage Live Stock",
              desc: "Publish your available plants and pots, update prices, and set daily order capacity.",
            },
            {
              icon: MapPin,
              title: "3. Fulfil Nearby Orders",
              desc: "Receive order alerts, accept within SLA, pack fresh, and confirm local dispatch & delivery.",
            },
            {
              icon: IndianRupee,
              title: "4. Track Settlements",
              desc: "Every completed fulfilment logs gross value, marketplace commission, and net settlement UTR.",
            },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="rounded-lg border border-[#E5E9E1] bg-[#EDF3E9]/45 p-5 space-y-2.5"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#173D2B] text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-serif text-lg font-semibold text-[#173D2B]">
                  {step.title}
                </h3>
                <p className="text-sm text-[#777F75]">{step.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-14 grid gap-8 lg:grid-cols-2">
          <div className="rounded-xl border border-[#E5E9E1] bg-[#F4F0E6]/65 p-7 space-y-4">
            <h3 className="font-serif text-2xl font-semibold text-[#173D2B]">
              Partner Requirements
            </h3>
            <ul className="space-y-3 text-sm text-[#202820]">
              {[
                "Active physical plant nursery located in Delhi, Gurugram, Noida, Ghaziabad, or Faridabad",
                "Consistent stock hygiene and pest-free foliage standards",
                "Ability to accept and pack eligible orders within the configured response window",
                "Valid Indian bank account & PAN/GST details for compliant settlements",
              ].map((req) => (
                <li key={req} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2E7D4F]" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="font-serif text-2xl font-semibold text-[#173D2B]">
              Frequently Asked Questions
            </h3>
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-lg border border-[#E5E9E1] bg-white p-4"
              >
                <h4 className="font-semibold text-sm text-[#173D2B]">
                  {item.q}
                </h4>
                <p className="mt-1 text-sm text-[#777F75]">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
