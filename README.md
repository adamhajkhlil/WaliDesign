# WaliDesign

A multilingual artist portfolio and cloud-managed portfolio dashboard.

- Public portfolio: French (default), Arabic (RTL), English
- Admin: /admin (intentionally open, as requested)
- Backend: isolated Supabase project `wdcidomsgkkrprkvyljd`
- Media bucket: `walidesign-media`

## Development
`npm install` then `npm run dev`.

## Important security note
The admin dashboard has no login by design. Its database and storage write policies are therefore public. Anyone who discovers the public admin URL can modify or delete portfolio content. Never put a service-role key in this app.


## Public website deployment

The public WaliDesign website is currently served by the WaliDesign Supabase Edge Function:

- Public website: https://wdcidomsgkkrprkvyljd.supabase.co/functions/v1/walidesign-site
- Admin dashboard: https://wdcidomsgkkrprkvyljd.supabase.co/functions/v1/walidesign-site?admin=1
- Function source: `supabase/functions/walidesign-site/index.ts`

The public site uses the dedicated WaliDesign Supabase project and `walidesign-media` bucket. French is the default language; English and Arabic are available. The admin interface is intentionally unauthenticated as requested, so anyone who discovers the admin URL can modify or delete portfolio content.
