export interface Plan {
  id: string;
  name: string;
  months: number;
  price: number;
  features: string[];
  highlight?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: 'monthly',
    name: 'الشهرية',
    months: 1,
    price: 250,
    features: ['منيو إلكتروني كامل', 'رمز QR ورابط مشاركة', 'طلبات واتساب بلا حدود', 'دعم فني'],
  },
  {
    id: 'quarterly',
    name: 'الربع سنوية',
    months: 3,
    price: 600,
    features: ['كل مزايا الشهرية', 'توفير 150 جنيه', 'أولوية في الدعم'],
    highlight: true,
  },
  {
    id: 'yearly',
    name: 'السنوية',
    months: 12,
    price: 2000,
    features: ['كل المزايا', 'توفير 1000 جنيه', 'أولوية قصوى في الدعم'],
  },
];

/** TODO: ضع هنا اسم حسابك ورقمك على انستاباي لتحصيل مدفوعاتك */
export const INSTAPAY = {
  handle: 'your-instapay-handle',
  display: 'صاحب التطبيق',
  bankHint: 'أحوّل المبلغ على هذا العنوان في انستاباي ثم اكتب بيانات التحويل',
};
