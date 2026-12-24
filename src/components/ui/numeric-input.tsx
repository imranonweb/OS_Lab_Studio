"use client";

import * as React from "react";
import { Input, type InputProps } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface NumericInputProps
  extends Omit<InputProps, "type" | "value" | "onChange"> {
  value: number;
  onValueChange: (value: number) => void;
  invalid?: boolean;
}

/**
 * Controlled integer input that keeps a raw text draft while editing so users
 * can freely backspace to empty, replace digits, or paste without the field
 * snapping back to `0` mid-keystroke. Empty or malformed entries emit `NaN`,
 * which triggers explicit validation feedback instead of silently running `0`.
 */
export const NumericInput = React.forwardRef<HTMLInputElement, NumericInputProps>(
  ({ value, onValueChange, className, onBlur, invalid, ...props }, ref) => {
    const [draft, setDraft] = React.useState<string>(() =>
      Number.isFinite(value) ? String(value) : ""
    );
    const draftRef = React.useRef(draft);
    draftRef.current = draft;

    // Sync local draft whenever parent replaces value (e.g. preset load, reset, row removal)
    React.useEffect(() => {
      const trimmed = draftRef.current.trim();
      const parsedDraft = trimmed === "" ? Number.NaN : Number(trimmed);
      const bothNaN = Number.isNaN(value) && Number.isNaN(parsedDraft);
      if (!bothNaN && parsedDraft !== value) {
        const nextDraft = Number.isFinite(value) ? String(value) : "";
        draftRef.current = nextDraft;
        setDraft(nextDraft);
      }
    }, [value]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value;
      draftRef.current = raw;
      setDraft(raw);

      const trimmed = raw.trim();
      if (trimmed === "") {
        onValueChange(Number.NaN);
        return;
      }

      if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
        onValueChange(Number(trimmed));
      } else {
        onValueChange(Number.NaN);
      }
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      const trimmed = draftRef.current.trim();
      if (/^-?\d+$/.test(trimmed)) {
        const normalized = String(Number(trimmed));
        if (normalized !== draftRef.current) {
          draftRef.current = normalized;
          setDraft(normalized);
        }
      }
      onBlur?.(e);
    };

    const isInvalid = Boolean(invalid);

    return (
      <Input
        ref={ref}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        aria-invalid={isInvalid || undefined}
        value={draft}
        onChange={handleChange}
        onBlur={handleBlur}
        className={cn(
          "font-mono-num",
          isInvalid && "border-[#FB7185]/70 focus-visible:border-[#FB7185] focus-visible:ring-[#FB7185]",
          className
        )}
        {...props}
      />
    );
  }
);

NumericInput.displayName = "NumericInput";
