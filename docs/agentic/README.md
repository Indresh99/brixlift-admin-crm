# Admin CRM property imports

In **Properties → Import from Magicbricks**, search by city and locality or select **Property by ID or URL**. Use project or agent listings and similar properties to find individual listings. Project details, reviews, RERA records and locality trends are for reference.

[MagicbricksImport](../../src/components/MagicbricksImport.jsx) calls the authenticated backend through [crmApi](../../src/services/crmApi.js). The backend must be able to reach the scraper. Its default address is `http://127.0.0.1:8000`. Set the Spring property `magicbricks.base-url` or environment variable `MAGICBRICKS_BASEURL` if running separately. Keep the scraper on a private network.

Sort property results by date, price or rate per square foot. Select a [result photo](../../src/components/MagicbricksCard.jsx) to browse the available images with the arrow buttons or keyboard. **Back to results** restores the previous search after exploring related listings.

Location cards show sample listing photos for the selected city or locality. Landmark previews use the surrounding locality. Project cards use project photos. Visible similar listings with missing or broken images fall back to the property details endpoint. Preview photos are for browsing only.

**Review import** fetches property details. The [mapper](../../src/utils/magicbricks.js) preloads the [property editor](../../src/pages/PropertyEditor.jsx) with a single configuration. Check missing fields, image permissions and pricing before saving. On save, the backend copies Magicbricks images and PDF brochures to Brixlift S3. Other sources must be uploaded first. The editor uses `MB-<listing ID>` as the unique property code. Reimporting the same code fails instead of updating an existing property.

Only **Save property** sends `POST /api/properties`. The default status is DRAFT. Only AVAILABLE properties appear publicly. Staff inventory uses authenticated GET /api/staff/properties and its numeric ID route.

Run `node --test test/magicbricks.test.js`, `npm run lint` and `npm run build` from the CRM root.

### Property details

The [editor](../../src/components/PropertyInsights.jsx) accepts optional public facts on both new and existing properties. The [import mapper](../../src/utils/propertyInsights.js) separates unit availability from project possession and keeps all month-only dates at month precision. Use the exact possession date field when a day is known. Additional amenities and highlights use one line per entry.

Expand Nearby places to review names, categories and distances in km. Expand Monthly rates to compare project and locality prices in INR per square foot. Leave gaps blank. Check maintenance amount, frequency and basis against the original listing. Review descriptions for personal information before saving. These fields are part of the public detail response.

Run `node --test test/*.test.js` for both import and editor payload checks.

## Adding a project manually

Owners, admins and managers can choose **Projects → Add project**. Enter the name and use the same development, pricing, developer, location, media and plan controls as the editor. Upload a JPEG or PNG under Developer logo and a PDF under Brochure. Select **Create project** to save. Review is the default and Active publishes the development. No Magicbricks lookup or external ID is needed. Managers are assigned to their own new projects.

## Project imports

Choose **Projects → Import JSON** and select a file. The [importer](../../src/utils/projectExport.js) reads a single project, a wrapped `data` record or all entries in `data.results` locally. For multiple entries, the [picker](../../src/components/ProjectImport.jsx) lists the projects in file order. Search by name, developer or location and select a row to open the [editor](../../src/components/ProjectEditor.jsx). Discarding edits returns to the list. A single project opens directly. Only the selected project is created on save.

Choose the thumbnail or image count to browse that project's gallery, including plans and construction photos. The count reflects distinct image links in the file, excluding developer logos. Older files with only a cover and image count need a fresh export with galleries. Choose **Review project** or the project name to edit it. **Files from export** also shows the developer logo. Open an image or brochure in a new tab to save it locally and upload it under **Media**. The browser loads previews directly from the source. Only manually uploaded assets are attached to the project.

Review the editable project fields. Source IDs, ratings and internal management fields are excluded. CRM status starts at Review independently of construction status. **Create project** sends the reviewed request to `POST /api/projects/manual`. Active publishes the project in the catalogue.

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

Every push to main, including a merged PR, plans, builds, and publishes the CRM bundle. Manual runs plan and build only unless Deploy To Prod is run on main with deploy enabled.


## Website buyer intake

Open Customers and select the buyer name to inspect preferences and enquiry permission history. Record withdrawal only on buyer request. Review indicates a possible shared number for new website buyers. The backend scopes details and withdrawals by assignment.


## Sales operations

In Leads, select the temperature and score to see history, schedule or complete a follow-up, record a call/email/WhatsApp outcome, record buyer interest or close as Booked or Lost. Communication entries record completed interactions and send no messages. Enter dates in browser local time. Dashboard tasks show overdue and today's work in India time. Scheduling again replaces the open due date and preserves the previous entry.

Owners configure Scoring and routing. Project and location keys match exact names. New leads use saved weights. Select Recalculate for older leads and Route for unassigned leads. Comparison and shortlist points require staff-recorded evidence. Repeated signals count once. Use Qualified for sales qualification. Conversion to customer closes a lead separately from recording a booking.


## Site visits and Customer 360

