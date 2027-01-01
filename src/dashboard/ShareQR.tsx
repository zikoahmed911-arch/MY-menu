import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, Link2, QrCode } from 'lucide-react';
import { useStoreData } from '../lib/StoreContext';

export default function ShareQR() {
  const { store } = useStoreData();
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);

  const publicUrl = useMemo(() => {
    if (!store) return '';
    return `${window.location.origin}/#/menu/${store.slug}`;
  }, [store]);

  useEffect(() => {
    if (!publicUrl) return;
    QRCode.toDataURL(publicUrl, {
      width: 512,
      margin: 2,
      color: { dark: store?.theme_color ?? '#0d9488', light: '#ffffff' },
      errorCorrectionLevel: 'M',
    })
      .then(setQrDataUrl)
      .catch(() => setQrError('تعذر إنشاء رمز QR'));
  }, [publicUrl, store?.theme_color]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl);
    } catch {
      const el = document.createElement('textarea');
      el.value = publicUrl;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function downloadQR() {
    if (!qrDataUrl || !store) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${store.slug}-qr.png`;
    link.click();
  }

  function downloadAndOpenWhatsAppShare() {
    const text = encodeURIComponent(`قائمة طعام ${store?.name ?? ''}:\n${publicUrl}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  }

  if (!store) return null;

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="card p-6">
        <div className="mb-4 flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--brand-light)', color: 'var(--brand)' }}
          >
            <Link2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-bold text-gray-900">رابط المنيو العام</h2>
            <p className="text-xs text-gray-500">شارك هذا الرابط مع عملائك في أي مكان</p>
          </div>
        </div>
        <div dir="ltr" className="flex items-center gap-2 rounded-xl bg-gray-50 px-4 py-3 ring-1 ring-gray-200">
          <span className="min-w-0 flex-1 truncate text-left text-sm text-gray-700">{publicUrl}</span>
          <button
            onClick={copyLink}
            className="flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--brand)' }}
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'تم النسخ' : 'نسخ'}
          </button>
        </div>
        <button
          onClick={downloadAndOpenWhatsAppShare}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
        >
          مشاركة الرابط عبر واتساب
        </button>
      </div>

      <div className="card p-6 text-center">
        <div className="mb-4 flex items-center justify-center gap-3 text-right">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--brand-light)', color: 'var(--brand)' }}
          >
            <QrCode className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-bold text-gray-900">رمز QR للمنيو</h2>
            <p className="text-xs text-gray-500">اطبعه على الترابيزات أو بطاقات المطعم</p>
          </div>
        </div>
        {qrError ? (
          <p className="py-8 text-sm text-red-600">{qrError}</p>
        ) : qrDataUrl ? (
          <div className="flex flex-col items-center gap-4">
            <img
              src={qrDataUrl}
              alt="رمز QR للمنيو"
              className="h-56 w-56 rounded-2xl ring-1 ring-gray-200"
            />
            <button onClick={downloadQR} className="btn-brand flex items-center gap-2 px-6 py-2.5 text-sm">
              <Download className="h-4 w-4" /> تحميل رمز QR
            </button>
          </div>
        ) : (
          <div className="flex h-56 w-56 mx-auto items-center justify-center rounded-2xl bg-gray-100 text-sm text-gray-400">
            جارٍ إنشاء الرمز...
          </div>
        )}
      </div>
    </div>
  );
}
