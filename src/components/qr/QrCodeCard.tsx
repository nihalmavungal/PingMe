import { QRCodeSVG } from 'qrcode.react';
import { AlertTriangle, Check, Copy, Share2 } from 'lucide-react';
import { useState } from 'react';
import type { QrSizeInfo } from '@/services/qrCodec';
import { copyToClipboard } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface QrCodeCardProps {
  url: string;
  size: QrSizeInfo;
  title?: string;
  subtitle?: string;
  qrSize?: number;
  showActions?: boolean;
  showSnapshotNote?: boolean;
  compact?: boolean;
}

export function QrCodeCard({
  url,
  size,
  title,
  subtitle,
  qrSize = 200,
  showActions = true,
  showSnapshotNote = true,
  compact = false,
}: QrCodeCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyToClipboard(url);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: title || 'PingMe Digital Card',
          text: subtitle || 'Connect with me on PingMe',
          url,
        });
        return;
      } catch {
        // cancelled or unsupported
      }
    }
    await handleCopy();
  };

  const cannotRender = size.level === 'too_large';

  return (
    <div className="flex flex-col items-center gap-3.5">
      {/* Cream QR frame with chunky lime-green corner brackets and generous quiet zone */}
      <div className="relative rounded-3xl border-2 border-[var(--border)] bg-[#FFFCF6] p-5 shadow-[4px_4px_0px_var(--shadow-color)]">
        {/* Corner brackets */}
        <span className="pointer-events-none absolute left-2 top-2 h-5 w-5 rounded-tl-xl border-l-4 border-t-4 border-[#D4FA38]" />
        <span className="pointer-events-none absolute right-2 top-2 h-5 w-5 rounded-tr-xl border-r-4 border-t-4 border-[#D4FA38]" />
        <span className="pointer-events-none absolute bottom-2 left-2 h-5 w-5 rounded-bl-xl border-b-4 border-l-4 border-[#D4FA38]" />
        <span className="pointer-events-none absolute bottom-2 right-2 h-5 w-5 rounded-br-xl border-b-4 border-r-4 border-[#D4FA38]" />

        {cannotRender ? (
          <div
            className="flex flex-col items-center justify-center gap-2 text-center text-[#171717]"
            style={{ width: qrSize, height: qrSize }}
          >
            <AlertTriangle className="h-8 w-8" />
            <p className="text-xs font-semibold">Payload too large for a QR code</p>
          </div>
        ) : (
          <QRCodeSVG
            value={url}
            size={qrSize}
            level="L"
            includeMargin={false}
            bgColor="#FFFCF6"
            fgColor="#171717"
            style={{ width: '100%', height: 'auto', maxWidth: qrSize }}
          />
        )}
      </div>

      {(title || subtitle) && (
        <div className="text-center">
          {title && <p className="font-display text-lg font-bold tracking-tight">{title}</p>}
          {subtitle && <p className="text-xs text-[var(--muted-fg)]">{subtitle}</p>}
        </div>
      )}

      {size.message && (
        <div className="flex w-full items-start gap-2 rounded-2xl border-2 border-[var(--border)] bg-[var(--peach)] px-3.5 py-2.5 text-xs font-medium text-[#171717]">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{size.message}</span>
        </div>
      )}

      {showActions && !cannotRender && !compact && (
        <div className="flex w-full flex-wrap justify-center gap-2.5">
          <Button onClick={handleShare} className="flex-1 min-w-[125px]">
            <Share2 className="h-4 w-4" />
            Share
          </Button>
          <Button variant="outline" onClick={handleCopy} className="flex-1 min-w-[125px]">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied!' : 'Copy link'}
          </Button>
        </div>
      )}

      {showSnapshotNote && (
        <div className="flex flex-col items-center gap-1.5 text-center">
          <Badge variant="outline">{size.urlLength} chars · Snapshot QR</Badge>
          <p className="max-w-xs text-[11px] leading-relaxed text-[var(--muted-fg)]">
            Anyone scanning this QR can read the shared fields. Re-share after editing your profile.
          </p>
        </div>
      )}
    </div>
  );
}
