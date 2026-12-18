---
title: HSCanT SocketCAN Guide on Linux
---

## 1. Overview

HSCanT's **gs_usb (Linux single-interface) mode** works with the Linux kernel's built-in `gs_usb` driver: the device enumerates as a single USB interface and creates four SocketCAN network interfaces `can0` – `can3`, ready for the standard Linux CAN toolchain (`iproute2`, `can-utils`, etc.) to send and receive CAN / CAN FD frames.

> This mode corresponds to a **green** RGB self-test color at boot. Double-click the button to switch to this mode (see [Software](/en/software/#protocol-modes)).

## 2. Kernel Requirements

- The kernel must include the `gs_usb` driver with multi-channel support (recent mainline kernels already include it).
- If `dmesg` shows a message like `Driver cannot handle more that 3 CAN interfaces`, or fewer than 4 interfaces appear, the current kernel's `gs_usb` driver still limits the number of interfaces: upgrade the kernel, or refer to the multi-channel changes in mainline `drivers/net/can/usb/gs_usb.c`.
- Tested environment: Ubuntu 24.04.3 LTS + kernel 6.14 (`gs_usb` with multi-channel support) + `can-utils`.

## 3. Device Recognition

After connecting to a Linux host, four CAN interfaces should appear through the kernel driver:

```bash
# Check kernel log for gs_usb driver messages
dmesg | tail

# List CAN interfaces; normally can0 ~ can3 appear (numbering may shift if other CAN interfaces exist)
ip link show
```

> To re-plug or reset the device, first bring down the gs_usb interface with `ip link set canX down`.

## 4. Configuring Bitrate, Sample Point and Termination

CAN / CAN FD parameters are configured with `ip link set canX type can`. Example (single channel 1M/5M, sample points 80%/75%, 120Ω termination enabled):

```bash
sudo ip link set can0 down
sudo ip link set can0 type can bitrate 1000000 sample-point 0.8 \
     dbitrate 5000000 dsample-point 0.75 fd on restart-ms 200
sudo ip link set can0 mtu 72
sudo ip link set can0 up
sudo ip link set can0 type can termination 120
sudo ifconfig can0 txqueuelen 1000
```

Notes:

- `bitrate` / `sample-point`: arbitration phase bitrate and sample point; `dbitrate` / `dsample-point`: CAN FD data phase bitrate and sample point; `fd on` enables CAN FD.
- `mtu 72`: recommended MTU for CAN FD.
- `termination 120`: enables the 120Ω termination resistor on that channel; `termination 0` disables it (requires kernel support for this attribute).
- `restart-ms 200`: auto-restart time after a bus error (optional, adjust as needed).

### Batch Configuration Script for 4 Channels

```bash
#!/bin/bash

# Per-channel CAN settings, adjust as needed
bitrates=(1000000 1000000 1000000 1000000)
sample_points=(0.8 0.8 0.8 0.8)
dbitrates=(5000000 5000000 5000000 5000000)
dsample_points=(0.75 0.75 0.75 0.75)
terminations=(120 120 120 120)

interface_count=${#bitrates[@]}

for ((i = 0; i < interface_count; i++)); do
    iface="can${i}"
    echo "Configuring ${iface} ..."

    sudo ip link set "${iface}" down
    sudo ip link set "${iface}" type can \
        bitrate "${bitrates[i]}" sample-point "${sample_points[i]}" \
        dbitrate "${dbitrates[i]}" dsample-point "${dsample_points[i]}" \
        fd on restart-ms 200
    sudo ip link set "${iface}" mtu 72
    sudo ip link set "${iface}" up
    sudo ip link set "${iface}" type can termination "${terminations[i]}"
    sudo ifconfig "${iface}" txqueuelen 1000

    echo "${iface} configured"
done

echo ""
echo "Show all CAN interface states:"
for ((i = 0; i < interface_count; i++)); do
    iface="can${i}"
    echo "=== ${iface} state ==="
    ip -details link show "${iface}"
    echo ""
done
```

## 5. Sending and Receiving (can-utils)

Install `can-utils`:

```bash
sudo apt install can-utils
```

### Receive

```bash
# Show frames received on can0 in real time (with timestamps, hex / ASCII)
candump -ta -x can0

# Receive and save to a file
candump -ta -x can0 -l
```

### Send

```bash
# Classic CAN standard frame (11-bit ID)
cansend can0 001#1122334455667788

# Classic CAN extended frame (29-bit ID)
cansend can0 00000002#1122334455667788

# Remote frame
cansend can0 123#R8

# CAN FD standard frame
cansend can0 7F0##4.1122334455667788

# CAN FD extended frame
cansend can0 1FFFFFF0##4.1122334455667788
```

> For CAN FD / BRS syntax details of `cansend`, refer to the help / documentation of your installed `can-utils` version.

### Load Test

```bash
# Continuously send 64-byte CAN FD frames at a very short interval
cangen can0 -g 0.01 -I 555 -L 64 -b -D 5555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555 -v -v
```

## 6. Inspection and Troubleshooting

- Show parameters and state of a channel: `ip -details link show can0`.
- Ensure both sides (or all nodes) use the same **arbitration / data bitrate, sample point and CAN FD setting**.
- Ensure 120Ω termination is enabled at both ends of the bus (HSCanT can switch each channel independently).
- If no other active node sends ACK, transmission will fail and retry; connect a second HSCanT or a real node.
- If opening fails or no data is received, run `sudo ip link set can0 down`, reconfigure, then `up` again.

## 7. Related Documentation

- [Software (Protocol Modes)](/en/software/#protocol-modes)
- [Hardware](/en/hardware/)
- [FAQ](/en/faq/)
