#!/usr/bin/env bash
# Run only as the dedicated publisher. The public root never contains archives.
set -euo pipefail
umask 022
[[ $(id -un) == aurora-deploy && $EUID -ne 0 ]]
[[ $# == 2 && $1 =~ ^[a-f0-9]{32}$ && $2 =~ ^[a-f0-9]{64}$ ]]
store=/var/www/.aurora-publish
[[ $(realpath -e "$store") == "$store" && -O "$store" ]]
cd "$store"
archive="$HOME/aurora-$1.tar.gz"
next="release-$1"
old=''
switched=false
committed=false
point_to() {
  ln -s -- "$1" ".link-$next"
  mv -Tf -- ".link-$next" "$2"
}
cleanup() {
  local rc=$?
  trap - EXIT
  rm -f -- "$archive" "$HOME/aurora-$1.sh" ".link-$next"
  if ! $committed; then
    if $switched; then
      if [[ -n $old ]]; then point_to "$old" current; else rm -f current; fi
      echo '健康检查未通过，已撤销切换。' >&2
    fi
    if [[ -n $created ]]; then rm -rf -- "$next"; fi
  fi
  exit "$rc"
}

exec 9>.lock
flock -w 30 9
created=''
trap 'cleanup "$1"' EXIT
trap 'exit 1' HUP INT TERM
if [[ -L current ]]; then
  old=$(readlink current)
  [[ $old =~ ^release-([a-f0-9]{32}|initial)$ && -d $old && ! -L $old ]]
else
  [[ ! -e current ]]
fi
[[ -f $archive && ! -L $archive ]]
printf '%s  %s\n' "$2" "$archive" | sha256sum --check --status
mkdir -- "$next"
created=yes
tar -xzf "$archive" -C "$next" --no-same-owner --no-same-permissions
[[ -z $(find "$next" ! -type d ! -type f -print -quit) ]]
[[ -s "$next/index.html" && -s "$next/search-index.json" ]]
chmod -R u=rwX,go=rX "$next"
switched=true
point_to "$next" current
# Only loopback. Follow the canonical redirect after HTTPS activation.
for file in index.html search-index.json; do
  curl -q -fsSL --max-time 15 --noproxy '*' --proto-redir '=https' \
    --resolve aauroral.cn:80:127.0.0.1 --resolve aauroral.cn:443:127.0.0.1 \
    "http://aauroral.cn/$file" | cmp -s "$next/$file" -
done
if [[ -n $old ]]; then point_to "$old" .prev; fi
committed=true
for release in release-*; do
  [[ $release =~ ^release-([a-f0-9]{32}|initial)$ && $release != "$old" && $release != "$next" ]] || continue
  rm -rf -- "$release" || echo '旧版本待清理' >&2
done
echo DEPLOY_OK
