# 지출 기록 — app code

`build.mjs` joins every `*.js` file here **in name order** into one `<script>` (one shared scope inside an
IIFE, strict mode) and puts it where `<!--APP-->` is in `../app.html`. Styles are in `../styles.css`.
There are no imports: a file can use anything defined by a file before it, and functions (hoisted) from any file.

| file | what | touches the DOM |
| --- | --- | --- |
| 00-base | formatting, dates, month keys, `today` (refreshable with `setToday()`) | `$` only |
| 01-icons | category icons and UI glyphs | no |
| 02-categories | default and edited categories (`CATS`, `CAT`, `catOf`, `storeCats`) | no |
| 03-store | `data`, loading/upgrading (`initData`, `useData`), saving (`persist`), backups, clear | no |
| 04-fixed | 고정비 rules: monthly records, skip, stop, create/update, candidates | no |
| 05-transit | 출근/퇴근 rides, K-패스 estimate | no |
| 06-names | name index and suggestions, `sameName` | no |
| 07-month | the month being viewed (`vy`, `vm`, `tab`), month totals, groups | no |
| 09-init | `initData()` — loads the data before any screen code runs | |
| 10-ui | sheets, `commit`, `goBack`, `armable`, toast, `rowHTML` | yes |
| 11-home … 17-settings | one file per screen | yes |
| 90-main | auto backup (`Cloud.init`), new-day refresh, first `render()` | yes |

Files 00–07 only define things and never touch the page, so `tools/test-domain.cjs` can run them in Node.

## Rules of thumb

- **Change data, then `commit()`** (saves, backs up, redraws the page and the open sheet). Inside a flow that
  then moves to another sheet, `persist()` + `goBack(to)` does the same (goBack redraws).
- **Where to go after saving**: pass a back target when opening a sheet — `'sub'`, `'transit'`, `'fxlist'`,
  `'cat:<id>'` or nothing (close). `goBack(to)` handles it.
- **Undo**: `toast(msg, undoFn)`; `undoFn` only changes `data`, the toast calls `commit()` after it.
- **A sheet that shows data** registers its redraw: `sheetRefresh.set(el, fn)`, so `commit()` keeps it current.
- **Two-tap buttons** (delete, stop): `armable(btn, {...})`, then `if (arm.tap()) doIt()`.
- **Names in HTML** always go through `esc()`. `rowHTML(item, subText)` escapes its sub text itself.
- **Dates**: never cache `TODAY`/`CUR_M` in a const; they move when the app is reopened on a new day.
- **New stored field**: add it to the `data` comment in 03-store, `upgrade()` (default), `parseBackup()`
  and `backupPayload()`; bump `DATA_V` if old data needs converting.

## Tests

```
node build.mjs && node tools/test-domain.cjs && node tools/smoke.cjs
```
`smoke.cjs` clicks through every screen of the built app (fake clock, 2026-12-31 → next day) and fails on any page error.
