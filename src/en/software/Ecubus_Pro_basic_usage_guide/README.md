---
title: Basic Guide to Using HSCanT 4-Channel CAN FD with EcuBus-Pro
---

## 1. Introduction

This guide covers the basics of using the HSCanT 4-channel CAN FD adapter with the EcuBus-Pro host software so that you can get started quickly.

Before starting, make sure HSCanT is in **gs_usb (4-interface WinUSB) mode**: the RGB self-test LEDs blink **yellow** at boot, and Windows Device Manager shows 4 WinUSB devices `HScanT GS can0` – `HScanT GS can3` under "Universal Serial Bus devices". If only one device appears or the device is not recognized, double-click the HSCanT button to switch modes (see [Software](/en/software/#protocol-modes) for details).

For more information about EcuBus-Pro, see:

https://app.whyengineer.com/zh/docs/um/can/can.html

## 2. Preparing EcuBus-Pro

### 2.1 Download and Installation

EcuBus-Pro can be downloaded from GitHub or a domestic CDN:

https://app.whyengineer.com/zh/docs/about/install.html

![Image](Ecubus_Pro_basic_usage_guide_images/image_21.png)

---

![Image](Ecubus_Pro_basic_usage_guide_images/image_22.png)

---

After installation, the main window looks like this:

![Image](Ecubus_Pro_basic_usage_guide_images/image_23.png)

---

Software updates are announced in the update window under Settings:

![Image](Ecubus_Pro_basic_usage_guide_images/image_1.png)

---

## 3. Basic Usage of EcuBus-Pro

### 3.1 Create a New Blank Project

In the New window, click "Create Empty Project". The project can be saved and reopened next time.

![Image](Ecubus_Pro_basic_usage_guide_images/image_2.png)

---

### 3.2 Add an HSCanT Device to the Project

Click Hardware in the taskbar, select Devices, choose CANDLE, then click CAN and search for devices; the 4-channel (or multi-channel) CAN FD HSCanT devices will appear.

![Image](Ecubus_Pro_basic_usage_guide_images/image_3.png)

---

Example:

Select `HSCanT GS can0`, enable the 120Ω termination resistor and CAN FD, set the bitrate to 500K/2M, name it `CANDLE_0`, and click Add Device.

![Image](Ecubus_Pro_basic_usage_guide_images/image_4.png)

---

The device is now added. To change parameters, adjust them and click Save Device.

For example, to set the CAN FD data bitrate to 4000000 Hz and the sample point to 80%:

First change the data bitrate to 4000000 Hz in Frequency.

![Image](Ecubus_Pro_basic_usage_guide_images/image_5.png)

---

Click the small grid button.

![Image](Ecubus_Pro_basic_usage_guide_images/image_6.png)

---

Choose the desired timing parameters (for example the second option below) and click OK.

![Image](Ecubus_Pro_basic_usage_guide_images/image_7.png)

---

The parameters are now updated.

![Image](Ecubus_Pro_basic_usage_guide_images/image_8.png)

---

### 3.3 Add an Interactive to the Project to Manage Frames to Send

Go to Hardware -> Network and click Interactive to add an interactive.

![Image](Ecubus_Pro_basic_usage_guide_images/image_9.png)

---

Click the interactive to configure the connection.

![Image](Ecubus_Pro_basic_usage_guide_images/image_10.png)

---

After binding, create the frame to send. You can change the frame length, frame ID, etc. as needed.

![Image](Ecubus_Pro_basic_usage_guide_images/image_11.png)

---

### 3.4 TX/RX Test

Click Start; the message bar shows the HSCanT software / hardware version and confirms the device started successfully.

![Image](Ecubus_Pro_basic_usage_guide_images/image_12.png)

---

Open the trace view via Home -> Trace to see messages on the CAN bus.

![Image](Ecubus_Pro_basic_usage_guide_images/image_13.png)

---

Each device has its own system variables, such as bus load, TX/RX counts and rates, shown under Others -> Variables.

![Image](Ecubus_Pro_basic_usage_guide_images/image_14.png)

---

Use Home -> Graph for visualization, such as data display or gauge display.

![Image](Ecubus_Pro_basic_usage_guide_images/image_15.png)

---

For example, to show TX/RX counts in a data view, just click Add Variable.

![Image](Ecubus_Pro_basic_usage_guide_images/image_16.png)

---

The counts are displayed as data is sent and received.

Note: to reset the counters, close and reopen the device.

![Image](Ecubus_Pro_basic_usage_guide_images/image_17.png)

---

To view bus load and similar information intuitively, use the Gauge window.

![Image](Ecubus_Pro_basic_usage_guide_images/image_18.png)

---

You can right-click a variable to edit or delete it.

![Image](Ecubus_Pro_basic_usage_guide_images/image_19.png)

---

The values update as data is sent and received.

![Image](Ecubus_Pro_basic_usage_guide_images/image_20.png)

---
