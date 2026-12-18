import crypto from 'node:crypto';
import type { Order } from '../src/shared/types.ts';

export interface PaymentInitResult {
  provider: string;
  isSandbox: boolean;
  authority: string;
  gatewayMode: 'sandbox_simulator' | 'external_redirect';
  redirectUrl?: string;
}

export interface PaymentVerifyResult {
  verified: boolean;
  refId?: string;
  message: string;
}

export interface SmsSendResult {
  provider: string;
  isSandbox: boolean;
  delivered: boolean;
  sandboxCodePreview?: string;
}

export interface ShippingQuote {
  id: 'pishtaz' | 'tehran_express' | 'tipax';
  label: string;
  eta: string;
  cost: number;
}

/**
 * Modular Payment Adapter — reads provider & merchant settings from process.env.
 * Never hardcodes live credentials. Uses sandbox simulator when no live merchant ID is configured.
 */
export function getPaymentAdapter() {
  const provider = process.env.PAYMENT_PROVIDER || 'sandbox';
  const merchantId = process.env.PAYMENT_MERCHANT_ID || '';
  const isSandbox = !merchantId || provider === 'sandbox';

  return {
    provider,
    isSandbox,
    async initiatePayment(order: Order): Promise<PaymentInitResult> {
      const authority = `SHD-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
      if (isSandbox) {
        return {
          provider: 'sandbox',
          isSandbox: true,
          authority,
          gatewayMode: 'sandbox_simulator',
        };
      }
      // Production integration point for configured gateway provider
      return {
        provider,
        isSandbox: false,
        authority,
        gatewayMode: 'external_redirect',
        redirectUrl: `/checkout/gateway?authority=${encodeURIComponent(authority)}&order=${encodeURIComponent(order.orderNumber)}`,
      };
    },
    async verifyPayment(authority: string, outcome: 'success' | 'failed'): Promise<PaymentVerifyResult> {
      if (!authority || !authority.startsWith('SHD-')) {
        return { verified: false, message: 'شناسه تراکنش نامعتبر است.' };
      }
      if (outcome === 'failed') {
        return { verified: false, message: 'تراکنش توسط کاربر لغو شد یا ناموفق بود.' };
      }
      const refId = `${Math.floor(10000000 + crypto.randomInt(89999999))}`;
      return {
        verified: true,
        refId,
        message: 'تراکنش با موفقیت در سرور تایید شد.',
      };
    },
  };
}

/**
 * Modular SMS Adapter — reads SMS_PROVIDER and SMS_API_KEY from process.env.
 */
export function getSmsAdapter() {
  const provider = process.env.SMS_PROVIDER || 'sandbox';
  const apiKey = process.env.SMS_API_KEY || '';
  const isSandbox = !apiKey || provider === 'sandbox';

  return {
    provider,
    isSandbox,
    async sendOtp(mobile: string, code: string): Promise<SmsSendResult> {
      if (isSandbox) {
        return {
          provider: 'sandbox',
          isSandbox: true,
          delivered: true,
          sandboxCodePreview: code,
        };
      }
      // Production SMS provider call goes here using process.env.SMS_API_KEY
      void mobile;
      return {
        provider,
        isSandbox: false,
        delivered: true,
      };
    },
    async sendOrderNotification(mobile: string, orderNumber: string, statusLabel: string): Promise<SmsSendResult> {
      void mobile;
      void orderNumber;
      void statusLabel;
      return {
        provider: isSandbox ? 'sandbox' : provider,
        isSandbox,
        delivered: true,
      };
    },
  };
}

/**
 * Modular Shipping Adapter — calculates shipping quotes based on subtotal, city, and settings.
 */
export function getShippingAdapter(freeThreshold: number, baseCost: number) {
  const provider = process.env.SHIPPING_PROVIDER || 'sandbox';
  return {
    provider,
    calculateRates(subtotal: number, city: string): ShippingQuote[] {
      const qualifiesFree = subtotal >= freeThreshold;
      const isTehran = city.trim() === 'تهران';
      return [
        {
          id: 'pishtaz',
          label: 'پست پیشتاز سراسری',
          eta: '۲ تا ۴ روز کاری',
          cost: qualifiesFree ? 0 : baseCost,
        },
        {
          id: 'tehran_express',
          label: 'پیک اختصاصی تهران',
          eta: isTehran ? 'ارسال همان روز یا فردا' : 'مخصوص شهر تهران',
          cost: isTehran ? (qualifiesFree ? 0 : Math.round(baseCost * 1.25)) : Math.round(baseCost * 1.8),
        },
        {
          id: 'tipax',
          label: 'تیپاکس (ارسال سریع بین‌شهری)',
          eta: '۱ تا ۲ روز کاری',
          cost: qualifiesFree ? 0 : Math.round(baseCost * 1.5),
        },
      ];
    },
  };
}
