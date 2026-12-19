# Admin CRM staff flows

## Sign in and open the workspace

1. The auth form posts to login or first-owner signup. The API returns a token and user record.
2. Auth context saves the session locally. Route guards select the sections associated with the user's role. API calls append the stored bearer token.
3. Logout clears the local session. The server still applies its JWT and account rules to authenticated requests.

[AuthPage](../../src/pages/AuthPage.jsx) · [AuthContext](../../src/auth/AuthContext.jsx) · [CRM API client](../../src/services/crmApi.js)

## Follow up a buyer enquiry

1. Open the paginated lead list or navigate to `/leads?leadId=...` from a related activity or notification. The backend scopes results by role and assignment.
2. Use the lead form to change assignment, status, or notes where permitted. The CRM refreshes data after mutations. Spreadsheet upload and filtered download support bulk work.
3. Convert an eligible lead through the conversion action. The backend creates the customer and removes the converted lead from the active pipeline. Review the resulting customer in the customers screen.

[Leads](../../src/pages/Leads.jsx) · [Notifications](../../src/pages/Notifications.jsx) · [Customer](../../src/pages/Customer.jsx)

## Create or edit a property

1. Open the property list and choose create or edit. An edit uses a numeric ID to load the current detail.
2. Upload images, brochure, or promotional video as needed. The backend returns media URLs for the editor fields.
3. Save the property payload. Create uses POST and edit uses PUT. Check that returned data renders in both the public listing and detail views. If media succeeds before the property save, the saved record still depends on the final create or update request.

[Properties](../../src/pages/Properties.jsx) · [PropertyEditor](../../src/pages/PropertyEditor.jsx) · [CRM API client](../../src/services/crmApi.js)

## Publish blog or career content

Blogs use a Quill editor with headline, body, slug, publication and SEO fields, and optional image upload. Careers use their own listing form. After updating publish state, check public discovery and detail data plus metadata where applicable.

[Blogs](../../src/pages/Blogs.jsx) · [Careers](../../src/pages/Careers.jsx)

## Manage staff and inbound email

The Team screen manages accounts and exposes mail import settings where allowed. The active Mail screen provides Hostinger webmail access and client settings. Automated 99acres lead intake runs in the backend and enters the same lead pipeline.

[Team](../../src/pages/Team.jsx) · [Mail](../../src/pages/Mail.jsx)
