"use client";

import Image from 'next/image';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { downloadFile } from '@/lib/export-utils';
import { QRCodeGeneratorData } from './qr-generator-engine';
import { StatRows } from './simple-dashboard';

interface QRCodeDashboardProps {
  data: QRCodeGeneratorData;
}

export function QRCodeDashboard({ data }: QRCodeDashboardProps) {
  const downloadPng = () => {
    const a = document.createElement('a');
    a.href = data.dataUrl;
    a.download = 'qr-code.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-4">
        <Image unoptimized src={data.dataUrl} alt="QR code" width={280} height={280} className="h-auto max-w-full rounded-lg border border-border bg-white p-2" />
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button type="button" size="sm" onClick={downloadPng}>
            <Download className="mr-1.5 h-3.5 w-3.5" /> PNG
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => downloadFile(data.svgMarkup, 'qr-code.svg', 'image/svg+xml')}
          >
            <Download className="mr-1.5 h-3.5 w-3.5" /> SVG
          </Button>
        </div>
      </div>
      <StatRows
        rows={[
          ['Payload', data.text],
          ['Version', data.version],
          ['Error correction', data.errorCorrectionLevel],
        ]}
      />
    </div>
  );
}
