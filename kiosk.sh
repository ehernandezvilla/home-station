#!/usr/bin/env bash
set -eu
until curl -fsS http://127.0.0.1:8787/spotify >/dev/null; do sleep 2; done
exec chromium --kiosk --no-first-run --noerrdialogs --password-store=basic --user-data-dir="$HOME/.config/home-station-browser" http://127.0.0.1:8787/
