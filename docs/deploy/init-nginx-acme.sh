#!/usr/bin/env bash
# Aurora · Ubuntu 24.04. The template must sit beside this script or be specified explicitly.
set -euo pipefail
DOMAIN=aauroral.cn
WEB_ROOT=/var/www/aauroral.cn
STORE=/var/www/.aurora-publish
ACME_ROOT=/var/www/certbot
SSL_DIR=/etc/nginx/ssl
NGINX_SITE=/etc/nginx/conf.d/aauroral.cn.conf
NGINX_CONF="$(dirname "$0")/nginx-aauroral.conf"
MODE=''
EMAIL=''
PREVIEW_IP=''

usage() {
  echo '用法：--prepare [--preview-ip 个人出口IPv4] | --harden-host | --enable-https --email 邮箱'
  echo '可选 --nginx-conf 模板路径。--render-preview 仅输出预览配置，不修改系统。'
}

render_preview() {
  # Protect the entire site, including internal error redirects. ACME serves only its own root.
  local ip=$PREVIEW_IP octet
  if [[ -n $ip ]]; then
    [[ $ip =~ ^[0-9]{1,3}(\.[0-9]{1,3}){3}$ ]] || return 1
    for octet in ${ip//./ }; do ((10#$octet <= 255)) || return 1; done
  fi
  grep -qx '# END SHARED HTTP' "$NGINX_CONF"
  grep -qx '    # BEGIN SHARED SITE' "$NGINX_CONF"
  grep -qx '    # END SHARED SITE' "$NGINX_CONF"
  sed '/^# END SHARED HTTP/,$d' "$NGINX_CONF"
  cat <<'EOF'
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name aauroral.cn www.aauroral.cn _;
    allow 127.0.0.1;
    allow ::1;
EOF
  if [[ -n $ip ]]; then printf '    allow %s;\n' "$ip"; fi
  cat <<'EOF'
    deny all;
    location ^~ /.well-known/acme-challenge/ {
        allow all;
        root /var/www/certbot;
        default_type text/plain;
        limit_req zone=aurora_page burst=10 nodelay;
    }
EOF
  sed -n '/^    # BEGIN SHARED SITE/,/^    # END SHARED SITE/p' "$NGINX_CONF" |
    sed 's/; upgrade-insecure-requests//; s/valid_referers none blocked /valid_referers none blocked ~^[0-9.]+(:[0-9]+)? /'
  echo '}'
}

prepare_publisher() {
  if ! id aurora-deploy >/dev/null 2>&1; then
    useradd --create-home --user-group --shell /bin/bash aurora-deploy
  fi
  [[ $(id -u aurora-deploy) != 0 && ! -L $WEB_ROOT && ! -L $STORE ]]
  if [[ ! -d $STORE ]]; then
    install -d -m 755 -o aurora-deploy -g aurora-deploy "$STORE"
  fi
  [[ $(stat -c %U "$STORE") == aurora-deploy ]]
  # Keep the original web root root-owned. Seed the first release without deleting old files.
  if [[ ! -L $WEB_ROOT/current && -f $WEB_ROOT/index.html ]]; then
    runuser -u aurora-deploy -- bash -ec '
      cd /var/www/.aurora-publish
      [[ -L current ]] && exit 0
      mkdir release-initial
      cp -R /var/www/aauroral.cn/. release-initial/
      ln -s release-initial current'
  fi
  if [[ ! -L $WEB_ROOT/current ]]; then ln -sT "$STORE/current" "$WEB_ROOT/current"; fi
  [[ $(readlink "$WEB_ROOT/current") == "$STORE/current" ]]
  if [[ ! -e $WEB_ROOT.prev && ! -L $WEB_ROOT.prev ]]; then ln -sT "$STORE/.prev" "$WEB_ROOT.prev"; fi
}

activate_config() {
  local candidate=$1 previous='' default_site=''
  if [[ -f $NGINX_SITE ]]; then
    previous=$(mktemp "$NGINX_SITE.backup.XXXXXXXX")
    cp -p "$NGINX_SITE" "$previous"
  fi
  install -m 644 "$candidate" "$NGINX_SITE.next"
  mv -fT "$NGINX_SITE.next" "$NGINX_SITE"
  if [[ -L /etc/nginx/sites-enabled/default ]]; then
    default_site=$(readlink /etc/nginx/sites-enabled/default)
    unlink /etc/nginx/sites-enabled/default
  fi
  if nginx -t && systemctl enable --now nginx && systemctl reload nginx; then
    echo "Nginx 已加载配置。原配置备份：${previous:-无}"
    return 0
  fi
  if [[ -n $previous ]]; then
    cp -p "$previous" "$NGINX_SITE.restore"
    mv -fT "$NGINX_SITE.restore" "$NGINX_SITE"
  else
    rm -f "$NGINX_SITE"
  fi
  if [[ -n $default_site ]]; then ln -s "$default_site" /etc/nginx/sites-enabled/default; fi
  echo 'Nginx 配置未生效，已恢复旧配置文件。' >&2
  nginx -t && systemctl reload nginx
  return 1
}

harden_host() {
  echo "==> [安全加固 1/3] 安装 fail2ban 与 unattended-upgrades（自动安全补丁）..."
  apt-get update -y
  DEBIAN_FRONTEND=noninteractive apt-get install -y fail2ban unattended-upgrades

  echo "==> [安全加固 2/3] 配置 fail2ban（防 SSH 暴力破解 + 自动封禁反复触发 Nginx 429 的恶意 IP）..."
  mkdir -p /etc/fail2ban/jail.d
  cat > /etc/fail2ban/jail.d/aurora.local <<'EOF'
[DEFAULT]
bantime  = 1h
findtime = 10m
maxretry = 5
ignoreip = 127.0.0.1/8 ::1

[sshd]
enabled = true
backend = systemd
port    = ssh
maxretry = 5

[nginx-limit-req]
enabled  = true
port     = http,https
logpath  = /var/log/nginx/error.log
findtime = 2m
maxretry = 15
bantime  = 1h
EOF
  systemctl enable --now fail2ban
  systemctl restart fail2ban

  echo "==> [安全加固 3/3] 启用 Ubuntu 自动安全更新与内核防 SYN Flood / 重定向防护..."
  cat > /etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
EOF

  cat > /etc/sysctl.d/99-aurora-security.conf <<'EOF'
net.ipv4.tcp_syncookies = 1
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.default.rp_filter = 1
net.ipv4.conf.all.accept_redirects = 0
net.ipv4.conf.default.accept_redirects = 0
net.ipv4.conf.all.send_redirects = 0
net.ipv4.conf.all.accept_source_route = 0
net.ipv6.conf.all.accept_redirects = 0
EOF
  sysctl --system >/dev/null
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --prepare|--harden-host|--enable-https|--render-preview)
      [[ -z $MODE ]] || { usage; exit 1; }
      MODE=$1; shift ;;
    --email) EMAIL=$2; shift 2 ;;
    --preview-ip) PREVIEW_IP=$2; shift 2 ;;
    --nginx-conf) NGINX_CONF=$2; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) usage; exit 1 ;;
  esac
