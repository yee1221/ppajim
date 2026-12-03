# Next.js 16 notes for this repo

Verified against `node_modules/next/dist/docs/` while building 빠짐표. Check those docs for anything not listed here.

- **Uncached reads**: `cacheComponents` is on. A component that reads Turso must sit inside `<Suspense>`, and `getStore()` calls `connection()` first so the build never touches the database.
- **Route params**: `params` is a Promise. Await it inside the Suspense-wrapped child, not in the page shell (`PageProps<"/projects/[id]">`).
- **Mutations**: Server Actions live in `app/actions.ts` and end with `revalidatePath("/", "layout")` so both the dashboard and the detail page refresh. Call `redirect()` outside any `try`, because it throws.
- **Error boundary**: `error.tsx` receives `{ error: unknown, retry }`. The prop is `retry`, not `reset`.
- **Not found**: `notFound()` renders the nearest `not-found.tsx`. After streaming starts the status stays 200.
- **Seam**: every DB rule lives in `lib/store.ts` (`createStore(client)`) and is tested on in-memory SQLite. Keep pages thin.
