export interface CouponRow {
  id: string;
  code: string;
  discountType: 'percent' | 'fixed_minor';
  discountValue: number;
  currency: string;
  usedCount: number;
  maxUses: number;
  isActive: boolean;
}

export interface BannerRow {
  id: string;
  placement: string;
  title: string;
  subtitle?: string | null;
  ctaUrl?: string | null;
  isActive: boolean;
}

export interface BannerFormState {
  title: string;
  subtitle: string;
}

export const EMPTY_BANNER_FORM: BannerFormState = {
  title: '',
  subtitle: '',
};

export interface CouponFormState {
  code: string;
  discountValue: number;
}

export const EMPTY_COUPON_FORM: CouponFormState = {
  code: '',
  discountValue: 15,
};
