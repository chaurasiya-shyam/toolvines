# ToolVines Authentication & Access Policy

> **No Authentication Required:** ToolVines is a privacy-first web productivity platform. All 500+ utilities, converters, calculators, and builders execute client-side in your browser.

## Overview

- **Anonymous Access:** ToolVines does not require user registration, logins, OAuth tokens, or API keys.
- **Client-Side Privacy:** Processing occurs locally in the browser DOM / WebAssembly environment. No file data or calculations are logged or transmitted to external databases.
- **Public Endpoints:** All tool pages and public catalogs (`/all-tools.json`, `/llms.txt`) are publicly accessible without headers or session tokens.
