@echo off
setlocal
pushd "%~dp0.."
if "%~1"=="" (
  echo Drag one Obsidian Markdown file onto this launcher.
) else (
  node scripts\import-obsidian.mjs "%~f1" --draft
)
popd
pause
