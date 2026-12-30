#!/usr/bin/env bash
set -euo pipefail

API_BASE="${JONTRO_API_BASE:-http://localhost:5000/api}"
sed -i "0,/__JONTRO_API_BASE__/s|__JONTRO_API_BASE__|${API_BASE}|" client/js/api.js
