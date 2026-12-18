import { sidebar } from "vuepress-theme-hope";

export const enSidebar = sidebar({
  "/en/": [""],
  "/en/buy/": [""],
  "/en/hardware/": [""],
  "/en/software/": [
    {
      text: "Quick Start",
      icon: "rocket",
      link: "/en/software/",
      collapsible: false,
      children: [
        { text: "Quick Start", link: "/en/software/#quick-start" },
        { text: "Button Functions", link: "/en/software/#button-functions" },
        { text: "Protocol Modes", link: "/en/software/#protocol-modes" },
        {
          text: "Host Software and Scripting",
          link: "/en/software/#host-software-and-scripting",
        },
        { text: "Firmware Update", link: "/en/software/#firmware-update" },
      ],
    },
    {
      text: "Platform Guides",
      icon: "book",
      collapsible: false,
      children: [
        {
          text: "Windows · ECUbus-Pro",
          icon: "computer",
          link: "/en/software/Ecubus_Pro_basic_usage_guide/",
        },
        {
          text: "Linux · SocketCAN",
          icon: "server",
          link: "/en/software/Linux_SocketCAN_usage_guide/",
        },
        {
          text: "SLCAN · Serial Mode",
          icon: "terminal",
          link: "/en/software/SLCAN_usage_guide/",
        },
      ],
    },
    {
      text: "AI Assistant · MCP",
      icon: "robot",
      link: "/en/software/MCP_usage_guide/",
    },
  ],
  "/en/faq/": [""],
});
