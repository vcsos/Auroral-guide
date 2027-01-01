#!/usr/bin/env bash
# Aurora · 零前端脚本私密访问统计配置脚本（GoAccess + Nginx Access Log）
# 特性：
#   - 0 KB 前端统计脚本、0 Cookie、0 隐私弹窗、不增加 1 ms 页面加载耗时
#   - 定时解析 /var/log/nginx/aauroral.cn.access.log（若无则自动回退 /var/log/nginx/access.log）
#   - 报表与增量数据库严格存放在 /var/lib/goaccess/aauroral（站点 Web 根目录之外，公网不可访问）
#   - 启用匿名化 IP、忽略爬虫与 403/429/444 拦截噪音、持久化数据库兼容 logrotate 轮转
set -euo pipefail

LOG_FILE='/var/log/nginx/aauroral.cn.access.log'
FALLBACK_LOG='/var/log/nginx/access.log'
DATA_DIR='/var/lib/goaccess/aauroral'
CONF_FILE='/etc/goaccess/aauroral.conf'
RUNNER_BIN='/usr/local/sbin/aurora-goaccess-report'
CRON_FILE='/etc/cron.d/aurora-goaccess'
CRON_SCHEDULE='30 3 * * *'
RUN_NOW=0

usage() {
  cat <<'EOF'
用法：sudo bash setup-goaccess.sh [选项]
  --log <路径>        Nginx 访问日志路径（默认 /var/log/nginx/aauroral.cn.access.log）
  --out-dir <目录>    私密统计目录，必须位于站点 Web 根目录之外（默认 /var/lib/goaccess/aauroral）
  --schedule <cron>   定时表达式（默认 "30 3 * * *"，每日凌晨 03:30 更新）
  --run-now           配置完成后立即生成一次最新报表
  -h, --help          显示帮助
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --log) LOG_FILE=$2; shift 2 ;;
    --out-dir) DATA_DIR=$2; shift 2 ;;
    --schedule) CRON_SCHEDULE=$2; shift 2 ;;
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
case "$DATA_DIR" in
  /var/www|/var/www/*)
    echo "安全拒绝：统计报表目录不可位于 /var/www 下（当前：$DATA_DIR），以免被公网访问。" >&2
    exit 1
    ;;
esac

echo '==> [1/4] 检查并安装 GoAccess...'
if ! command -v goaccess >/dev/null 2>&1; then
  apt-get update -y
  DEBIAN_FRONTEND=noninteractive apt-get install -y goaccess
fi

echo "==> [2/4] 创建私密报表与持久化目录：$DATA_DIR"
install -d -m 750 -o root -g root "$DATA_DIR" "$DATA_DIR/db" /etc/goaccess

echo "==> [3/4] 写入 GoAccess 配置：$CONF_FILE"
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

echo "==> [4/4] 安装定时生成脚本与每日任务：$CRON_FILE"
{
  printf '#!/usr/bin/env bash\nset -euo pipefail\n'
  printf 'PRIMARY_LOG=%q\n' "$LOG_FILE"
  printf 'FALLBACK_LOG=%q\n' "$FALLBACK_LOG"
  printf 'DATA_DIR=%q\n' "$DATA_DIR"
  printf 'CONF_FILE=%q\n' "$CONF_FILE"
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

if [[ $RUN_NOW -eq 1 ]]; then
  echo '==> 立即执行一次报表生成...'
  "$RUNNER_BIN"
fi

cat <<EOF

GoAccess 私密访问统计已配置完成：
  - 配置文件：$CONF_FILE
  - 执行脚本：$RUNNER_BIN
  - 定时任务：$CRON_FILE（$CRON_SCHEDULE）
  - 报表路径：$DATA_DIR/report.html（公网不可直接访问）

安全查看报表方式（任选其一，切勿复制到 /var/www）：
  1. 拉回本机离线打开：
     scp -i ~/.ssh/<你的私钥>.pem root@<服务器IP>:$DATA_DIR/report.html ./aurora-report.html
  2. 临时 SSH 端口转发（浏览器打开 http://127.0.0.1:18080/report.html，用完 Ctrl+C 即停）：
     ssh -i ~/.ssh/<你的私钥>.pem -L 18080:127.0.0.1:18080 root@<服务器IP> \\
       "python3 -m http.server 18080 --bind 127.0.0.1 --directory $DATA_DIR"
EOF