Use Leads → sales history → Site visit to request a slot. In Site visits, expand Awaiting confirmation for all dates or browse by week. Assign the lead before confirming. Rescheduling preserves pending or confirmed status. Complete after the start time and record feedback, or cancel. Slots are one hour in Pune time. Staff receive CRM notifications. Contact buyers separately to communicate confirmed times. Customers → buyer name shows linked enquiries, scheduled work, visit changes, communications and permissions. Only activity linked to leads visible to the viewer is included.


## Buyer tools and optional activity

Customer 360 displays website events the buyer chose to share and the sharing decision history. An empty list can mean no consent, expiry or erasure. Calculator values, saved reports and matching preferences stay on the device unless a buyer includes them in an enquiry. These signals do not change lead scores automatically.

## Internal links in blog posts

In Blogs → New blog post or Edit article, select part of a sentence and click **Internal link** to link the selected words. For a standalone card, put the cursor in a paragraph and choose **Card after paragraph**. An empty paragraph is used directly. Search a category, pick a result, check its URL and reader preview, and edit the label before inserting. The live preview updates immediately. Normal save and publish controls still apply.

[InternalLink](../../src/guide/InternalLink.jsx) uses the public project search and available property listings through [crmApi](../../src/services/crmApi.js). Blog choices come from published CRM posts excluding the current article. The editor stores normal links using VITE_PUBLIC_SITE_URL. Keep that origin aligned with the public site.

When the public neighbourhood directory, calculator list or link styling changes, run `node scripts/sync-guide-preview.mjs` from the CRM repository with frontend-s3 beside it. Check in the updated directory.json, reader.js and reader.css under src/guide. Other builds use those files directly. Run `node --test test/*.test.js`, `npm run lint` and `npm run build`.

Choose **Card after paragraph** for a property or project to see its public photo, configurations, location and price range in the picker and live preview. Preview enquiries are disabled. The editor keeps only the link in the article and reuses detail responses for up to one minute as you type. The public reader refreshes the details from the API. The sync command also copies linked-listings.js and the public property slug directory. Refresh these when the public card or property routes change.

## Finding enquiries from blog cards

In Leads, the Source / owner column shows a Blog enquiry block for attributed enquiries. Open sales history or the linked customer’s enquiry to see the same article title and property or project name, type and ID. Both links open the public site. The names reflect the time of submission. Older enquiries and general blog enquiries have no card attribution. Deploy the V6 API first.

## Project evidence

After backend V7, open Projects → Add project or Edit project → Project evidence. Add availability, quoted price or construction milestone checks. Record a private source reference, dates and a buyer-safe summary. Review the preview, select publication for each approved check and save the project. Clearing publication withdraws that check on save. Only active eligible projects display checks. Filter the board by Evidence due for review to find checks due today or earlier in Pune, including private checks.

## Visitors

Owners can open Operations → Visitors for today's Pune session counts and expand the latest 25 anonymous timelines. The page refreshes every minute while visible. Active means an event within five minutes today. Sessions count browser activity periods, so one person may contribute several. Shared history appears under Customers according to existing assignment permissions.

Expand a session to review first and last recorded activity, elapsed span, interactions and repeat listing views. Span includes idle gaps. Property details and pricing come from the current catalogue. Earlier generic detail events have no listing reference.

Visitor context requires V8. Unlinked sessions show the first consented page's source, IP and estimated device and browser. Direct / unknown includes missing referrers. The optional map opens Google Maps with the rounded coordinates. An IP can be shared and does not identify a buyer.

## Publishing job openings

In Careers, set the title, location, type, description, requirements and display order. Activate the post to display it on /careers/ after refresh. Deactivate closed roles, including any old sample posts. Applicants send their CV by email to the address returned by the careers API.

## Neighbourhood publishing

In **Blogs → SEO and taxonomy → Neighbourhood pages**, select every area that the article covers and save or publish. Clear the selection to remove it from neighbourhood feeds. General tags, titles and keywords do not assign pages. The [blog editor](../../src/pages/Blogs.jsx) stores selections as reserved `locality:<slug>` tags using the [guide directory](../../src/guide/directory.json). Existing unassigned posts remain in the general blog library.

For published projects and available properties, use the actual locality and city fields. Avoid road names and descriptions in the locality field. A location mentioned only in the address does not qualify.

### Listing names and projects

Deploy the backend with V9 first. In Properties, choose a project by name and ID or leave the picker empty for standalone inventory. Clear an existing selection to detach. Use the project filter to see linked inventory, standalone listings or unlinked imported and legacy names. Confirm those names manually before linking. New titles follow configuration, type, purpose and location until edited. Use suggestion restores automatic naming. Existing titles remain unchanged unless edited.

### Multiple listings
Select a catalog project or enter a shared project name manually when the project is missing from the catalog. A manual name is saved on each listing without a catalog project link. Add one configuration per flat and enter each price. Each row previews its generated name and accepts its own photos and floor plans. The first photo is the main image. Use Make main to promote another photo and keep the old cover in the gallery. Removing every photo leaves that listing without images. Existing and imported galleries initialize only the original flat. Saving creates separate records. On edit the first row keeps its ID and code, and added rows get new IDs and codes. Reopen each flat separately for subsequent changes.
