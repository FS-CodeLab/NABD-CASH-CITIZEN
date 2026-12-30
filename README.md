# NABD CASH — Citizen & Merchant PWA

واجهة المواطن والتاجر لنظام نبض كاش، باللغة العربية واتجاه RTL. التاجر يستخدم نفس التطبيق بعد اعتماد دوره من الإدارة.

## Local
```bash
cp .env.example .env.local
npm install
npm run dev
```

## Vercel
- Framework: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Root directory: `./`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`

لا تضع مفاتيح Service Role أو أسرار مزودي الدفع في هذا المستودع. الخدمات المالية غير المكتملة مخفية ولا تنفذ معاملات فعلية.
