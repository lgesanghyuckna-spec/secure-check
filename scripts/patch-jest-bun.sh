#!/bin/bash
# jest-runtime bun compatibility patch
# bun's Module class has readonly properties that jest-runtime tries to assign to.
# This wraps the assignment in a try-catch to ignore readonly property errors.

TARGET="node_modules/jest-runtime/build/index.js"

if [ ! -f "$TARGET" ]; then
  echo "patch-jest-bun: jest-runtime not found, skipping"
  exit 0
fi

# Check if already patched
if grep -q "Skip readonly properties (bun compatibility)" "$TARGET"; then
  echo "patch-jest-bun: already patched, skipping"
  exit 0
fi

# Apply patch using sed
sed -i 's|      Module\[key\] = value;|      try { Module[key] = value; } catch (_) { /* Skip readonly properties (bun compatibility) */ }|' "$TARGET"

if grep -q "bun compatibility" "$TARGET"; then
  echo "patch-jest-bun: patch applied successfully"
else
  echo "patch-jest-bun: patch failed"
  exit 1
fi
