---
title: HScanT Windows 二次开发指南
---

# HScanT Windows 二次开发指南

HScanT 在 Windows 下通过系统自带 WinUSB 驱动提供标准 gs_usb 协议。4 路 WinUSB 模式与 gs_usb 单接口模式都可以使用同一套协议访问，无需安装厂商驱动。

本文说明 Windows 端二次开发的协议要点，并介绍随 MCP 仓库提供的两个参考 SDK：

- **Python SDK**：纯标准库 `ctypes` 实现，直接导入 `hscant` 包；
- **C SDK**：WinUSB C API 静态库与示例，MinGW / MSVC 可编译。

两个 SDK 都只包含主机侧 gs_usb 协议实现，不含任何固件源码。

## 一、4 路 WinUSB 模式协议

### 1. USB 枚举与接口

- VID / PID：`0x1D50` / `0x606F`；
- 复合设备包含 4 个接口 `MI_00` ~ `MI_03`，接口类为 `0xFF / 0xFF / 0x00`（厂商自定义类）；
- 设备通过 WCID / MS OS 描述符声明 WINUSB 兼容 ID 和设备接口 GUID `{c15b4308-04d3-11e6-b3ea-6057189e6443}`，Windows 10/11 会自动绑定系统 WinUSB 驱动；
- 接口字符串名为 `HScanT GS can0` ~ `HScanT GS can3`，v1.0.9 及以上固件提供唯一 USB 序列号。

| 接口 | 通道 | Bulk IN | Bulk OUT |
|---|---|---|---|
| MI_00 | CH0 | `0x83` | `0x04` |
| MI_01 | CH1 | `0x85` | `0x06` |
| MI_02 | CH2 | `0x87` | `0x08` |
| MI_03 | CH3 | `0x81` | `0x02` |

每个接口有独立的 Bulk IN/OUT 端点，包长 512 字节。4 路模式下 **CHx 对应 MI_xx**，帧头 `channel` 字段与接口号一致。

gs_usb 单接口模式只枚举 1 个接口 `MI_00`，4 路通道复用同一对端点，通过帧头 `channel` 字段区分通道。接口号与控制请求的 `wIndex` 均为 0。

### 2. 控制请求

控制传输统一使用：

- 主机到设备：`bmRequestType = 0x41`；
- 设备到主机：`bmRequestType = 0xC1`；
- `wValue = 通道号`（0 ~ 3）；
- `wIndex = 接口号`（4 路模式为 `MI_xx` 的 `xx`，单接口模式为 0）；
- 数据为小端序。

| 请求 | 值 | 方向 | 数据 | 说明 |
|---|---:|---|---|---|
| `HOST_FORMAT` | 0 | OUT | `u32 0x0000BEEF` | 打开设备后发送一次 |
| `BITTIMING` | 1 | OUT | 5×u32：`prop_seg, phase_seg1, phase_seg2, sjw, brp` | 仲裁段位时序 |
| `MODE` | 2 | OUT | 2×u32：`mode, flags` | `RESET = 0`，`START = 1` |
| `BT_CONST` | 4 | IN | 40 字节 | 特性位、CAN 时钟与位时序约束 |
| `DEVICE_CONFIG` | 5 | IN | 12 字节 | `icount`、固件版本、硬件版本 |
| `TIMESTAMP` | 6 | IN | 8 字节 | 设备时间戳 |
| `DATA_BITTIMING` | 10 | OUT | 5×u32 | CAN FD 数据段位时序 |
| `BT_CONST_EXT` | 11 | IN | 72 字节 | 仲裁段 + 数据段位时序约束 |
| `SET_TERMINATION` | 12 | OUT | `u32 0 / 1` | 120Ω 终端电阻开关 |
| `GET_TERMINATION` | 13 | IN | `u32 0 / 1` | 读取终端电阻状态 |

`MODE` 的 `START` 常用 `flags`：

| 标志 | 值 | 说明 |
|---|---:|---|
| `LISTEN_ONLY` | `0x01` | 只听模式 |
| `LOOP_BACK` | `0x02` | 内部回环 |
| `HW_TIMESTAMP` | `0x10` | 上报硬件时间戳 |
| `PAD_PKTS_TO_MAX_PKT_SIZE` | `0x80` | 接收帧补齐到 512 字节 |
| `FD` | `0x100` | CAN FD 模式 |

位时序按设备返回的 `BT_CONST` / `BT_CONST_EXT` 约束计算：

```text
bitrate = fclk_can / (brp * (1 + tseg1 + tseg2))
prop_seg = 1
phase_seg1 = tseg1 - 1
phase_seg2 = tseg2
```

