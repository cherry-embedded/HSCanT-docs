---
title: HScanT MCP 服务使用指南
---

## 一、概述

HScanT 的 MCP（Model Context Protocol）服务通过 stdio JSON-RPC 与 AI 助手或支持 MCP 的客户端通信，客户端可以直接：

- 枚举连接的 HScanT 设备并自动识别当前 USB 协议模式（gs_usb 4 路 WinUSB、gs_usb Linux 单接口、SLCAN）；
- 打开 / 关闭 CAN 通道，配置仲裁段与 CAN FD 数据段波特率、采样点、只听模式和 120Ω 终端电阻；
- 查询设备与后端的多帧发送 / USB 合包能力；
- 发送经典 CAN / CAN FD 帧（默认关闭发送，需显式开启），支持一次提交多条报文，并在 gs_usb 单接口模式 + v1.0.9 固件下将 CAN FD BRS 帧合并为一次 USB 写入；
- 采集接收帧、查询收发统计以及释放设备句柄。

> MCP 服务源码维护在独立仓库：[RCSN/HSCanT-mcp](https://github.com/RCSN/HSCanT-mcp)。本页为完整使用指南，仓库 README 仅提供简明入口与启动示例。
>
> 当前固件不支持通过 USB 命令切换协议模式，MCP 只在主机侧自动识别当前模式并选择后端；如需切换模式，仍需双击 HScanT 按键。

## 二、模式与后端

| 设备当前模式 | Windows | Linux |
|---|---|---|
| gs_usb · 4 路 WinUSB | WinUSB gs_usb 后端，4 个接口分别对应 ch0 ~ ch3 | 暂不支持，会提示双击按键切换到 gs_usb 单接口或 SLCAN 模式 |
| gs_usb · 单接口 | WinUSB gs_usb 后端，单接口复用 4 通道 | SocketCAN 后端，自动识别 `can0` ~ `can3`（需要 root / `CAP_NET_ADMIN`） |
| SLCAN | pyserial 串口后端 | pyserial 串口后端 |

## 三、环境要求

- Python 3（实测 3.10；MCP 协议基座仅使用 Python 标准库，无需安装官方 `mcp` 包）；
- 仅使用 SLCAN 后端时需要 `pyserial`（`pip install pyserial`）；
- 设备未被其它程序独占：Windows 下 WinUSB 接口为独占打开，使用 MCP 前请先关闭 ECUbus-Pro 或其它正在使用设备的工具；同一台设备也不要同时在多个 MCP 会话中打开；
- Linux 下配置 SocketCAN 接口需要 root 权限，可在 MCP 客户端配置中通过 `sudo` 启动服务，或为 Python 授予 `CAP_NET_ADMIN`；
- Linux 单接口模式需要内核 `gs_usb` 驱动支持多通道（旧内核可能存在最大 3 个接口的限制，请升级内核或改用 SLCAN）。

## 四、快速开始

### 1. 获取 MCP 服务

从独立仓库获取代码：

```bash
git clone https://github.com/RCSN/HSCanT-mcp.git
cd HSCanT-mcp
```

服务入口为仓库根目录的 `hscant_mcp_server.py`。

### 2. 命令行试运行

```bash
# 扫描当前设备并输出 JSON（不启动 MCP 服务）
python hscant_mcp_server.py --list-devices

# 启动 stdio MCP 服务（默认禁止发送 CAN 帧）
python hscant_mcp_server.py

# 允许发送 CAN 帧（启用 send_frame 与 send_frames 工具）
python hscant_mcp_server.py --allow-tx
```

也可以使用模块方式启动：

```bash
python -B -m hscant_mcp
```

### 3. 配置 MCP 客户端（stdio）

将路径替换为本机仓库中 `hscant_mcp_server.py` 的实际路径：

```json
{
  "mcpServers": {
    "hscant": {
      "command": "python",
      "args": [
        "D:/path/to/HSCanT-mcp/hscant_mcp_server.py"
      ]
    }
  }
}
```

需要允许发送报文时，在 `args` 末尾追加 `"--allow-tx"`。Windows 下可在 `python` 后添加 `"-B"` 避免生成缓存文件；Linux 下可直接填写 `/path/to/HSCanT-mcp/hscant_mcp_server.py`。服务不依赖工作目录。

## 五、提供的工具

| 工具 | 说明 | 主要参数 |
|---|---|---|
| `list_devices` | 枚举已连接的 HScanT，返回设备 ID（序列号）、当前模式、后端、通道数、固件版本、打开状态与提示信息 | 无 |
| `open_channel` | 自动选择对应后端并打开一个 CAN 通道 | `device`、`channel`（0 ~ 3）、`bitrate`（默认 500000）、`data_bitrate`、`sample_point`、`data_sample_point`、`fd`、`mode`（`normal` / `listen_only`）、`termination` |
| `close_channel` | 关闭通道并释放 SocketCAN 套接字 / 串口 | `device`、`channel` |
| `get_capabilities` | 查询当前设备与后端的多帧发送 / USB 合包能力（不打开 CAN 通道） | `device` |
| `send_frames` | 按顺序提交 1 ~ 64 条报文，支持 CAN FD BRS 帧 USB 合包；**默认禁用，需 `--allow-tx`** | `device`、`batch_size`（1 ~ 4，默认 2）、`frames`（每条含 `channel`、`id`、`data`、`ext`、`rtr`、`fd`、`brs`、`dlc`） |
| `send_frame` | 发送经典 CAN 或 CAN FD 帧；**默认禁用，需 `--allow-tx`** | `device`、`channel`、`id`、`data`、`ext`、`rtr`、`fd`、`brs`、`dlc` |
| `capture_frames` | 等待 `duration_ms` 后返回自上次 `capture_frames` 以来收到的接收帧与统计 | `device`、`channel`、`duration_ms`、`max_frames`、`id_filter` |
| `get_status` | 查询设备模式、通道状态、配置、收发 / echo / 错误计数与缓冲状态 | `device` |
| `set_termination` | 设置指定通道的 120Ω 终端电阻开关 | `device`、`channel`、`enabled` |
| `reset_device` | 关闭 MCP 持有的设备句柄和所有已打开通道（不发送固件复位命令） | `device` |

参数说明：

- `id` 支持十六进制字符串（如 `"0x123"`、`"0x1ABCDE"`）或整数；ID 大于 `0x7FF` 自动按扩展帧处理，也可通过 `ext` 显式指定；
- `data` 支持十六进制字符串（如 `"11223344"`，可带空格）或字节数组；不填 `dlc` 时按数据长度自动推导，CAN FD 支持 12 / 16 / 20 / 24 / 32 / 48 / 64 字节长度；
- 提供 `data_bitrate` 时默认启用 CAN FD，也可显式设置 `fd`；`brs` 只在 FD 帧下有效；
- `device` 不填时：仅连接一台设备会自动选择；多台设备时需要传入设备 ID（`list_devices` 返回的序列号，支持唯一前缀），也可以先只打开其中一台再省略 `device` 操作它；
- `mode` 默认 `normal`；`listen_only` 只监听总线、不发送帧（SLCAN 不支持）；
- `send_frames` 的 `frames` 为 1 ~ 64 项，每项字段与 `send_frame` 相同；调用前需先打开涉及的所有通道，通道是否打开、是否为只听模式、FD 帧与通道 FD 配置是否匹配会在首次写入前整体校验；
- `get_capabilities` 返回 `max_frames_per_call`、`usb_batch_supported`、`max_batch_frames` 等字段；`send_frames` 返回 `submitted`、`batch_limit`、`batch_writes`、`single_writes`；
- 仅当设备处于 gs_usb 单接口模式、固件支持 `HGB1` 合包（v1.0.9 及以上，`max_batch_frames` 为 2 ~ 4）且相邻帧均为 CAN FD BRS 数据帧时，才会按 `min(batch_size, max_batch_frames)` 合并为一次 USB 写入（可跨通道）；4 路 WinUSB、SLCAN、Linux SocketCAN、经典 CAN、未开启 BRS 的 FD 帧以及单帧仍逐条发送。合包协议细节见 [自研上位机接入 CAN FD 多帧合包](/software/USB_batch_guide/)；
- `send_frames` 写入失败不会自动重试（失败写入可能已到达总线），错误信息会给出失败前已提交的帧数，由调用方决定是否补发。

## 六、典型使用流程

1. **确认设备**：调用 `list_devices`，确认设备 ID、当前模式与 `supported` 状态；若提示被占用，先关闭其它上位机。
2. **打开通道**：调用 `open_channel`，例如 `{"channel": 0, "bitrate": 500000}`（经典 CAN）或 `{"channel": 0, "bitrate": 1000000, "data_bitrate": 8000000, "fd": true}`（CAN FD 1M / 8M）。返回结果会给出实际波特率、采样点以及计算得到的位时序参数。
3. **接收报文**：调用 `capture_frames`，例如 `{"channel": 0, "duration_ms": 500, "max_frames": 100}`；`id_filter` 可按 ID 精确过滤返回帧。
4. **发送报文**（需 `--allow-tx`）：单帧调用 `send_frame`，例如 `{"channel": 0, "id": "0x123", "data": "11223344"}`；批量调用 `send_frames`，例如 `{"frames": [{"channel": 0, "id": "0x201", "data": "11223344", "fd": true, "brs": true}, {"channel": 1, "id": "0x202", "data": "55667788", "fd": true, "brs": true}]}`，合包前可先调用 `get_capabilities` 确认设备是否支持 USB 合包及 `max_batch_frames`。发送后发送端统计中的 `tx` 与 `echo` 计数会增加。
5. **查看统计**：`get_status` 返回各通道的 `tx`、`rx`、`echo`、`tx_errors`、`rx_errors`、`buffer_dropped` 计数。
6. **结束释放**：`close_channel` 关闭通道；`reset_device` 释放设备后端（关闭 WinUSB / 串口句柄，供其它程序使用）。

### `capture_frames` 的采集语义

- 通道打开后，后台持续接收并缓存最近最多 4096 帧；`capture_frames` 会先等待 `duration_ms`，再返回**自上次采集以来**收到的帧并推进该通道的采集游标。
- 因此可以先调用 `send_frame` 或 `send_frames` 再调用 `capture_frames`，两次工具调用之间到达的帧不会丢失（前提是未超过缓冲容量与 `max_frames`）。
- 返回统计字段：`received` 本轮的接收帧数，`bounded` 缓冲区中保留的本轮帧数，`matched` ID 过滤后可返回帧数，`returned` 实际返回帧数，`truncated` 是否被 `max_frames` 截断，`lost` 因缓冲已满被丢弃的帧数，`echo` 本轮发送回显帧数（gs_usb / SocketCAN 有 echo，SLCAN 无 echo）。
- gs_usb 帧附带硬件时间戳 `hw_timestamp_us`；`timestamp_ms` 为相对本轮采集起始的主机时间。

## 七、各后端限制与注意事项

### Windows（WinUSB gs_usb）

- 自动按 `VID 0x1D50 / PID 0x606F` 和物理 USB 父设备分组 4 个 WinUSB 接口（4 路模式）或 1 个接口（单接口模式）；
- gs_usb 单接口模式且固件为 v1.0.9 及以上时，`get_capabilities` 会通过厂商控制请求查询 `HGB1` 合包能力（当前上限 4 帧），`send_frames` 可将相邻 CAN FD BRS 帧合并为一次 USB 写入；4 路 WinUSB 模式仍逐帧发送；
- 位时序由设备返回的约束自动计算；RX / ECHO 帧兼容 64 位与 32 位时间戳布局；
- 设备被 ECUbus-Pro 等程序独占打开时，`list_devices` 的 `error` / `hint` 会提示打开失败，关闭其它上位机或调用 `reset_device` 后重试；
- `mode: "listen_only"` 只监听总线不发帧，当前未开放 loopback 模式，避免影响外部总线。

### Linux（SocketCAN）

- 仅支持 gs_usb 单接口模式（4 个 SocketCAN 通道）；如果设备当前是 4 路 WinUSB 模式，`list_devices` 会返回不支持提示，需要双击按键切换为 gs_usb 单接口或 SLCAN 模式；
- `open_channel` 会执行 `ip link set dev canX down / type can ... / up`，需要 root 或 `CAP_NET_ADMIN`；
- 旧内核 `gs_usb` 对多通道支持有限（如只出现 3 个接口），请升级内核或改用 SLCAN；
- 终端电阻通过 `ip link set dev canX type can termination 120 / 0` 设置，需要内核和 iproute2 支持。

### 全平台 SLCAN（串口）

- 自动识别 `VID 0x34B7 / PID 0xFFFF` 的 CDC-ACM 串口并按父设备分组；
- 波特率仅支持 `10k / 20k / 50k / 100k / 125k / 250k / 500k / 800k / 1000k`；CAN FD 数据段仅支持 `2 / 4 / 5 / 8 Mbps`，且打开 FD 时必须提供 `data_bitrate`；
- 不支持 `listen_only`；采样点与位时序由固件固定，不可配置（`sample_point` / `data_sample_point` 会被忽略并在返回结果中标记）；
- 无 echo 帧、默认无硬件时间戳，吞吐和实时性低于 gs_usb / SocketCAN，建议仅用于串口场景或兜底；
- 打开通道时 MCP 会自动绑定对应通道并完成端口配置；终端电阻通过固件扩展命令设置（具体命令见 [SLCAN 模式使用说明](/software/SLCAN_usage_guide/)）；
- Linux 下需有串口访问权限（`dialout` 组或 root）。

### 安全说明

- `send_frame` 与 `send_frames` 默认关闭，必须显式以 `--allow-tx` 启动服务后才会启用，避免误发总线帧；
- `send_frames` 写入失败不会自动重试，失败写入可能已到达总线；错误信息会报告已提交帧数，请确认总线状态后再决定是否补发；
- 写入配置前请确认总线波特率、采样点、FD 与终端电阻一致；正常发送需要总线上至少有一个提供 ACK 的节点；
- `reset_device` 只关闭 MCP 打开的句柄，不会重启或复位固件。

## 八、验证情况

- 已在 Windows + `gs_usb` 4 路 WinUSB 模式下使用两台 HScanT 完成实机验证：经典 CAN 500 kbit/s 双向收发、CAN FD 1 Mbit/s / 8 Mbit/s 64 字节 BRS 帧、只听模式接收、4 个通道同时打开、多设备按 `device` 选择、终端电阻开关、`get_capabilities` 能力查询、`send_frames` 多条报文提交以及 `reset_device` 释放；
- `send_frames` 的 USB 合包逻辑已按 v1.0.9 固件 `HGB1` 协议完成离线包格式、分组与回退测试，尚未在单接口模式实机验证；Linux SocketCAN 后端与 SLCAN 后端已完成协议与解析逻辑的离线测试，尚未在真实设备上完成端到端验证。

## 九、相关文档

- [MCP 服务源码仓库：RCSN/HSCanT-mcp](https://github.com/RCSN/HSCanT-mcp)
- [配套软件](/software/)
- [Windows 二次开发指南](/software/Windows_SDK_guide/)
- [自研上位机接入 CAN FD 多帧合包](/software/USB_batch_guide/)
- [Linux SocketCAN 使用指南](/software/Linux_SocketCAN_usage_guide/)
- [SLCAN 模式使用说明](/software/SLCAN_usage_guide/)
- [常见问题 FAQ](/faq/)
