# Security and privacy

## Model

Soochna Sahayak is a static, client-side web app.

- No server, accounts, analytics or third-party requests. Fonts and libraries are
  bundled.
- Data entered (including bank account numbers, IFSC codes and mobile numbers in the
  PLP report) is stored unencrypted in the browser's `localStorage` on the user's
  device: drafts per module and up to 20 recently exported reports.
- Generated PDF and Excel files are saved wherever the browser saves downloads.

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

PDF and Excel generation use `html2canvas`, `jspdf` and `write-excel-file`, loaded
on demand. The app only writes spreadsheets; it never parses uploaded files.
