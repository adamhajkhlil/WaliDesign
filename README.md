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
