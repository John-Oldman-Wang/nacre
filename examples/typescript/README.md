# TypeScript

Plain TypeScript compiled into a single bundle (`dist/main.js`) with [esbuild](https://esbuild.github.io/) and type-checked strictly against `@nacrejs/types`.

Both platforms build the same interactive task list from a shared model (`src/model.ts`), using each platform's own views and event types (`@nacrejs/types` on iOS, `@nacrejs/types/android` on Android).

## Run it

```bash
cd ios        # or: cd android
npm install
npm start     # npm run build, then nacre run
```

Type-check without running:

```bash
npm run check
```

## Files

| File | Role |
| --- | --- |
| `tsconfig.json` | Strict TypeScript config (`noEmit: true`) covering `src/` |
| `src/model.ts` | Pure TypeScript types (`Task`, `Filter`) and state helpers |
| `src/ui.ts` | Small typed helpers over native views (`Label`, `ActionButton`, `TextInput`, `layoutPage`) |
| `src/main.ts` | Entry point: brings in `@nacrejs/types` (or `@nacrejs/types/android`) and wires the UI |
