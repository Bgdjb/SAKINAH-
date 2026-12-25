import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.sakinah.app',
  appName: 'SAKINAH',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
}

export default config
