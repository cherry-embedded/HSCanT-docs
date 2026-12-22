---
title: 常见问题
---

## 设备连接后无法识别怎么办？

- 确认使用可传输数据的 USB 线连接电脑，尝试更换 USB 接口。
- 根据系统识别的 USB 接口判断当前协议模式：
  - **gs_usb 4 路 WinUSB 模式**：Windows 设备管理器“通用串行总线设备”中应出现 4 个 WinUSB 设备，名称为 `HScanT GS can0` ~ `HScanT GS can3`。
  - **gs_usb Linux 单接口模式**：仅出现 1 个 WinUSB 设备（1 个接口），Linux 下由内核 `gs_usb` 驱动创建 `can0` ~ `can3`。
  - **SLCAN 模式**：Windows 下出现 4 个串口（COMx），Linux 下出现 4 个 `/dev/ttyACMx`。
- 双击按键可在三种模式间循环切换，切换后等待设备自动重新枚举。
- 如仍无法识别，可长按按键进入升级模式，确认是否出现 `CHERRYUF2` 虚拟 U 盘，并重新烧录固件。

## Windows 下需要手动安装驱动吗？

不需要。在 **gs_usb 4 路 WinUSB 模式**下，HSCanT 通过 USB WCID / MS OS 描述符自动适配 WinUSB 驱动，插入后设备管理器“通用串行总线设备”中应直接出现 4 个设备 `HScanT GS can0` ~ `HScanT GS can3`（VID 0x1D50 / PID 0x606F）。

如果出现未知设备或设备警告图标，可按以下顺序排查：

1. 确认当前模式：设备若处于 gs_usb Linux 单接口模式只会出现 1 个 WinUSB 设备，双击按键切回 4 路 WinUSB 模式。
2. 更换可传输数据的 USB 线和电脑 USB 口后重试。
3. 在设备管理器卸载异常设备，再重新插拔让系统重新识别。
4. 仍异常时可长按按键进入 UF2 模式，重新烧录固件。

## Linux 下如何使用 HSCanT？

将设备设为 **gs_usb Linux 单接口模式**，使用内核自带 `gs_usb` 驱动，系统会出现 `can0` ~ `can3` 四个 SocketCAN 接口，可配合 `ip link` 与 `can-utils`（`candump`/`cansend` 等）使用。详细配置命令与注意事项见 [Linux SocketCAN 使用指南](/software/Linux_SocketCAN_usage_guide/README.md)。

## 无法发送或总线上没有 ACK？

- 检查 CANH / CANL 接线是否正确，确认总线两端是否有终端电阻。HSCanT 每路可开启 120Ω 终端电阻；总线上只有一台设备时可开启对应通道的终端电阻。
- 检查收发双方的仲裁段/数据段波特率、采样点以及 CAN FD 使能是否一致。
- 正常模式下发送需要总线上至少存在另一个正常节点提供 ACK；若只有一台设备，可使用回环/只听等模式进行自测。
- 确认上位机使用的通道与物理接线通道（ch0 ~ ch3）一致。

## 如何切换协议模式？

