---
name: upload-patterns
description: Recurring silent-failure spots in the upload path (plugin Upload/UploadPanel, web upload.ts, site mock server) found in ship 016
metadata:
  type: project
---

Spots to re-check whenever upload code changes (first seen ship 016, 2026-12-21):
- Summary lines capped at 300 / 1000 bytes before upload with no note in Output or the uploaded summary: the site page then differs from Output silently.
- "201 + url" success check accepts any string, including "" -> prints "Uploaded: " with no link.
- Newest report picked by largest `Report_<local time>` name: DST/timezone changes or same-second duplicate names can pick an older report and still print "Uploaded".
- site/scripts/mock-upload.ts swallows the ::1 listen error (`.on("error", () => {})`), and reloads .mock-reports files with JSON.parse only (no shape check), so a bad file can crash the list page.
- Oversize body in mock: resolve(null) then req.destroy() means the 413 never reaches the client; they see "Couldn't reach".

**Why:** spec rule for uploads is "nothing fails silently; a 201 without a URL isn't success".
**How to apply:** check these first in any later ship touching uploads; see [[report-caps]] if caps move elsewhere.
