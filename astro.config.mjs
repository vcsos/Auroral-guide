import { defineConfig } from 'astro/config';
import { remarkContentPolicy } from './src/plugins/content-policy.mjs';
import { unified } from '@astrojs/markdown-remark';
import { auroraShikiTransformer, rehypeAuroraArticle } from './src/plugins/rehype-aurora-article.mjs';
import { publication } from './scripts/lib/publication.mjs';

export default defineConfig({
  site: 'https://aauroral.cn',
  output: 'static',
  integrations: [publication()],
  compressHTML: false,
  vite: { build: { assetsInlineLimit: 0 } },
  build: {
    inlineStylesheets: 'never',
    format: 'directory',
  },
  markdown: {
    syntaxHighlight: 'shiki',
    shikiConfig: {
      theme: 'github-light',
      langs: [
        'java', 'xml', 'json', 'shell', 'bash', 'typescript', 'javascript', 'yaml',
        'markdown', 'latex', 'sql', 'diff', 'python', 'dockerfile', 'nginx',
        'http', 'properties', 'ini', 'toml', 'go', 'css', 'html', 'groovy', 'kotlin',
      ],
      wrap: false,
      transformers: [auroraShikiTransformer()],
    },
    processor: unified({ remarkPlugins: [remarkContentPolicy], rehypePlugins: [rehypeAuroraArticle] }),
  },
});
