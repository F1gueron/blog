# Blog Project Notes

## Hugo Shortcode for Inline Code

When converting markdown inline code to Hugo shortcodes in posts:

**Find:** `` `([^`]+)` ``  
**Replace:** `{{<inlineCode>}}$1{{</inlineCode>}}`

This converts backtick inline code (e.g., `` `CertificatePinner.check` ``) to Hugo's inlineCode shortcode format.

Use in regex find-and-replace across post files.