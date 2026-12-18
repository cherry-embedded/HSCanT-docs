---
title: FAQ
---

## The device is not recognized after connecting. What should I do?

- Make sure you are using a USB cable that supports data transfer, and try another USB port.
- Check which protocol mode the device is currently in (the RGB self-test color at boot can help):
  - **gs_usb 4-interface WinUSB mode** (yellow self-test): Windows Device Manager should show 4 WinUSB devices named `HScanT GS can0` – `HScanT GS can3`.
  - **gs_usb Linux single-interface mode** (green self-test): only 1 WinUSB device (1 interface) appears; on Linux the kernel `gs_usb` driver creates `can0` – `can3`.
  - **SLCAN mode** (blue self-test): Windows shows 4 serial ports (COMx); Linux shows 4 `/dev/ttyACMx` devices.
- Double-click the button to cycle through the three modes; after switching, wait for the device to re-enumerate.
- If it is still not recognized, long-press the button to enter update mode and check whether the `CHERRYUF2` virtual drive appears, then re-flash the firmware.

## Do I need to install a driver manually on Windows?

No. In **gs_usb 4-interface WinUSB mode** (yellow self-test), HSCanT automatically binds the WinUSB driver through USB WCID / MS OS descriptors. After plugging in, Windows Device Manager should directly show 4 devices named `HScanT GS can0` – `HScanT GS can3` (VID 0x1D50 / PID 0x606F).

If you see an unknown device or a yellow warning icon, check in this order:

1. Confirm the current mode. If the device is in gs_usb Linux single-interface mode (green self-test), only one WinUSB device appears; double-click the button to switch back to 4-interface WinUSB mode.
2. Try another data-capable USB cable and another USB port.
3. Uninstall the faulty device in Device Manager, then unplug and replug it so Windows re-enumerates it.
4. If it is still abnormal, long-press the button to enter UF2 mode and re-flash the firmware.

## How do I use HSCanT on Linux?

Set the device to **gs_usb Linux single-interface mode** (green self-test). Using the in-kernel `gs_usb` driver, the system will expose four SocketCAN interfaces `can0` – `can3`, which can be used with `ip link` and `can-utils` (`candump`, `cansend`, etc.). For detailed commands and notes, see the [Linux SocketCAN Guide](/en/software/Linux_SocketCAN_usage_guide/README.md).

## Transmission fails or there is no ACK on the bus. What should I do?

- Check the CANH / CANL wiring and make sure both ends of the bus are terminated. HSCanT provides a 120Ω termination resistor per channel; when only one device is on the bus, enable termination on that channel.
- Check that both sides use the same arbitration / data bitrate, sample point and CAN FD setting.
- In normal mode, at least one other active node is required to provide ACK. With only one device, use internal loopback or listen-only mode for self-test.
- Confirm the channel used by the host software matches the physical wiring channel (ch0 – ch3).

## How do I switch protocol modes?

Double-click the button to cycle the three modes: SLCAN → gs_usb (4-interface WinUSB) → gs_usb (Linux single-interface) → SLCAN. The mode is stored in the device Flash and the device re-enumerates automatically. See [Software](/en/software/#protocol-modes) for the differences and use cases of each mode.

## How do I update the firmware?

On Windows, long-press the button to enter UF2 update mode (all RGB LEDs blink red and a `CHERRYUF2` virtual drive appears). Drag the `.uf2` file of the desired version onto that drive and wait for the update to finish and the device to restart. See [Software](/en/software/).

## How do I set the 120Ω termination resistor?

Each channel of HSCanT supports an optional 120Ω termination resistor that can be enabled or disabled per channel in the host software. Refer to your host software documentation and the [ECUbus-Pro Guide](/en/software/Ecubus_Pro_basic_usage_guide/README.md).

## How do I use SLCAN mode?

In SLCAN mode the device enumerates as 4 virtual serial ports (COMx on Windows, `/dev/ttyACMx` on Linux), one per CAN channel. Use 8N1, no flow control, and terminate each command with `\r`: send `Sn` to set the arbitration bitrate (e.g. `S6` = 500 kbit/s) and `Yn` to set the CAN FD data bitrate (`Y2` / `Y4` / `Y5` / `Y8`), then send `O` to open the channel. Send frames with `t/T/d/D/b/B` commands; received frames are output in the same ASCII format. See the [SLCAN Mode Guide](/en/software/SLCAN_usage_guide/README.md) for the full command table and examples.

## Can I control HSCanT with an AI assistant / MCP?

Yes. HSCanT provides a local MCP (Model Context Protocol) service over stdio. MCP-capable AI assistants or clients can automatically detect the device's current USB mode and backend, enumerate devices, open / close channels, send and receive classic CAN / CAN FD frames, query statistics, and control the 120Ω termination. Sending frames is disabled by default and must be enabled explicitly when starting the MCP server. The firmware does not support switching protocol modes over USB yet, so double-click the button to change modes. See the [MCP Service Guide](/en/software/MCP_usage_guide/README.md) and the [RCSN/HSCanT-mcp](https://github.com/RCSN/HSCanT-mcp) repository.

## Which host software is supported?

HSCanT supports two protocols (gs_usb / candle and SLCAN) across three USB modes:

- Windows: gs_usb (4-interface WinUSB) mode is recommended. Use Candle / gs_usb capable host software such as ECUbus-Pro, with 4 independent channels. You can also write your own script / program accessing the 4 interfaces through WinUSB using the gs_usb protocol.
- Linux: gs_usb (Linux single-interface) mode is recommended. The kernel `gs_usb` driver creates `can0` – `can3`, usable with SocketCAN tools (`ip link`, `can-utils`, etc.) or your own SocketCAN script / program.
- SLCAN mode: use SLCAN-capable serial host software or tools (COMx on Windows, `/dev/ttyACMx` on Linux).
- AI assistant / MCP clients: use the local MCP service (Windows / Linux), which detects the current mode and selects the backend automatically. See the [MCP Service Guide](/en/software/MCP_usage_guide/README.md) and the [RCSN/HSCanT-mcp](https://github.com/RCSN/HSCanT-mcp) repository.

More details in [Software](/en/software/#protocol-modes).

## Why do I see only one WinUSB device on Windows instead of four `HScanT GS canX` devices?

The device is currently in **gs_usb Linux single-interface mode** (all 4 channels multiplexed over one USB interface). Double-click the button to switch to gs_usb 4-interface WinUSB mode (yellow self-test); then you will see 4 devices `HScanT GS can0` – `HScanT GS can3` on Windows.

## Can I connect multiple HSCanT devices to one PC?

Yes. In gs_usb 4-interface WinUSB mode each device enumerates 4 independent WinUSB interfaces (`HScanT GS can0` – `HScanT GS can3`). In Linux single-interface mode the driver creates corresponding SocketCAN interfaces (numbered sequentially for additional devices). In SLCAN mode each device occupies 4 serial ports. When multiple devices are connected, distinguish them by USB port location or device instance in your host software.

## How do I check the firmware version?

Connect HSCanT with host software such as ECUbus-Pro and check the device information / version fields. After updating, reconnect to confirm the version.

## Where can I find the hardware design files?

HSCanT hardware is open source. See [cherry-embedded/HSCanT-hardware](https://github.com/cherry-embedded/HSCanT-hardware) for schematics and PCB source files, and [Hardware](/en/hardware/) for more details.
