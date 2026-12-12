import type { Metadata } from "next";
import Link from "next/link";
import { browseCatalogPath } from "@/lib/browse-catalog-path";
import { hubPageMetadata } from "@/lib/hub-page-metadata";
import {
  siteDefaultTitle,
  siteKeywords,
  siteMetaDescription,
  siteTagline,
  siteTaglineSlug,
} from "@/lib/site";

const PATH = `/${siteTaglineSlug}`;

export const metadata: Metadata = hubPageMetadata(PATH, siteDefaultTitle, siteMetaDescription);

/** SEO landing path for the brand motto (slug without `#`). */
export default function NsfwWebMobileGamingPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 text-[#E9D5FF]/90">
      <h1 className="text-2xl font-black tracking-tight text-[#FFF1F7] sm:text-3xl">{siteTagline}</h1>
      <p className="mt-4 text-sm leading-relaxed sm:text-base">{siteMetaDescription}</p>
      <p className="mt-4 text-xs text-[#E9D5FF]/60">
        Topics: {siteKeywords.join(" · ")}
      </p>
      <p className="mt-6">
        <Link
          href={browseCatalogPath({})}
          className="inline-flex rounded-lg bg-[#FF4D8D] px-4 py-2 text-sm font-bold text-[#14061C] hover:bg-[#ff6aa3]"
        >
          Browse the catalog
        </Link>
        <Link
          href="/"
          className="ml-4 text-sm font-semibold text-[#F9A8D4] underline-offset-2 hover:underline"
        >
          Home
        </Link>
      </p>
    </main>
  );
}