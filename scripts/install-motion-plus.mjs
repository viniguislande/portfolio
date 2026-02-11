import { execSync } from 'node:child_process'

function log(msg) {
  console.log(`[motion-plus] ${msg}`)
}

const token = (process.env.MOTION_PLUS_TOKEN || '').trim()

// If the repo is public, we don't want installs to fail for visitors.
// But the app will not build/run without Motion+ packages.
if (!token) {
  log('MOTION_PLUS_TOKEN not set. Skipping Motion+ packages install.')
  log('To enable Motion+, set MOTION_PLUS_TOKEN in your environment and re-run `npm install`.')
  process.exit(0)
}

const version = process.env.MOTION_PLUS_VERSION || '2.4.0'
const motionPlusUrl = `https://api.motion.dev/registry?package=motion-plus&version=${encodeURIComponent(version)}&token=${encodeURIComponent(token)}`
const motionPlusDomUrl = `https://api.motion.dev/registry?package=motion-plus-dom&version=${encodeURIComponent(version)}&token=${encodeURIComponent(token)}`

log(`Installing motion-plus@${version} from private registry...`)
execSync(`npm install "${motionPlusUrl}" --no-save --no-package-lock`, { stdio: 'inherit' })

// Best-effort: some code imports `motion-plus-dom` directly.
try {
  log(`Installing motion-plus-dom@${version} from private registry...`)
  execSync(`npm install "${motionPlusDomUrl}" --no-save --no-package-lock`, { stdio: 'inherit' })
} catch {
  log('motion-plus-dom install failed (optional). Falling back to local shim when not available.')
}
log('Done.')

