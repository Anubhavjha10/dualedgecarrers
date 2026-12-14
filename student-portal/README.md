# DualEdge Careers — Standalone Student Portal

Independent Next.js (App Router) application for the DualEdge Careers Student Portal, prepared for deployment at **`https://students.dualedgecareers.com`**.

## Getting Started

```bash
npm install
npm run dev
```

To create a production build and run it locally:

```bash
npm run build
npm run start
```

## Environment Variables

Copy `.env.example` to `.env.local` and configure values matching your environment:

| Variable | Description | Default |
| --- | --- | --- |
| `BACKEND_API_URL` | Server-side Spring Boot REST API base URL used by `app/api/[...path]/route.ts` | `http://localhost:8080` |
| `NEXT_PUBLIC_API_URL` | Fallback backend API URL (used directly only when `NEXT_PUBLIC_DIRECT_API=true`) | `http://localhost:8080` |
| `NEXT_PUBLIC_DIRECT_API` | Keep `false` so browser requests go through the Next.js `/api/*` proxy (no cross-origin CORS issues) | `false` |
| `NEXT_PUBLIC_APP_URL` | Canonical URL of the Student Portal | `https://students.dualedgecareers.com` |
| `NEXT_PUBLIC_MAIN_SITE_URL` | URL of the main DualEdge Careers public website and `/admin` panel | `https://www.dualedgecareers.com` |

## Backend Compatibility Notes

- Uses the exact same Spring Boot REST API (`/api/v1/*` and `/api/*` Razorpay endpoints) and JWT session format (`dualedge_auth_session_v1`) as the main website.
- Does **not** duplicate student accounts or introduce a separate database/auth provider.
- **Cross-subdomain sessions**: Because `localStorage` and `sessionStorage` are scoped per origin, signing in on `www.dualedgecareers.com` does not automatically copy JWT tokens to `students.dualedgecareers.com` — students sign in directly at `https://students.dualedgecareers.com/login` (using the exact same credentials and backend user table).
- **CORS / Proxy**: Keeping `NEXT_PUBLIC_DIRECT_API=false` routes browser API requests through `app/api/[...path]/route.ts` on the same origin (`students.dualedgecareers.com/api/*`). If switching `NEXT_PUBLIC_DIRECT_API=true`, ensure your Spring Boot CORS policy explicitly allows `https://students.dualedgecareers.com`.
- **Password Reset Emails**: Ensure the backend's password-reset email link template points to `https://students.dualedgecareers.com/forgot-password` (or routes students there).
