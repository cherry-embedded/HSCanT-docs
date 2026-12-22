---
title: HSCanT 在 Linux 下的 SocketCAN 使用指南
---

## 一、概述

HSCanT 的 **gs_usb（Linux 单接口）模式** 通过 Linux 内核自带的 `gs_usb` 驱动工作：设备只枚举为一个 USB 接口，同时向系统创建 `can0` ~ `can3` 四个 SocketCAN 网络接口，可直接使用标准 Linux CAN 工具链（`iproute2`、`can-utils` 等）收发 CAN / CAN FD 报文。

> 双击按键可切换到 gs_usb 单接口模式（详见 [配套软件](/software/#协议模式说明)）。

使用 SocketCAN 时无需开启多帧合包。v1.0.9 的[多帧合包扩展](/software/USB_batch_guide/)仅供直接访问 USB 的上位机使用，原生 gs_usb 驱动仍按单帧发送。

## 二、内核要求

- 需要内核包含 `gs_usb` 驱动，且支持多通道（较新的主线内核已合入多通道支持）。
- 如果 `dmesg` 出现类似 `Driver cannot handle more that 3 CAN interfaces` 的提示，或只出现 3 个及以下接口，说明当前内核的 `gs_usb` 驱动仍限制最大接口数：请升级内核，或参考主线 `drivers/net/can/usb/gs_usb.c` 的多通道改动。
- 已实测环境：Ubuntu 24.04.3 LTS + 内核 6.14（`gs_usb` 已支持多通道）+ `can-utils`。

## 三、设备识别

连接到 Linux 主机后，通过内核驱动应出现 4 个 CAN 接口：

```bash
# 查看内核日志中 gs_usb 驱动的识别信息
dmesg | tail

# 查看 CAN 接口列表，正常情况下可见 can0 ~ can3（若主机上已有其它 CAN 接口，编号可能顺延）
ip link show
```

> 若需要重新插拔/复位设备，可在 gs_usb 界面上执行 `ip link set canX down` 后再操作。

## 四、配置波特率、采样点与终端电阻

CAN / CAN FD 参数通过 `ip link set canX type can` 配置。示例（单路 1M/5M，采样点 80%/75%，开启 120Ω 终端电阻）：

```bash
sudo ip link set can0 down
sudo ip link set can0 type can bitrate 1000000 sample-point 0.8 \
     dbitrate 5000000 dsample-point 0.75 fd on restart-ms 200
sudo ip link set can0 mtu 72
sudo ip link set can0 up
sudo ip link set can0 type can termination 120
sudo ifconfig can0 txqueuelen 1000
```

说明：

- `bitrate` / `sample-point`：仲裁段波特率与采样点；`dbitrate` / `dsample-point`：CAN FD 数据段波特率与采样点；`fd on` 开启 CAN FD。
- `mtu 72`：CAN FD 建议的 MTU 设置。
- `termination 120`：开启对应通道 120Ω 终端电阻，`termination 0` 关闭（需要内核支持该属性）。
- `restart-ms 200`：总线错误后自动重启的时间（可选，按需设置）。

### 四路批量配置脚本

```bash
#!/bin/bash

# 每路 CAN 的速率配置，可按需调整
bitrates=(1000000 1000000 1000000 1000000)
sample_points=(0.8 0.8 0.8 0.8)
dbitrates=(5000000 5000000 5000000 5000000)
dsample_points=(0.75 0.75 0.75 0.75)
terminations=(120 120 120 120)

interface_count=${#bitrates[@]}

for ((i = 0; i < interface_count; i++)); do
    iface="can${i}"
    echo "配置 ${iface} ..."

    sudo ip link set "${iface}" down
    sudo ip link set "${iface}" type can \
        bitrate "${bitrates[i]}" sample-point "${sample_points[i]}" \
        dbitrate "${dbitrates[i]}" dsample-point "${dsample_points[i]}" \
        fd on restart-ms 200
    sudo ip link set "${iface}" mtu 72
    sudo ip link set "${iface}" up
    sudo ip link set "${iface}" type can termination "${terminations[i]}"
    sudo ifconfig "${iface}" txqueuelen 1000

    echo "${iface} 配置完成"
done

echo ""
echo "显示所有 CAN 接口状态："
for ((i = 0; i < interface_count; i++)); do
    iface="can${i}"
    echo "=== ${iface} 状态 ==="
    ip -details link show "${iface}"
    echo ""
done
```

## 五、收发测试（can-utils）

安装 `can-utils`：

```bash
sudo apt install can-utils
```

### 接收

```bash
# 实时显示 can0 接收到的报文（带时间戳，hex/ASCII 格式）
candump -ta -x can0

# 接收并保存到文件
candump -ta -x can0 -l
```

### 发送

```bash
# 经典 CAN 标准帧（11 位 ID）
cansend can0 001#1122334455667788

# 经典 CAN 扩展帧（29 位 ID）
cansend can0 00000002#1122334455667788

# 远程帧
cansend can0 123#R8

# CAN FD 标准帧
cansend can0 7F0##4.1122334455667788

# CAN FD 扩展帧
cansend can0 1FFFFFF0##4.1122334455667788
```

> `cansend` 的 CAN FD / BRS 具体格式可参考所用 `can-utils` 版本自带的帮助说明。

### 负载测试

```bash
# 以很短的间隔持续发送 64 字节 CAN FD 数据帧
cangen can0 -g 0.01 -I 555 -L 64 -b -D 5555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555 -v -v
```

## 六、查看与排查

- 查看某一路参数与状态：`ip -details link show can0`。
- 确认双方（或多节点）的**仲裁段/数据段波特率、采样点和 CAN FD 使能**一致。
- 确认总线两端已开启 120Ω 终端电阻（HSCanT 每路可独立开关）。
- 发送时如果总线上没有其它正常节点应答应答（ACK），发送会失败重试；可连接另一台 HSCanT 或真实节点。
- 打开失败或收不到数据时，可先 `sudo ip link set can0 down`，重新配置后再 `up`。

## 七、相关文档

- [配套软件（协议模式说明）](/software/#协议模式说明)
- [硬件说明](/hardware/)
- [常见问题 FAQ](/faq/)
