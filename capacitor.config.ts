import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "br.org.yawalapiti.app",
  appName: "Tropa Yawalapiti",
  webDir: "dist",
  android: {
    allowMixedContent: false,
  },
};

export default config;
