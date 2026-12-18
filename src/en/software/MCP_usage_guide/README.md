---
title: HSCanT MCP Service Guide
---

## 1. Overview

HSCanT's MCP (Model Context Protocol) service communicates with AI assistants or MCP-capable clients over stdio JSON-RPC. Clients can directly:

- Enumerate connected HScanT devices and automatically detect the current USB protocol mode (`gs_usb` 4-interface WinUSB, `gs_usb` Linux single-interface, SLCAN);
- Open / close CAN channels and configure arbitration / CAN FD data bitrate, sample point, listen-only mode and the 120Ω termination resistor;
- Send classic CAN / CAN FD frames (disabled by default, must be enabled explicitly);
- Capture received frames, query TX/RX statistics and release device handles.

> The MCP service source code is maintained in a separate repository: [RCSN/HSCanT-mcp](https://github.com/RCSN/HSCanT-mcp). This page is the complete user guide; the repository README only provides a concise entry point and startup examples.
>
> The current firmware does not support switching protocol modes via USB commands. MCP only detects the current mode on the host side and selects a backend. To switch modes (for example from yellow 4-interface WinUSB to green single-interface or blue SLCAN on Linux), still double-click the HScanT button.

## 2. Modes and Backends

| Current device mode (boot self-test color) | Windows | Linux |
|---|---|---|
| gs_usb · 4-interface WinUSB (yellow) | WinUSB gs_usb backend; 4 interfaces map to ch0 – ch3 | Not supported yet; prompts to double-click the button and switch to green single-interface or blue SLCAN mode |
| gs_usb · single-interface (green) | WinUSB gs_usb backend; one interface multiplexes 4 channels | SocketCAN backend; automatically detects `can0` – `can3` (requires root / `CAP_NET_ADMIN`) |
| SLCAN (blue) | pyserial serial backend | pyserial serial backend |

## 3. Requirements

- Python 3 (tested with 3.10; the MCP protocol base only uses the Python standard library, no official `mcp` package needed);
- `pyserial` is required only for the SLCAN backend (`pip install pyserial`);
- The device must not be exclusively held by another program: Windows opens WinUSB interfaces exclusively, so close ECUbus-Pro or other tools using the device before starting MCP; also do not open the same device in multiple MCP sessions;
- Configuring SocketCAN interfaces on Linux requires root privileges; start the service via `sudo` in the MCP client configuration, or grant `CAP_NET_ADMIN` to Python;
- Linux single-interface mode requires kernel `gs_usb` driver multi-channel support (older kernels may be limited to 3 interfaces; upgrade the kernel or use SLCAN instead).

## 4. Quick Start

### 1. Get the MCP service

Clone the code from the standalone repository:

```bash
git clone https://github.com/RCSN/HSCanT-mcp.git
cd HSCanT-mcp
```

The service entry point is `hscant_mcp_server.py` in the repository root.

### 2. Try it from the command line

```bash
# Scan current devices and print JSON (does not start the MCP server)
python hscant_mcp_server.py --list-devices

# Start the stdio MCP service (sending CAN frames disabled by default)
python hscant_mcp_server.py

# Allow sending CAN frames (enables the send_frame tool)
python hscant_mcp_server.py --allow-tx
```

You can also start it as a module:

```bash
python -B -m hscant_mcp
```

### 3. Configure the MCP client (stdio)

Replace the path with the actual local path to `hscant_mcp_server.py`:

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

To allow sending frames, append `"--allow-tx"` to `args`. On Windows you may add `"-B"` after `python` to avoid generating cache files; on Linux use `/path/to/HSCanT-mcp/hscant_mcp_server.py`. The service does not depend on the working directory.

## 5. Available Tools

| Tool | Description | Main parameters |
|---|---|---|
| `list_devices` | Enumerate connected HScanT devices; returns device ID (serial number), current mode, backend, channel count, firmware version, open state and hints | none |
| `open_channel` | Automatically select the matching backend and open a CAN channel | `device`, `channel` (0 – 3), `bitrate` (default 500000), `data_bitrate`, `sample_point`, `data_sample_point`, `fd`, `mode` (`normal` / `listen_only`), `termination` |
| `close_channel` | Close the channel and release its SocketCAN socket / serial port | `device`, `channel` |
| `send_frame` | Send a classic CAN or CAN FD frame; **disabled by default, requires `--allow-tx`** | `device`, `channel`, `id`, `data`, `ext`, `rtr`, `fd`, `brs`, `dlc` |
| `capture_frames` | Wait `duration_ms` and return frames received since the previous `capture_frames` call plus statistics | `device`, `channel`, `duration_ms`, `max_frames`, `id_filter` |
| `get_status` | Query device mode, channel state, configuration, TX / RX / echo / error counters and buffer state | `device` |
| `set_termination` | Enable / disable the 120Ω termination resistor of a channel | `device`, `channel`, `enabled` |
| `reset_device` | Close device handles held by MCP and all open channels (does not send a firmware reset command) | `device` |

Parameter notes:

- `id` accepts hex strings (e.g. `"0x123"`, `"0x1ABCDE"`) or integers. IDs above `0x7FF` are automatically treated as extended frames; you can also set `ext` explicitly;
- `data` accepts a hex string (e.g. `"11223344"`, spaces allowed) or an array of bytes. If `dlc` is omitted it is derived from the data length; CAN FD supports 12 / 16 / 20 / 24 / 32 / 48 / 64-byte lengths;
- Providing `data_bitrate` enables CAN FD by default; `fd` can also be set explicitly. `brs` is only valid for FD frames;
- When `device` is omitted: a single connected device is selected automatically; with multiple devices, pass the device ID (serial number returned by `list_devices`, a unique prefix is accepted), or open only one of them first and then omit `device` to operate on it;
- `mode` defaults to `normal`; `listen_only` only listens on the bus and does not transmit (not supported by SLCAN).

## 6. Typical Workflow

1. **Verify the device**: call `list_devices` and check the device ID, current mode and `supported` state. If it reports the device is busy, close other host software first.
2. **Open a channel**: call `open_channel`, e.g. `{"channel": 0, "bitrate": 500000}` (classic CAN) or `{"channel": 0, "bitrate": 1000000, "data_bitrate": 8000000, "fd": true}` (CAN FD 1M / 8M). The result reports the actual bitrate, sample point and calculated bit timing.
3. **Receive frames**: call `capture_frames`, e.g. `{"channel": 0, "duration_ms": 500, "max_frames": 100}`; `id_filter` restricts returned frames by exact ID.
4. **Send frames** (requires `--allow-tx`): call `send_frame`, e.g. `{"channel": 0, "id": "0x123", "data": "11223344"}`. The `tx` and `echo` counters on the sending side increase after sending.
5. **Check statistics**: `get_status` returns per-channel `tx`, `rx`, `echo`, `tx_errors`, `rx_errors`, `buffer_dropped` counters.
6. **Finish and release**: `close_channel` closes a channel; `reset_device` releases the device backend (closing WinUSB / serial handles so other programs can use it).

### `capture_frames` Cursor Semantics

- Once a channel is open, frames are received in the background and up to 4096 recent frames are buffered. `capture_frames` first waits `duration_ms`, then returns frames received **since the previous capture** and advances that channel's capture cursor.
- Therefore you can call `send_frame` and then `capture_frames`; frames arriving between the two tool calls are not lost (provided the buffer and `max_frames` limits are not exceeded).
- Statistics fields: `received` = frames received this round; `bounded` = frames retained in the buffer this round; `matched` = frames after `id_filter`; `returned` = frames actually returned; `truncated` = whether `max_frames` truncated the result; `lost` = frames dropped because the buffer was full; `echo` = transmit echo frames this round (`gs_usb` / SocketCAN have echo, SLCAN has none).
- `gs_usb` frames carry a hardware timestamp `hw_timestamp_us`; `timestamp_ms` is the host time relative to the start of this capture.

## 7. Backend Limitations and Notes

### Windows (WinUSB gs_usb)

- Automatically groups 4 WinUSB interfaces (4-interface mode) or 1 interface (single-interface mode) by `VID 0x1D50 / PID 0x606F` and the physical USB parent device;
- Bit timing is calculated automatically from the constraints reported by the device; RX / ECHO frames support both 64-bit and 32-bit timestamp layouts;
- When the device is exclusively opened by ECUbus-Pro or another program, `list_devices` reports `error` / `hint`; close the other program or call `reset_device` and retry;
- `mode: "listen_only"` listens on the bus without transmitting; loopback mode is not exposed at present to avoid affecting the external bus.

### Linux (SocketCAN)

- Only supports the green self-test single-interface mode (4 SocketCAN channels). If the device is currently in yellow 4-interface WinUSB mode, `list_devices` reports it as unsupported; double-click the button to switch to green or blue mode;
- `open_channel` executes `ip link set dev canX down / type can ... / up`, which requires root or `CAP_NET_ADMIN`;
- Older kernels have limited multi-channel support in `gs_usb` (e.g. only 3 interfaces appear); upgrade the kernel or use SLCAN;
- Termination is configured with `ip link set dev canX type can termination 120 / 0`, which requires kernel and iproute2 support.

### SLCAN (Serial, All Platforms)

- Automatically detects CDC-ACM serial ports with `VID 0x34B7 / PID 0xFFFF` and groups them by parent device;
- Supported bitrates: `10k / 20k / 50k / 100k / 125k / 250k / 500k / 800k / 1000k`; CAN FD data bitrate: `2 / 4 / 5 / 8 Mbps` only; `data_bitrate` must be provided when opening FD;
- `listen_only` is not supported; sample point and bit timing are fixed by firmware and not configurable (`sample_point` / `data_sample_point` are ignored and marked in the result);
- No echo frames and no hardware timestamps by default; throughput and latency are worse than gs_usb / SocketCAN, so use SLCAN only for serial use cases or as a fallback;
- When opening a channel, MCP automatically binds the channel and configures the port; the termination resistor is set via firmware extension commands (see the [SLCAN Mode Guide](/en/software/SLCAN_usage_guide/) for the exact commands);
- On Linux, serial port access permission is required (`dialout` group or root).

### Security Notes

- `send_frame` is disabled by default and only enabled when the service is started explicitly with `--allow-tx`, avoiding accidental frames on the bus;
- Before writing configuration, make sure the bus bitrate, sample point, FD and termination match; normal transmission requires at least one node providing ACK on the bus;
- `reset_device` only closes handles opened by MCP; it does not restart or reset the firmware.

## 8. Verification Status

- Verified on Windows with two HScanT devices in `gs_usb` 4-interface WinUSB mode: classic CAN 500 kbit/s bidirectional TX/RX, CAN FD 1 Mbit/s / 8 Mbit/s 64-byte BRS frames, listen-only reception, 4 channels open simultaneously, multi-device selection via `device`, termination control and `reset_device` release;
- The Linux SocketCAN and SLCAN backends have been tested offline for protocol and parsing logic; end-to-end verification on real hardware has not been performed yet.

## 9. Related Documentation

- [MCP Service Repository: RCSN/HSCanT-mcp](https://github.com/RCSN/HSCanT-mcp)
- [Software](/en/software/)
- [Linux SocketCAN Guide](/en/software/Linux_SocketCAN_usage_guide/)
- [SLCAN Mode Guide](/en/software/SLCAN_usage_guide/)
- [FAQ](/en/faq/)
