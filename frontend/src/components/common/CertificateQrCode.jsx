import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode } from 'lucide-react';

export function buildVerificationQrPayload(certificateCode) {
  const cleanCode = String(certificateCode || '').trim().toUpperCase();
  return `credchain://verify?cert=${encodeURIComponent(cleanCode)}`;
}

export default function CertificateQrCode({ certificateCode }) {
  const [dataUrl, setDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const payload = buildVerificationQrPayload(certificateCode);

  useEffect(() => {
    let active = true;
    if (!certificateCode) {
      setDataUrl('');
      return () => {
        active = false;
      };
    }

    QRCode.toDataURL(payload, {
      width: 176,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#070E24', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [certificateCode, payload]);

  const handleCopyPayload = async () => {
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadQr = () => {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${certificateCode}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!certificateCode) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs">
          {dataUrl ? (
            <img
              src={dataUrl}
              alt={`Verification QR code for ${certificateCode}`}
              className="h-full w-full object-contain"
            />
          ) : (
            <QrCode className="h-8 w-8 text-slate-400" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2 text-xs">
          <div>
            <p className="font-bold text-slate-900">
              Employer Verification QR Code
            </p>
            <p className="mt-0.5 text-slate-600">
              Encodes only your Certificate ID verification reference. Employers must
              still verify authenticity against CredChain and the smart contract.
            </p>
          </div>

          <p className="truncate rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-700">
            {payload}
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyPayload}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Copied QR Payload</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy QR Payload</span>
                </>
              )}
            </button>

            {dataUrl && (
              <button
                type="button"
                onClick={handleDownloadQr}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download QR PNG</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
