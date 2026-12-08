# CyberSilk project inquiry migration
FormSubmit returned HTTP 521. This independent intake is NOT deployed by a GitHub merge.
1. Create a private spreadsheet for project inquiries (or use an authorized existing private CyberSilk sheet).
2. Create a NEW standalone project at script.google.com. Copy backend/inquiry/Code.gs into its Code.gs. Do not overwrite the assessment's separate Apps Script.
3. Under Project Settings > Script properties, set DATABASE_ID to the private spreadsheet ID and NOTIFICATION_EMAIL to hello@cybersilk.online.
4. Deploy > New deployment > Web app. Execute as the owner; access Anyone, if your account permits public web apps. Approve the requested Sheets/Mail permissions. Keep the spreadsheet private.
5. Open the /exec endpoint and verify its service identity. Set window.CYBERSILK_INQUIRY_ENDPOINT in assets/inquiry-config.js to that actual endpoint. Never commit credentials.
6. Test on the live website using nonconfidential synthetic inquiry details. Confirm the matching reference is recorded in Project Inquiries, status is sent, and the notification is received at the intended mailbox. Test a retry and a rejected request. Until then, config must remain empty and the UI offers prepared direct email, not simulated form success.
7. Review privacy, retention, access, and abuse controls before commercial launch. The public endpoint has field validation, honeypot, request-ID deduplication and a global hourly cap, but no strong bot challenge or per-IP rate limiting. Pending notifications can be retried using retryPendingNotifications in the editor; a manual or owner-configured time-driven trigger is required. Google mail quota and actual cross-origin response behavior must be verified.
