# Admin CRM API methods

[crmApi](../../src/services/crmApi.js) appends these paths to the origin selected in [API configuration](../../src/config/api.js). The inventory includes every exported CRM method, including helpers retained for screens outside the active route registry. For server-side route coverage and request contracts, see the [backend endpoint inventory](../../../backend/docs/agentic/endpoints.md) when the repos are available together.

- Staff requests use the shared bearer session. The guards in the CRM control navigation, while server rules determine actual access.
- JSON requests go through the shared request helper. Multipart methods use browser-generated form boundaries. Blob requests are used for spreadsheet downloads.
- Lead list calls support the paginated envelope and `page`, `size`, `q`, and `leadId` parameters. Spreadsheet download forwards its selected filters as query parameters.
- `Projects.jsx` is outside the current route registry. The active Mail screen opens webmail. The wrapper still includes mailbox methods used by the older mailbox source.

## Staff sessions and team

| Client method | Method and path | Format |
| --- | --- | --- |
| [`login`](../../src/services/crmApi.js#L118) | `POST /api/auth/login` | — |
| [`signup`](../../src/services/crmApi.js#L119) | `POST /api/auth/signup` | — |
| [`getMe`](../../src/services/crmApi.js#L120) | `GET /api/me` | — |
| [`getUsers`](../../src/services/crmApi.js#L121) | `GET /api/users` | — |
| [`getAssignableUsers`](../../src/services/crmApi.js#L122) | `GET /api/users/assignees` | — |
| [`createUser`](../../src/services/crmApi.js#L123) | `POST /api/users` | — |

## Dashboard

| Client method | Method and path | Format |
| --- | --- | --- |
| [`getDashboardSummary`](../../src/services/crmApi.js#L124) | `GET /api/dashboard/summary` | — |
| [`getDashboardPipeline`](../../src/services/crmApi.js#L125) | `GET /api/dashboard/pipeline` | — |
| [`getDashboardTasks`](../../src/services/crmApi.js#L126) | `GET /api/dashboard/tasks` | — |

## Activity and notifications

| Client method | Method and path | Format |
| --- | --- | --- |
| [`getActivities`](../../src/services/crmApi.js#L127) | `GET /api/activities` | — |
| [`getNotifications`](../../src/services/crmApi.js#L128) | `GET /api/notifications` | — |
| [`markNotificationRead`](../../src/services/crmApi.js#L129) | `PATCH /api/notifications/{id}/read` | — |
| [`markAllNotificationsRead`](../../src/services/crmApi.js#L130) | `PATCH /api/notifications/read-all` | — |

## Lead pipeline and Excel

| Client method | Method and path | Format |
| --- | --- | --- |
| [`getLeads`](../../src/services/crmApi.js#L131) | `GET /api/leads` | — |
| [`createLead`](../../src/services/crmApi.js#L132) | `POST /api/leads` | — |
| [`updateLead`](../../src/services/crmApi.js#L133) | `PATCH /api/leads/{id}` | — |
| [`deleteLead`](../../src/services/crmApi.js#L134) | `DELETE /api/leads/{id}` | — |
| [`convertLeadToCustomer`](../../src/services/crmApi.js#L135) | `POST /api/leads/{id}/convert-to-customer` | — |
| [`getLeadFilters`](../../src/services/crmApi.js#L136) | `GET /api/filters/leads` | — |
| [`uploadLeadsExcel`](../../src/services/crmApi.js#L137) | `POST /api/leads/excel/upload` | Multipart |
| [`downloadLeadsExcel`](../../src/services/crmApi.js#L142) | `GET /api/leads/excel/download` | Blob download |

## Customers

| Client method | Method and path | Format |
| --- | --- | --- |
| [`getCustomers`](../../src/services/crmApi.js#L144) | `GET /api/customers` | — |
| [`updateCustomer`](../../src/services/crmApi.js#L145) | `PATCH /api/customers/{id}` | — |

## Projects

| Client method | Method and path | Format |
| --- | --- | --- |
| [`getProjects`](../../src/services/crmApi.js#L146) | `GET /api/projects` | — |
| [`updateProject`](../../src/services/crmApi.js#L147) | `PATCH /api/projects/{id}` | — |

## Publishing

| Client method | Method and path | Format |
| --- | --- | --- |
| [`getCareerPosts`](../../src/services/crmApi.js#L148) | `GET /api/career-posts` | — |
| [`createCareerPost`](../../src/services/crmApi.js#L149) | `POST /api/career-posts` | — |
| [`updateCareerPost`](../../src/services/crmApi.js#L150) | `PATCH /api/career-posts/{id}` | — |
| [`deleteCareerPost`](../../src/services/crmApi.js#L151) | `DELETE /api/career-posts/{id}` | — |
| [`getBlogPosts`](../../src/services/crmApi.js#L152) | `GET /api/blog-posts` | — |
| [`createBlogPost`](../../src/services/crmApi.js#L153) | `POST /api/blog-posts` | — |
| [`updateBlogPost`](../../src/services/crmApi.js#L154) | `PATCH /api/blog-posts/{id}` | — |
| [`deleteBlogPost`](../../src/services/crmApi.js#L155) | `DELETE /api/blog-posts/{id}` | — |
| [`uploadBlogImage`](../../src/services/crmApi.js#L156) | `POST /api/blog-posts/images` | Multipart |

## Reports

| Client method | Method and path | Format |
| --- | --- | --- |
| [`getReports`](../../src/services/crmApi.js#L162) | `GET /api/reports` | — |

## Settings

| Client method | Method and path | Format |
| --- | --- | --- |
| [`getMailImportSettings`](../../src/services/crmApi.js#L163) | `GET /api/settings/mail-import` | — |
| [`updateMailImportSettings`](../../src/services/crmApi.js#L164) | `PATCH /api/settings/mail-import` | — |

## Property management

| Client method | Method and path | Format |
| --- | --- | --- |
| [`getProperties`](../../src/services/crmApi.js#L165) | `GET /api/properties` | — |
| [`getProperty`](../../src/services/crmApi.js#L166) | `GET /api/properties/{id}` | — |
| [`createProperty`](../../src/services/crmApi.js#L167) | `POST /api/properties` | — |
| [`updateProperty`](../../src/services/crmApi.js#L168) | `PUT /api/properties/{id}` | — |
| [`deleteProperty`](../../src/services/crmApi.js#L169) | `DELETE /api/properties/{id}` | — |
| [`uploadPropertyImages`](../../src/services/crmApi.js#L170) | `POST /api/properties/images` | Multipart |
| [`uploadPropertyBrochure`](../../src/services/crmApi.js#L176) | `POST /api/properties/brochure` | Multipart |
| [`uploadPropertyPromoVideo`](../../src/services/crmApi.js#L182) | `POST /api/properties/promo-video` | Multipart |

## Mailbox helpers

| Client method | Method and path | Format |
| --- | --- | --- |
| [`getMailInbox`](../../src/services/crmApi.js#L188) | `POST /api/mail/inbox` | — |
| [`getMailMessage`](../../src/services/crmApi.js#L189) | `POST /api/mail/message` | — |
| [`sendMail`](../../src/services/crmApi.js#L190) | `POST /api/mail/send` | — |