双击按键即可在三种模式间循环切换：SLCAN → gs_usb（4 路 WinUSB）→ gs_usb（Linux 单接口）→ SLCAN。模式设置保存在设备 Flash 中，切换后设备会自动重新枚举。各模式的区别与适用平台详见 [配套软件](/software/#协议模式说明)。

## 如何升级固件？

在 Windows 下长按按键进入 UF2 升级模式（全部指示灯闪烁，电脑出现 `CHERRYUF2` 虚拟 U 盘），将对应版本的 `.uf2` 文件拖入该盘，等待升级完成并自动重启。详见[固件下载与升级](/software/#固件更新)。

## 同时连接多台设备时，如何区分它们？

从 v1.0.9 起，可在支持显示 USB 序列号的上位机中按序列号选择设备。首次配置时可逐台接入，记录每台设备的序列号和对应的工位。Linux 下的 can0、can1 等编号可能随接入顺序改变。

## 如何开启 CAN FD 多帧合包？

升级到 v1.0.9 并切换到 gs_usb 单接口模式后，设备端无需额外设置。你可以使用已支持合包的上位机（如 HScanT MCP v0.2.0 及以上的 `send_frames`），也可以参考[自研上位机接入指南](/software/USB_batch_guide/)，通过 WinUSB 或 libusb 查询设备能力并自行组包发送。原生 SocketCAN 仍按单帧发送。

## 如何设置 120Ω 终端电阻？

HSCanT 每路通道均支持可选 120Ω 终端电阻，可在上位机设备配置中按通道开启或关闭。具体操作请参考所用上位机说明及 [ECUbus-Pro 使用教程](/software/Ecubus_Pro_basic_usage_guide/README.md)。

## SLCAN 模式怎么用？

SLCAN 模式下设备枚举为 4 个虚拟串口（Windows 为 COMx，Linux 为 `/dev/ttyACMx`），每个串口对应一路 CAN 通道。串口参数 8N1、无流控，命令以回车 `\r` 结束：先发 `Sn` 设置仲裁段波特率（如 `S6`=500 kbps）、`Yn` 设置 CAN FD 数据段波特率（`Y2`/`Y4`/`Y5`/`Y8`），再发 `O` 打开通道；用 `t/T/d/D/b/B` 等命令发送帧，收到的帧也以相同 ASCII 格式输出。完整命令表与示例见 [SLCAN 模式使用说明](/software/SLCAN_usage_guide/README.md)。

## 可以用 AI 助手 / MCP 控制 HScanT 吗？

可以。HScanT 提供本地 MCP 服务（stdio），支持 MCP 的 AI 助手或客户端可以自动识别设备当前 USB 模式并选择后端，完成设备枚举、通道开关、经典 CAN / CAN FD 收发、统计查询和 120Ω 终端电阻控制。发送帧功能默认关闭，需要在启动 MCP 服务时显式开启；v0.2.0 起还提供 `get_capabilities` 与 `send_frames`，在 gs_usb 单接口模式 + v1.0.9 固件下可合并发送 CAN FD BRS 报文。当前固件不支持通过 MCP 远程切换协议模式，切换模式仍需双击按键。完整使用说明见 [MCP 服务使用指南](/software/MCP_usage_guide/README.md)，源码见独立仓库 [RCSN/HSCanT-mcp](https://github.com/RCSN/HSCanT-mcp)。

## Windows 下如何做二次开发？

HScanT 在 Windows 下通过 WinUSB 提供标准 gs_usb 协议，4 路 WinUSB 模式与单接口模式都适用。`HSCanT-mcp` 仓库的 `sdk/` 目录提供 Python 与 C 两个参考 SDK（只含主机侧协议实现，不含固件源码），支持设备枚举、通道配置、经典 CAN / CAN FD 收发、终端电阻控制和单接口多帧合包。协议要点、示例与 API 说明见 [Windows 二次开发指南](/software/Windows_SDK_guide/)。使用通用 candle / gs_usb 库时需注意 HScanT 4 路模式是“4 个接口、每接口 1 通道”，并非单接口多通道。

## 设备支持哪些上位机？

HSCanT 支持 gs_usb（candle）与 SLCAN 两种协议、三种 USB 模式：

- Windows：推荐 gs_usb（4 路 WinUSB）模式，可使用 ECUbus-Pro 等支持 Candle / gs_usb 设备的上位机，4 个通道可独立使用；二次开发可使用 HScanT 提供的 Python / C SDK（`HSCanT-mcp` 仓库 `sdk/` 目录），详见 [Windows 二次开发指南](/software/Windows_SDK_guide/)。
- Linux：推荐 gs_usb（Linux 单接口）模式，配合内核 `gs_usb` 驱动创建 `can0` ~ `can3`，可使用 SocketCAN 工具（`ip link`、`can-utils` 等）或自己编写的 SocketCAN 脚本 / 程序。
- SLCAN 模式：可使用支持 SLCAN 的串口上位机或工具（Windows 为 COMx，Linux 为 `/dev/ttyACMx`）。
- AI 助手 / MCP 客户端：可使用本地 MCP 服务（Windows / Linux），自动识别设备当前模式并选择后端，详见 [MCP 服务使用指南](/software/MCP_usage_guide/README.md)（源码仓库 [RCSN/HSCanT-mcp](https://github.com/RCSN/HSCanT-mcp)）。

更多说明见 [配套软件](/software/#协议模式说明)。

## Windows 下为什么只看到一个 WinUSB 设备，没有 4 个 `HScanT GS canX`？

说明设备当前处于 **gs_usb Linux 单接口模式**（4 路通道复用在一个 USB 接口上）。双击按键切换到 gs_usb 4 路 WinUSB 模式即可在 Windows 下看到 4 个 `HScanT GS can0` ~ `HScanT GS can3` 设备。

## 一台电脑能同时连接多台 HScanT 吗？

可以。每台设备在 gs_usb 4 路 WinUSB 模式下会枚举独立的 4 个 WinUSB 设备（`HScanT GS can0` ~ `HScanT GS can3`）；在 Linux 单接口模式下由驱动创建对应的 SocketCAN 接口（多台设备时编号顺延）；SLCAN 模式会占用 4 个串口。同时连接多台设备时，v1.0.9 起可通过 USB 序列号区分设备；旧版固件或上位机仍可结合 USB 端口位置区分。

## 如何查看固件版本？

使用 ECUbus-Pro 等上位机连接 HSCanT 后，在设备信息/版本信息中可查看固件版本。升级完成后建议重新连接确认版本。

## 硬件资料在哪里获取？

HSCanT 硬件开源，原理图与 PCB 源文件见 [cherry-embedded/HSCanT-hardware](https://github.com/cherry-embedded/HSCanT-hardware)，更多说明见 [硬件说明](/hardware/)。
