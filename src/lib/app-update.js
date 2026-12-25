import appPackage from '../../package.json'

export const CURRENT_APP_VERSION = appPackage.version || '1.1.0'
const RELEASE_API = 'https://api.github.com/repos/Bgdjb/SAKINAH-/releases/latest'

export function isNewerVersion(candidate, current = CURRENT_APP_VERSION) {
  const a = String(candidate || '').replace(/^v/i, '').split('.').map((x) => Number.parseInt(x, 10) || 0)
  const b = String(current || '').replace(/^v/i, '').split('.').map((x) => Number.parseInt(x, 10) || 0)
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] || 0) > (b[i] || 0)) return true
    if ((a[i] || 0) < (b[i] || 0)) return false
  }
  return false
}

export async function fetchLatestAppRelease() {
  const response = await fetch(RELEASE_API, {
    headers: { Accept: 'application/vnd.github+json' },
    cache: 'no-store',
  })
  if (!response.ok) throw new Error(`release-check-failed-${response.status}`)
  const release = await response.json()
  if (!String(release.body || '').includes('SAKINAH_STABLE_SIGNED_APK')) return null
  const asset = (release.assets || []).find((item) => item.name === 'SAKINAH.apk')
    || (release.assets || []).find((item) => String(item.name || '').toLowerCase().endsWith('.apk'))
  return {
    version: String(release.tag_name || '').replace(/^v/i, ''),
    apkUrl: asset?.browser_download_url || null,
    releaseUrl: release.html_url,
    notes: release.body || '',
  }
}
