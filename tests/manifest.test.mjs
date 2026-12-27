import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const root = new URL('../', import.meta.url)
const pkg = JSON.parse(await readFile(new URL('package.json', root), 'utf8'))

test('the DSH compatibility gate keeps the verified minimum and no upper bound', () => {
  assert.equal(pkg.engines.dsh, '>=0.3.0-rc.1')
})

test('runtime entry points, display resources, and the manifest are exported', () => {
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.main, 'index.js')
  assert.equal(pkg.exports['.'], './index.js')
  assert.equal(pkg.exports['./client'], './client.js')
  assert.equal(pkg.exports['./locale/*.json'], './locale/*.json')
  assert.equal(pkg.exports['./icon'], './icon.svg')
  assert.equal(pkg.exports['./package.json'], './package.json')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
})

test('npm files includes the runtime allowlist and excludes local-only artifacts', () => {
  const required = [
    'index.js',
    'advisor.js',
    'client.js',
    'cordis.patch.yml',
    'locale/*.json',
    'icon.svg',
    'README.md',
    'CHANGELOG.md',
    'COMPATIBILITY.md',
  ]
  for (const entry of required) assert.ok(pkg.files.includes(entry), `files includes ${entry}`)
  for (const entry of pkg.files) {
    assert.doesNotMatch(entry, /(^|\/)(?:notes|docs\/_verify|tests|\.env|\.npmrc|\.git)(?:\/|$)/)
  }
})

test('the patch row, Client module id, and package name address one bundle', async () => {
  const patch = await readFile(new URL('cordis.patch.yml', root), 'utf8')
  const client = await readFile(new URL('client.js', root), 'utf8')
  assert.match(patch, new RegExp(`name: ['"]${pkg.name}['"]`))
  assert.match(client, new RegExp(`id: ['"]${pkg.name}['"]`))
})
