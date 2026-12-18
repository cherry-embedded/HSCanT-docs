---
title: 硬件说明
---

HSCanT 是一款 USB 转 4 路 CAN FD 工具，基于 HPM5321 芯片设计。

## 开源硬件

硬件资料完全开源，原理图、PCB 等源文件可在 GitHub 查看：

- [cherry-embedded/HSCanT-hardware](https://github.com/cherry-embedded/HSCanT-hardware)

仓库包含：

- `HSCanT.kicad_sch`：KiCad 原理图
- `HSCanT.kicad_pcb`：KiCad PCB
- `HSCanT.kicad_pro`：KiCad 工程文件
- `README.md`、`LICENSE`

## 主要特性

- 4 路独立 CAN FD 通道，每路数据段速率最高 8 Mbit/s
- 支持上位机配置可选的 120Ω 终端电阻
- 每路通道均支持独立的 TX、RX 状态全彩 LED 指示
- 支持最高 ±58V 的过压保护

## 规格参数

| 项目 | 参数 |
|---|---|
| 主控芯片 | HPM5321（开源硬件仓库标注） |
| CAN 通道 | 4 路独立 CAN FD（兼容经典 CAN），每路数据段速率最高 8 Mbit/s |
| USB 接口 | USB Type-C |
| 终端电阻 | 每路可配置 120Ω 终端电阻 |
| 状态指示 | 共 8 颗 WS2812 全彩 LED：4 路 TX（绿色）+ 4 路 RX（蓝色） |
| 过压保护 | 最高 ±58V |
| 固件升级 | UF2（长按按键进入，电脑出现 `CHERRYUF2` 虚拟 U 盘） |

## 接口与交互

- **USB Type-C 接口**：连接电脑 / 上位机
- **4 路 CAN FD 接口**：ch0 ~ ch3
- **按键**：
  - 单击：切换全部 RGB 灯亮 / 灭
  - 双击：循环切换三种协议模式（gs_usb 4 路 WinUSB / gs_usb Linux 单接口 / SLCAN）
  - 长按：进入 UF2 固件升级模式（全部 RGB 灯红色闪烁）
- **指示灯**：
  - 开机自检颜色表示当前协议模式：**黄色** = gs_usb 4 路 WinUSB；**绿色** = gs_usb Linux 单接口；**蓝色** = SLCAN
  - gs_usb 模式下每路通道独立指示：TX 灯绿色、RX 灯蓝色，收发报文时闪烁；通道初始化/使能异常时闪烁提示
  - 系统状态灯（SYS）
- **120Ω 终端电阻**：每路可通过上位机按通道开启或关闭

按键与升级操作详见 [配套软件](/software/)，常见接线与通信问题见 [常见问题 FAQ](/faq/)。
