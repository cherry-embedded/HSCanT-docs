---
title: 配套软件
---

## 快速入门

**最新固件 v1.0.9** · [下载 UF2](/firmware/hpmicro_canfd_box_app_v1.0.9.uf2) · [升级步骤](#固件更新) · [更新日志](#更新日志)

1. 使用支持数据传输的 USB 线将 HScanT 连接到电脑。
2. 确认设备处于适合当前平台的协议模式（可根据 USB 接口数量和类型判断，详见[协议模式说明](#协议模式说明)）。
3. 打开对应教程或上位机/工具，配置仲裁段 / 数据段波特率、采样点以及 120Ω 终端电阻后即可收发 CAN / CAN FD 报文。

## 按键功能说明

- **双击**：循环切换三种协议模式（顺序：SLCAN → gs_usb 4 路 WinUSB → gs_usb Linux 单接口 → SLCAN）。模式配置写入设备 Flash、掉电保存，切换后设备会自动重新枚举 USB。
- **长按**：进入固件升级模式，此时全部指示灯闪烁，电脑出现名为 `CHERRYUF2` 的虚拟 U 盘。

## 协议模式说明

设备共支持三种 USB 协议模式，可通过双击按键循环切换：

| 模式 | USB 枚举（Windows 下观察） | 适用场景 |
|---|---|---|
| **gs_usb / 4 路 WinUSB**（Windows 推荐） | 4 个独立接口（MI_00 ~ MI_03），每个通道一对独立 Bulk IN/OUT 端点；设备管理器出现 4 个 WinUSB 设备，名称为 `HScanT GS can0` ~ `HScanT GS can3` | Windows 下的 Candle / gs_usb 上位机（如 ECUbus-Pro），以及**自己编写的脚本 / 程序**（按 gs_usb 协议经 WinUSB 访问，可使用 HScanT Windows SDK）；每路独立端点，四路并发更友好 |
| **gs_usb / 单接口 Linux**（Linux 推荐） | 仅 1 个接口（MI_00），4 路通道复用同一对 Bulk IN/OUT 端点，帧内携带通道号；设备向驱动报告 4 个通道 | Linux 内核 `gs_usb` 驱动 + SocketCAN（认作 `can0` ~ `can3`），配合 `ip link`、`can-utils` 以及**自己编写的 SocketCAN 脚本 / 程序**使用 |
| **SLCAN** | USB CDC-ACM，枚举为 4 个虚拟串口（Windows 为 COMx，Linux 为 `/dev/ttyACMx`） | 支持 SLCAN 协议的串口上位机/工具，以及**自己编写的串口脚本 / 程序**（按 SLCAN ASCII 协议通信） |

说明：

- 设备第一次上电或配置区为空时默认进入 SLCAN 模式；之后以 Flash 中保存的模式为准。
- gs_usb 单接口模式在 Windows 设备管理器中只会出现单个 WinUSB 设备（不会出现 `HScanT GS canX` 4 个接口），如需在 Windows 下使用 Candle / gs_usb 上位机，请双击切换到 4 路 WinUSB 模式。
- Linux 单接口模式需要内核 `gs_usb` 驱动支持多通道（较新的内核已包含；部分旧内核对接口数有限制，如无法识别全部 4 路，可升级内核或参考 `drivers/net/can/usb/gs_usb.c` 的多通道改动）。

## 上位机与脚本接入

- **[Windows + gs_usb（4 路 WinUSB）](./Ecubus_Pro_basic_usage_guide/README.md)**：推荐使用。ECUbus-Pro 等支持 Candle / gs_usb 设备的上位机可直接识别 4 个通道。
- **[Linux + gs_usb（单接口）+ SocketCAN](./Linux_SocketCAN_usage_guide/README.md)**：内核 `gs_usb` 驱动会创建 `can0` ~ `can3`，可用 `ip link set can0 type can bitrate ...` 配置速率和终端电阻，用 `can-utils`（`candump`、`cansend`、`cangen` 等）收发报文。详细步骤见 [Linux SocketCAN 使用指南](./Linux_SocketCAN_usage_guide/README.md)。
- **[SLCAN](./SLCAN_usage_guide/README.md)**：通过 4 个虚拟串口使用 ASCII 协议通信，适用于支持 SLCAN 的串口工具或上位机。命令格式与用法见 [SLCAN 模式使用说明](./SLCAN_usage_guide/README.md)。

### 自己编写脚本 / 程序

除现成上位机外，HSCanT 的协议与 USB 接口公开、通用，也方便自己写脚本或程序接入（自动化测试、录制回放、产线工装等）：

- **Windows（4 路 WinUSB 模式）**：HScanT 通过 WinUSB 提供标准 gs_usb 协议，接口为厂商自定义类，Windows 10/11 会自动绑定系统 WinUSB 驱动，无需厂商驱动。4 路模式下每个 MI 接口对应一路 CAN 通道（CHx = MI_xx），控制请求的 `wValue` 为通道号、`wIndex` 为接口号。可直接使用 [HScanT Windows SDK](./Windows_SDK_guide/README.md)（Python / C 参考实现，位于 `HSCanT-mcp` 仓库 `sdk/` 目录），或参考 ECUbus-Pro 的 candle WinUSB 实现；通用 candle / gs_usb 开源库通常按“单接口、多通道”设计，使用前需确认其支持多接口枚举和“接口号 = 通道号”映射。`libusb` 仅提供 USB 传输层，仍需自行实现 gs_usb 控制请求与帧格式。
- **Linux（单接口模式）**：直接使用标准 SocketCAN 接口（`can0` ~ `can3`），Python 可用 `python-can` 的 `socketcan` 接口，C 可直接用 SocketCAN 套接字；命令行可用 `cansend`、`candump`、`cangen` 等。
- **SLCAN**：按 SLCAN ASCII 协议通过 4 个串口（COMx 或 `/dev/ttyACMx`）收发，Python 可用 `pyserial` + `python-can` 的 `slcan` 接口，或自行拼装字符串命令。

### Windows 二次开发 SDK

HScanT 在 `HSCanT-mcp` 仓库提供 Python 与 C 两个 Windows 参考 SDK，只包含主机侧 gs_usb 协议实现，不含固件源码。协议要点、示例与 API 说明见 [Windows 二次开发指南](./Windows_SDK_guide/README.md)。

### 自研 USB 上位机

使用 gs_usb 单接口模式时，支持直接访问 USB 的上位机可将 2～4 条 CAN FD BRS 报文合并为一次写入。设备端无需额外设置。详见[自研上位机接入 CAN FD 多帧合包](./USB_batch_guide/README.md)，包括能力查询、数据格式和两帧示例。

### AI 助手 / MCP 客户端

HScanT 提供本地 MCP（Model Context Protocol）服务，AI 助手或支持 MCP 的客户端可以通过工具调用自动识别设备当前模式、枚举多台设备、打开 / 关闭通道、收发经典 CAN 与 CAN FD 帧、查询统计以及控制 120Ω 终端电阻；发送功能默认关闭，需要显式开启。在 gs_usb 单接口模式并升级到 v1.0.9 固件后，MCP v0.2.0 及以上还支持通过 `get_capabilities` 查询合包能力，并用 `send_frames` 将 CAN FD BRS 报文合并为一次 USB 写入。详细使用方法、工具说明与限制见 [MCP 服务使用指南](./MCP_usage_guide/README.md)，源码与最新说明见独立仓库 [RCSN/HSCanT-mcp](https://github.com/RCSN/HSCanT-mcp)。

> 使用中遇到问题可查看 [常见问题 FAQ](/faq/)。

## 固件更新

[下载 HSCanT v1.0.9 固件（UF2）](/firmware/hpmicro_canfd_box_app_v1.0.9.uf2)

本次只需更新应用固件，无需更新 Bootloader。以下步骤已在 Windows 下验证。请先停止报文收发、关闭占用设备的上位机。多台设备建议逐台升级，写入期间请勿断电或拔出 USB。

1. 长按按键直到全部指示灯闪烁，电脑出现 `CHERRYUF2` 虚拟 U 盘。
2. 将对应版本的 `.uf2` 固件文件拖入 `CHERRYUF2` 盘。
3. 等待写入完成并自动重启；RGB 灯不再闪烁、SYS 灯闪烁表示升级成功。
4. 重新使用上位机（如 ECUbus-Pro）连接 HSCanT，确认固件版本是否为最新。

请勿向设备写入非 HSCanT 固件，也不要覆盖 Bootloader 区域。

升级后请根据[协议模式说明](#协议模式说明)核对 USB 接口。如需切换模式，请双击按键。若上位机保存了旧的设备绑定，请重新扫描并按 USB 序列号选择设备。

### 固件列表

| 版本 | 更新日期 | UF2 升级包（推荐） |
|---|---|---|
| **v1.0.9** | 2026-12-22 | [下载](/firmware/hpmicro_canfd_box_app_v1.0.9.uf2) |
| v1.0.8 | 2026-08-01 | [下载](/firmware/hpmicro_canfd_box_app_v1.0.8.uf2) |
| v1.0.7 | 2026-03-13 | [下载](/firmware/hpmicro_canfd_box_app_v1.0.7.uf2) |
| v1.0.4 | - | [下载](/firmware/hpmicro_canfd_box_app_v1.0.4.uf2) |

### 更新日志

#### 2026-12-22 · v1.0.9

- 修复从 Windows 四接口模式切换到 Linux 单接口模式后，系统可能多识别一路 CAN 通道的问题。
- 优化 Windows 和 Linux 模式下四路 CAN 同时收发时的传输效率和稳定性。
- Linux 单接口模式新增 CAN FD 多帧合包发送功能。开发者可参考[自研上位机接入指南](./USB_batch_guide/README.md)，通过 USB 一次发送 2～4 帧 CAN FD BRS 报文，无需额外配置设备。原生 SocketCAN 仍按单帧发送。
- 支持通过 USB 序列号区分同时连接的多台 HSCanT。

#### 2026-08-01 · v1.0.8

1、开启 TDC，优化 CAN FD 高速通信稳定性

2、修复相关通信问题

#### 2026-03-13 · v1.0.7

1、优化 mcan 驱动

2、修复 timing 参数设置问题

3、修复一些用户反馈的 bug

::: warning 注意
由于 eeprom 组件变更，导致相关存储内容改变，升级完毕之后记得双击切换到自己的模式，默认是 slcan 串口模式。
:::