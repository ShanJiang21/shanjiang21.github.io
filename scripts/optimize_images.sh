#!/usr/bin/env bash
set -euo pipefail

root_dir="$(cd "$(dirname "$0")/.." && pwd)"
image_dir="$root_dir/img"

optimize_one() {
  local source="$1"
  local relative="${source#"$image_dir/"}"
  local width output

  case "${source##*.}" in
    jpg|JPG|jpeg|JPEG|png|PNG) ;;
    *) return 0 ;;
  esac

  for width in 640 1200; do
    output="$image_dir/generated/$width/$relative.webp"
    mkdir -p "$(dirname "$output")"
    if [[ ! -f "$output" || "$source" -nt "$output" ]]; then
      cwebp -quiet -q 78 -m 6 -resize "$width" 0 "$source" -o "$output" || true
    fi
  done
}

export -f optimize_one
export image_dir

find "$image_dir" -type f ! -path "$image_dir/generated/*" -print0 \
  | xargs -0 -n 1 -P 4 bash -c 'optimize_one "$1"' _

echo "Responsive images are ready in img/generated."
