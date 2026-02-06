#!/bin/sh
set -e

# Install npm dependencies
npm install

# Install Playwright with Chromium and system dependencies
npx playwright install --with-deps chromium
