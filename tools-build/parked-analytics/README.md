# Analytics (parked)

Analytics is switched off. Nothing here is loaded by the live site, and the admin dashboard
is not reachable. The code is kept so it can be brought back later.

| File here | Original location | What it does |
|---|---|---|
| `assets-js/analytics.js` | `assets/js/analytics.js` | Loads Google Analytics 4 and Microsoft Clarity once their IDs are set. Captures UTM campaign data. Defines `window.KFSTrack`. |
| `assets-js/admin.js` | `assets/js/admin.js` | Dashboard script. |
| `admin/analytics.html` | `admin/analytics.html` | Internal lead dashboard page. |
| `api/analytics.js` | `api/analytics.js` | Node serverless endpoint the dashboard reads. It does not run on standard Hostinger shared hosting. |

## To switch it back on later

1. Move `assets-js/analytics.js` back to `assets/js/analytics.js`.
2. Add `<script src="assets/js/analytics.js" defer></script>` after the `config.js` tag on each page
   (use `../` on pages inside a folder). Easiest: restore that line in `tools-build/gen-legal.js`,
   `tools-build/gen-services.js` and `tools-build/inject-analytics.js`, then run `node tools-build/build.js`.
3. Put your IDs in `assets/js/config.js` (`ga4MeasurementId`, `clarityProjectId`).
4. Add the privacy policy wording for analytics cookies before going live with it.
5. The admin dashboard needs a Node host (Vercel or Netlify), so decide whether you need it.
