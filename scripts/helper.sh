#!/usr/bin/env bash

set -euo pipefail

readonly cyan='\033[36m'
readonly green='\033[32m'
readonly yellow='\033[33m'
readonly bold='\033[1m'
readonly reset='\033[0m'
readonly rule='──────────────────────────────────────────────────────────────'

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

command_line() {
  printf '  %b%-22s%b %s\n' "$cyan" "$1" "$reset" "$2"
}

path_status() {
  local path="$1"

  if [[ -e "$path" ]]; then
    printf '%bready%b' "$green" "$reset"
  else
    printf '%bmissing%b' "$yellow" "$reset"
  fi
}

printf '\n%bScratch · local project helper%b\n%s\n' "$bold" "$reset" "$rule"

printf '\n%bStart developing%b\n' "$bold" "$reset"
command_line 'yarn start' 'Metro on http://localhost:8084.'
command_line 'yarn start:metro' 'Metro only · http://localhost:8084 · reset cache'
command_line 'yarn start:macos' 'Quit Scratch, incremental macOS build, connect to that Metro.'
command_line 'yarn macos' 'Alias for yarn start:macos.'

printf '\n%bTwo-terminal workflow%b\n' "$bold" "$reset"
printf '  Terminal 1  yarn start:metro\n'
printf '  Terminal 2  yarn start:macos\n'
printf '  yarn start and yarn start:metro both stay on port 8084 so Metro does not\n'
printf '  collide with other React Native apps.\n'
printf '  Re-run `yarn start:macos` after native changes. It quits the running app first;\n'
printf '  otherwise macOS refocuses the old instance and you test stale native code.\n'

printf '\n%bRefresh the macOS app%b\n' "$bold" "$reset"
command_line 'yarn start:macos' 'Fast path: quit, incremental build, relaunch.'
command_line 'yarn start:macos:clean' 'Full refresh: quit, clean, pods, then build.'
command_line 'yarn quit:macos' 'Quit the running Scratch app if it is open.'
command_line 'yarn pods:macos' 'Run pod install in macos/.'

printf '\n%bOther native clients%b\n' "$bold" "$reset"
command_line 'yarn ios' 'Build/open the iOS app against Metro on 8084.'
command_line 'yarn android' 'Build/open the Android app against Metro on 8084.'

printf '\n%bChecks%b\n' "$bold" "$reset"
command_line 'yarn lint' 'Run ESLint.'
command_line 'yarn format:check' 'Check formatting with Prettier.'
command_line 'yarn format' 'Write Prettier formatting.'
command_line 'yarn test' 'Run the Vitest unit tests.'
command_line 'yarn test:watch' 'Re-run Vitest when files change.'

printf '\n%bWhen startup breaks%b\n' "$bold" "$reset"
command_line 'yarn clean:metro' 'Kill app/Metro processes and clear watch/cache.'
command_line 'yarn light:clean:macos' 'Clear macOS build output and DerivedData.'
command_line 'yarn mega:clean' 'Reinstall node_modules and iOS + macOS pods.'
printf '  Optional mega-clean env: MEGA_CLEAN_PORT, MEGA_CLEAN_YARN_TIMEOUT_SEC,\n'
printf '  MEGA_CLEAN_REPO_UPDATE=1 for a CocoaPods specs refresh.\n'

printf '\n%bLocal setup%b\n' "$bold" "$reset"
printf '  node_modules  %b\n' "$(path_status 'node_modules')"
printf '  macos/Pods    %b\n' "$(path_status 'macos/Pods')"
printf '  ios/Pods      %b\n' "$(path_status 'ios/Pods')"
if [[ ! -d node_modules || ! -d macos/Pods || ! -d ios/Pods ]]; then
  printf '  Install anything marked missing: `corepack enable && yarn install`,\n'
  printf '  `yarn pods:macos`, and `cd ios && pod install`.\n'
fi

printf '\n%s\nTip: run %byarn helper%b whenever you return to this project.\n\n' "$rule" "$cyan" "$reset"
