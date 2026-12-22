---
title: 自研上位机接入 CAN FD 多帧合包
---

# 自研上位机接入 CAN FD 多帧合包

当上位机已经有多条 CAN FD 报文等待发送时，可以将 2～4 帧放在一次 USB 写入中，减少主机提交 USB 请求的次数。每帧仍按自己的通道、CAN ID 和数据长度独立发送到总线。合包仅用于**主机到设备**的方向。

## 怎样启用

1. 升级到 [v1.0.9 固件](/software/#固件更新)，双击按键切到 **gs_usb 单接口模式**。
2. 在上位机中通过 WinUSB 或 libusb 直接访问该接口，按标准 gs_usb 流程设置主机格式、仲裁段和数据段速率，并以 CAN FD 模式启动要发送的通道。
3. 查询本次连接的合包能力。确认支持后，从每次两帧开始，将合包数据一次写入 Bulk OUT。**没有额外的设备开关**，下一次写入仍可使用标准单帧。

| 使用方式 | 如何发送 |
|---|---|
| 单接口模式，自研 USB 上位机 | 通过下方能力查询后可使用合包 |
| 单接口模式，HScanT MCP v0.2.0 及以上 | `get_capabilities` 查询 `HGB1` 能力，`send_frames` 按 `batch_size`（1～4）合并相邻 CAN FD BRS 帧 |
| Linux 原生 gs_usb + SocketCAN | 继续使用标准单帧。ip link、cansend 和 python-can 的 SocketCAN 后端没有此扩展开关 |
| Windows 四接口 WinUSB 或 SLCAN | 按原有协议发送，不使用本扩展 |

同一 USB 接口应由一个驱动或程序独占。若 Linux 内核 gs_usb 已接管该接口，请勿同时用用户态 USB 程序向它写入。

## 第一步：查询设备能力

向接口 0 发起一次只读 USB 控制传输。WinUSB 使用 `WinUsb_ControlTransfer`，libusb 使用 `libusb_control_transfer`。

| Setup 字段 | 值 | 含义 |
|---|---|---|
| `bmRequestType` | `0xC1` | 设备到主机，厂商请求，接收者为接口 |
| `bRequest` | `0x50` | 请求码 |
| `wValue` | `0x0009` | 查询合包能力 |
| `wIndex` | `0` | 接口 0 |
| `wLength` | `8` | 读取 8 字节 |

例如，返回 `48 47 42 31 04 00 00 00`。前四字节是 ASCII 字符串 `HGB1`，后四字节是小端无符号整数，表示一次最多可携带 4 帧。

每台设备重新连接或切换模式后都要重新查询。请求不支持、应答长度或标识不匹配、容量小于 2 时，使用标准单帧。不要只检查版本号，也不要向未确认支持的设备试发合包。

## 第二步：组装一次 USB 写入

仅合并已启动通道上的 **CAN FD + BRS** 数据帧，可跨通道。所有多字节字段使用小端序。写入长度为 `12 + 76 × N` 字节，N 为实际帧数。2、3、4 帧分别写入 **164、240、316 字节**。使用共享 Bulk OUT 端点 `0x04`，一次提交整个包，不补齐到 512 字节。

### 12 字节包头

| 字节偏移 | 长度 | 内容 |
|---|---:|---|
| 0～3 | 4 | 固定 `48 47 42 31`（HGB1） |
| 4～7 | 4 | 全 0 |
| 8 | 1 | 帧数 N，范围 2 到设备返回的上限，当前最多 4 |
| 9 | 1 | 固定 `0xFF` |
| 10～11 | 2 | 全 0 |

### 每帧 76 字节

下表偏移从每条子帧的起点计算。第一帧从整个包的第 12 字节开始（偏移从 0 起算），第二帧从偏移 88 开始。

| 字节偏移 | 字段 | 填写规则 |
|---|---|---|
| 0～3 | `echo_id` | 每通道独立分配，未收到发送回显前不可复用。保留值 `0xFFFFFFFF` 不可用于发送 |
| 4～7 | `can_id` | 按 gs_usb 规则填写 CAN ID 和标志位 |
| 8 | `can_dlc` | 填 DLC 编码 0～15。0～8 与字节数相同，9～15 依次对应 12、16、20、24、32、48、64 字节 |
| 9 | `channel` | 0～3，分别对应 CH0～CH3 |
| 10 | `flags` | 固定 `0x06`（FD 与 BRS） |
| 11 | 保留 | 0 |
| 12～75 | `data` | 有效数据后补零至 64 字节，不追加时间戳 |

## 第三步：验证两帧示例

以下 Python 示例只构造数据，不会操作设备。假设 CH0 和 CH1 已开启，两路的回显编号 0 均可用。示例向每路各发送一条 8 字节的 CAN FD BRS 标准帧。

```python
import struct

# 实际接入时替换为本次控制传输返回的原始 8 字节
reply = bytes.fromhex("48 47 42 31 04 00 00 00")
if len(reply) != 8 or reply[:4] != b"HGB1":
    raise ValueError("能力查询失败，请使用标准单帧")

limit = min(4, int.from_bytes(reply[4:], "little"))
frames = [
    struct.pack("<IIBBBB64s", 0, 0x201, 8, 0, 0x06, 0, b"12345678"),
    struct.pack("<IIBBBB64s", 0, 0x202, 8, 1, 0x06, 0, b"ABCDEFGH"),
]
if not 2 <= len(frames) <= limit:
    raise ValueError("请拆包或使用标准单帧")

header = struct.pack("<4s4xBB2x", b"HGB1", len(frames), 0xFF)
packet = header + b"".join(frames)
assert len(packet) == 164
print(packet[:12].hex(" "))
```

预期输出为 `48 47 42 31 00 00 00 00 02 ff 00 00`。在独立测试总线上，将 `packet` 一次提交给 `WinUsb_WritePipe` 或 `libusb_bulk_transfer`，检查实际写入长度为 164 字节。

## 接收回显与处理尾包

- 从共享 Bulk IN 端点 `0x83` 按标准 gs_usb 帧读取。USB 写入完成只代表 USB 传输完成，仍需按 `channel + echo_id` 逐帧匹配发送回显。`echo_id = 0xFFFFFFFF` 表示总线接收帧。
- 对照测试时，另一端应在 CH0 收到 ID `0x201`、在 CH1 收到 ID `0x202`，并分别核对载荷。若回显缺失，先检查通道是否启动、速率、总线 ACK 和包长，避免直接重发整个包造成重复发送。
- 队列中仅剩一帧时，直接发送不带合包头的标准帧。对低延迟报文无需等待凑包。经典 CAN、未开启 BRS 的 CAN FD 也走标准路径。
