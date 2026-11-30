"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AdminErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

/** Displays a visible error state with optional retry action across admin screens. */
export function AdminErrorBanner({ message, onRetry }: AdminErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-4 border border-destructive/60 bg-destructive/10 px-4 py-3 text-sm text-ivory"
    >
      <div className="flex items-center gap-3">
        <AlertCircle
          className="h-4 w-4 text-destructive shrink-0"
          aria-hidden="true"
        />
        <span>{message}</span>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="gap-2">
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </Button>
      )}
    </div>
  );
}
