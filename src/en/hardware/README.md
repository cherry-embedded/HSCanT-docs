---
title: Hardware
---

HSCanT is a USB to 4-channel CAN FD adapter based on the HPM5321 chip.

## Open Hardware

All hardware design files are open source. Schematics, PCB and other source files are available on GitHub:

- [cherry-embedded/HSCanT-hardware](https://github.com/cherry-embedded/HSCanT-hardware)

The repository contains:

- `HSCanT.kicad_sch`: KiCad schematic
- `HSCanT.kicad_pcb`: KiCad PCB
- `HSCanT.kicad_pro`: KiCad project file
- `README.md`, `LICENSE`

## Highlights

- 4 independent CAN FD channels, up to 8 Mbit/s data phase per channel
- Configurable 120Ω termination resistor per channel via host software
- Independent full-color TX/RX status LEDs per channel
- Up to ±58V overvoltage protection

## Specifications

| Item | Value |
|---|---|
| MCU | HPM5321 (as labeled in the open hardware repository) |
| CAN channels | 4 independent CAN FD channels (classic CAN compatible), up to 8 Mbit/s data phase |
| USB interface | USB Type-C |
| Termination | Configurable 120Ω termination per channel |
| Indicators | 8× WS2812 RGB LEDs: 4× TX (green) + 4× RX (blue) |
| Overvoltage protection | Up to ±58V |
| Firmware update | UF2 (long-press the button; a `CHERRYUF2` virtual drive appears) |

## Interfaces and Controls

- **USB Type-C port**: connects to the PC / host
- **4× CAN FD ports**: ch0 – ch3
- **Button**:
  - Single click: toggle all RGB LEDs on / off
  - Double click: cycle the three protocol modes (`gs_usb` 4-interface WinUSB / `gs_usb` Linux single-interface / SLCAN)
  - Long press: enter UF2 firmware update mode (all RGB LEDs blink red)
- **LEDs**:
  - The boot self-test color indicates the current protocol mode: **yellow** = `gs_usb` 4-interface WinUSB; **green** = `gs_usb` Linux single-interface; **blue** = SLCAN
  - In `gs_usb` modes, each channel has independent TX (green) and RX (blue) LEDs that blink on traffic; blinking patterns indicate channel init / enable errors
  - System status LED (SYS)
- **120Ω termination**: can be enabled or disabled per channel from the host software

See [Software](/en/software/) for button operations and firmware updates, and the [FAQ](/en/faq/) for wiring and communication troubleshooting.
