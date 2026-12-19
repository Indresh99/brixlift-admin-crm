# Admin CRM property imports

In **Properties → Import from Magicbricks**, search by city and locality or select **Property by ID or URL**. Use project or agent listings and similar properties to find individual listings. Project details, reviews, RERA records and locality trends are for reference.

[MagicbricksImport](../../src/components/MagicbricksImport.jsx) calls the authenticated backend through [crmApi](../../src/services/crmApi.js). The backend must be able to reach the scraper. Its default address is `http://127.0.0.1:8000`. Set the Spring property `magicbricks.base-url` or environment variable `MAGICBRICKS_BASEURL` if running separately. Keep the scraper on a private network.

Sort property results by date, price or rate per square foot. Select a [result photo](../../src/components/MagicbricksCard.jsx) to browse the available images with the arrow buttons or keyboard. **Back to results** restores the previous search after exploring related listings.

Location cards show sample listing photos for the selected city or locality. Landmark previews use the surrounding locality. Project cards use project photos. Visible similar listings with missing or broken images fall back to the property details endpoint. Preview photos are for browsing only.

**Review import** fetches property details. The [mapper](../../src/utils/magicbricks.js) preloads the [property editor](../../src/pages/PropertyEditor.jsx) with a single configuration. Check missing fields, image permissions and pricing before saving. On save, the backend copies Magicbricks images and PDF brochures to Brixlift S3. Other sources must be uploaded first. The editor uses `MB-<listing ID>` as the unique property code. Reimporting the same code fails instead of updating an existing property.

Only **Save property** sends `POST /api/properties`. The default status is DRAFT. Public API reads may include drafts, so only save content suitable for public access.

Run `node --test test/magicbricks.test.js`, `npm run lint` and `npm run build` from the CRM root.

### Property details

The [editor](../../src/components/PropertyInsights.jsx) accepts optional public facts on both new and existing properties. The [import mapper](../../src/utils/propertyInsights.js) separates unit availability from project possession and keeps all month-only dates at month precision. Use the exact possession date field when a day is known. Additional amenities and highlights use one line per entry.

Expand Nearby places to review names, categories and distances in km. Expand Monthly rates to compare project and locality prices in INR per square foot. Leave gaps blank. Check maintenance amount, frequency and basis against the original listing. Review descriptions for personal information before saving. These fields are part of the public detail response.

Run `node --test test/*.test.js` for both import and editor payload checks.

## Adding a project manually

Owners, admins and managers can choose **Projects → Add project**. Enter the name and use the same development, pricing, developer, location, media and plan controls as the editor. Upload a JPEG or PNG under Developer logo and a PDF under Brochure. Select **Create project** to save. Review is the default and Active publishes the development. No Magicbricks lookup or external ID is needed. Managers are assigned to their own new projects.

## Project imports

Owners, admins and managers can use **Projects → Import from Magicbricks**. Search by city and optional locality or enter a project ID or URL. Select **Review**, check the development, permissions and gallery counts, then choose **Import project**. The [dialog](../../src/components/ProjectDialog.jsx) sends only the project ID and polls the authenticated import job. An import can take several minutes. If disconnected, refresh Projects before retrying.

Open the imported name on the board for the S3 gallery, brochure, unit plans, developer, RERA, specifications, price trends, locality and other fields from the project details response. Non-file links and embedded videos are omitted. The CRM status starts at Review, independently of construction status. Manager imports are assigned to the importing manager. An import starts in Review. Saving an imported project as Active publishes it in the frontend-s3 Projects catalogue unless blacklisted. Any other status removes it. No individual property listings are created. GET /api/projects/{id} returns the same nested details assembled from mapped database columns.

Property and project media must be accessible to the backend. Missing optional amenity icons, developer logos and related-project files (HTTP 404 or 410) appear under Media warnings. Project gallery, plan, brochure and S3 failures still block the save. Errors identify the field, file and failing stage. Existing rows are not bulk migrated.

## Editing projects

In Projects, select the pencil in the Actions column or **Edit project** on a manual or imported project's detail view. Save pending inline edits first. The [editor](../../src/components/ProjectEditor.jsx) loads the latest record, including unformatted budget and deadline. All projects support name, CRM status, manager display name, budget, deadline and notes. Changing the display name does not reassign access.

For manual and imported projects, expand the sections to edit development details, pricing, RERA, location, developer, amenities, unit plans, nearby places and FAQs. The construction status is independent of CRM publication status. Bedroom counts, RERA numbers and banks accept comma-separated values. Use **Make cover** to move a photo to the first position. Uploads go to Brixlift S3 immediately. Removing a file from the form or cancelling an edit does not delete the stored file.

**Save changes** sends only [changed fields](../../src/utils/projectEdit.js). Changes to Active projects appear on the next public page load. Source IDs, blacklist flags, ratings, price history and import diagnostics remain read-only.

## Reviewing project brochures

Open a catalogue project for editing or add one manually. Upload the PDF under Media. The [review panel](../../src/components/BrochureReview.jsx) polls conversion and loads thumbnails as they enter view. Select a thumbnail to zoom, trim original edges, rotate and set the category, caption and alternative text. Exclude pages with watermarks or other unwanted content. Restore returns a page to unreviewed. Select visible skips exclusions.

Choose **Save review only** to retain decisions without creating gallery images. **Approve and add to gallery** prepares selected images and adds them to **Project photos** when processing finishes. Check the photos, drag to reorder or use **Move earlier** and **Make cover**. If you closed the editor during processing, use **Add to gallery** to recover missing approved images. Save the project to publish changes according to its CRM status. Approval and gallery publication are separate. Removing an already published image requires **Remove** in the gallery. The PDF itself stays unchanged and remains downloadable if attached.

A replacement PDF gets a separate review. The version selector opens previous reviews without changing the linked PDF. Save decisions before switching. Retry transient failures, or replace a locked or invalid file. The default limits are 200 pages and 100 MiB per PDF. Project images accept JPEG, PNG and WebP up to 24 MiB. Optional MP4 uploads allow 100 MiB. Cancelled new-project uploads expire after 24 hours of inactivity. Files for saved projects are retained.

## Account-specific hosting

The production workflow uses AWS_ACCOUNT_ID, SITE_DOMAIN, TF_STATE_BUCKET, AWS_ROLE_TO_ASSUME and ADMIN_CRM_PROD_ACM_CERTIFICATE_ARN. Use a certificate in us-east-1 for admin-crm under the target zone. The bucket is brixlift-sydney-admin-crm followed by the account number. The Terraform state key is admin-crm/prod/terraform.tfstate. Run terraform test inside terraform/prod to exercise a separate account with a mock provider. The API uses HTTPS under the same zone. No browser code should call the scraper directly.

During the website migration, pushes to main and ordinary manual runs plan and build only. Once the API supports the project and brochure endpoints, run Deploy To Prod on main with deploy enabled to publish the CRM bundle.
