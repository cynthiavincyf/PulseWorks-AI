# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## CI/CD and deployment

The GitHub Actions workflow runs the backend Jest/Supertest suite against a MongoDB service, builds the frontend, runs `npm audit` and Snyk across both npm projects, then triggers deployments after successful pushes to `main`.

The application and CI use Node.js 22 or newer, as required by the backend AI SDK.

Configure these GitHub repository secrets:

- `SNYK_TOKEN` — API token from Snyk. Security scanning is a required CI gate.
- `RENDER_DEPLOY_HOOK_URL` — deploy hook URL for the Render backend service.
- `VERCEL_DEPLOY_HOOK_URL` — deploy hook URL for the Vercel frontend project.

Set the GitHub repository variable `VITE_API_URL` and the Vercel project's production `VITE_API_URL` to the deployed backend URL ending in `/api` (for example, `https://<render-service>.onrender.com/api`). Production frontend builds reject non-HTTPS API URLs.

Create a MongoDB Atlas database and set its connection string as Render's `MONGO_URI`; restrict Atlas network access to the Render service's outbound IPs where possible. Create the backend service from `render.yaml` and configure its listed environment variables in Render, including `CLIENT_URL` set to the exact HTTPS Vercel origin. Production startup requires an HTTPS `CLIENT_URL`; it is used for both REST and Socket.IO CORS. Production auth cookies are HttpOnly, Secure, and SameSite=None, and Render/Vercel provide HTTPS termination.

Configure the Vercel project to build from the repository root with `npm run build` and output directory `dist`. Create deploy hooks in each provider and save their URLs as the repository secrets above; do not commit or share the URLs publicly.

To run backend tests locally with an existing MongoDB, set `TEST_MONGO_URI` (for example `mongodb://127.0.0.1:27017/pulseworks_test`) before running `npm test` from `backend`. If unset, tests use `mongodb-memory-server`.

## Dependency security audit

As of 2026-12-11, `npm audit` reports zero vulnerabilities in both the frontend and backend dependency trees. The lockfiles pin patched transitive dependencies through npm overrides. No unresolved npm audit advisories remain; rerun `npm audit` and `npm audit --prefix backend` to refresh the report.
