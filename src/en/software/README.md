---
title: Software
---

## Quick Start

1. Connect HSCanT to your computer with a data-capable USB cable.
2. Make sure the device is in a protocol mode suitable for your platform (the RGB self-test color at boot helps; double-click the button to switch — see [Protocol Modes](#protocol-modes)).
3. Open the corresponding guide or host tool, configure the arbitration / data bitrate, sample point and 120Ω termination, and start sending / receiving CAN / CAN FD frames.

## Button Functions

- **Double click**: cycle the three protocol modes (order: SLCAN → gs_usb 4-interface WinUSB → gs_usb Linux single-interface → SLCAN). The mode is saved to device Flash and the device re-enumerates USB automatically.
- **Long press**: enter firmware update mode. All RGB LEDs blink red and a virtual drive named `CHERRYUF2` appears on the computer.

## Protocol Modes

HSCanT supports three USB protocol modes, cycled by double-clicking the button:

| Mode | USB enumeration (as seen on Windows) | Use cases | Boot self-test color |
|---|---|---|---|
| **gs_usb / 4-interface WinUSB** (recommended on Windows) | 4 independent interfaces (MI_00 – MI_03), each channel with its own Bulk IN/OUT endpoint pair. Device Manager shows 4 WinUSB devices named `HScanT GS can0` – `HScanT GS can3`. | Candle / gs_usb host software on Windows (e.g. ECUbus-Pro), and **your own scripts / programs** accessing the 4 interfaces via WinUSB with the gs_usb protocol. Independent endpoints make 4-channel concurrency more efficient. | Yellow |
| **gs_usb / Linux single-interface** (recommended on Linux) | Only 1 interface (MI_00); all 4 channels share one Bulk IN/OUT endpoint pair with the channel number carried in each frame. The device reports 4 channels to the driver. | Linux kernel `gs_usb` driver + SocketCAN (`can0` – `can3`), used with `ip link`, `can-utils`, and **your own SocketCAN scripts / programs**. | Green |
| **SLCAN** | USB CDC-ACM, enumerated as 4 virtual serial ports (COMx on Windows, `/dev/ttyACMx` on Linux). | SLCAN-capable serial host software / tools, and **your own serial scripts / programs** speaking the SLCAN ASCII protocol. | Blue |

Notes:

- On first power-up or when the configuration area is empty, the device enters SLCAN mode. Afterwards the mode stored in Flash is used. The RGB self-test color at boot indicates the current mode (yellow = 4-interface WinUSB, green = Linux single-interface, blue = SLCAN).
- In gs_usb single-interface mode, Windows Device Manager shows only one WinUSB device (no 4 `HScanT GS canX` interfaces). To use Candle / gs_usb host software on Windows, double-click the button to switch to 4-interface WinUSB mode.
- Linux single-interface mode requires a kernel `gs_usb` driver with multi-channel support (included in recent kernels). Some older kernels limit the number of interfaces; if not all 4 channels appear, upgrade the kernel or refer to the multi-channel changes in `drivers/net/can/usb/gs_usb.c`.

## Host Software and Scripting

- **[Windows + gs_usb (4-interface WinUSB)](./Ecubus_Pro_basic_usage_guide/README.md)**: recommended. Candle / gs_usb host software such as ECUbus-Pro recognizes all 4 channels directly.
- **[Linux + gs_usb (single-interface) + SocketCAN](./Linux_SocketCAN_usage_guide/README.md)**: the kernel `gs_usb` driver creates `can0` – `can3`. Configure bitrate and termination with `ip link set can0 type can bitrate ...`, and send / receive frames with `can-utils` (`candump`, `cansend`, `cangen`, etc.). See the [Linux SocketCAN Guide](./Linux_SocketCAN_usage_guide/README.md) for details.
- **[SLCAN](./SLCAN_usage_guide/README.md)**: communicate over 4 virtual serial ports using the ASCII protocol; suitable for SLCAN-capable serial tools or host software. See the [SLCAN Mode Guide](./SLCAN_usage_guide/README.md) for command formats and usage.

### Writing Your Own Scripts / Programs

Besides ready-made host software, HSCanT's protocols and USB interfaces are open and standard, making it easy to integrate into your own scripts or programs (automated testing, capture / replay, production fixtures, etc.):

- **Windows (4-interface WinUSB mode)**: use open-source libraries supporting gs_usb / Candle (e.g. libusb / candle-related Python and C libraries), or call WinUSB APIs directly. The interfaces use a vendor-defined USB class with no extra driver needed; configure bitrate, start mode and termination with standard gs_usb control requests, and send / receive data in gs_usb frame format.
- **Linux (single-interface mode)**: use standard SocketCAN interfaces (`can0` – `can3`). Python can use the `socketcan` interface of `python-can`; C can use SocketCAN sockets directly; command-line tools include `cansend`, `candump`, `cangen`, etc.
- **SLCAN**: send / receive over the 4 serial ports (COMx or `/dev/ttyACMx`) using the SLCAN ASCII protocol. Python can use `pyserial` + the `slcan` interface of `python-can`, or build the command strings yourself.

### AI Assistant / MCP Clients

HSCanT provides a local MCP (Model Context Protocol) service. MCP-capable AI assistants or clients can automatically detect the current device mode, enumerate multiple devices, open / close channels, send and receive classic CAN and CAN FD frames, query statistics, and control the 120Ω termination through tool calls. Sending is disabled by default and must be enabled explicitly. See the [MCP Service Guide](./MCP_usage_guide/README.md) and the [RCSN/HSCanT-mcp](https://github.com/RCSN/HSCanT-mcp) repository.

> If you run into issues, check the [FAQ](/en/faq/).

## Firmware Update

> The update procedure has been verified on Windows. Do not disconnect power or USB during the update.

1. Long-press the button until all RGB LEDs blink red; a virtual drive `CHERRYUF2` appears on the computer.
2. Drag the `.uf2` firmware file of the desired version onto the `CHERRYUF2` drive.
3. Wait for writing to complete and the device to restart. When the RGB LEDs stop blinking and the SYS LED blinks, the update succeeded.
4. Reconnect HSCanT with host software (e.g. ECUbus-Pro) to confirm the firmware version.

Do not flash non-HSCanT firmware to the device, and do not overwrite the bootloader region.

### Firmware List

| Version | Release Date | UF2 Package (recommended) |
|---|---|---|
| v1.0.8 | 2026-08-01 | [Download](/firmware/hpmicro_canfd_box_app_v1.0.8.uf2) |
| v1.0.7 | 2026-03-13 | [Download](/firmware/hpmicro_canfd_box_app_v1.0.7.uf2) |
| v1.0.4 | - | [Download](/firmware/hpmicro_canfd_box_app_v1.0.4.uf2) |

### Changelog

#### 2026-08-01 · v1.0.8

1. Enabled TDC to improve CAN FD high-speed communication stability.

2. Fixed related communication issues.

#### 2026-03-13 · v1.0.7

1. Optimized the mcan driver.

2. Fixed bit-timing parameter configuration issues.

3. Fixed several bugs reported by users.

::: warning Note
Due to changes in the EEPROM component, stored contents are affected. After updating, double-click the button to switch back to your preferred mode; the default mode is SLCAN serial mode.
:::
