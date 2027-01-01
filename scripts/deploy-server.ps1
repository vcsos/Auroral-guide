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

  # 默认从远端读取当前版本的清单并增量发布，-Full 强制全量。
  # 仅演练（不连接，默认打全量包，附加 -BaselineDir .astro/previous 可模拟增量）：
  powershell -ExecutionPolicy Bypass -File scripts/deploy-server.ps1 -DryRun

  # 跳过重新构建，直接发布当前 dist/：
  powershell -ExecutionPolicy Bypass -File scripts/deploy-server.ps1 -SkipBuild
#>

[CmdletBinding()]
param(
    [string]$EnvFile = '.env.deploy',
    [switch]$SkipBuild,
    [switch]$DryRun,
    [switch]$Full,
    [string]$BaselineDir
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
if (-not $gitExe) { Fail '缺少 Git，无法验证部署配置。' }
if ($gitExe) {
    $relEnv = $EnvFile.Replace('\', '/')
    $prevPref = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $tracked = & git ls-files -- $relEnv 2>$null
        $gitResult = $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $prevPref
    }
    if ($gitResult -ne 0 -or $tracked) {
        Fail "安全中止：$relEnv 已被 Git 跟踪！请立刻执行 'git rm --cached $relEnv' 移出暂存区后再部署。"
    }
}

$cfg = Read-DotEnv $envPath
$deployHost = if ($cfg.ContainsKey('DEPLOY_HOST')) { $cfg['DEPLOY_HOST'] } else { '' }
$deployPort = if ($cfg.ContainsKey('DEPLOY_PORT') -and $cfg['DEPLOY_PORT']) { $cfg['DEPLOY_PORT'] } else { '22' }
$deployUser = if ($cfg.ContainsKey('DEPLOY_USER') -and $cfg['DEPLOY_USER']) { $cfg['DEPLOY_USER'] } else { 'aurora-deploy' }
$deployDir  = if ($cfg.ContainsKey('DEPLOY_DIR') -and $cfg['DEPLOY_DIR']) { $cfg['DEPLOY_DIR'] } else { '/var/www/aauroral.cn' }
$deployKey  = if ($cfg.ContainsKey('DEPLOY_KEY')) { $cfg['DEPLOY_KEY'] } else { '' }

# Validate the target even when reusing dist. Never log a real host or key.
if ($deployHost -notmatch '^[a-zA-Z0-9][a-zA-Z0-9.-]{0,252}$' -or $deployHost -match '^(your[.-]|example[.-]|localhost$)' -or $deployHost.Contains('..')) {
  Fail 'DEPLOY_HOST 缺失或格式无效。'
}
if ($deployPort -notmatch '^[0-9]{1,5}$' -or [int]$deployPort -lt 1 -or [int]$deployPort -gt 65535) {
  Fail 'DEPLOY_PORT 必须为有效端口。'
}
if ($deployDir -cne '/var/www/aauroral.cn') { Fail '部署目录必须为 /var/www/aauroral.cn。' }
if ($deployUser -cne 'aurora-deploy') { Fail '请先配置专用账户 aurora-deploy 及独立 SSH 密钥。' }
if ($deployKey -and -not (Test-Path -LiteralPath $deployKey -PathType Leaf)) { Fail 'SSH 私钥文件不存在。' }
foreach ($tool in @('tar', 'ssh', 'scp', 'node', 'npm')) {
  if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { Fail "缺少系统命令：$tool" }
}
if ((Invoke-Native 'node' @('scripts/check-secrets.mjs')) -ne 0) { Fail '敏感文件检查失败。' }
if (-not $SkipBuild) {
  if ((Invoke-Native 'npm' @('run', 'check')) -ne 0) { Fail '类型检查失败。' }
  if ((Invoke-Native 'npm' @('run', 'build')) -ne 0) { Fail '构建失败。' }
}
if ((Invoke-Native 'npm' @('test')) -ne 0) { Fail '测试失败。' }
$distPath = Join-Path $Root 'dist'
$dist = Get-Item -LiteralPath $distPath -Force
if (($dist.Attributes -band [IO.FileAttributes]::ReparsePoint) -or
    (Get-ChildItem -LiteralPath $distPath -Recurse -Force -Attributes ReparsePoint)) {
  Fail '拒绝发布包含链接或重解析点的目录。'
}
if ((Invoke-Native 'npm' @('run', 'audit', '--', '--dist', '--base', '/')) -ne 0) { Fail '产物审计失败。' }

$id = [Guid]::NewGuid().ToString('N')
$archive = Join-Path $Root ".astro/aurora-$id.tar.gz"
$inventory = "$archive.inventory"
$publisher = Join-Path $Root 'docs/deploy/publish-release.sh'
$target = "$deployUser@$deployHost"
$options = @('-o', 'StrictHostKeyChecking=yes', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15')
if ($deployKey) { $options += @('-o', 'IdentitiesOnly=yes', '-i', $deployKey) }
try {
  $mode = 'full'
  $source = '-'
  if ($BaselineDir) {
    if (-not $DryRun -or $Full) { Fail '-BaselineDir 仅限增量演练。' }
    $mode = 'baseline'
    $source = (Resolve-Path -LiteralPath $BaselineDir).Path
  } elseif (-not $DryRun -and -not $Full) {
    # Reuse only matching paths and hashes from the last complete publication.
    $query = 'set -e; cd /var/www/.aurora-publish; if test -d current; then cd current; find . -type f -exec sha256sum {} +; fi'
    $remoteHashes = @(& ssh @options -p $deployPort $target $query)
    if ($LASTEXITCODE -ne 0) { Fail '读取远端文件清单失败，未上传。' }
    [IO.File]::WriteAllLines($inventory, [string[]]$remoteHashes, $utf8NoBom)
    $mode = 'remote'
    $source = $inventory
  }
  if ((Invoke-Native 'node' @('scripts/package-release.mjs', $archive, $mode, $source)) -ne 0) { Fail '打包失败。' }
  $digest = (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant()
  $scriptHash = (Get-FileHash -LiteralPath $publisher -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($DryRun) {
    Write-Host '演练通过，未连接服务器。' -ForegroundColor Green
    exit 0
  }
  foreach ($item in @(@($archive, "aurora-$id.tar.gz"), @($publisher, "aurora-$id.sh"))) {
    if ((Invoke-Native 'scp' ($options + @('-P', $deployPort, $item[0], "$($target):$($item[1])"))) -ne 0) { Fail '上传失败。' }
  }
  $remoteCmd = "echo '$scriptHash  aurora-$id.sh' | sha256sum --check --status && bash aurora-$id.sh $id $digest"
  if ((Invoke-Native 'ssh' ($options + @('-p', $deployPort, $target, $remoteCmd))) -ne 0) { Fail '远端校验或切换失败，请检查当前版本。' }
  Write-Host '发布成功，已验证首页和搜索索引。' -ForegroundColor Green
} finally {
  if (Test-Path -LiteralPath $inventory) { Remove-Item -LiteralPath $inventory -Force }
  if (Test-Path -LiteralPath $archive) { Remove-Item -LiteralPath $archive -Force }
}
