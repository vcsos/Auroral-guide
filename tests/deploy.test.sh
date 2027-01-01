#!/usr/bin/env bash
# Offline Linux checks. All paths and the HTTP health check are local fixtures.
set -euo pipefail
base=$(mktemp -d "$PWD/.astro/deploy-test.XXXXXXXX")
trap 'rm -rf -- "$base"' EXIT
export HOME="$base"
mkdir "$base/store" "$base/files"
bash docs/deploy/init-nginx-acme.sh --render-preview > "$base/preview"
grep -q 'deny all;' "$base/preview"
grep -q 'limit_req zone=aurora_page' "$base/preview"
grep -q 'Content-Security-Policy' "$base/preview"
if grep -Eq 'upgrade-insecure-requests|Strict-Transport-Security' "$base/preview"; then exit 1; fi
if bash docs/deploy/init-nginx-acme.sh --render-preview --preview-ip invalid >/dev/null; then exit 1; fi

# Model the dedicated account and publisher directory without using privileged operations.
sed -e '/id -un/d' -e 's|^store=.*|store="$HOME/store"|' \
  docs/deploy/publish-release.sh > "$base/run.sh"
# Translate the final URL argument to the corresponding test file.
curl() {
  local url=${!#}
  [[ ! -f $HOME/offline ]] && cat "$HOME/files/${url##*/}"
}
export -f curl
deploy() {
  local id archive digest
  printf -v id '%032d' "$1"
  echo "version $1" > "$base/files/index.html"
  echo '[]' > "$base/files/search-index.json"
  archive="$base/aurora-$id.tar.gz"
  tar czf "$archive" -C "$base/files" .
  digest=$(sha256sum "$archive")
  bash "$base/run.sh" "$id" "${digest%% *}"
}
deploy 1
deploy 2
touch "$base/offline"
if deploy 3; then exit 1; fi
grep -q 'version 2' "$base/store/current/index.html"
grep -q 'version 1' "$base/store/.prev/index.html"
echo '回滚演练通过'
