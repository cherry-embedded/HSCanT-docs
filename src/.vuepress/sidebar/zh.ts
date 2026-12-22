import { sidebar } from "vuepress-theme-hope";

export const zhSidebar = sidebar({
  "/": [""],
  "/buy/": [""],
  "/hardware/": [""],
  "/software/": [
    {
      text: "快速入门",
      icon: "rocket",
      link: "/software/",
      collapsible: false,
      children: [
        { text: "快速入门", link: "/software/#快速入门" },
        { text: "按键功能说明", link: "/software/#按键功能说明" },
        { text: "协议模式说明", link: "/software/#协议模式说明" },
        { text: "上位机与脚本接入", link: "/software/#上位机与脚本接入" },
        { text: "固件更新", link: "/software/#固件更新" },
      ],
    },
    {
      text: "平台教程",
      icon: "book",
      collapsible: false,
      children: [
        {
          text: "Windows · ECUbus-Pro",
          icon: "computer",
          link: "/software/Ecubus_Pro_basic_usage_guide/",
        },
        {
          text: "Windows · 二次开发 SDK",
          icon: "code",
          link: "/software/Windows_SDK_guide/",
        },
        {
          text: "Linux · SocketCAN",
          icon: "server",
          link: "/software/Linux_SocketCAN_usage_guide/",
        },
        {
          text: "USB · CAN FD 多帧合包",
          link: "/software/USB_batch_guide/",
        },
        {
          text: "SLCAN · 串口模式",
          icon: "terminal",
          link: "/software/SLCAN_usage_guide/",
        },
      ],
    },
    {
      text: "AI 助手 · MCP",
      icon: "robot",
      link: "/software/MCP_usage_guide/",
    },
  ],
  "/faq/": [""],
});
