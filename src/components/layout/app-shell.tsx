"use client";

import React from "react";
import { WasmEngineProvider } from "@/hooks/use-wasm-engine";
import { AppNavbar } from "./app-navbar";
import { AppFooter } from "./app-footer";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <WasmEngineProvider>
      <div className="flex min-h-screen flex-col bg-[#0B1020] text-[#EAF0F8]">
        <AppNavbar />
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:px-8 animate-os-enter">
          {children}
        </main>
        <AppFooter />
      </div>
    </WasmEngineProvider>
  );
}
