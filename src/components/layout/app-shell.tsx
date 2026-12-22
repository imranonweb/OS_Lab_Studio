"use client";

import React, { useState } from "react";
import { WasmEngineProvider } from "@/hooks/use-wasm-engine";
import { AppSidebar } from "./app-sidebar";
import { AppHeader } from "./app-header";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <WasmEngineProvider>
      <div className="min-h-screen bg-[#0B1020] text-[#EAF0F8]">
        <AppSidebar
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />
        <div className="flex min-h-screen flex-col lg:pl-64">
          <AppHeader onOpenMobileMenu={() => setMobileOpen(true)} />
          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto animate-os-enter">
            {children}
          </main>
        </div>
      </div>
    </WasmEngineProvider>
  );
}