done

if [[ $MODE == --render-preview ]]; then render_preview; exit; fi
if [[ $EUID != 0 || -z $MODE ]]; then usage; exit 1; fi
if [[ $MODE == --harden-host ]]; then harden_host; exit; fi

work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
if [[ $MODE == --prepare ]]; then
  if [[ -e $NGINX_SITE ]] && grep -Eq '^[[:space:]]*listen .*443' "$NGINX_SITE"; then
    echo '拒绝用预览配置覆盖 HTTPS 站点。' >&2
    exit 1
  fi
  render_preview > "$work/preview.conf"
  apt-get update -y
  DEBIAN_FRONTEND=noninteractive apt-get install -y nginx curl socat cron ca-certificates
  install -d -m 755 "$WEB_ROOT" "$ACME_ROOT/.well-known/acme-challenge"
  install -d -m 700 "$SSL_DIR"
  prepare_publisher
  activate_config "$work/preview.conf"
  harden_host
  echo '预览仅限本机及指定来源。请为 aurora-deploy 单独配置 SSH 公钥。备案前勿配置 DNS。'
  exit
fi

[[ -f $NGINX_CONF && $EMAIL =~ ^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9.-]+$ ]] || { usage; exit 1; }
[[ -s $WEB_ROOT/current/index.html ]] || { echo '请先完成预览环境发布。' >&2; exit 1; }
ACME_BIN=/root/.acme.sh/acme.sh
# acme.sh 3.1.8, release archive and executable pinned independently.
acme_sha=b605e8d65db2002d4c54d1f065d67c3317b7758cf1fe2ebb61bbefc5635d2c7b
if [[ ! -e $ACME_BIN ]]; then
  archive="$work/acme.tar.gz"
  curl --proto '=https' -fsS --retry 3 --max-time 60 \
    https://codeload.github.com/acmesh-official/acme.sh/tar.gz/refs/tags/3.1.8 -o "$archive"
  echo "86aaff8ad8b4fd1c93a3fd376d2f7a90640d904fd84ccb28fdb60bdd72a1a3a7  $archive" | sha256sum -c -
  tar -xzf "$archive" --no-same-owner -C "$work"
  (cd "$work/acme.sh-3.1.8" && ./acme.sh --install --home /root/.acme.sh --accountemail "$EMAIL")
fi
echo "$acme_sha  $ACME_BIN" | sha256sum -c -
"$ACME_BIN" --set-default-ca --server letsencrypt
rc=0
"$ACME_BIN" --issue -d "$DOMAIN" -d "www.$DOMAIN" -w "$ACME_ROOT" || rc=$?
# Already issued and not due for renewal.
[[ $rc == 0 || $rc == 2 ]] || exit "$rc"
"$ACME_BIN" --install-cert -d "$DOMAIN" \
  --fullchain-file "$SSL_DIR/$DOMAIN.pem" --key-file "$SSL_DIR/$DOMAIN.key" \
  --reloadcmd 'nginx -t && systemctl reload nginx'
chmod 600 "$SSL_DIR/$DOMAIN.key"
activate_config "$NGINX_CONF"
echo '已启用 HTTPS。请核对证书、续签任务和响应头。'
