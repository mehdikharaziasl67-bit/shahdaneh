import type { OrderStatus, PaymentStatus } from '../shared/types';

export function toFaDigits(input: string | number): string {
  const map = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(input).replace(/\d/g, (d) => map[Number(d)]);
}

export function formatToman(amount: number): string {
  return `${toFaDigits(Math.round(amount).toLocaleString('en-US'))} تومان`;
}

export function formatNumberFa(num: number): string {
  return toFaDigits(Math.round(num).toLocaleString('en-US'));
}

export function getOrderStatusInfo(status: OrderStatus): { label: string; className: string } {
  switch (status) {
    case 'PENDING_PAYMENT':
      return { label: 'در انتظار پرداخت', className: 'bg-amber-50 text-amber-800 border border-amber-200' };
    case 'PROCESSING':
      return { label: 'در حال پردازش', className: 'bg-sky-50 text-sky-800 border border-sky-200' };
    case 'SHIPPED':
      return { label: 'ارسال شده', className: 'bg-indigo-50 text-indigo-800 border border-indigo-200' };
    case 'DELIVERED':
      return { label: 'تحویل شده', className: 'bg-emerald-50 text-emerald-800 border border-emerald-200' };
    case 'CANCELLED':
      return { label: 'لغو شده', className: 'bg-rose-50 text-rose-800 border border-rose-200' };
  }
}

export function getPaymentStatusInfo(status: PaymentStatus): { label: string; className: string } {
  switch (status) {
    case 'PAID':
      return { label: 'پرداخت موفق', className: 'bg-emerald-50 text-emerald-700 border border-emerald-200' };
    case 'PENDING':
      return { label: 'در انتظار تایید', className: 'bg-amber-50 text-amber-700 border border-amber-200' };
    case 'FAILED':
      return { label: 'پرداخت ناموفق', className: 'bg-rose-50 text-rose-700 border border-rose-200' };
    case 'REFUNDED':
      return { label: 'عودت داده شده', className: 'bg-slate-100 text-slate-700 border border-slate-200' };
    case 'UNPAID':
    default:
      return { label: 'پرداخت در محل', className: 'bg-stone-100 text-stone-700 border border-stone-200' };
  }
}

// Keep auth token strictly in JS memory (never in localStorage/sessionStorage)
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || 'خطا در ارتباط با سرور');
  }
  return data as T;
}
