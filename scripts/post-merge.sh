#!/bin/bash
# Runs after a merge on Replit. The app is fully client-side, so only
# dependencies need refreshing.
set -e
pnpm install --frozen-lockfile
