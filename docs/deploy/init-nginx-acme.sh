#!/usr/bin/env bash
# Aurora · 生存与认知 — 国内云服务器（Ubuntu / Debian）Nginx + acme.sh + 主机安全初始化脚本
# 零硬编码敏感信息，仅在云服务器上执行：
#
#   阶段 1（刚买好服务器、备案通过前）：安装 Nginx、建好站点目录并执行主机安全加固
#     sudo bash init-nginx-acme.sh --prepare
#
#   单独执行主机安全加固（适合已跑过阶段 1 的机器补装 fail2ban / 自动安全补丁 / 内核防护）：
#     sudo bash init-nginx-acme.sh --harden-host
#
#   阶段 2（ICP 备案通过 + DNS 解析 @ 和 www 指向本机后）：自动签发免费 HTTPS 证书并切换完整防刷 Nginx 配置
#     sudo bash init-nginx-acme.sh --enable-https --email you@example.com --nginx-conf ./nginx-aauroral.conf

set -euo pipefail

DOMAIN="aauroral.cn"
WWW_DOMAIN="www.aauroral.cn"
WEB_ROOT="/var/www/${DOMAIN}"
ACME_ROOT="/var/www/certbot"
SSL_DIR="/etc/nginx/ssl"
NGINX_SITE="/etc/nginx/conf.d/${DOMAIN}.conf"

MODE=""
EMAIL=""
NGINX_CONF=""

usage() {
  cat <<'EOF'
用法：
  阶段 1（初始化 Nginx、站点目录与主机安全加固）：
    sudo bash init-nginx-acme.sh --prepare

  单独补做主机安全加固（安装 fail2ban、自动安全更新与内核网络防护，不改 Nginx 配置）：
    sudo bash init-nginx-acme.sh --harden-host

  阶段 2（签发免费 HTTPS 证书并启用正式防刷配置）：
    sudo bash init-nginx-acme.sh --enable-https --email <你的邮箱> --nginx-conf <nginx-aauroral.conf路径>
EOF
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
    --prepare)
      MODE="prepare"
      shift
      ;;
    --harden-host)
      MODE="harden"
      shift
      ;;
    --enable-https)
      MODE="https"
      shift
      ;;
    --email)
      EMAIL="${2:-}"
      shift 2
      ;;
    --nginx-conf)
      NGINX_CONF="${2:-}"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "未知参数：$1" >&2
      usage
      exit 1
      ;;
  esac
done

if [[ $EUID -ne 0 ]]; then
  echo "请使用 sudo 或 root 权限运行本脚本。" >&2
  exit 1
fi

if [[ -z "$MODE" ]]; then
  usage
  exit 1
fi

if [[ "$MODE" == "harden" ]]; then
  harden_host
  cat <<'EOF'

主机安全加固完成！
- fail2ban 状态检查：sudo fail2ban-client status sshd && sudo fail2ban-client status nginx-limit-req
- 自动安全补丁已开启：/etc/apt/apt.conf.d/20auto-upgrades
- 内核网络防护已生效：/etc/sysctl.d/99-aurora-security.conf
EOF
  exit 0
fi

if [[ "$MODE" == "prepare" ]]; then
  echo "==> [1/5] 更新软件源并安装 nginx / curl / socat / cron..."
  apt-get update -y
  apt-get install -y nginx curl socat cron ca-certificates

  echo "==> [2/5] 创建站点根目录、ACME 验证目录与证书目录..."
  mkdir -p "$WEB_ROOT" "$ACME_ROOT/.well-known/acme-challenge" "$SSL_DIR"
  chmod 755 "$WEB_ROOT" "$ACME_ROOT"
  chmod 700 "$SSL_DIR"

  # 移除 Ubuntu 默认站点，避免与 conf.d 冲突
  if [[ -L /etc/nginx/sites-enabled/default ]]; then
    rm -f /etc/nginx/sites-enabled/default
  fi

  echo "==> [3/5] 写入阶段 1 HTTP 引导配置（隐藏版本号，响应 ACME 校验与临时 IP 预览）..."
  cat > "$NGINX_SITE" <<EOF
