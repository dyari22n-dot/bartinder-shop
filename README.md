# Bartinder Shop — پرۆژەی نوێ

پرۆژەی کۆن سڕایەوە؛ ئێستا **Next.js 16 + TypeScript + Tailwind 4** لە سفرەوە.

## دەستپێکردن

```bash
npm run dev
```

[http://localhost:3000](http://localhost:3000) — دەستکاری سەرەکی: `src/app/page.tsx`

## پاشماوەی کۆن

فایلی `.env`ی کۆن (Firebase و هتد) لە بەرامبەر فۆڵدەرەکەدا هەڵگیراوە:

`C:\Users\Dyari\Projects\.env.bartinder-shop.bak`

## گەڕانی گووگل

پەڕەی بەرهەم، بەش و براند بە metadata و canonical URL دێنە دەرەوە. `/sitemap.xml` بە شێوەی داینامیکی لینکی بەرهەمە چالاکەکان و بەش و براندەکان دەخاتە ناو خۆی؛ `/robots.txt` ڕێنمایی کراوڵ دەدات. لە productionدا دۆمەینی `https://bartinder-shop.vercel.app` وەک canonical بەکاردێت، مەگەر `NEXT_PUBLIC_SITE_URL` دۆمەینێکی تر دیاری بکات.

## وەرگێڕانی خۆکاری بەرهەم

ناوی کوردیی سۆرانی و زانیاریی بەرهەم لە کاتی پاشەکەوتکردن بە [Google Cloud Translation](https://cloud.google.com/translate/docs/setup) بۆ عەرەبی و ئینگلیزی وەردەگێڕدرێن. بۆ چالاککردنی، لە Google Cloud project ـێکدا [Cloud Translation API](https://console.cloud.google.com/apis/library/translate.googleapis.com) چالاک بکە، billing ڕێکبخە و API key ـێک دروست بکە کە تەنها بۆ Cloud Translation سنووردار کراوە؛ پاشان key ـەکە وەک environment secret ـی سێرڤەر بە ناوی `GOOGLE_TRANSLATE_API_KEY` دابنێ (لە local `.env.local`، یان لە environment settings ـی hosting) و deploy/restart بکە. key ـەکە هەرگیز بە `NEXT_PUBLIC_` مەکە.

بەبێ ئەم key ـەش پاشەکەوتکردن بەردەوام دەبێت، بەڵام بەکارهێنەر ئاگادار دەکرێتەوە کە وەرگێڕان نەکراوە؛ هەروەها کێشەی API یان quota پاشەکەوتکردن ناوەستێنێت. خانەکانی وەرگێڕانی دەستی دەپارێزرێن، و بەتاڵکردنیان داوای وەرگێڕانی خۆکار دەکات.

---

بەڵگەنامەی Next.js: [nextjs.org/docs](https://nextjs.org/docs)