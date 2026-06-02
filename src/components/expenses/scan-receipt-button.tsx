"use client";

import { useState, useRef } from "react";
import { useTranslations } from "use-intl";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export type ScanResult = {
  amount: number;
  description: string;
  date: string;
};

export function ScanReceiptButton({
  onScanComplete,
  isFloating,
  variant,
  size,
  className,
}: {
  onScanComplete: (data: ScanResult) => void;
  isFloating?: boolean;
  variant?: React.ComponentProps<typeof Button>["variant"];
  size?: React.ComponentProps<typeof Button>["size"];
  className?: string;
}) {
  const t = useTranslations("Scanner");
  const [isScanning, setIsScanning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleScanClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        const res = await fetch("/api/expenses/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageBase64: base64 }),
        });

        if (!res.ok) {
          const err = await res.json();
          toast.error(err.error ?? t("scanFailed"));
          return;
        }

        const data = await res.json();
        onScanComplete({
          amount: data.amount,
          description: data.title,
          date: data.date,
        });
      } catch {
        toast.error(t("scanFailed"));
      } finally {
        setIsScanning(false);
      }
    };
    reader.onerror = () => {
      setIsScanning(false);
    };
    reader.readAsDataURL(file);

    e.target.value = "";
  };

  if (isFloating) {
    return (
      <>
        <button
          type="button"
          onClick={handleScanClick}
          disabled={isScanning}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-colors hover:bg-primary/80 disabled:opacity-50"
        >
          <Camera className="h-6 w-6" />
        </button>
        <input
          type="file"
          accept="image/*"
          capture="environment"
          ref={fileInputRef}
          className="hidden"
          onChange={handleFileChange}
        />
      </>
    );
  }

  return (
    <>
      <Button
        variant={variant ?? "outline"}
        size={size}
        className={className}
        onClick={handleScanClick}
        disabled={isScanning}
      >
        <Camera className="h-4 w-4" />
        {isScanning ? t("scanning") : t("scanReceipt")}
      </Button>
      <input
        type="file"
        accept="image/*"
        capture="environment"
        ref={fileInputRef}
        className="hidden"
        onChange={handleFileChange}
      />
    </>
  );
}