server_tokens off;

server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name ${DOMAIN} ${WWW_DOMAIN};

    location ^~ /.well-known/acme-challenge/ {
        root ${ACME_ROOT};
        default_type "text/plain";
    }

    location ~* \.(php|asp|aspx|jsp|cgi|env|git|sql|bak)$ {
        return 444;
    }

    location ~ /\. {
        return 444;
    }

    root ${WEB_ROOT};
    index index.html;
    error_page 404 /404.html;

    location / {
        try_files \$uri \$uri/ \$uri/index.html =404;
    }
}
EOF

  echo "==> [4/5] 校验并启动 Nginx..."
  nginx -t
  systemctl enable --now nginx
  systemctl reload nginx

  if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then
    ufw allow 80/tcp
    ufw allow 443/tcp
  fi

  echo "==> [5/5] 执行主机安全加固（fail2ban + 自动安全更新 + 内核防护）..."
  harden_host

  cat <<EOF

阶段 1 完成！
- 站点目录：${WEB_ROOT}
- 下一步：
  1. 确认阿里云安全组仅放行 TCP 22 / 80 / 443 端口；
  2. 提交个人 ICP 备案（注意：备案审核期间请勿解析域名或开放域名访问）；
  3. 备案通过并配好 DNS A 记录后，执行阶段 2 开启自动续签 HTTPS 与完整防刷规则：
     sudo bash init-nginx-acme.sh --enable-https --email <你的邮箱> --nginx-conf ./nginx-aauroral.conf
EOF
  exit 0
fi

if [[ "$MODE" == "https" ]]; then
  if [[ -z "$EMAIL" ]]; then
    echo "阶段 2 必须通过 --email 指定证书到期提醒邮箱。" >&2
    exit 1
  fi
  if [[ -z "$NGINX_CONF" || ! -f "$NGINX_CONF" ]]; then
    echo "阶段 2 必须通过 --nginx-conf 指定有效的 nginx-aauroral.conf 文件路径。" >&2
    exit 1
  fi

  ACME_BIN="/root/.acme.sh/acme.sh"
  if [[ ! -x "$ACME_BIN" ]]; then
    echo "==> [1/4] 安装 acme.sh..."
    curl -fsSL https://get.acme.sh | sh -s "email=${EMAIL}"
  fi

  echo "==> [2/4] 切换默认 CA 为 Let's Encrypt 并申请 ${DOMAIN} + ${WWW_DOMAIN} 证书..."
  "$ACME_BIN" --set-default-ca --server letsencrypt
  "$ACME_BIN" --issue \
    -d "$DOMAIN" \
    -d "$WWW_DOMAIN" \
    -w "$ACME_ROOT"

  echo "==> [3/4] 安装证书到 ${SSL_DIR} 并配置自动续签后热重载 Nginx..."
  "$ACME_BIN" --install-cert -d "$DOMAIN" \
    --fullchain-file "${SSL_DIR}/${DOMAIN}.pem" \
    --key-file "${SSL_DIR}/${DOMAIN}.key" \
    --reloadcmd "systemctl reload nginx"

  chmod 600 "${SSL_DIR}/${DOMAIN}.key"

  echo "==> [4/4] 启用正式防刷 HTTPS Nginx 配置并热重载..."
  cp "$NGINX_CONF" "$NGINX_SITE"
  nginx -t
  systemctl reload nginx

  cat <<EOF

阶段 2 完成！HTTPS 与全套防刷安全规则已生效：
- 证书公钥：${SSL_DIR}/${DOMAIN}.pem
- 证书私钥：${SSL_DIR}/${DOMAIN}.key
- 定时续签检查：crontab -l（acme.sh 每 60 天自动续签并执行 systemctl reload nginx）
- 防爆破封禁状态：sudo fail2ban-client status
- 浏览器访问验证：https://${DOMAIN} 与 https://${WWW_DOMAIN}（自动 301 到裸域）
EOF
  exit 0
fi
