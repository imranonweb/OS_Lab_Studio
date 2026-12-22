"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Github, Heart } from "lucide-react";
import { BrandLogoMark } from "./brand-logo";

interface Contributor {
  login: string;
  avatar_url: string;
  html_url: string;
}

const REPO_URL = "https://github.com/imranonweb/OS_Lab_Studio";
const FALLBACK_CONTRIBUTORS: Contributor[] = [
  {
    login: "imranonweb",
    avatar_url: "https://avatars.githubusercontent.com/u/138112368?v=4&s=64",
    html_url: "https://github.com/imranonweb",
  },
];

export function AppFooter() {
  const [contributors, setContributors] = useState<Contributor[]>(FALLBACK_CONTRIBUTORS);

  useEffect(() => {
    const controller = new AbortController();
    fetch("https://api.github.com/repos/imranonweb/OS_Lab_Studio/contributors?per_page=8", {
      signal: controller.signal,
      headers: { Accept: "application/vnd.github+json" },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: unknown) => {
        if (Array.isArray(data) && data.length > 0) {
          const valid = data.filter(
            (item): item is Contributor =>
              typeof item === "object" &&
              item !== null &&
              typeof (item as Contributor).login === "string" &&
              typeof (item as Contributor).avatar_url === "string" &&
              typeof (item as Contributor).html_url === "string"
          );
          if (valid.length > 0) {
            setContributors(valid.slice(0, 6));
          }
        }
      })
      .catch(() => {
        // Keep verified fallback contributor when offline or rate-limited
      });

    return () => controller.abort();
  }, []);

  return (
    <footer className="mt-14 border-t border-[#27272A] bg-[#09090B]">
      <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-5 px-4 py-7 text-xs text-[#A1A1AA] md:flex-row sm:px-6 lg:px-8">
        {/* Left: Brand */}
        <div className="flex items-center gap-2.5">
          <BrandLogoMark className="h-6 w-6" />
          <span className="font-medium text-[#FAFAFA]">OS Lab Studio</span>
        </div>

        {/* Center: Navigation */}
        <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-5">
          <Link href="/cpu/" className="transition-colors hover:text-[#FAFAFA]">CPU</Link>
          <Link href="/memory/" className="transition-colors hover:text-[#FAFAFA]">Memory</Link>
          <Link href="/paging/" className="transition-colors hover:text-[#FAFAFA]">Paging</Link>
          <Link href="/comparison/" className="transition-colors hover:text-[#FAFAFA]">Compare</Link>
          <Link href="/about/" className="transition-colors hover:text-[#FAFAFA]">About</Link>
        </nav>

        {/* Right: Made with heart by GitHub contributors */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-[12px] text-[#A1A1AA]">
            <span>Made with</span>
            <Heart
              className="h-3.5 w-3.5 fill-[#FB7185] text-[#FB7185]"
              aria-label="love"
            />
            <span>by</span>
          </span>

          <div
            className="flex items-center -space-x-2"
            aria-label="GitHub contributors"
          >
            {contributors.map((contributor) => (
              <a
                key={contributor.login}
                href={contributor.html_url}
                target="_blank"
                rel="noopener noreferrer"
                title={`@${contributor.login} on GitHub`}
                aria-label={`${contributor.login} on GitHub`}
                className="relative inline-block rounded-full ring-2 ring-[#09090B] transition-transform duration-150 hover:z-10 hover:scale-110 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={contributor.avatar_url}
                  alt={contributor.login}
                  width={26}
                  height={26}
                  loading="lazy"
                  className="h-[26px] w-[26px] rounded-full bg-[#18181B] object-cover"
                />
              </a>
            ))}
          </div>

          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="OS Lab Studio on GitHub"
            className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#111114] px-2 py-1 text-[11px] font-medium text-[#A1A1AA] transition-colors hover:border-[#3F3F46] hover:text-[#FAFAFA]"
          >
            <Github className="h-3.5 w-3.5" aria-hidden="true" />
            <span>GitHub</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
