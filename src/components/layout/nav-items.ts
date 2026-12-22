import {
  BookOpen,
  Cpu,
  GitCompareArrows,
  Layers,
  LayoutDashboard,
  MemoryStick,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  shortLabel: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  description: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    shortLabel: "Overview",
    href: "/",
    icon: LayoutDashboard,
    description: "Platform overview and quick launch",
  },
  {
    label: "CPU Scheduling",
    shortLabel: "CPU",
    href: "/cpu/",
    icon: Cpu,
    badge: "4 algos",
    description: "FCFS, SJF, Priority, Round Robin",
  },
  {
    label: "Memory Management",
    shortLabel: "Memory",
    href: "/memory/",
    icon: MemoryStick,
    badge: "3 algos",
    description: "Fixed-partition First, Best, Worst Fit",
  },
  {
    label: "Page Replacement",
    shortLabel: "Paging",
    href: "/paging/",
    icon: Layers,
    badge: "3 algos",
    description: "FIFO, LRU, Optimal step playback",
  },
  {
    label: "Comparison Lab",
    shortLabel: "Compare",
    href: "/comparison/",
    icon: GitCompareArrows,
    badge: "Lab",
    description: "Side-by-side identical-dataset benchmarks",
  },
  {
    label: "Architecture & Docs",
    shortLabel: "About",
    href: "/about/",
    icon: BookOpen,
    description: "C11 engine, Emscripten ABI & limitations",
  },
];

export function isRouteActive(pathname: string, href: string): boolean {
  const normPath = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const normHref = href.endsWith("/") ? href : `${href}/`;
  if (normHref === "/") {
    return normPath === "/";
  }
  return normPath.startsWith(normHref);
}
