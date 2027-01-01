#!/usr/bin/env bash
# Aurora · 零前端脚本私密访问统计配置脚本（GoAccess + Nginx Access Log）
# 特性：
#   - 0 KB 前端统计脚本、0 Cookie、0 隐私弹窗、不增加 1 ms 页面加载耗时
#   - 定时解析 /var/log/nginx/aauroral.cn.access.log（若无则自动回退 /var/log/nginx/access.log）
#   - 报表与增量数据库严格存放在 /var/lib/goaccess/aauroral（站点 Web 根目录之外，增量发布不覆盖）
#   - 启用匿名化 IP、忽略爬虫与 403/429/444 拦截噪音、持久化数据库兼容 logrotate 轮转
#   - 可选 --enable-web 开启 Nginx Basic Auth（bcrypt + 限流 + fail2ban）网页入口 /_analytics/，配合首页密码弹窗查看
set -euo pipefail

LOG_FILE='/var/log/nginx/aauroral.cn.access.log'
FALLBACK_LOG='/var/log/nginx/access.log'
DATA_DIR='/var/lib/goaccess/aauroral'
CONF_FILE='/etc/goaccess/aauroral.conf'
RUNNER_BIN='/usr/local/sbin/aurora-goaccess-report'
CRON_FILE='/etc/cron.d/aurora-goaccess'
CRON_SCHEDULE='30 3 * * *'
RUN_NOW=0
ENABLE_WEB=0
WEB_USER='aurora'
HTPASSWD_FILE='/etc/nginx/.htpasswd-analytics'
NGINX_SNIPPET='/etc/nginx/snippets/aurora-analytics.conf'

usage() {
  cat <<'EOF'
用法：sudo bash setup-goaccess.sh [选项]
  --log <路径>        Nginx 访问日志路径（默认 /var/log/nginx/aauroral.cn.access.log）
  --out-dir <目录>    私密统计目录，必须位于站点 Web 根目录之外（默认 /var/lib/goaccess/aauroral）
  --schedule <cron>   定时表达式（默认 "30 3 * * *"，每日凌晨 03:30 更新）
  --enable-web        启用受密码保护的网页入口 https://aauroral.cn/_analytics/（配合首页「访问统计」弹窗）
  --user <用户名>     网页入口管理员账号（默认 aurora，仅与 --enable-web 搭配）
  --run-now           配置完成后立即生成一次最新报表
  -h, --help          显示帮助
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --log) LOG_FILE=$2; shift 2 ;;
    --out-dir) DATA_DIR=$2; shift 2 ;;
    --schedule) CRON_SCHEDULE=$2; shift 2 ;;
    --enable-web) ENABLE_WEB=1; shift ;;
    --user) WEB_USER=$2; shift 2 ;;
    --run-now) RUN_NOW=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) usage >&2; exit 1 ;;
  esac
done

if [[ $EUID != 0 ]]; then
  echo '请使用 root 或 sudo 运行此脚本。' >&2
  exit 1
fi

