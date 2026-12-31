// Python uses the local Node catalog to exclude unpublished Markdown.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('./build_fonts.py', import.meta.url))
const commands = process.env.PYTHON
  ? [[process.env.PYTHON]]
  : process.platform === 'win32' ? [['python'], ['py', '-3']] : [['python3'], ['python']]

for (const [cmd, ...options] of commands) {
  const result = spawnSync(cmd, [...options, '-B', '-X', 'utf8', script, ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: { ...process.env, NODE: process.execPath },
  })
  if (result.error?.code === 'ENOENT') continue
  if (result.error) throw result.error
  process.exit(result.status ?? 1)
}
console.error('需要 Python 3.10+。请用 PYTHON 指定解释器路径。')
process.exit(1)
