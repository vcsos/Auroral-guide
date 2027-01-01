<#
.SYNOPSIS
  Aurora 博客一键安全部署脚本（本地构建 -> 打包 dist -> SCP/SSH 原子发布至国内云服务器）。

.DESCRIPTION
  从项目根目录未入库的本地文件 `.env.deploy` 读取服务器连接信息（IP、端口、用户名、远端目录、SSH 私钥）。
  本脚本不包含任何硬编码敏感信息，`.env.deploy` 已加入 `.gitignore`，不会被 Git 提交。

.EXAMPLE
  # 首次使用前，复制模板并填写本机服务器参数（切勿提交 .env.deploy）：
  Copy-Item .env.deploy.example .env.deploy
  notepad .env.deploy

  # 执行全量构建、审计并发布到云服务器：
  pwsh -File scripts/deploy-server.ps1
  # 或在 Windows PowerShell 5.1 中：
  powershell -ExecutionPolicy Bypass -File scripts/deploy-server.ps1

  # 仅演练（校验配置与构建，不上传）：
  powershell -ExecutionPolicy Bypass -File scripts/deploy-server.ps1 -DryRun

  # 跳过重新构建，直接发布当前 dist/：
  powershell -ExecutionPolicy Bypass -File scripts/deploy-server.ps1 -SkipBuild
#>

[CmdletBinding()]
param(
    [string]$EnvFile = '.env.deploy',
    [switch]$SkipBuild,
    [switch]$DryRun
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# 统一控制台与管道编解码为 UTF-8，避免 Windows PowerShell 5.1 (GBK) 显示 Astro 日志符号乱码
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
[Console]::InputEncoding  = $utf8NoBom
[Console]::OutputEncoding = $utf8NoBom
$OutputEncoding           = $utf8NoBom

$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location -LiteralPath $Root

function Fail([string]$Message) {
    Write-Error $Message
    exit 1
}

function Invoke-Native([string]$Command, [string[]]$Arguments) {
    $prev = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        & $Command @Arguments | Out-Host
        return $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $prev
    }
}

function Read-DotEnv([string]$FilePath) {
    $map = @{}
    foreach ($rawLine in Get-Content -LiteralPath $FilePath -Encoding UTF8) {
        $line = $rawLine.Trim()
        if (-not $line -or $line.StartsWith('#')) { continue }
        $idx = $line.IndexOf('=')
        if ($idx -lt 1) { continue }
        $key = $line.Substring(0, $idx).Trim()
        $val = $line.Substring($idx + 1).Trim()
        if (($val.StartsWith('"') -and $val.EndsWith('"')) -or ($val.StartsWith("'") -and $val.EndsWith("'"))) {
            if ($val.Length -ge 2) {
                $val = $val.Substring(1, $val.Length - 2)
            }
        }
        $map[$key] = $val
    }
    return $map
}

# 1. 校验本地 .env.deploy 存在且未被 Git 跟踪
$envPath = if ([System.IO.Path]::IsPathRooted($EnvFile)) { $EnvFile } else { Join-Path $Root $EnvFile }
if (-not (Test-Path -LiteralPath $envPath)) {
    Fail "未找到本地部署配置文件：$envPath`n请先复制 .env.deploy.example 为 .env.deploy 并填写你的云服务器信息（.env.deploy 已被 .gitignore 忽略，不会进入 Git）。"
}

$gitExe = Get-Command git -ErrorAction SilentlyContinue
if ($gitExe) {
    $relEnv = $EnvFile.Replace('\', '/')
    $prevPref = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $tracked = & git ls-files -- $relEnv 2>$null
    } finally {
        $ErrorActionPreference = $prevPref
    }
    if ($tracked) {
        Fail "安全中止：$relEnv 已被 Git 跟踪！请立刻执行 'git rm --cached $relEnv' 移出暂存区后再部署。"
    }
}

$cfg = Read-DotEnv $envPath
$deployHost = if ($cfg.ContainsKey('DEPLOY_HOST')) { $cfg['DEPLOY_HOST'] } else { '' }
$deployPort = if ($cfg.ContainsKey('DEPLOY_PORT') -and $cfg['DEPLOY_PORT']) { $cfg['DEPLOY_PORT'] } else { '22' }
$deployUser = if ($cfg.ContainsKey('DEPLOY_USER') -and $cfg['DEPLOY_USER']) { $cfg['DEPLOY_USER'] } else { 'root' }
$deployDir  = if ($cfg.ContainsKey('DEPLOY_DIR') -and $cfg['DEPLOY_DIR']) { $cfg['DEPLOY_DIR'].TrimEnd('/') } else { '/var/www/aauroral.cn' }
$deployKey  = if ($cfg.ContainsKey('DEPLOY_KEY')) { $cfg['DEPLOY_KEY'] } else { '' }

