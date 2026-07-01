#!/bin/bash
# clean-metro: Kill app/Metro processes and clear watch/cache

pkill -f "ScratchPadMacOS" || true
pkill -f "run-macos" || true
pkill -f "react-native start" || true
pkill -f "metro" || true
pkill -f "node .*cli.js start" || true

watchman watch-del-all || true
rm -rf $TMPDIR/metro-*

echo "clean-metro done"
