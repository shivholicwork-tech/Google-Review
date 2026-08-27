import QRCode from 'qrcode';
import { QRCodeStyling } from '../types';

export interface GenerateQROptions {
  url: string;
  styling: QRCodeStyling;
  logoUrl?: string;
  size?: number;
}

/**
 * Renders QR code onto an HTML Canvas with optional central logo badge.
 */
export async function renderQRToCanvas(
  canvas: HTMLCanvasElement,
  options: GenerateQROptions
): Promise<void> {
  const { url, styling, logoUrl, size = 1024 } = options;
  const { fgColor = '#0f172a', bgColor = '#ffffff', isTransparentBg = false, includeLogo = true, errorCorrectionLevel = 'H' } = styling;

  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Clear
  ctx.clearRect(0, 0, size, size);

  // Background
  if (!isTransparentBg) {
    ctx.fillStyle = bgColor || '#ffffff';
    ctx.fillRect(0, 0, size, size);
  }

  // Generate QR onto an offscreen canvas
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, url, {
    width: size,
    margin: 3,
    errorCorrectionLevel: errorCorrectionLevel || 'H',
    color: {
      dark: fgColor || '#0f172a',
      light: isTransparentBg ? '#00000000' : (bgColor || '#ffffff')
    }
  });

  // Draw QR onto target canvas
  ctx.drawImage(qrCanvas, 0, 0, size, size);

  // Draw Logo in center if requested and provided
  if (includeLogo && logoUrl) {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load logo'));
        img.src = logoUrl;
      });

      const logoSize = Math.floor(size * 0.22);
      const center = Math.floor(size / 2);
      const startX = center - Math.floor(logoSize / 2);
      const startY = center - Math.floor(logoSize / 2);
      const padding = 12;

      // Draw background shield behind logo
      ctx.save();
      ctx.fillStyle = bgColor || '#ffffff';
      ctx.beginPath();
      ctx.arc(center, center, Math.floor(logoSize / 2) + padding, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = fgColor || '#0f172a';
      ctx.stroke();

      // Clip logo to circular/rounded shape
      ctx.beginPath();
      ctx.arc(center, center, Math.floor(logoSize / 2), 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, startX, startY, logoSize, logoSize);
      ctx.restore();
    } catch {
      // Fallback: draw a clean stylized G or Star badge if logo fails
      const logoSize = Math.floor(size * 0.2);
      const center = Math.floor(size / 2);
      const padding = 10;

      ctx.save();
      ctx.fillStyle = bgColor || '#ffffff';
      ctx.beginPath();
      ctx.arc(center, center, Math.floor(logoSize / 2) + padding, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = fgColor || '#0f172a';
      ctx.stroke();

      // Draw standard Google Review star icon
      ctx.fillStyle = '#f59e0b';
      ctx.font = `bold ${Math.floor(logoSize * 0.7)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', center, center + 2);
      ctx.restore();
    }
  }
}

/**
 * Downloads the rendered QR as high-resolution PNG
 */
export async function downloadQRPNG(
  filename: string,
  options: GenerateQROptions,
  resolution: number = 2048
): Promise<void> {
  const canvas = document.createElement('canvas');
  await renderQRToCanvas(canvas, { ...options, size: resolution });

  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `${filename || 'review-qr'}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Generates and downloads SVG representation
 */
export async function downloadQRSVG(
  filename: string,
  url: string,
  styling: QRCodeStyling
): Promise<void> {
  const svgString = await QRCode.toString(url, {
    type: 'svg',
    margin: 3,
    errorCorrectionLevel: styling.errorCorrectionLevel || 'H',
    color: {
      dark: styling.fgColor || '#0f172a',
      light: styling.isTransparentBg ? '#00000000' : (styling.bgColor || '#ffffff')
    }
  });

  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = `${filename || 'review-qr'}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(blobUrl);
}
