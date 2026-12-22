import Link from "next/link";
import { BrandLogoMark } from "./brand-logo";

export function AppFooter() {
  return (
    <footer className="mt-10 border-t border-[#27272A]/80 bg-[#09090B]">
      <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-[#A1A1AA] sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <BrandLogoMark className="h-6 w-6" />
          <span className="font-medium text-[#FAFAFA]">OS Lab Studio</span>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-5">
          <Link href="/cpu/" className="hover:text-[#38BDF8] transition-colors">CPU</Link>
          <Link href="/memory/" className="hover:text-[#A78BFA] transition-colors">Memory</Link>
          <Link href="/paging/" className="hover:text-[#34D399] transition-colors">Paging</Link>
          <Link href="/comparison/" className="hover:text-[#FAFAFA] transition-colors">Compare</Link>
          <Link href="/about/" className="hover:text-[#FAFAFA] transition-colors">About</Link>
        </nav>

        <span className="text-[11px] text-[#A1A1AA]/75">© OS Lab Studio</span>
      </div>
    </footer>
  );
}
