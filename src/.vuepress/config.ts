import { defineUserConfig } from "vuepress";

import theme from "./theme.js";

export default defineUserConfig({
  base: "/",

  locales: {
    "/": {
      lang: "zh-CN",
      title: "HSCanT",
      description: "HSCanT USB 转 4 路 CAN FD 工具文档",
    },
    "/en/": {
      lang: "en-US",
      title: "HSCanT",
      description: "HSCanT USB to 4-channel CAN FD adapter documentation",
    },
  },

  theme,

  // Enable it with pwa
  // shouldPrefetch: false,
});
