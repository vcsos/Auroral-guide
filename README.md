# Aurora · 生存与认知

基于 Astro 构建的个人工程知识库与作品集站点，严格遵循 [DESIGN.md](./DESIGN.md) 设计规范与本地字体子集自动分片管线。

## 本地字体构建

完整构建和字体核验需要 Python 3.10 及以上版本。首次使用时运行 `python -m pip install -r tools/requirements-fonts.txt`。可通过环境变量 `PYTHON` 指定解释器路径。

将 Noto Sans SC、Noto Serif SC 的 latin、chinese-simplified、extra 可变字库和 `SourceHanSansSC.woff2` 放在 `tools/font-sources/`。这个目录不纳入 Git，源文件名可查看 [分片清单](./public/assets/fonts/subsets/manifest.json) 中的 `source` 字段。

`npm run fonts` 扫描 `src/` 下的笔记、界面与脚本，沿用清单中的分片分配，并同步更新 CSS 与预加载链接。提交时请一并包含变动的分片、清单和生成区。仅在需要按全站字频重新分片时运行 `npm run fonts:rebalance`。两种模式都保留 MiSans 原件。

## 常用命令

```bash
# 本地开发预览
npm run dev

# 新增文章出现新汉字后，增量构建本地 WOFF2 字体分片
npm run fonts

# 核验全站字符与字体分片完整性（只读）
npm run fonts:check

# 构建静态站点（自动生成全文搜索索引 + 字体校验 + Astro 静态编译）
npm run build

# 预览构建产物
npm run preview
```
