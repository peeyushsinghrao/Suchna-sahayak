# Security and privacy

## Model

Soochna Sahayak is a static, client-side web app.

- No server or accounts. Optional Google Analytics (off unless a Measurement ID is
  configured, and only after consent) sends page names and PDF/print counts. Fonts and libraries are
  bundled.
- Data entered (including bank account numbers, IFSC codes and mobile numbers in the
  PLP report) is stored unencrypted in the browser's `localStorage` on the user's
  device: drafts per module and up to 20 recently exported reports.
- Generated PDF files are saved wherever the browser saves downloads.

What this means for users: anyone with access to the same browser profile can open
saved drafts and recent reports. On shared computers, delete reports from the home
page or clear the site's data after use.

## Reporting a vulnerability

Please do not open a public issue for security problems. Use GitHub's
**Report a vulnerability** button on the repository's *Security* tab (private
vulnerability reporting). If that is not enabled, open an issue that only asks the
maintainer for a private contact, without details.

Useful reports include: ways to run script through entered or restored data, data
leaving the device, or a dependency vulnerability that is reachable from the app.

## Dependencies

PDF generation uses `html2canvas` and `jspdf`, loaded
on demand. The app never parses uploaded files.
