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
      margin: 3,
      errorCorrectionLevel: "M",
      color: {
        dark: "#000000",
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-xl border border-[#232830] bg-[#14171C] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#232830] pb-4">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#F3F5F8]">QR Code</h2>
            <p className="mt-0.5 truncate text-xs text-[#949BA8]">{title || `/${slug}`}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-[#949BA8] transition hover:bg-[#191D24] hover:text-[#F3F5F8] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center">
          <div className="rounded-xl bg-white p-3.5">
            {dataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={dataUrl} alt={`QR code for ${shortUrl}`} className="h-48 w-48 rounded" />
            ) : (
              <div className="h-48 w-48 animate-pulse rounded bg-zinc-200" />
            )}
          </div>

          <div className="mt-4 flex w-full items-center justify-between gap-2 rounded-lg border border-[#232830] bg-[#0D0F12] px-3 py-2">
            <span className="truncate font-mono text-xs text-[#10B981]">{shortUrl}</span>
            <button
              onClick={handleCopy}
              className="shrink-0 rounded p-1 text-[#949BA8] hover:text-[#F3F5F8] cursor-pointer"
              title="Copy short URL"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>

          <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
            <button
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#10B981] px-3 py-2 text-xs font-semibold text-[#062218] transition hover:bg-[#34D399] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download PNG
            </button>
            <a
              href={shortUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#232830] bg-[#191D24] px-3 py-2 text-xs font-medium text-[#F3F5F8] transition hover:border-[#313844]"
            >
              Test Link
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
