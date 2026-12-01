"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, ExternalLink, X } from "lucide-react";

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
        dark: "#09090b",
        light: "#ffffff",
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
        className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">QR Code</h2>
            <p className="mt-0.5 text-xs text-zinc-400 truncate max-w-[240px]">
              {title || `/${slug}`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-900 hover:text-white cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center">
          <div className="rounded-2xl bg-white p-4 shadow-inner">
            {dataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={dataUrl}
                alt={`QR code for ${shortUrl}`}
                className="h-52 w-52 rounded-lg"
              />
            ) : (
              <div className="h-52 w-52 animate-pulse rounded-lg bg-zinc-200" />
            )}
          </div>

          <div className="mt-4 flex w-full items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/80 px-3 py-2">
            <span className="truncate font-mono text-xs text-indigo-300">{shortUrl}</span>
            <button
              onClick={handleCopy}
              className="shrink-0 rounded-md p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
              title="Copy short URL"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>

          <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
            <button
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-500 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-400 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download PNG
            </button>
            <a
              href={shortUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Test Link
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