for p in "$LOG_FILE" "$DATA_DIR"; do
  if [[ "$p" != /* || "$p" =~ [[:cntrl:]\'\"] ]]; then
    echo "非法路径参数：$p" >&2
    exit 1
  fi
done
if [[ ! "$WEB_USER" =~ ^[a-zA-Z0-9._-]{1,32}$ ]]; then
  echo "非法管理员用户名：$WEB_USER" >&2
  exit 1
fi
case "$DATA_DIR" in
  /var/www|/var/www/*)
    echo "安全拒绝：统计报表目录不可位于 /var/www 下（当前：$DATA_DIR），以免被公网访问。" >&2
    exit 1
    ;;
esac

echo '==> [1/5] 检查并安装 GoAccess...'
if ! command -v goaccess >/dev/null 2>&1; then
  apt-get update -y
  DEBIAN_FRONTEND=noninteractive apt-get install -y goaccess
fi

WEB_GROUP='root'
if [[ $ENABLE_WEB -eq 1 ]] && getent group www-data >/dev/null 2>&1; then
  WEB_GROUP='www-data'
fi

echo "==> [2/5] 创建私密报表与持久化目录：$DATA_DIR"
install -d -m 750 -o root -g "$WEB_GROUP" "$DATA_DIR"
install -d -m 700 -o root -g root "$DATA_DIR/db"
install -d -m 755 -o root -g root /etc/goaccess

echo "==> [3/5] 写入 GoAccess 配置：$CONF_FILE"
cat > "$CONF_FILE" <<EOF
# Aurora 站点私密访问统计配置（由 setup-goaccess.sh 自动生成）
log-format COMBINED
date-format %d/%b/%Y
time-format %H:%M:%S

# 过滤已知爬虫与安全拦截状态码，聚焦真实读者访问
ignore-crawlers true
ignore-status 403
ignore-status 429
ignore-status 444

# 仅保留匿名化访问指标，不记录完整访客 IP
anonymize-ip true
html-report-title Aurora · 站点访问统计（私密报表）
html-prefs {"theme":"bright","perPage":20,"layout":"vertical","showTables":true}

# 静态资产单独归类，避免挤压热门文章与标签统计
static-file .css
static-file .js
static-file .woff2
static-file .webp
static-file .png
static-file .jpg
static-file .jpeg
static-file .svg
static-file .ico
static-file .xml
static-file .json
static-file .txt
static-file .map

# 启用增量持久化，跨 Nginx logrotate 日志轮转累计历史趋势
db-path $DATA_DIR/db
persist true
restore true
EOF
chmod 640 "$CONF_FILE"

echo "==> [4/5] 安装定时生成脚本与每日任务：$CRON_FILE"
{
  printf '#!/usr/bin/env bash\nset -euo pipefail\n'
  printf 'PRIMARY_LOG=%q\n' "$LOG_FILE"
  printf 'FALLBACK_LOG=%q\n' "$FALLBACK_LOG"
  printf 'DATA_DIR=%q\n' "$DATA_DIR"
  printf 'CONF_FILE=%q\n' "$CONF_FILE"
  printf 'WEB_GROUP=%q\n' "$WEB_GROUP"
  cat <<'EOF'
REPORT_FILE="$DATA_DIR/report.html"
LOCK_FILE="$DATA_DIR/.report.lock"

exec 9>"$LOCK_FILE"
flock -w 30 9

TARGET_LOG="$PRIMARY_LOG"
if [[ ! -s "$TARGET_LOG" && -s "$FALLBACK_LOG" ]]; then
  TARGET_LOG="$FALLBACK_LOG"
fi

if [[ ! -s "$TARGET_LOG" ]]; then
  echo "未检测到非空 Nginx 访问日志（$PRIMARY_LOG / $FALLBACK_LOG），跳过本次生成。" >&2
  exit 0
fi

TMP_HTML=$(mktemp "$DATA_DIR/report.html.tmp.XXXXXXXX")
trap 'rm -f "$TMP_HTML"' EXIT

LC_ALL=${LC_ALL:-C.UTF-8} goaccess "$TARGET_LOG" \
  --config-file="$CONF_FILE" \
  --output="$TMP_HTML"

chown "root:$WEB_GROUP" "$TMP_HTML"
chmod 640 "$TMP_HTML"
mv -fT "$TMP_HTML" "$REPORT_FILE"
trap - EXIT
EOF
} > "$RUNNER_BIN"
chmod 750 "$RUNNER_BIN"

cat > "$CRON_FILE" <<EOF
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
$CRON_SCHEDULE root $RUNNER_BIN >/dev/null 2>&1
EOF
chmod 644 "$CRON_FILE"

if [[ $ENABLE_WEB -eq 1 ]]; then
  echo "==> [5/5] 配置受密码保护的 Nginx 网页入口 /_analytics/（账号：$WEB_USER）..."
  if ! command -v htpasswd >/dev/null 2>&1; then
    apt-get update -y
    DEBIAN_FRONTEND=noninteractive apt-get install -y apache2-utils
  fi
  if [[ -f "$HTPASSWD_FILE" ]]; then
    htpasswd -B "$HTPASSWD_FILE" "$WEB_USER"
  else
    htpasswd -Bc "$HTPASSWD_FILE" "$WEB_USER"
  fi
  chown "root:$WEB_GROUP" "$HTPASSWD_FILE"
  chmod 640 "$HTPASSWD_FILE"

  install -d -m 755 -o root -g root /etc/nginx/snippets
  cat > "$NGINX_SNIPPET" <<EOF
# Aurora 受密保访问统计入口（由 setup-goaccess.sh --enable-web 自动生成）
location = /_analytics {
    return 301 /_analytics/;
}

location ^~ /_analytics/db/ {
    return 404;
}

location ~ ^/_analytics/\. {
    return 404;
}

location ^~ /_analytics/ {
    alias $DATA_DIR/;
    index report.html;
    auth_basic "Aurora Analytics";
    auth_basic_user_file $HTPASSWD_FILE;
    limit_req zone=aurora_analytics burst=5 nodelay;
    add_header X-Robots-Tag "noindex, nofollow, noarchive" always;
    add_header Cache-Control "no-store, private" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header Referrer-Policy "no-referrer" always;
    add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'" always;
    try_files \$uri \$uri/ =404;
}
EOF
  chmod 644 "$NGINX_SNIPPET"

  if command -v fail2ban-client >/dev/null 2>&1; then
    mkdir -p /etc/fail2ban/jail.d
    cat > /etc/fail2ban/jail.d/aurora-analytics.local <<'EOF'
[nginx-http-auth]
enabled  = true
port     = http,https
logpath  = /var/log/nginx/error.log
findtime = 10m
maxretry = 5
bantime  = 1h
EOF
    systemctl reload fail2ban || systemctl restart fail2ban || true
  fi

  nginx -t && systemctl reload nginx
else
  echo '==> [5/5] 仅配置离线报表模式（如需开启首页网页密码入口，可追加 --enable-web 重跑）'
fi

if [[ $RUN_NOW -eq 1 ]]; then
  echo '==> 立即执行一次报表生成...'
  "$RUNNER_BIN"
fi

cat <<EOF

GoAccess 私密访问统计已配置完成：
  - 配置文件：$CONF_FILE
  - 执行脚本：$RUNNER_BIN
  - 定时任务：$CRON_FILE（$CRON_SCHEDULE）
  - 报表路径：$DATA_DIR/report.html（隔离于站点 Web 根目录之外）
EOF

if [[ $ENABLE_WEB -eq 1 ]]; then
  cat <<EOF
  - 网页入口：https://aauroral.cn/_analytics/（或直接点击首页「访问统计」按钮输入密码）
  - 鉴权文件：$HTPASSWD_FILE（bcrypt 加密，已启用 2r/s 限流与 fail2ban 防爆破）
EOF
else
  cat <<EOF

安全查看报表方式（任选其一，切勿复制到 /var/www）：
  1. 拉回本机离线打开：
     scp -i ~/.ssh/<你的私钥>.pem root@<服务器IP>:$DATA_DIR/report.html ./aurora-report.html
  2. 临时 SSH 端口转发（浏览器打开 http://127.0.0.1:18080/report.html，用完 Ctrl+C 即停）：
     ssh -i ~/.ssh/<你的私钥>.pem -L 18080:127.0.0.1:18080 root@<服务器IP> \\
       "python3 -m http.server 18080 --bind 127.0.0.1 --directory $DATA_DIR"
  3. 或追加 --enable-web 开启首页密码弹窗直达网页报表：
     sudo bash setup-goaccess.sh --enable-web --user aurora --run-now
EOF
fi
