// A throwaway copy of the project, so that a test can break the data and run the real scripts.
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { onTestFinished } from 'vitest'

const root = resolve(import.meta.dirname, '..')

export function copyProject() {
  const folder = mkdtempSync(join(tmpdir(), 'hemp-only-'))
  onTestFinished(() => rmSync(folder, { recursive: true }))
  for (const path of ['package.json', 'scripts', 'src', 'data']) cpSync(join(root, path), join(folder, path), { recursive: true })
  symlinkSync(join(root, 'node_modules'), join(folder, 'node_modules'))
  const run = (...args) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, args, { cwd: folder, encoding: 'utf8' })
    return { status, output: stdout + stderr }
  }
  return { path: (name) => join(folder, name), run }
}
