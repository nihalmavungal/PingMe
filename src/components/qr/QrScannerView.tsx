import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, ImageUp, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface QrScannerViewProps {
  onScan: (rawText: string) => void;
  active: boolean;
}

const SCANNER_REGION_ID = 'pingme-qr-reader';

export function QrScannerView({ onScan, active }: QrScannerViewProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  const [status, setStatus] = useState<'idle' | 'starting' | 'scanning' | 'denied' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [restartKey, setRestartKey] = useState(0);

  useEffect(() => {
    if (!active) return;

    let cancelled = false;
    const scanner = new Html5Qrcode(SCANNER_REGION_ID, { verbose: false });
    scannerRef.current = scanner;

    const startCamera = async () => {
      setStatus('starting');
      setErrorMsg(null);
      try {
        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: (viewfinderWidth, viewfinderHeight) => {
              const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
              const boxSize = Math.max(180, Math.floor(minEdge * 0.72));
              return { width: boxSize, height: boxSize };
            },
            aspectRatio: 1,
          },
          (decodedText) => {
            if (!cancelled) {
              onScanRef.current(decodedText);
            }
          },
          () => {
            // Frame scan error is expected when no QR is in view
          },
        );
        if (!cancelled) {
          setStatus('scanning');
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (/permission|denied|notallowed/i.test(msg)) {
          setStatus('denied');
          setErrorMsg('Camera permission was denied. Upload a QR image or paste a PingMe link below.');
        } else {
          setStatus('error');
          setErrorMsg('Could not access the camera on this device. You can upload a QR image instead.');
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      const instance = scannerRef.current;
      scannerRef.current = null;
      if (instance) {
        const stopPromise = instance.isScanning ? instance.stop() : Promise.resolve();
        stopPromise
          .catch(() => {})
          .finally(() => {
            try {
              instance.clear();
            } catch {
              // ignore cleanup errors
            }
          });
      }
    };
  }, [active, restartKey]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);

    try {
      const tempScanner = new Html5Qrcode('pingme-qr-file-reader', { verbose: false });
      const result = await tempScanner.scanFile(file, true);
      try {
        tempScanner.clear();
      } catch {
        // ignore
      }
      onScanRef.current(result);
    } catch {
      setErrorMsg('No valid QR code found in the selected image. Try a clearer photo or screenshot.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-3xl border-2 border-[var(--border)] bg-[#171717] shadow-[5px_5px_0px_var(--shadow-color)]">
        <div id={SCANNER_REGION_ID} className="h-full w-full" />
        <div id="pingme-qr-file-reader" className="hidden" />

        {status === 'scanning' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative h-[68%] w-[68%] rounded-2xl border-2 border-[#D4FA38] shadow-[0_0_0_9999px_rgba(23,23,23,0.48)]">
              <span className="absolute -left-1 -top-1 h-7 w-7 rounded-tl-xl border-l-[5px] border-t-[5px] border-[#D4FA38]" />
              <span className="absolute -right-1 -top-1 h-7 w-7 rounded-tr-xl border-r-[5px] border-t-[5px] border-[#D4FA38]" />
              <span className="absolute -bottom-1 -left-1 h-7 w-7 rounded-bl-xl border-b-[5px] border-l-[5px] border-[#D4FA38]" />
              <span className="absolute -bottom-1 -right-1 h-7 w-7 rounded-br-xl border-b-[5px] border-r-[5px] border-[#D4FA38]" />
            </div>
          </div>
        )}

        {status === 'starting' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-zinc-950 text-zinc-300">
            <Loader2 className="h-6 w-6 animate-spin text-lime-400" />
            <p className="text-xs">Starting rear camera...</p>
          </div>
        )}

        {(status === 'denied' || status === 'error') && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-zinc-950 p-6 text-center text-zinc-300">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-900 text-zinc-400">
              <CameraOff className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-white">Camera unavailable</p>
            <p className="text-xs text-zinc-400">{errorMsg}</p>
            <Button variant="outline" size="sm" onClick={() => setRestartKey((k) => k + 1)}>
              <Camera className="h-3.5 w-3.5" />
              Retry camera
            </Button>
          </div>
        )}
      </div>

      {errorMsg && status === 'scanning' && (
        <p className="text-center text-xs text-amber-600 dark:text-amber-300">{errorMsg}</p>
      )}

      <div className="flex justify-center">
        <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
          <ImageUp className="h-4 w-4" />
          Upload QR image from gallery
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileUpload}
        />
      </div>
    </div>
  );
}
