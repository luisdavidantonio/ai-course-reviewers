import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const RAW_BASE = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');

export function withBase(path: string): string {
  if (!path) return RAW_BASE ? `${RAW_BASE}/` : '/';
  if (/^(https?:|mailto:|tel:|#)/i.test(path)) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (!RAW_BASE) return normalized;
  if (normalized === RAW_BASE || normalized.startsWith(`${RAW_BASE}/`)) return normalized;
  return `${RAW_BASE}${normalized}`;
}

export function stripBase(pathname: string): string {
  if (!pathname) return '/';
  if (RAW_BASE && pathname.startsWith(RAW_BASE)) {
    const rest = pathname.slice(RAW_BASE.length);
    return rest.startsWith('/') ? rest : `/${rest}`;
  }
  return pathname;
}
