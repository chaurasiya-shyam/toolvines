'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import { Download, Sliders, Trash2, QrCode } from 'lucide-react';
import dynamic from 'next/dynamic';
import { DropZone } from '@/components/tools/shared/DropZone';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useToast } from '@/lib/hooks/useToast';
import { exportOutputFile } from '@/lib/tool-utils';
import { trackDownload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';

// Dynamic import for client-side rendering
const QRCodeSVG = dynamic(
  () => import('qrcode.react').then((m) => ({ default: m.QRCodeSVG })),
  { loading: () => <div className="h-44 w-44 animate-pulse rounded-xl bg-slate-200" />, ssr: false }
);

type QrType = 'url' | 'text' | 'wifi' | 'email' | 'sms' | 'vcard' | 'phone' | 'whatsapp' | 'geo';

/** Most bytes a version 40 QR code can hold at each error correction level. */
const QR_CAPACITY = { L: 2953, M: 2331, Q: 1663, H: 1273 } as const;

export default function QrCodeGenerator({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();

  const preset = useToolPreset();
  const [qrType, setQrType] = useState<QrType>(() => {
    const asked = readToolQuery(preset).get('type');
    return asked === 'wifi' || asked === 'vcard' ? asked : 'url';
  });

  // Input states depending on types — initialized clean without dummy defaults
  const [urlInput, setUrlInput] = useState<string>('');
  const [textInput, setTextInput] = useState<string>('');
  
  // WiFi
  const [wifiSsid, setWifiSsid] = useState<string>('');
  const [wifiPassword, setWifiPassword] = useState<string>('');
  const [wifiAuth, setWifiAuth] = useState<string>('WPA');

  // Email
  const [emailAddress, setEmailAddress] = useState<string>('');
  const [emailSubject, setEmailSubject] = useState<string>('');
  const [emailBody, setEmailBody] = useState<string>('');

  // SMS
  const [smsPhone, setSmsPhone] = useState<string>('');
  const [smsMessage, setSmsMessage] = useState<string>('');

  // Phone
  const [phoneInput, setPhoneInput] = useState<string>('');

  // WhatsApp
  const [waPhone, setWaPhone] = useState<string>('');
  const [waMessage, setWaMessage] = useState<string>('');

  // Geo Location
  const [geoLat, setGeoLat] = useState<string>('');
  const [geoLng, setGeoLng] = useState<string>('');

  // vCard
  const [vCardName, setVCardName] = useState<string>('');
  const [vCardPhone, setVCardPhone] = useState<string>('');
  const [vCardEmail, setVCardEmail] = useState<string>('');
  const [vCardOrg, setVCardOrg] = useState<string>('');
  const [vCardUrl, setVCardUrl] = useState<string>('');

  const applyExample = () => {
    switch (qrType) {
      case 'url':
        setUrlInput('https://toolvines.com');
        break;
      case 'text':
        setTextInput('Welcome to ToolVines — Fast, private in-browser utilities.');
        break;
      case 'wifi':
        setWifiSsid('ToolVines_Secure_5G');
        setWifiPassword('CoffeePass99');
        setWifiAuth('WPA');
        break;
      case 'email':
        setEmailAddress('contact@toolvines.com');
        setEmailSubject('Product Feedback');
        setEmailBody('Hi ToolVines Team, I am enjoying your privacy-first web utilities.');
        break;
      case 'sms':
        setSmsPhone('+12025550192');
        setSmsMessage('Hello from ToolVines!');
        break;
      case 'phone':
        setPhoneInput('+12025550192');
        break;
      case 'whatsapp':
        setWaPhone('12025550192');
        setWaMessage('Hello! I would like more information.');
        break;
      case 'geo':
        setGeoLat('37.7749');
        setGeoLng('-122.4194');
        break;
      case 'vcard':
        setVCardName('Alex Morgan');
        setVCardPhone('+12025550192');
        setVCardEmail('alex.m@example.com');
        setVCardOrg('ToolVines Platform');
        setVCardUrl('https://toolvines.com');
        break;
    }
    success('Loaded sample example data.');
  };

  const clearInputs = () => {
    setUrlInput('');
    setTextInput('');
    setWifiSsid('');
    setWifiPassword('');
    setEmailAddress('');
    setEmailSubject('');
    setEmailBody('');
    setSmsPhone('');
    setSmsMessage('');
    setPhoneInput('');
    setWaPhone('');
    setWaMessage('');
    setGeoLat('');
    setGeoLng('');
    setVCardName('');
    setVCardPhone('');
    setVCardEmail('');
    setVCardOrg('');
    setVCardUrl('');
    info('Inputs cleared.');
  };

  // Customization styling
  const [qrColor, setQrColor] = useState<string>('#1e1b4b');
  const [qrBgColor, setQrBgColor] = useState<string>('#ffffff');
  const [qrSize, setQrSize] = useState<number>(250);
  const [qrMargin, setQrMargin] = useState<number>(4);
  const [qrEcc, setQrEcc] = useState<'L' | 'M' | 'Q' | 'H'>('M');

  // Logo branding & adjustments
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoSrc, setLogoSrc] = useState<string>('');
  const [logoPadding, setLogoPadding] = useState<boolean>(true);
  const [logoSize, setLogoSize] = useState<number>(35);
  const [logoRotation, setLogoRotation] = useState<number>(0);
  const [logoOffsetX, setLogoOffsetX] = useState<number>(0);
  const [logoOffsetY, setLogoOffsetY] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement | null>(null);

  // Apply rotation and position shifts to the logo inside the generated SVG element
  useEffect(() => {
    if (!containerRef.current) return;
    const svgImage = containerRef.current.querySelector('image');
    if (svgImage) {
      // Calculate qrcode.react's centered position
      const defaultX = (220 - logoSize) / 2;
      const defaultY = (220 - logoSize) / 2;
      
      const finalX = defaultX + logoOffsetX;
      const finalY = defaultY + logoOffsetY;
      
      svgImage.setAttribute('x', String(finalX));
      svgImage.setAttribute('y', String(finalY));

      if (logoRotation !== 0) {
        // rotation center is 110, 110 (220/2)
        svgImage.setAttribute('transform', `rotate(${logoRotation}, 110, 110)`);
      } else {
        svgImage.removeAttribute('transform');
      }
    }
  }, [logoSrc, logoSize, logoRotation, logoOffsetX, logoOffsetY]);

  // Deriving output text dynamically from inputs to avoid synchronous state triggers in effect hooks
  const qrString = useMemo(() => {
    let str = '';
    switch (qrType) {
      case 'url':
        str = urlInput.trim();
        break;
      case 'text':
        str = textInput.trim();
        break;
      case 'wifi':
        if (!wifiSsid.trim()) return '';
        str = `WIFI:T:${wifiAuth};S:${wifiSsid.replace(/([\\;,:])/g, '\\$1')};P:${wifiPassword.replace(/([\\;,:])/g, '\\$1')};;`;
        break;
      case 'email':
        if (!emailAddress.trim()) return '';
        str = `mailto:${emailAddress}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
        break;
      case 'sms':
        if (!smsPhone.trim()) return '';
        str = `SMSTO:${smsPhone}:${smsMessage}`;
        break;
      case 'phone':
        if (!phoneInput.trim()) return '';
        str = `tel:${phoneInput.trim()}`;
        break;
      case 'whatsapp':
        if (!waPhone.trim()) return '';
        str = `https://wa.me/${waPhone.replace(/\+/g, '')}?text=${encodeURIComponent(waMessage)}`;
        break;
      case 'geo':
        if (!geoLat.trim() || !geoLng.trim()) return '';
        str = `geo:${geoLat},${geoLng}`;
        break;
      case 'vcard':
        if (!vCardName.trim()) return '';
        str = `BEGIN:VCARD\nVERSION:3.0\nFN:${vCardName}\nN:${vCardName}\nTEL:${vCardPhone}\nEMAIL:${vCardEmail}\nORG:${vCardOrg}\nURL:${vCardUrl}\nEND:VCARD`;
        break;
      default:
        str = urlInput.trim();
        break;
    }
    return str;
  }, [qrType, urlInput, textInput, wifiSsid, wifiPassword, wifiAuth, emailAddress, emailSubject, emailBody, smsPhone, smsMessage, phoneInput, waPhone, waMessage, geoLat, geoLng, vCardName, vCardPhone, vCardEmail, vCardOrg, vCardUrl]);
  const qrBytes = useMemo(() => new TextEncoder().encode(qrString).length, [qrString]);
  const qrTooLong = qrBytes > QR_CAPACITY[qrEcc];

  const handleLogoSelected = (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setLogoFile(file);

    const reader = new FileReader();
    reader.onload = (e) => {
      setLogoSrc(e.target?.result as string);
      success('Logo graphic uploaded.');
    };
    reader.readAsDataURL(file);
  };

  const handleClearLogo = () => {
    setLogoFile(null);
    setLogoSrc('');
    setLogoSize(35);
    setLogoRotation(0);
    setLogoOffsetX(0);
    setLogoOffsetY(0);
    info('Logo removed.');
  };

  // Export as PNG — 2× HiDPI canvas for sharp, scannable download
  const handleExportPng = () => {
    if (!qrString.trim() || qrTooLong) {
      toastError('Please enter a URL or content to generate and export your QR code.');
      return;
    }
    if (!containerRef.current) return;
    const svgElement = containerRef.current.querySelector('svg');
    if (!svgElement) return;

    const startMs = Date.now();

    // Stamp the target export size on a clone so the browser rasterises at full resolution
    const EXPORT_SCALE = 2; // 2× ensures ≥4px per QR module — reliable scanning
    const exportSize = qrSize * EXPORT_SCALE;
    const clone = svgElement.cloneNode(true) as SVGElement;
    clone.setAttribute('width', String(exportSize));
    clone.setAttribute('height', String(exportSize));
    const svgString = new XMLSerializer().serializeToString(clone);

    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const blobURL = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = exportSize;
      canvas.height = exportSize;
      const ctx = canvas.getContext('2d');
      if (!ctx) { URL.revokeObjectURL(blobURL); return; }

      // Fill background colour
      ctx.fillStyle = qrBgColor;
      ctx.fillRect(0, 0, exportSize, exportSize);

      // Explicitly scale to canvas dimensions (fixes mis-size when SVG natural != qrSize)
      ctx.drawImage(img, 0, 0, exportSize, exportSize);
      URL.revokeObjectURL(blobURL);

      canvas.toBlob((pngBlob) => {
        if (pngBlob) {
          const filename = `qr_code_${Date.now()}.png`;
          exportOutputFile({ blob: pngBlob, filename, mimeType: 'image/png' });
          trackDownload(tool.id, filename, pngBlob.size);
          trackSuccess(tool.id, Date.now() - startMs);
          success('QR Code exported as PNG (2× high-resolution).');
        }
      }, 'image/png');
    };
    img.onerror = () => URL.revokeObjectURL(blobURL);
    img.src = blobURL;
  };

  // Export as SVG
  const handleExportSvg = () => {
    if (!qrString.trim() || qrTooLong) {
      toastError('Please enter a URL or content to generate and export your QR code.');
      return;
    }
    if (!containerRef.current) return;
    const svgElement = containerRef.current.querySelector('svg');
    if (!svgElement) return;

    const startMs = Date.now();
    const svgString = new XMLSerializer().serializeToString(svgElement);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const filename = `qr_code_${Date.now()}.svg`;
    exportOutputFile({ blob, filename, mimeType: 'image/svg+xml' });
    trackDownload(tool.id, filename, blob.size);
    trackSuccess(tool.id, Date.now() - startMs);
    success('QR Code exported as SVG.');
  };

  // Export as PDF
  const handleExportPdf = async () => {
    if (!qrString.trim() || qrTooLong) {
      toastError('Please enter a URL or content to generate and export your QR code.');
      return;
    }
    if (!containerRef.current) return;
    const svgElement = containerRef.current.querySelector('svg');
    if (!svgElement) return;

    const startMs = Date.now();
    try {
      const svgString = new XMLSerializer().serializeToString(svgElement);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const blobURL = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = 800;
        canvas.height = 800;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.fillStyle = qrBgColor;
        ctx.fillRect(0, 0, 800, 800);
        ctx.drawImage(img, 50, 50, 700, 700);

        canvas.toBlob(async (pngBlob) => {
          if (!pngBlob) return;
          // Dynamically leverage pdf-lib if available, or fall back to native print window
          const pdfBytes = await new Promise<Uint8Array | null>((resolvePdf) => {
            const reader = new FileReader();
            reader.onload = () => resolvePdf(new Uint8Array(reader.result as ArrayBuffer));
            reader.readAsArrayBuffer(pngBlob);
          });

          if (pdfBytes) {
            // Import dynamic pdf-lib if present
            const pdfLib = (window as any).PDFLib;
            if (pdfLib) {
              const pdfDoc = await pdfLib.PDFDocument.create();
              const page = pdfDoc.addPage([600, 600]);
              const pngImage = await pdfDoc.embedPng(pdfBytes);
              page.drawImage(pngImage, {
                x: 50,
                y: 50,
                width: 500,
                height: 500,
              });
              const savedBytes = await pdfDoc.save();
              const fileBlob = new Blob([savedBytes], { type: 'application/pdf' });
              const filename = `qr_code_${Date.now()}.pdf`;
              exportOutputFile({ blob: fileBlob, filename, mimeType: 'application/pdf' });
              trackDownload(tool.id, filename, fileBlob.size);
              success('QR Code exported as PDF.');
            } else {
              // Native fallback print window
              const printWindow = window.open('', '_blank');
              if (printWindow) {
                printWindow.document.write(`<html><body><img src="${canvas.toDataURL()}" style="max-width:100%"/></body></html>`);
                printWindow.document.close();
                printWindow.print();
              }
            }
          }
        }, 'image/png');
      };
      img.src = blobURL;
    } catch (err: any) {
      trackError(tool.id, err.message || 'QR PDF export failure');
      toastError('Failed to generate PDF layout.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Designer Side Panel */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-3 dark:text-slate-300 dark:border-slate-800">
            What should the QR code open?
          </h2>

          {/* Type selectors */}
          <div
            role="tablist"
            aria-label="Select QR Code Type"
            className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl dark:bg-slate-800"
          >
            {(
              [
                ['url', 'URL'],
                ['text', 'Text'],
                ['wifi', 'WiFi'],
                ['email', 'Email'],
                ['sms', 'SMS'],
                ['vcard', 'vCard'],
                ['phone', 'Phone'],
                ['whatsapp', 'WhatsApp'],
                ['geo', 'Location'],
              ] as const
            ).map(([type, label]) => (
              <button
                key={type}
                id={`qr-tab-${type}`}
                role="tab"
                aria-selected={qrType === type}
                aria-controls="qr-content-panel"
                type="button"
                onClick={() => setQrType(type)}
                className={`py-1.5 text-center text-[10px] font-bold rounded-lg transition-all ${
                  qrType === type
                    ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                    : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Quick Action Bar for Example / Reset */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Your details
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={applyExample}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold transition dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
                title="Fill sample data for testing"
              >
                Show an example
              </button>
              {(urlInput || textInput || wifiSsid || emailAddress || smsPhone || phoneInput || waPhone || geoLat || vCardName) && (
                <button
                  type="button"
                  onClick={clearInputs}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 text-[11px] font-semibold transition dark:text-slate-400 dark:hover:text-rose-400 dark:hover:bg-rose-950/60"
                  title="Clear all fields"
                >
                  <Trash2 className="h-3 w-3" /> Clear
                </button>
              )}
            </div>
          </div>

          {/* Input forms depending on active tab type */}
          <div id="qr-content-panel" role="tabpanel" aria-labelledby={`qr-tab-${qrType}`} className="space-y-3 pt-2">
            {qrType === 'url' && (
              <div>
                <label className="tv-label" htmlFor="qr-url-input">Website URL</label>
                <input
                  id="qr-url-input"
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  className="tv-input mt-1"
                  placeholder="https://example.com"
                />
              </div>
            )}

            {qrType === 'text' && (
              <div>
                <label className="tv-label" htmlFor="qr-text-payload">Text</label>
                <textarea
                  id="qr-text-payload"
                  rows={3}
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  className="tv-textarea mt-1 text-xs"
                  placeholder="Type anything..."
                />
              </div>
            )}

            {qrType === 'wifi' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="tv-label" htmlFor="wifi-ssid-input">Wi-Fi name</label>
                  <input
                    id="wifi-ssid-input"
                    type="text"
                    value={wifiSsid}
                    onChange={(e) => setWifiSsid(e.target.value)}
                    className="tv-input mt-1"
                    placeholder="MySSID"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="wifi-password-input">Wi-Fi password</label>
                  <PasswordInput
                    id="wifi-password-input"
                    value={wifiPassword}
                    onChange={(e) => setWifiPassword(e.target.value)}
                    className="tv-input mt-1"
                    placeholder="WPA password"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="wifi-auth-select">Security</label>
                  <select
                    id="wifi-auth-select"
                    value={wifiAuth}
                    onChange={(e) => setWifiAuth(e.target.value)}
                    className="tv-input mt-1"
                  >
                    <option value="WPA">WPA/WPA2</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">No Password</option>
                  </select>
                </div>
              </div>
            )}

            {qrType === 'email' && (
              <div className="space-y-3">
                <div>
                  <label className="tv-label" htmlFor="email-to-input">To Email Address</label>
                  <input
                    id="email-to-input"
                    type="email"
                    value={emailAddress}
                    onChange={(e) => setEmailAddress(e.target.value)}
                    className="tv-input mt-1"
                    placeholder="name@domain.com"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="email-subject-input">Subject Line</label>
                  <input
                    id="email-subject-input"
                    type="text"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    className="tv-input mt-1"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="email-body-input">Email Draft Body</label>
                  <textarea
                    id="email-body-input"
                    rows={2}
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    className="tv-textarea mt-1 text-xs"
                  />
                </div>
              </div>
            )}

            {qrType === 'sms' && (
              <div className="space-y-3">
                <div>
                  <label className="tv-label" htmlFor="sms-phone-input">Phone Number</label>
                  <input
                    id="sms-phone-input"
                    type="tel"
                    value={smsPhone}
                    onChange={(e) => setSmsPhone(e.target.value)}
                    className="tv-input mt-1"
                    placeholder="+1234567890"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="sms-message-input">SMS Message</label>
                  <textarea
                    id="sms-message-input"
                    rows={2}
                    value={smsMessage}
                    onChange={(e) => setSmsMessage(e.target.value)}
                    className="tv-textarea mt-1 text-xs"
                  />
                </div>
              </div>
            )}

            {qrType === 'phone' && (
              <div>
                <label className="tv-label" htmlFor="qr-phone-input">Phone number</label>
                <input
                  id="qr-phone-input"
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="tv-input mt-1"
                  placeholder="+1234567890"
                />
              </div>
            )}

            {qrType === 'whatsapp' && (
              <div className="space-y-3">
                <div>
                  <label className="tv-label" htmlFor="wa-phone-input">WhatsApp Phone Number</label>
                  <input
                    id="wa-phone-input"
                    type="tel"
                    value={waPhone}
                    onChange={(e) => setWaPhone(e.target.value)}
                    className="tv-input mt-1"
                    placeholder="919876543210"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="wa-message-input">Pre-filled Chat Message</label>
                  <textarea
                    id="wa-message-input"
                    rows={2}
                    value={waMessage}
                    onChange={(e) => setWaMessage(e.target.value)}
                    className="tv-textarea mt-1 text-xs"
                  />
                </div>
              </div>
            )}

            {qrType === 'geo' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="tv-label" htmlFor="geo-latitude-input">Latitude</label>
                  <input
                    id="geo-latitude-input"
                    type="text"
                    value={geoLat}
                    onChange={(e) => setGeoLat(e.target.value)}
                    className="tv-input mt-1"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="geo-longitude-input">Longitude</label>
                  <input
                    id="geo-longitude-input"
                    type="text"
                    value={geoLng}
                    onChange={(e) => setGeoLng(e.target.value)}
                    className="tv-input mt-1"
                  />
                </div>
              </div>
            )}

            {qrType === 'vcard' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="tv-label" htmlFor="vcard-fullname-input">Full Name</label>
                    <input
                      id="vcard-fullname-input"
                      type="text"
                      value={vCardName}
                      onChange={(e) => setVCardName(e.target.value)}
                      className="tv-input mt-1"
                    />
                  </div>
                  <div>
                    <label className="tv-label" htmlFor="vcard-phone-input">Phone</label>
                    <input
                      id="vcard-phone-input"
                      type="tel"
                      value={vCardPhone}
                      onChange={(e) => setVCardPhone(e.target.value)}
                      className="tv-input mt-1"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="tv-label" htmlFor="vcard-email-input">Email</label>
                    <input
                      id="vcard-email-input"
                      type="email"
                      value={vCardEmail}
                      onChange={(e) => setVCardEmail(e.target.value)}
                      className="tv-input mt-1"
                    />
                  </div>
                  <div>
                    <label className="tv-label" htmlFor="vcard-organization-input">Organization</label>
                    <input
                      id="vcard-organization-input"
                      type="text"
                      value={vCardOrg}
                      onChange={(e) => setVCardOrg(e.target.value)}
                      className="tv-input mt-1"
                    />
                  </div>
                </div>
                <div>
                  <label className="tv-label" htmlFor="vcard-website-input">Website URL</label>
                  <input
                    id="vcard-website-input"
                    type="url"
                    value={vCardUrl}
                    onChange={(e) => setVCardUrl(e.target.value)}
                    className="tv-input mt-1"
                    placeholder="https://example.com"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Color & eye customizers */}
          <div className="border-t border-slate-100 pt-4 space-y-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-slate-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Design
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="tv-label" htmlFor="qr-fg-color">QR Color</label>
                <div className="flex gap-2 mt-1">
                  <input
                    id="qr-fg-color"
                    type="color"
                    value={qrColor}
                    onChange={(e) => setQrColor(e.target.value)}
                    className="h-10 w-12 border rounded-xl cursor-pointer"
                  />
                  <input
                    aria-label="Hex QR color"
                    type="text"
                    value={qrColor}
                    onChange={(e) => setQrColor(e.target.value)}
                    className="tv-input flex-1 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="tv-label" htmlFor="qr-bg-color">Background Color</label>
                <div className="flex gap-2 mt-1">
                  <input
                    id="qr-bg-color"
                    type="color"
                    value={qrBgColor}
                    onChange={(e) => setQrBgColor(e.target.value)}
                    className="h-10 w-12 border rounded-xl cursor-pointer"
                  />
                  <input
                    aria-label="Hex background color"
                    type="text"
                    value={qrBgColor}
                    onChange={(e) => setQrBgColor(e.target.value)}
                    className="tv-input flex-1 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                  <span id="qr-size-label">Size (px)</span>
                  <span className="font-mono">{qrSize}px</span>
                </div>
                <input
                  type="range"
                  min="150"
                  max="400"
                  value={qrSize}
                  onChange={(e) => setQrSize(Number(e.target.value))}
                  aria-label="QR Code Sizing in pixels"
                  aria-describedby="qr-size-label"
                  className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="ecc-select">Still works if damaged</label>
                <select
                  id="ecc-select"
                  value={qrEcc}
                  onChange={(e) => setQrEcc(e.target.value as any)}
                  className="tv-input mt-1"
                >
                  <option value="L">A little (7%)</option>
                  <option value="M">Some (15%)</option>
                  <option value="Q">A lot (25%)</option>
                  <option value="H">Most (30%), best with a logo</option>
                </select>
              </div>
            </div>

            {/* Logo uploads */}
            <div className="space-y-3 pt-2">
              <label className="tv-label">Your logo</label>
              {!logoSrc ? (
                <DropZone
                  accept="image/*"
                  onFilesSelected={handleLogoSelected}
                  label="Logo for the middle"
                />
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between border border-slate-200 p-2 rounded-xl bg-slate-50 text-xs dark:border-slate-800 dark:bg-slate-950/40">
                    <div className="flex items-center gap-2">
                      <img src={logoSrc} className="h-8 w-8 object-contain rounded" alt="" />
                      <span className="truncate max-w-[150px] font-medium text-slate-700 dark:text-slate-300">
                        {logoFile?.name}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearLogo}
                      className="text-[10px] font-bold text-rose-600 hover:underline dark:text-rose-400"
                    >
                      Change Logo
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id="logo-padding-check"
                      type="checkbox"
                      checked={logoPadding}
                      onChange={(e) => setLogoPadding(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4 dark:border-slate-700 dark:text-indigo-400"
                    />
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400" htmlFor="logo-padding-check">
                      Clear space behind the logo
                    </label>
                  </div>

                  {/* Logo size, rotation, and offsets styling customizers */}
                  <div className="space-y-3 p-3 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800 animate-in fade-in duration-200 mt-3 text-xs">
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                      Move the logo
                    </span>
                    
                    <div className="grid grid-cols-2 gap-3">
                      {/* Logo Size Slider */}
                      <div>
                        <div className="flex justify-between font-bold text-slate-600 dark:text-slate-350">
                          <span id="logo-size-label">Logo Size</span>
                          <span className="font-mono">{logoSize}px</span>
                        </div>
                        <input
                          type="range"
                          min="15"
                          max="65"
                          value={logoSize}
                          onChange={(e) => setLogoSize(Number(e.target.value))}
                          aria-label="Logo Overlay Size in pixels"
                          aria-describedby="logo-size-label"
                          className="w-full h-1 bg-slate-200 dark:bg-slate-850 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600"
                        />
                      </div>

                      {/* Logo Rotation Slider */}
                      <div>
                        <div className="flex justify-between font-bold text-slate-600 dark:text-slate-350">
                          <span id="logo-rotate-label">Rotation</span>
                          <span className="font-mono">{logoRotation}°</span>
                        </div>
                        <input
                          type="range"
                          min="-180"
                          max="180"
                          value={logoRotation}
                          onChange={(e) => setLogoRotation(Number(e.target.value))}
                          aria-label="Logo Overlay Rotation in degrees"
                          aria-describedby="logo-rotate-label"
                          className="w-full h-1 bg-slate-200 dark:bg-slate-850 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      {/* Logo Position X Slider */}
                      <div>
                        <div className="flex justify-between font-bold text-slate-600 dark:text-slate-350">
                          <span id="logo-x-label">Left / right</span>
                          <span className="font-mono">{logoOffsetX > 0 ? `+${logoOffsetX}` : logoOffsetX}px</span>
                        </div>
                        <input
                          type="range"
                          min="-30"
                          max="30"
                          value={logoOffsetX}
                          onChange={(e) => setLogoOffsetX(Number(e.target.value))}
                          aria-label="Logo Horizontal Position offset in pixels"
                          aria-describedby="logo-x-label"
                          className="w-full h-1 bg-slate-200 dark:bg-slate-850 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600"
                        />
                      </div>

                      {/* Logo Position Y Slider */}
                      <div>
                        <div className="flex justify-between font-bold text-slate-600 dark:text-slate-350">
                          <span id="logo-y-label">Up / down</span>
                          <span className="font-mono">{logoOffsetY > 0 ? `+${logoOffsetY}` : logoOffsetY}px</span>
                        </div>
                        <input
                          type="range"
                          min="-30"
                          max="30"
                          value={logoOffsetY}
                          onChange={(e) => setLogoOffsetY(Number(e.target.value))}
                          aria-label="Logo Vertical Position offset in pixels"
                          aria-describedby="logo-y-label"
                          className="w-full h-1 bg-slate-200 dark:bg-slate-850 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Preview Panel */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <div className="flex-1 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/50 p-6 min-h-[350px] dark:border-slate-800 dark:bg-slate-950/40">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-4 block">
              Your QR code
            </span>

            {qrTooLong ? (
              <div role="alert" className="max-w-xs rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                This is {qrBytes.toLocaleString('en-US')} bytes, and a QR code at this error correction level holds at most {QR_CAPACITY[qrEcc].toLocaleString('en-US')}. Shorten the text, or link to it instead.
              </div>
            ) : qrString ? (
              <>
                {/* Hidden wrapper containing the actual render */}
                <div
                  ref={containerRef}
                  style={{ backgroundColor: qrBgColor }}
                  className="p-6 rounded-2xl shadow-sm border border-slate-200/50 bg-white dark:border-slate-800 dark:bg-slate-900"
                  role="img"
                  aria-label={`Generated QR Code containing: ${qrString}`}
                >
                  <QRCodeSVG
                    value={qrString}
                    size={220}
                    bgColor={qrBgColor}
                    fgColor={qrColor}
                    level={qrEcc}
                    marginSize={qrMargin}
                    title={`QR Code representing ${qrString}`}
                    aria-label={`QR Code representing ${qrString}`}
                    imageSettings={
                      logoSrc
                        ? {
                            src: logoSrc,
                            x: undefined,
                            y: undefined,
                            height: logoSize,
                            width: logoSize,
                            excavate: logoPadding,
                          }
                        : undefined
                    }
                  />
                </div>

                <div className="mt-4 p-3 bg-slate-100 rounded-xl border border-slate-200 text-xs w-full max-w-xs text-left dark:bg-slate-800 dark:border-slate-800" aria-live="polite">
                  <span className="font-bold text-slate-700 block mb-1 dark:text-slate-300">It contains:</span>
                  <p className="font-mono text-slate-800 break-all select-all dark:text-slate-200">{qrString}</p>
                </div>
              </>
            ) : (
              <div className="py-12 px-4 text-center flex flex-col items-center justify-center max-w-xs">
                <div className="h-14 w-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-3 dark:bg-indigo-950/40 dark:border-indigo-900 dark:text-indigo-400">
                  <QrCode className="h-7 w-7" />
                </div>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Your QR code will show here</p>
                <p className="text-xs text-slate-500 mt-1 dark:text-slate-400">Type a website or your details to make it.</p>
                <button
                  type="button"
                  onClick={applyExample}
                  className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shadow-xs"
                >
                  Show an example
                </button>
              </div>
            )}

            <div className="mt-6 flex flex-col w-full max-w-xs gap-2">
              <button
                type="button"
                onClick={handleExportPng}
                disabled={!qrString}
                className={`flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white shadow-md shadow-indigo-100 transition ${
                  qrString ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-slate-300 cursor-not-allowed opacity-60'
                }`}
              >
                <Download className="h-4 w-4" /> Save PNG
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleExportSvg}
                  disabled={!qrString}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold transition dark:border-slate-800 dark:bg-slate-900 ${
                    qrString ? 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800' : 'text-slate-300 cursor-not-allowed opacity-60'
                  }`}
                >
                  Save SVG
                </button>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={!qrString}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold transition dark:border-slate-800 dark:bg-slate-900 ${
                    qrString ? 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800' : 'text-slate-300 cursor-not-allowed opacity-60'
                  }`}
                >
                  Save PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
