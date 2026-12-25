import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.sakinah.app',
  appName: 'SAKINAH',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
  plugins: {
    LocalNotifications: {
      sound: 'adhan.mp3',
      iconColor: '#d8b35b',
    },
  },
}

export default config
