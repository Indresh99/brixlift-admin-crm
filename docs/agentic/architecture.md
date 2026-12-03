# Admin CRM architecture

The admin CRM is a React single-page application. Its route registry defines staff screens and their navigation roles. The Spring Boot backend owns authentication and record-level access. The frontend API module provides shared session, JSON, multipart, and download behavior.

```mermaid
flowchart LR
    Staff[Staff browser] --> Router[BrowserRouter and route guards]
    Session[Auth context and local session] --> Router
    Router --> Layout[CRM layout]
    Layout --> Pages[Feature pages]
    Pages --> Client[crmApi]
    Session --> Client
    Client --> API[Spring Boot API]
    Client --> Toast[Toast provider]
```

| Layer | Responsibility | Source |
| --- | --- | --- |
| Bootstrap and navigation | Root providers, route composition, role gates, and shared shell | [main](../../src/main.jsx) · [App](../../src/App.jsx) · [routes](../../src/routes.jsx) · [layout](../../src/components/AppLayout.jsx) |
| Session | Login, signup, logout, and navigation guards | [AuthContext](../../src/auth/AuthContext.jsx) · [ProtectedRoute](../../src/components/ProtectedRoute.jsx) · [RoleRoute](../../src/components/RoleRoute.jsx) |
| Feature screens | Manage leads, customers, properties, published content, team and reporting | [Pages](../../src/pages) |
| Data and feedback | API origin, token header, request/response helpers, refresh keys, notifications and errors | [API config](../../src/config/api.js) · [crmApi](../../src/services/crmApi.js) · [resource hook](../../src/hooks/useCrmResource.js) · [toast](../../src/toast) |

## Route and role map

| Route paths | Navigation access |
| --- | --- |
| `/login`, `/signup` | Public entry points. Backend limits signup to first-owner initialization. |
| `/`, `/leads`, `/customers`, `/properties`, `/activity`, `/mail` | Owner, manager, sales |
| `/properties/new`, `/properties/:id`, `/notifications` | Owner, manager, sales. Hidden from the main route menu. |
| `/careers`, `/blogs`, `/team`, `/reports` | Owner and manager |

Per-action rendering and server checks can further restrict operations. `Projects.jsx` and the older mailbox component are present in source. The current route registry determines which screens the deployed bundle exposes.

Vite builds the static bundle in `dist`. The [deploy workflow](../../.github/workflows/deploy-prod.yml) syncs it to private S3 and invalidates CloudFront. CloudFront routes missing paths to `index.html` for client-side deep links. [Terraform](../../terraform/prod/main.tf)
