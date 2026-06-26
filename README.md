# Excel2Tableau — Static Demo Frontend

A **fully static, self-contained** build of the Excel2Tableau UI for a single demo
flow: **`Sales_Dashboard.xlsx`**. It looks and behaves exactly like the live app
(login → upload → analyze → plan → design → generate → validate), but there is
**no backend and no API calls** — every response, intermediate dataset and
download is served from bundled files under [`public/demo/`](./public/demo).

This project is intentionally kept **separate** from the integrated
`frontend/` (which talks to the FastAPI backend). Use this one for demos and for
deployment to **Azure Static Web Apps**.

## How it works

- The API layer (`src/api/client.ts`, `src/api/endpoints.ts`) is reimplemented to
  read static JSON from `public/demo/` instead of calling a server. The exported
  function signatures are unchanged, so all pages, components, hooks, stores and
  types are **identical** to the live app.
- A tiny in-memory **mock job engine** simulates the async analyze/plan/generate/
  validate/publish jobs (progress bars + polling) with no network.
- **Demo mode is ON by default** (`src/store/demo.ts`), so each wizard step replays
  the bundled `Sales_Dashboard.xlsx` results with realistic progress animations.

### Bundled demo data (`public/demo/`)

| File | Purpose |
| --- | --- |
| `token.json`, `user.json` | Login + current user |
| `history.json` | Workbook list (1 entry) |
| `dashboard.json` | Full workbook detail: parsed IR + AI analysis + conversion run + 33 generated assets |
| `lineage.json` | Excel → Tableau formula lineage |
| `plan.json` | Conversion plan (flow, component mapping, risks) |
| `validation.json` | AI validation report |
| `Sales_Dashboard.xlsx` | The source workbook |
| `Sales_Dashboard.twb` / `.twbx` / `.hyper` | Real generated Tableau outputs (downloadable) |

Most of this data was extracted from a real backend conversion run, so the screens
show authentic intermediate data.

## Run locally

```bash
cd frontend-static-demo
npm install
npm run dev        # http://localhost:5173
```

The login screen is pre-filled with demo credentials; any credentials work.

## Build

```bash
npm run build      # → dist/
npm run preview    # serve the production build locally
```

## Deploy to Azure Static Web Apps

No backend / API is required.

- **App location:** `frontend-static-demo`
- **Output location:** `dist`
- **Api location:** *(leave empty)*

`public/staticwebapp.config.json` is copied into `dist/` and provides the SPA
navigation fallback so client-side routes (e.g. `/workbook/1/analysis`) resolve on
refresh and deep links.

Example GitHub Actions step:

```yaml
- uses: Azure/static-web-apps-deploy@v1
  with:
    azure_static_web_apps_api_token: ${{ secrets.AZURE_STATIC_WEB_APPS_API_TOKEN }}
    action: upload
    app_location: "frontend-static-demo"
    output_location: "dist"
    # api_location intentionally omitted — no backend
```
