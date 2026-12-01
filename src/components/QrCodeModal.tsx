"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { ArrowUpRight, Check, Copy, Download, X } from "lucide-react";

interface QrCodeModalProps {
  open: boolean;
  onClose: () => void;
  shortUrl: string;
  slug: string;
  title?: string | null;
}

export function QrCodeModal({ open, onClose, shortUrl, slug, title }: QrCodeModalProps) {
  const [dataUrl, setDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !shortUrl) return;
    QRCode.toDataURL(shortUrl, {
      width: 512,
      margin: 2,
      color: {
        dark: "#141413",
        light: "#FFFFFF",
      },
    })
      .then(setDataUrl)
      .catch(console.error);
  }, [open, shortUrl]);

  if (!open) return null;

  async function handleCopy() {
    await navigator.clipboard.writeText(shortUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleDownload() {
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `linkpulse-${slug}-qr.png`;
    a.click();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm border border-[#141413] bg-[#F6F4EE] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#DFDCD2] pb-4">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A867C]">
              QR Specimen · 512px PNG
            </p>
            <h2 className="mt-1 font-display text-2xl leading-none text-[#141413] truncate">
              {title || `/${slug}`}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded p-1 text-[#5D5A52] transition hover:bg-[#EFECE4] hover:text-[#141413] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center">
          <div className="border border-[#DFDCD2] bg-white p-4">
            {dataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={dataUrl}
                alt={`QR code for ${shortUrl}`}
                className="h-52 w-52"
              />
            ) : (
              <div className="h-52 w-52 animate-pulse bg-[#EFECE4]" />
            )}
          </div>

          <div className="mt-4 flex w-full items-center justify-between gap-2 border border-[#DFDCD2] bg-white px-3 py-2">
            <span className="truncate font-mono text-xs text-[#141413]">{shortUrl}</span>
            <button
              onClick={handleCopy}
              className="shrink-0 p-1 text-[#5D5A52] hover:text-[#141413] cursor-pointer"
              title="Copy short URL"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#146C4B]" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>

          <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
            <button
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-1.5 rounded bg-[#D9441E] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#BC3614] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download PNG
            </button>
            <a
              href={shortUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded border border-[#141413] bg-white px-3 py-2.5 text-xs font-medium text-[#141413] transition hover:bg-[#EFECE4]"
            >
              Open Link
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
