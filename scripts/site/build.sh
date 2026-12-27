#!/bin/sh
# Builds public/site/js/site.js from the designer's handover scripts (03_Website/2_Developer_Files/js).
# Usage: scripts/site/build.sh <handover js folder>
set -e
S="$1"; O="$(dirname "$0")/../../public/site/js/site.js"
{
  cat "$S/gsap.min.js"; echo
  cat "$S/ScrollTrigger.min.js"; echo
  cat "$S/engine.js"; echo
  sed -e 's#: "img/#: "/site/img/#' -e 's#"\#/brief" +#"/brief" +#' "$S/home.js"; echo
  cat "$(dirname "$0")/mq.js"
} > "$O"
echo "wrote $O"
