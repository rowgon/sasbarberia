'use client';

import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, ExternalLink, QrCode } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import { useLocale } from '@/i18n/LocaleContext';

interface QrBookingModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  bookingPath: string;
  fileName?: string;
}

export function QrBookingModal({
  open,
  onClose,
  title,
  subtitle,
  bookingPath,
  fileName = 'barber-shop-qr.png',
}: QrBookingModalProps) {
  const { locale } = useLocale();
  const isEs = locale === 'es';
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const fullUrl = useMemo(() => {
    if (typeof window === 'undefined') return bookingPath;
    return `${window.location.origin}${bookingPath}`;
  }, [bookingPath]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    QRCode.toDataURL(fullUrl, {
      width: 512,
      margin: 2,
      color: {
        dark: '#0B0F19',
        light: '#FFFFFF',
      },
    })
      .then((dataUrl) => setQrDataUrl(dataUrl))
      .catch(() => setQrDataUrl(''));
  }, [open, fullUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <div className="space-y-4 text-center">
        {subtitle && <p className="text-xs text-[#475569]">{subtitle}</p>}

        <div className="p-4 rounded-[14px] bg-[#FFFFFF] border border-[#E2E8F0] inline-flex flex-col items-center justify-center mx-auto">
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt={title}
              className="w-56 h-56 object-contain"
            />
          ) : (
            <div className="w-56 h-56 flex items-center justify-center text-[#475569]">
              <QrCode className="w-12 h-12" />
            </div>
          )}
          <span className="mt-2 text-[11px] font-semibold text-[#507DE9]">
            {isEs ? 'Escanea para agendar tu cita' : 'Scan to book your appointment'}
          </span>
        </div>

        <div className="p-2.5 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-mono text-[#111827] break-all">
          {fullUrl}
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={copied ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
            onClick={handleCopy}
          >
            {copied ? (isEs ? 'Copiado' : 'Copied') : isEs ? 'Copiar enlace' : 'Copy link'}
          </Button>

          {qrDataUrl && (
            <a href={qrDataUrl} download={fileName}>
              <Button type="button" size="sm" leftIcon={<Download className="w-3.5 h-3.5" />}>
                {isEs ? 'Descargar QR' : 'Download QR'}
              </Button>
            </a>
          )}

          <a href={bookingPath} target="_blank" rel="noreferrer">
            <Button type="button" variant="ghost" size="sm" leftIcon={<ExternalLink className="w-3.5 h-3.5" />}>
              {isEs ? 'Abrir' : 'Open'}
            </Button>
          </a>
        </div>
      </div>
    </Modal>
  );
}
