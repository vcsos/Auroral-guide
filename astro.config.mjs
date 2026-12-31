import { defineConfig } from 'astro/config';
import { auroraShikiTransformer, rehypeAuroraArticle } from './src/plugins/rehype-aurora-article.mjs';

export default defineConfig({
  output: 'static',
  compressHTML: false,
  build: {
    format: 'directory',
  },
  markdown: {
    syntaxHighlight: 'shiki',
    shikiConfig: {
      theme: 'github-light',
      wrap: false,
      transformers: [auroraShikiTransformer()],
    },
    rehypePlugins: [rehypeAuroraArticle],
  },
});
