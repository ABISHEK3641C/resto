import { Download, ExternalLink, Printer, QrCode } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

const PUBLISHED_SHARED_URL =
  'https://ais-pre-ge67lawvll65xvtbexnhhp-250597363203.asia-southeast1.run.app';

interface TableQrCodesPanelProps {
  onTestTableUrl: (tableNum: number) => void;
}

export function TableQrCodesPanel({ onTestTableUrl }: TableQrCodesPanelProps) {
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : PUBLISHED_SHARED_URL;
  const isDevOrigin = currentOrigin.includes('ais-dev-');
  const [baseUrl, setBaseUrl] = useState<string>(
    isDevOrigin ? PUBLISHED_SHARED_URL : currentOrigin,
  );
  const [qrMap, setQrMap] = useState<Record<number, string>>({});

  const normalizedBase = baseUrl.trim().replace(/\/+$/, '') || currentOrigin;

  useEffect(() => {
    let cancelled = false;
    const generateAll = async () => {
      const next: Record<number, string> = {};
      await Promise.all(
        Array.from({ length: 12 }, (_, idx) => idx + 1).map(async (tableNum) => {
          const targetUrl = `${normalizedBase}/?table=${tableNum}`;
          try {
            const dataUrl = await QRCode.toDataURL(targetUrl, {
              width: 320,
              margin: 2,
              color: {
                dark: '#0F0F0E',
                light: '#FAF7F0',
              },
              errorCorrectionLevel: 'M',
            });
            next[tableNum] = dataUrl;
          } catch (err) {
            console.error(`Failed to generate QR for Table ${tableNum}:`, err);
          }
        }),
      );
      if (!cancelled) {
        setQrMap(next);
      }
    };

    void generateAll();
    return () => {
      cancelled = true;
    };
  }, [normalizedBase]);

  const handleDownloadQr = (tableNum: number) => {
    const dataUrl = qrMap[tableNum];
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `magadh-table-${String(tableNum).padStart(2, '0')}-qr.png`;
    link.click();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end print:hidden">
        <div>
          <p className="text-xs text-[#E0A94F]">Table-Specific QR Standees</p>
          <h2 className="font-serif text-2xl font-medium text-[#F4F1EA] sm:text-3xl">
            Table QR Codes (01–12)
          </h2>
          <p className="mt-1 text-xs text-[#A39E93]">
            Scanning any table&apos;s QR code opens the Plate Menu directly with that exact table
            number pre-selected.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#C89B54] px-4 py-2 text-xs font-semibold text-[#0F0F0E] hover:bg-[#DFB26A] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>Print All 12 Table QRs</span>
        </button>
      </div>

      {/* QR Destination Base URL Bar */}
      <div className="rounded-xl border border-white/10 bg-[#151412] p-4 print:hidden">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label htmlFor="qr-base-url" className="text-xs font-medium text-[#C7C2B7]">
            QR Destination Base URL
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBaseUrl(currentOrigin)}
              className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                normalizedBase === currentOrigin
                  ? 'bg-[#C89B54] font-semibold text-[#0F0F0E]'
                  : 'border border-white/15 bg-[#0F0F0E] text-[#C7C2B7] hover:text-white'
              }`}
            >
              Current Preview URL
            </button>
            <button
              type="button"
              onClick={() => setBaseUrl(PUBLISHED_SHARED_URL)}
              className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                normalizedBase === PUBLISHED_SHARED_URL
                  ? 'bg-[#C89B54] font-semibold text-[#0F0F0E]'
                  : 'border border-white/15 bg-[#0F0F0E] text-[#C7C2B7] hover:text-white'
              }`}
            >
              Published App URL
            </button>
          </div>
        </div>

        <input
          id="qr-base-url"
          type="url"
          value={baseUrl}
          onChange={(e) => setBaseUrl(e.target.value)}
          className="mt-2.5 min-h-[40px] w-full rounded-md border border-white/15 bg-[#0F0F0E] px-3 py-2 font-mono text-xs text-[#F4F1EA] focus:border-[#C89B54] focus:outline-none"
        />
      </div>

      {/* 12 Scannable Table QR Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 print:grid-cols-3 print:gap-3">
        {Array.from({ length: 12 }, (_, idx) => idx + 1).map((tableNum) => {
          const tableLabel = `Table ${String(tableNum).padStart(2, '0')}`;
          const targetUrl = `${normalizedBase}/?table=${tableNum}`;
          const qrSrc = qrMap[tableNum];

          return (
            <div
              key={tableNum}
              className="flex flex-col items-center rounded-xl border border-white/10 bg-[#151412] p-4 text-center print:break-inside-avoid print:border-neutral-300 print:bg-white print:text-black"
            >
              <p className="text-[11px] font-medium text-[#E0A94F] print:text-neutral-600">
                Magadh · Scan to Order
              </p>
              <h3 className="mt-0.5 font-serif text-2xl font-semibold text-[#F4F1EA] tabular-nums print:text-black">
                {tableLabel}
              </h3>

              <div className="mt-3 flex h-40 w-40 items-center justify-center overflow-hidden rounded-lg bg-[#FAF7F0] p-2">
                {qrSrc ? (
                  <img
                    src={qrSrc}
                    alt={`${tableLabel} menu QR code`}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <QrCode className="h-10 w-10 text-[#0F0F0E]/40" />
                )}
              </div>

              <p className="mt-2.5 w-full truncate font-mono text-[10px] text-[#8C877D] print:text-neutral-600">
                ?table={tableNum}
              </p>

              <div className="mt-3 flex w-full items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => handleDownloadQr(tableNum)}
                  disabled={!qrSrc}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-md border border-white/15 bg-[#0F0F0E] px-2.5 py-1.5 text-xs font-medium text-[#E7E2D8] hover:border-[#C89B54] hover:text-[#E0A94F] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>PNG</span>
                </button>
                <button
                  type="button"
                  title={targetUrl}
                  onClick={() => onTestTableUrl(tableNum)}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-md bg-[#C89B54]/15 border border-[#C89B54]/40 px-2.5 py-1.5 text-xs font-medium text-[#E0A94F] hover:bg-[#C89B54] hover:text-[#0F0F0E] cursor-pointer"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Test Scan</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
