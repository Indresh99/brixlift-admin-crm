# Brixlift admin CRM agent guide

The CRM is the staff workspace for managing property listings, leads, customers, and public blog and career content. The public website supplies buyer enquiries and reads published content from the same backend.

[Architecture and roles](architecture.md) · [Staff flows](flows.md) · [CRM API methods](endpoints.md)

## Runtime and entry points

- React and Vite with MUI, React Router, and Quill for blog editing. [`src/main.jsx`](../../src/main.jsx) mounts the router, authentication, and toast providers. [`App.jsx`](../../src/App.jsx) builds the route tree from [`routes.jsx`](../../src/routes.jsx). [AppLayout](../../src/components/AppLayout.jsx) and [AppBar](../../src/components/AppBar.jsx) provide the shared navigation.
- [AuthContext](../../src/auth/AuthContext.jsx) manages login, first-owner signup, and local logout. [ProtectedRoute](../../src/components/ProtectedRoute.jsx) checks the session and [RoleRoute](../../src/components/RoleRoute.jsx) checks route roles. The API is the authority for data access and mutations.
- [API config](../../src/config/api.js) accepts `VITE_API_BASE_URL` as an origin and appends `/api`. [crmApi](../../src/services/crmApi.js) attaches the bearer token, handles API errors, and exposes JSON, multipart, and download calls. Session state is stored in local storage. [useCrmResource](../../src/hooks/useCrmResource.js) loads a resource and refreshes when its loader or refresh key changes.

## Find the right files

| Task | Start here |
| --- | --- |
| Sign-in, sign-up, or route access | [AuthPage](../../src/pages/AuthPage.jsx), [AuthContext](../../src/auth/AuthContext.jsx), [route definitions](../../src/routes.jsx) |
| Dashboard, leads, pipeline, or spreadsheet import/export | [Dashboard](../../src/pages/DashBoard.jsx), [Leads](../../src/pages/Leads.jsx), [CRM API client](../../src/services/crmApi.js) |
| Customer records | [Customer](../../src/pages/Customer.jsx) and the customer methods in [crmApi](../../src/services/crmApi.js) |
| Listings, edit form, or media uploads | [Properties](../../src/pages/Properties.jsx), [PropertyEditor](../../src/pages/PropertyEditor.jsx), and the property methods in [crmApi](../../src/services/crmApi.js) |
| Blog publishing or careers | [Blogs](../../src/pages/Blogs.jsx), [Careers](../../src/pages/Careers.jsx) |
| Staff, activity, notifications, or reporting | [Team](../../src/pages/Team.jsx), [Activities](../../src/pages/Activities.jsx), [Notifications](../../src/pages/Notifications.jsx), [Reports](../../src/pages/Reports.jsx) |
| Company mailbox or lead imports | [Mail](../../src/pages/Mail.jsx) for Hostinger webmail, [Team](../../src/pages/Team.jsx) for CRM mail import settings, and the backend importer for automated lead intake |

Some source files predate the current routes. Use `routes.jsx` to check reachability. `Projects.jsx` and `Mail 2.jsx` currently have no registered route. Hidden routes such as property edit and notifications remain reachable where their role guard permits.

## Cross-repository contracts

- **Roles.** Dashboard, leads, customers, properties, activity, notifications, and mail appear for `OWNER`, `MANAGER`, and `SALES` where routed. Blogs, careers, team, and reports use owner and manager routes. Individual actions can have narrower backend checks. Review the server rule alongside UI changes.
- **Leads.** The leads screen uses `GET /api/leads` for pagination, search, and `leadId` deep links. Website, manual, Excel, and 99acres email sources share the lead pipeline. Actions cover status, assignment, deletion, spreadsheet transfer, and customer conversion. The backend determines which leads staff can view, which actions they can take, and when conversion is allowed.
- **Properties.** The editor submits the property DTO through the authenticated CRM API client. Image, brochure, and promo video calls use multipart property endpoints. An editor change can affect backend persistence and both the summary and detail views on the public site.
- **Publishing.** CRM blogs use the `/api/blog-posts` family and careers use `/api/career-posts`. The website reads the public blog and careers routes. Blog editing includes rich text, a slug, and SEO fields. Changes to stored content or slugs can affect the public rendering, detail metadata, and sitemap.

## Local checks and hosting

```bash
npm ci
VITE_API_BASE_URL=http://localhost:8080 npm run dev
npm run lint
npm run build
```

Vite defaults to port 5173. Run the backend with a disposable database when exercising login, roles, writes, uploads, or lead conversion. Check workflows with appropriate test accounts. For publish or property changes, confirm the affected record through the public website as well. [Package scripts](../../package.json) and [CI](../../.github/workflows/build-verify.yml) define the lint and build checks.

Production runs at `admin-crm.brixlift.com`. [The deploy workflow](../../.github/workflows/deploy-prod.yml) builds `dist`, syncs it to private S3, and invalidates CloudFront. [Terraform](../../terraform/prod/main.tf) defines the distribution and the `index.html` fallback for client routes.
