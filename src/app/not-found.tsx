import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <span className="font-mono text-5xl font-semibold text-[#55D6E8]">404</span>
      <h1 className="text-xl font-semibold text-[#EAF0F8]">Page not found</h1>
      <p className="text-sm text-[#9AAAC0]">The page you are looking for does not exist.</p>
      <Button asChild>
        <Link href="/">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to home
        </Link>
      </Button>
    </div>
  );
}
