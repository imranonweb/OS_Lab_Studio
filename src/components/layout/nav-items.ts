import {
  BookOpen,
  Cpu,
  GitCompareArrows,
  Layers,
  LayoutGrid,
  MemoryStick,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  shortLabel: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Overview",
    shortLabel: "Home",
    href: "/",
    icon: LayoutGrid,
  },
  {
    label: "CPU Scheduling",
    shortLabel: "CPU",
    href: "/cpu/",
    icon: Cpu,
  },
  {
    label: "Memory Management",
    shortLabel: "Memory",
    href: "/memory/",
    icon: MemoryStick,
  },
  {
    label: "Page Replacement",
    shortLabel: "Paging",
    href: "/paging/",
    icon: Layers,
  },
  {
    label: "Comparison Lab",
    shortLabel: "Compare",
    href: "/comparison/",
    icon: GitCompareArrows,
  },
  {
    label: "About",
    shortLabel: "About",
    href: "/about/",
    icon: BookOpen,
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
