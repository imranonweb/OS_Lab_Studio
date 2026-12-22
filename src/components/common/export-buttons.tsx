"use client";

import { Download, FileJson, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { triggerFileDownload } from "@/lib/exporters";

interface ExportButtonsProps {
  baseFilename: string;
  getCsv: () => string;
  getJson: () => unknown;
  disabled?: boolean;
}

export function ExportButtons({
  baseFilename,
  getCsv,
  getJson,
  disabled = false,
}: ExportButtonsProps) {
  const handleCsv = () => {
    triggerFileDownload(`${baseFilename}.csv`, getCsv(), "text/csv;charset=utf-8");
  };

  const handleJson = () => {
    const content = JSON.stringify(getJson(), null, 2);
    triggerFileDownload(`${baseFilename}.json`, content, "application/json;charset=utf-8");
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={disabled}
        onClick={handleCsv}
        title="Export C simulation results as CSV"
      >
        <FileSpreadsheet className="h-3.5 w-3.5 text-[#4ADEB3]" aria-hidden="true" />
        CSV
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={disabled}
        onClick={handleJson}
        title="Export C simulation results as JSON"
      >
        <FileJson className="h-3.5 w-3.5 text-[#55D6E8]" aria-hidden="true" />
        JSON
      </Button>
    </div>
  );
}

export { Download };