if (-not $deployHost -or $deployHost -match '^(your[.-]|example[.-]|127\.0\.0\.1|localhost)') {
    Fail "DEPLOY_HOST 未填写有效服务器地址（当前值：$deployHost）。请检查 $EnvFile。"
}
if ($deployPort -notmatch '^\d+$') {
    Fail "DEPLOY_PORT 必须是数字端口（当前值：$deployPort）。"
}
if ($deployUser -notmatch '^[A-Za-z0-9._-]+$') {
    Fail "DEPLOY_USER 包含非法字符（当前值：$deployUser）。"
}
if ($deployDir -notmatch '^/[A-Za-z0-9._/-]+$' -or $deployDir -in @('/', '/var', '/var/www', '/etc', '/root', '/home', '/usr', '/tmp')) {
    Fail "DEPLOY_DIR 必须是安全的独立子目录绝对路径（例如 /var/www/aauroral.cn），当前值：$deployDir"
}
if ($deployKey -and -not (Test-Path -LiteralPath $deployKey)) {
    Fail "DEPLOY_KEY 指定的 SSH 私钥文件不存在：$deployKey"
}

foreach ($tool in @('tar', 'ssh', 'scp')) {
    if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
        Fail "缺少系统命令：$tool。请确认已启用 Windows OpenSSH Client 与 tar。"
    }
}

# 2. 本地类型检查、全量构建与 dist 完整性审计
if (-not $SkipBuild) {
    Write-Host '==> [1/4] 执行类型检查（npm run check）...' -ForegroundColor Cyan
    if ((Invoke-Native 'npm' @('run', 'check')) -ne 0) { Fail 'npm run check 未通过，已中止发布。' }

    Write-Host '==> [2/4] 执行全量构建（npm run build）...' -ForegroundColor Cyan
    if ((Invoke-Native 'npm' @('run', 'build')) -ne 0) { Fail 'npm run build 未通过，已中止发布。' }

    Write-Host '==> [3/4] 复查 dist 静态产物（npm run audit -- --dist）...' -ForegroundColor Cyan
    if ((Invoke-Native 'npm' @('run', 'audit', '--', '--dist')) -ne 0) { Fail 'dist 静态产物审计未通过，已中止发布。' }
} else {
    Write-Host '==> 已跳过重新构建（-SkipBuild），直接校验 dist/...' -ForegroundColor Yellow
}

$distPath = Join-Path $Root 'dist'
if (-not (Test-Path -LiteralPath (Join-Path $distPath 'index.html'))) {
    Fail "未找到构建产物：$distPath\index.html。请先运行 npm run build。"
}

if ($DryRun) {
    Write-Host "==> [DryRun] 演练通过！目标服务器：${deployUser}@${deployHost}:${deployPort} -> ${deployDir}" -ForegroundColor Green
    exit 0
}

# 3. 打包 dist/ 并通过 SCP + SSH 原子替换远端目录
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$archiveName = "aurora-dist-$stamp.tar.gz"
$localArchive = Join-Path ([System.IO.Path]::GetTempPath()) $archiveName
$remoteArchive = "/tmp/$archiveName"

$sshBaseArgs = @('-p', $deployPort, '-o', 'StrictHostKeyChecking=accept-new')
$scpBaseArgs = @('-P', $deployPort, '-o', 'StrictHostKeyChecking=accept-new')
if ($deployKey) {
    $sshBaseArgs += @('-i', $deployKey)
    $scpBaseArgs += @('-i', $deployKey)
}

try {
    Write-Host "==> [4/4] 打包 dist/ 并发布至 ${deployUser}@${deployHost}:${deployDir} ..." -ForegroundColor Cyan
    if ((Invoke-Native 'tar' @('-czf', $localArchive, '-C', $distPath, '.')) -ne 0) { Fail '打包 dist/ 失败。' }

    $sizeKB = [Math]::Round((Get-Item -LiteralPath $localArchive).Length / 1KB, 1)
    Write-Host "    压缩包大小：${sizeKB} KB，正在上传..." -ForegroundColor DarkGray

    if ((Invoke-Native 'scp' ($scpBaseArgs + @($localArchive, "${deployUser}@${deployHost}:${remoteArchive}"))) -ne 0) {
        Fail 'SCP 上传失败，请检查服务器防火墙、SSH 端口与私钥权限。'
    }

    $remoteTemplate = @'
set -euo pipefail
TARGET='__TARGET__'
ARCHIVE='__ARCHIVE__'
PARENT="$(dirname "$TARGET")"
NEXT="${TARGET}.next"
PREV="${TARGET}.prev"
mkdir -p "$PARENT"
rm -rf "$NEXT"
mkdir -p "$NEXT"
tar -xzf "$ARCHIVE" -C "$NEXT"
chmod -R a+rX "$NEXT"
rm -rf "$PREV"
if [ -d "$TARGET" ]; then
  mv "$TARGET" "$PREV"
fi
mv "$NEXT" "$TARGET"
rm -f "$ARCHIVE"
echo "DEPLOY_OK:$TARGET"
'@

    $remoteCmd = $remoteTemplate.Replace('__TARGET__', $deployDir).Replace('__ARCHIVE__', $remoteArchive).Replace("`r`n", "`n")
    if ((Invoke-Native 'ssh' ($sshBaseArgs + @("${deployUser}@${deployHost}", $remoteCmd))) -ne 0) {
        Fail '远端解压与原子切换失败。'
    }

    Write-Host "==> 发布完成！旧版本已保留在 ${deployDir}.prev 供回滚，现在可访问 https://aauroral.cn 验收。" -ForegroundColor Green
} finally {
    if (Test-Path -LiteralPath $localArchive) {
        Remove-Item -LiteralPath $localArchive -Force -ErrorAction SilentlyContinue
    }
}
