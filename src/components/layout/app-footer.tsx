import Link from "next/link";
import { BrandLogoMark } from "./brand-logo";

export function AppFooter() {
  return (
    <footer className="mt-10 border-t border-[#27364D]/80 bg-[#0B1020]">
      <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-[#9AAAC0] sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <BrandLogoMark className="h-6 w-6" />
          <span className="font-medium text-[#EAF0F8]">OS Lab Studio</span>
          <span className="text-[#27364D]">·</span>
          <span className="font-mono text-[11px]">C11 + WebAssembly</span>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-5">
          <Link href="/cpu/" className="hover:text-[#55D6E8] transition-colors">CPU</Link>
          <Link href="/memory/" className="hover:text-[#A78BFA] transition-colors">Memory</Link>
          <Link href="/paging/" className="hover:text-[#4ADEB3] transition-colors">Paging</Link>
          <Link href="/comparison/" className="hover:text-[#EAF0F8] transition-colors">Compare</Link>
          <Link href="/about/" className="hover:text-[#EAF0F8] transition-colors">Docs</Link>
        </nav>

        <span className="font-mono text-[10px] text-[#9AAAC0]/75">
          Educational Simulator
        </span>
      </div>
    </footer>
  );
}
