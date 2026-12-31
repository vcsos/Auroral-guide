import { defineConfig } from 'astro/config';
import { auroraShikiTransformer, rehypeAuroraArticle } from './src/plugins/rehype-aurora-article.mjs';
import { publication } from './scripts/lib/publication.mjs';

export default defineConfig({
  output: 'static',
  integrations: [publication()],
  compressHTML: false,
  build: {
    format: 'directory',
  },
  markdown: {
    syntaxHighlight: 'shiki',
    shikiConfig: {
      theme: 'github-light',
      langs: ['java', 'xml', 'json', 'shell', 'bash', 'typescript', 'yaml', 'markdown', 'latex', 'sql', 'diff'],
      wrap: false,
      transformers: [auroraShikiTransformer()],
    },
    rehypePlugins: [rehypeAuroraArticle],
  },
});
