# `<employee-stats>` element

Separate Angular application that packages `EmployeeStatsComponent` as a native custom element. No Material, NgRx, router, or ngx-translate — only the shared presentational component and its tiny built-in dictionary.

## Build

```bash
npm run build:element
```

Output: `dist/employee-stats-element/browser/main.js` (styles live inside the Shadow DOM).

## Public API

| Surface     | Kind                                         | Description                                                                                         |
| ----------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `employee`  | property (object) or attribute (JSON string) | Stats payload. Invalid JSON or missing / wrong fields → empty state (`No data` / `لا توجد بيانات`). |
| `lang`      | attribute / property                         | `'en'` or `'ar'`. Anything else falls back to `'en'`. Sets copy and text direction.                 |
| `cardClick` | DOM `CustomEvent`                            | `detail` is `'performance'`, `'annualLeave'`, or `'attendance'`.                                    |

## Plain HTML demo

See `examples/employee-stats-plain.html`. After building the element, serve the repo root with any static server and open that page (module scripts do not load from `file://`).
