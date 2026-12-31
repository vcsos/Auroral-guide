# Aurora · 生存与认知

基于 Astro 构建的个人工程知识库与作品集站点，严格遵循 [DESIGN.md](./DESIGN.md) 设计规范与本地字体子集自动分片管线。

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