终端电阻是**按通道独立**的开关，通过 `SET_TERMINATION` / `GET_TERMINATION` 控制，设置值会写入设备配置并掉电保存，测试后请恢复。`BT_CONST` 或 `BT_CONST_EXT` 返回的 `feature` 字段中 `GS_CAN_FEATURE_TERMINATION = 1 << 11` 置位表示支持。

### 3. 帧格式

帧由 12 字节头和负载组成，多字节字段为小端序：

```text
u32 echo_id
u32 can_id     // 0x80000000 = 扩展帧，0x40000000 = RTR
u8  can_dlc    // 0~8 为字节数；CAN FD 9~15 依次为 12/16/20/24/32/48/64
u8  channel    // 0~3
u8  flags      // 0x01 OVERFLOW，0x02 FD，0x04 BRS，0x08 ESI
u8  reserved
```

- **主机 → 设备（Bulk OUT）**：12 字节头 + 数据，不带时间戳；经典 CAN 共 20 字节，CAN FD 共 76 字节；
- **设备 → 主机（Bulk IN）**：12 字节头 + 数据 + 时间戳：
  - 4 路 WinUSB 模式：64 位微秒时间戳，经典帧 28 字节、FD 帧 84 字节；
  - 单接口模式：32 位微秒时间戳，经典帧 24 字节、FD 帧 80 字节；
  - 主机设置 `PAD_PKTS_TO_MAX_PKT_SIZE` 时，接收帧会被补齐到 512 字节；
- `echo_id`：发送时由主机分配，不能使用 `0xFFFFFFFF`，设备回显同一个值；总线接收帧固定为 `0xFFFFFFFF`；
- 发送数据不足 DLC 对应长度时补零，接收时按 DLC 解析有效长度。

### 4. 收发流程

1. 按设备接口 GUID 枚举接口路径，过滤 `vid_1d50&pid_606f`，按父设备分组并按 `MI_xx` 排序；
2. 打开接口（`CreateFileW` + `WinUsb_Initialize`），查询 Bulk IN/OUT 管道；
3. 向第一个接口发送 `HOST_FORMAT`（`0x0000BEEF`）；
4. 读取 `BT_CONST` / `BT_CONST_EXT`，计算并下发 `BITTIMING`、`DATA_BITTIMING`；
5. 发送 `MODE START` 启动通道，`flags` 至少包含 `HW_TIMESTAMP`，CAN FD 需加 `FD`；
6. 通过 Bulk OUT 写帧、Bulk IN 读帧；建议对 IN 管道设置 `RAW_IO` 并配合异步/多读请求；
7. 关闭时发送 `MODE RESET`，释放 WinUSB 句柄。

## 二、使用现成 SDK

