# Scratch

The standalone Swift migration is underway on `jf/mac-spike`. Start the native
macOS app with:

```bash
./scripts/start-native.sh
```

It runs without Node, Metro, or CocoaPods. This first slice covers creating,
searching, editing, Markdown preview, editor font/width/spelling controls, and
saving notes, Quick Open (⌘K), back/forward navigation, and importing a copy of
the existing store.
See [the native app README](native/README.md) for data locations, validation,
and the remaining migration steps.

## Existing React Native app

React Native + react-native-macos scratch pad app with:

- Multiple notes (persisted individually)
- Light/dark theme toggle
- Quick Open (⌘K) to jump to any scratch, or start one from what you typed

## Quick Start

This project is configured to use a dedicated Metro port (`8084`) to avoid collisions with other React Native projects.

Dependencies install with the Yarn 4 version pinned in `package.json`. Enable Corepack so that version is selected:

```bash
corepack enable
yarn install
```

Run in two terminals from project root:

Terminal A:

```bash
yarn start:metro
```

Terminal B:

```bash
yarn start:macos
```

Print the local command reference any time:

```bash
yarn helper
```

After a native change (`.m/.mm/.h/.swift`, pbxproj, bundled resources), just re-run `yarn start:macos` — it quits the running app, does an incremental build (only changed files recompile), and relaunches. If things are stale or broken, use the full refresh:

```bash
yarn start:macos:clean
```

## Quick Open

Press **⌘K**, choose **Scratch → Quick Open**, or click the ⌘K badge in the toolbar search field. The palette lists recent scratches and narrows as you type, matching titles and note text. Return opens the highlighted row. The last row starts a new scratch, using your query as its title when you have typed one. Esc closes the palette.

The search field filters the sidebar in place. Quick Open is the jump palette.

## Scripts

- `yarn helper`
  - Prints the local runbook: start commands, macOS refresh paths, checks, and setup status.
- `yarn start:metro`
  - Starts Metro on `8084` with `--reset-cache`.
- `yarn start:macos`
  - Quits the running app, incrementally builds/runs the macOS app, connects to Metro on `8084`, no internal packager. This is the fast path for small native changes.
- `yarn start:macos:clean`
  - Full refresh: quits the running app, runs `light:clean:macos` (build output + DerivedData), installs macOS Pods, then builds and starts the app.
- `yarn quit:macos`
  - Quits the running Scratch app if it is running.
- `yarn pods:macos`
  - Runs `pod install` from the `macos` directory.
- `yarn clean:metro`
  - Kills app/Metro processes and clears watchman/Metro caches. No rebuild.
- `yarn mega:clean`
  - Nuclear option: kills Metro, clears caches, reinstalls `node_modules` and Pods.
- `yarn macos`
  - Alias for `yarn start:macos`.
- `yarn lint`
  - Runs ESLint.
- `yarn test`
  - Runs the Vitest unit tests.
- `yarn test:watch`
  - Re-runs those tests when files change.

## Tests

Unit tests run in Node with Vitest. They cover note organization, Quick Open ranking, the save queue, sidebar titles, theme preferences, editor fonts, and main-pane routes. A macOS build and Metro are not required.

`__tests__/App.test.tsx` still renders the app shell with the React Native Jest preset (`yarn jest __tests__/App.test.tsx`). Vitest cannot parse Flow syntax in that native import graph, so it is not part of `yarn test`.

```bash
yarn test
yarn test:watch
```

> Why quit first? `run-macos` launches the app with `open`, and if an old instance is still running, macOS just refocuses it — you end up testing stale native code with fresh JS from Metro.

## Process Reset (When Things Get Weird)

Kill app + Metro processes and clear watchman/Metro caches:

```bash
yarn clean:metro
```

Then restart with the two-terminal flow above.

## Full Clean Rebuild (macOS)

Use this after native code changes or persistent startup issues:

```bash
yarn start:metro
# in second terminal:
yarn start:macos:clean
```

Deeper reset for pod or dependency issues (reinstalls `node_modules` and Pods):

```bash
yarn mega:clean
```

Final script lineup:

```bash
yarn start:macos        — fast path (quit + incremental build + relaunch)
yarn start:macos:clean  — full refresh (quit + clean + pods + build)
yarn clean:metro        — kill processes + Metro/watchman caches, no rebuild
yarn mega:clean         — nuclear (node_modules + Pods reinstall)
```

## Common Errors

### `No script URL provided`

Usually means Metro is not running on the expected port.

Fix:

1. Start Metro with `yarn start:metro` (port `8084`).
2. Run app with `yarn start:macos`.
3. If still broken, run the reset steps above and rebuild.

### Fast Refresh not updating

- Ensure Metro and app are started with the two-terminal flow.
- Confirm app connects to the same port (`8084`).
- Native file changes (`.m/.mm/.h`) require rebuild, not just hot reload.

### Multiple RN projects conflict

This repo is pinned to `8084` specifically to avoid that. Always run scripts from this repo root.

## Development Notes

- Theme bootstrap is in `src/styles/unistyles.ts`.
- Runtime theme preference sync is handled in `src/screens/ScratchPad.tsx`.
- Note persistence and preferences are in `src/services/storage.ts`.
