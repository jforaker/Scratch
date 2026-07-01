# ScratchPadMacOS

React Native + react-native-macos scratch pad app with:

- Multiple notes (persisted individually)
- Per-note sidebar color tags
- Light/dark theme toggle

## Quick Start

This project is configured to use a dedicated Metro port (`8087`) to avoid collisions with other React Native projects.

Run in two terminals from project root:

Terminal A:

```bash
yarn start:metro
```

Terminal B:

```bash
yarn start:macos
```

After a native change (`.m/.mm/.h/.swift`, pbxproj, bundled resources), just re-run `yarn start:macos` — it quits the running app, does an incremental build (only changed files recompile), and relaunches. If things are stale or broken, use the full refresh:

```bash
yarn start:macos:clean
```

## Scripts

- `yarn start:metro`
  - Starts Metro on `8087` with `--reset-cache`.
- `yarn start:macos`
  - Quits the running app, incrementally builds/runs the macOS app, connects to Metro on `8087`, no internal packager. This is the fast path for small native changes.
- `yarn start:macos:clean`
  - Full refresh: quits the running app, runs `light:clean:macos` (build output + DerivedData), installs macOS Pods, then builds and starts the app.
- `yarn quit:macos`
  - Quits the running ScratchPadMacOS app if it is running.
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
  - Runs Jest.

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

1. Start Metro with `yarn start:metro` (port `8087`).
2. Run app with `yarn start:macos`.
3. If still broken, run the reset steps above and rebuild.

### Fast Refresh not updating

- Ensure Metro and app are started with the two-terminal flow.
- Confirm app connects to the same port (`8087`).
- Native file changes (`.m/.mm/.h`) require rebuild, not just hot reload.

### Multiple RN projects conflict

This repo is pinned to `8087` specifically to avoid that. Always run scripts from this repo root.

## Development Notes

- Theme bootstrap is in `src/unistyles.ts`.
- Runtime theme preference sync is handled in `src/screens/ScratchPad.tsx`.
- Note persistence and preferences are in `src/services/storage.ts`.
