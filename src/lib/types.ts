export interface Store {
  id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  whatsapp_number: string;
  description: string | null;
  theme_color: string;
  subscription_until: string | null;
}

export interface Category {
  id: string;
  store_id: string;
  name: string;
  sort_order: number;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  price: number;
  description: string | null;
  image_url: string | null;
  is_available: boolean;
  sort_order: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export const DEMO_SLUG = 'demo-restaurant';

export function formatEGP(price: number): string {
  return `${price.toLocaleString('ar-EG')} ج.م`;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = hex.replace('#', '').match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return null;
  return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) };
}

export function isDarkColor(hex: string): boolean {
  const rgb = hexToRgb(hex);
  if (!rgb) return false;
  const { r, g, b } = rgb;
  return 0.299 * r + 0.587 * g + 0.114 * b < 150;
}

export function lighten(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const f = (c: number) =>
    Math.min(255, Math.round(c + (255 - c) * amount))
      .toString(16)
      .padStart(2, '0');
  return `#${f(rgb.r)}${f(rgb.g)}${f(rgb.b)}`;
}

export function darken(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const f = (c: number) =>
    Math.max(0, Math.round(c * (1 - amount)))
      .toString(16)
      .padStart(2, '0');
  return `#${f(rgb.r)}${f(rgb.g)}${f(rgb.b)}`;
}

export function applyTheme(color: string) {
  const root = document.documentElement;
  root.style.setProperty('--brand', color);
  root.style.setProperty('--brand-dark', darken(color, 0.15));
  root.style.setProperty('--brand-light', lighten(color, 0.85));
}
