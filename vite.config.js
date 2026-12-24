import { defineConfig } from 'vitest/config'
import { parse } from 'yaml'

const yaml = {
  name: 'yaml',
  transform(code, id) {
    if (id.endsWith('.yaml')) return { code: `export default ${JSON.stringify(parse(code))}`, map: null }
  },
}

export default defineConfig({ plugins: [yaml] })
