---
title: HSCanT SLCAN Mode Guide
---

## 1. Overview

SLCAN mode is one of the three protocol modes supported by HSCanT: the device enumerates as a USB CDC-ACM device with **4 virtual serial ports** (COMx on Windows, `/dev/ttyACMx` on Linux), one per CAN channel (ch0 – ch3), exchanging CAN / CAN FD frames with an ASCII text protocol.

> This mode corresponds to a **blue** RGB self-test color at boot. It is also the mode entered by default on first power-up or when the configuration area is empty. Double-click the button to switch to other modes (see [Software](/en/software/#protocol-modes)).

## 2. Serial Connection

- Use the virtual serial port of the target channel (COMx in Windows Device Manager, `/dev/ttyACMx` on Linux).
- Serial settings: **8 data bits, no parity, 1 stop bit, no flow control**. The virtual port baud rate can be set to 115200 (the actual transfer rate of USB CDC-ACM is not limited by this value).
- Every command ends with a carriage return `\r` (CR).
- On Linux, if you get a permission error, add your user to the `dialout` group, or run the serial tool with `sudo`.

## 3. Configuring and Opening a Channel

Send the commands in the following order (all end with `\r`):

1. **Set arbitration bitrate**: send `Sn`, where `n` is the bitrate index:

| Command | Bitrate | Command | Bitrate |
|---|---|---|---|
| `S0` | 10 kbps | `S5` | 250 kbps |
| `S1` | 20 kbps | `S6` | 500 kbps |
| `S2` | 50 kbps | `S7` | 800 kbps |
| `S3` | 100 kbps | `S8` | 1000 kbps |
| `S4` | 125 kbps |  |  |

2. **Set CAN FD data bitrate** (optional): send `Yn`, where `n` supports `2` / `4` / `5` / `8`, corresponding to 2 / 4 / 5 / 8 Mbps.

3. **Open the channel**: send `O`. If no bitrate was set previously, 500 kbps is used by default when opening.

4. **Close the channel**: send `C`.

> Send `Sn` / `Yn` while the channel is closed (after `C` or before `O`).

## 4. Sending Frames

The send command format is as follows (append `\r`):

| Command prefix | Frame type | Format |
|---|---|---|
| `t` | Standard frame (11-bit ID) | `t` + 3 hex ID digits + DLC character + data bytes (hex text) |
| `T` | Extended frame (29-bit ID) | `T` + 8 hex ID digits + DLC character + data bytes |
| `r` | Standard remote frame (11-bit ID) | `r` + 3 hex ID digits + DLC character |
| `R` | Extended remote frame (29-bit ID) | `R` + 8 hex ID digits + DLC character |
| `d` | CAN FD standard frame (11-bit ID) | `d` + 3 hex ID digits + DLC character + data bytes (no BRS) |
| `D` | CAN FD extended frame (29-bit ID) | `D` + 8 hex ID digits + DLC character + data bytes (no BRS) |
| `b` | CAN FD standard frame + BRS (11-bit ID) | `b` + 3 hex ID digits + DLC character + data bytes (BRS enabled) |
| `B` | CAN FD extended frame + BRS (29-bit ID) | `B` + 8 hex ID digits + DLC character + data bytes (BRS enabled) |

**DLC character**: `0` – `8` for 0 – 8 bytes; `9` = 12 bytes, `A` = 16 bytes, `B` = 20 bytes, `C` = 24 bytes, `D` = 32 bytes, `E` = 48 bytes, `F` = 64 bytes.

Examples:

```text
t2018AABBCCDDEEFF0011        # Classic CAN standard frame, ID 0x201, 8 bytes
T12345678F11223344556677881122334455667788112233445566778811223344556677881122334455667788112233445566778811223344556677881122334455667788   # CAN FD extended frame, 64 bytes
b201FFF01020304050607080    # CAN FD standard frame + BRS
```

> Note: before sending CAN FD frames with DLC characters 9–F in SLCAN mode, configure the data bitrate with `Yn` first.

## 5. Received Frames and Timestamps

- When a CAN / CAN FD frame is received, the device outputs it on the corresponding serial port in the same character format as transmit (`t`/`T`/`r`/`R`/`d`/`D`/`b`/`B`), terminated by `\r`.
- Send `Z1` to enable received-frame timestamps (4 hex timestamp digits appended after the data), `Z0` to disable.

## 6. Version and Status Queries

| Command | Response |
|---|---|
| `V` | Software version string (starts with `V`) |
| `v` | Hardware version string (starts with `v`) |
| `N` | Serial number string (starts with `N`) |
| `F` | Status flags (starts with `F`) |

## 7. Termination Resistor

HSCanT provides a configurable 120Ω termination resistor on every channel. In SLCAN mode, prefer host software that supports the HSCanT extensions for termination control. The firmware also keeps the following text commands (non-standard SLCAN commands; send as raw text without a carriage return):

- `hpm_cfg_s_120r_1`: enable the 120Ω termination resistor on that serial channel
- `hpm_cfg_s_120r_0`: disable the 120Ω termination resistor on that serial channel
- `hpm_cfg_g_120r`: query the termination resistor state of that serial channel

## 8. Notes

- SLCAN is a text protocol with lower throughput than gs_usb (WinUSB) mode; use gs_usb mode for large data volumes or high-load scenarios.
- As with gs_usb mode, normal communication requires at least one active node on the bus to provide ACK. With only one HSCanT, use loopback / listen-only mode or connect a second device for self-test.
- Before use, make sure both sides use the same bitrate, data bitrate and sample point configuration, and set termination correctly.

## 9. Related Documentation

- [Software (Protocol Modes)](/en/software/#protocol-modes)
- [HSCanT SocketCAN Guide on Linux](/en/software/Linux_SocketCAN_usage_guide/README.md)
- [Hardware](/en/hardware/)
- [FAQ](/en/faq/)