两个 SDK 位于 MCP 仓库 [RCSN/HSCanT-mcp](https://github.com/RCSN/HSCanT-mcp) 的 `sdk/` 目录：

- [Python SDK](https://github.com/RCSN/HSCanT-mcp/tree/master/sdk/python)
- [C SDK](https://github.com/RCSN/HSCanT-mcp/tree/master/sdk/c)

### 1. Python SDK

要求 Windows 10/11、Python 3.9+，无需安装第三方依赖。

```powershell
$env:PYTHONPATH = "D:\path\to\HSCanT-mcp\sdk\python"
python -c "import hscant; print(hscant.list_devices())"
```

示例：

```python
from hscant import Frame, list_devices, open_device

for info in list_devices():
    print(info.serial, info.mode, info.firmware)

with open_device() as dev:                      # 仅一台设备时可省略序列号
    ch = dev.open_channel(0, bitrate=500000)    # 经典 CAN 500 kbit/s
    ch.send(Frame(can_id=0x123, data=b"\x11\x22\x33\x44"))

    for frame in ch.recv(timeout=0.5, max_frames=32):
        kind = "echo" if frame.is_echo else "rx"
        print(kind, hex(frame.can_id), frame.data.hex(), frame.timestamp_us)

    print("termination:", ch.get_termination())
    # ch.set_termination(True)                  # 设置会写入设备配置，测试后请恢复
    ch.close()
```

CAN FD 与多帧发送：

```python
with open_device("设备序列号") as dev:
    ch = dev.open_channel(1, bitrate=1000000, data_bitrate=8000000, fd=True)
    ch.send(Frame(can_id=0x1ABCDE, data=bytes(range(64)), fd=True, brs=True))
    frames = ch.recv(timeout=0.5)
```

主要接口：

| 接口 | 说明 |
|---|---|
| `list_devices()` | 枚举设备，返回序列号、模式、固件版本、通道数、WinUSB 路径 |
| `open_device(serial=None, path=None)` | 按序列号（支持唯一前缀）、WinUSB 路径或自动选择唯一设备打开 |
| `Device.open_channel(channel, bitrate=500000, data_bitrate=None, sample_point=None, data_sample_point=None, fd=None, mode="normal", termination=None)` | 打开通道并自动计算位时序 |
| `Device.set_termination(channel, enabled)` / `get_termination(channel)` | 终端电阻开关 |
| `Device.send_frames(frames, batch_size=2)` | 多帧发送，单接口模式可合并相邻 CAN FD BRS 帧 |
| `Channel.send(frame)` | 发送一帧，返回 `echo_id` |
| `Channel.recv(timeout=0.5, max_frames=100)` | 返回接收/回显帧列表 |

### 2. C SDK

要求 Windows 10/11、MinGW-w64 GCC 或 MSVC、CMake 3.16+。

```powershell
cd sdk\c
cmake -S . -B build
cmake --build build
.\build\list_devices.exe
```

示例：

```c
#include "hscant.h"

hscant_device_t *dev = NULL;
hscant_open(NULL, &dev);

hscant_channel_config_t cfg;
hscant_channel_config_default(&cfg);
cfg.bitrate = 500000;
hscant_timing_t timing;
hscant_open_channel(dev, 0, &cfg, &timing);

hscant_frame_t frame;
uint8_t data[4] = {0x11, 0x22, 0x33, 0x44};
hscant_frame_init(&frame, 0x123, data, sizeof(data), 0);
frame.channel = 0;
hscant_send(dev, &frame, NULL);

hscant_frame_t rx;
while (hscant_recv(dev, &rx, 500) == HSCANT_OK) {
    int is_echo = rx.echo_id != 0xFFFFFFFFu;
    printf("%s id=0x%X len=%u\n", is_echo ? "echo" : "rx", rx.can_id, rx.length);
}

hscant_close(dev);
```

主要函数：

| 函数 | 说明 |
|---|---|
| `hscant_list_devices()` | 枚举设备 |
| `hscant_open(serial_or_path, &dev)` | 打开设备，`NULL` 表示自动选择唯一设备 |
| `hscant_open_channel(dev, channel, &config, &timing)` | 打开通道，`config` 可为 `NULL` 使用默认 500 kbit/s |
| `hscant_send(dev, &frame, &echo_id)` | 发送一帧 |
| `hscant_send_frames(dev, frames, count, batch_size, &submitted)` | 多帧发送 |
| `hscant_recv(dev, &frame, timeout_ms)` | 接收一帧（含回显），`timeout_ms` 为 0 非阻塞、负数阻塞 |
| `hscant_set_termination()` / `hscant_get_termination()` | 终端电阻开关 |
| `hscant_close(dev)` | 关闭设备 |

## 三、通用 candle / gs_usb 开源库注意事项

HScanT 4 路 WinUSB 模式使用标准 gs_usb 协议，但 USB 拓扑与常见的 candleLight 设备不同：

- candleLight 等设备通常是 **1 个接口、多通道复用**；
- HScanT 4 路模式是 **4 个 MI 接口、每接口 1 个通道、通道号 = 接口号**；
- `DEVICE_CONFIG.icount` 在 4 路模式返回 4，单接口模式返回 3（Linux 内核驱动按“通道数 - 1”解释）。

因此，通用的 candle / gs_usb 库或 `python-can` 的 candle 后端不一定能直接识别全部 4 路，使用前需要确认：

1. 是否按设备接口 GUID 枚举多个 MI 接口；
2. 是否将接口号映射为通道号；
3. 是否正确处理 4 路模式的 64 位时间戳。

已实际验证可直接识别 4 路的是 ECUbus-Pro 的 candle WinUSB 实现。`libusb` 只提供 USB 传输层，使用它仍需自行实现 gs_usb 控制请求、帧格式与时间戳处理。

## 四、常见问题

- **打开失败 / 设备被占用**：同一 WinUSB 接口同一时间只能被一个程序打开，请先关闭 ECUbus-Pro、MCP 服务等占用设备的程序；
- **只看到 1 个 WinUSB 接口**：设备当前处于 gs_usb 单接口模式，双击按键可切换到 4 路 WinUSB 模式；
- **收不到回显**：确认通道已 `START`、总线波特率与终端电阻配置正确、总线上有 ACK 节点；
- **CAN FD 帧发送失败**：需要先以 `fd=True` / `FD` 标志打开通道，并确认 `feature` 中 `GS_CAN_FEATURE_FD` 置位；
- **USB 多帧合包**：仅在 gs_usb 单接口模式、v1.0.9 及以上固件有效，协议细节见 [自研上位机接入 CAN FD 多帧合包](/software/USB_batch_guide/)。

## 五、相关文档

- [MCP 服务源码仓库：RCSN/HSCanT-mcp](https://github.com/RCSN/HSCanT-mcp)
- [MCP 服务使用指南](/software/MCP_usage_guide/)
- [自研上位机接入 CAN FD 多帧合包](/software/USB_batch_guide/)
- [配套软件](/software/)
- [常见问题 FAQ](/faq/)
