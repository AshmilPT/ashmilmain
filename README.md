# Ashmil PT — Public Portfolio

Static portfolio site built with HTML, CSS and browser JavaScript. Public content and contact submissions use the Supabase publishable key with row-level security. No service-role or secret key is included.

## Files
- `index.html` — page structure
- `assets/styles.css` — responsive design
- `assets/app.js` — public content loading and contact form
- `config.js` — public Supabase URL and publishable key

Supabase JS is pinned to `2.120.0`.

## Local preview
Run `run-local.bat` from the combined project bundle, or from this folder run:

```powershell
py -m http.server 4173
```

Open `http://localhost:4173`. The page shell works without database access; live content and contact submission require internet access to Supabase and the Supabase CDN.
