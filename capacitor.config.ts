import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.tracky.everyday',
  appName: 'Tracky',
  webDir: 'dist',
  backgroundColor: '#000000',
  ios: {
    contentInset: 'never',
    backgroundColor: '#000000',
    allowsLinkPreview: false,
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_tracky',
      iconColor: '#7682FF',
      sound: 'default',
    },
  },
}

export default config
