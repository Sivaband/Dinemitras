package com.dinemitras.app;

import android.Manifest;
import android.app.PendingIntent;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothSocket;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.hardware.usb.UsbConstants;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbDeviceConnection;
import android.hardware.usb.UsbEndpoint;
import android.hardware.usb.UsbInterface;
import android.hardware.usb.UsbManager;
import android.os.Build;
import android.util.Base64;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@CapacitorPlugin(
    name = "AndroidPrinter",
    permissions = {
        @Permission(
            alias = "bluetooth",
            strings = {
                Manifest.permission.BLUETOOTH_CONNECT,
                Manifest.permission.BLUETOOTH_SCAN
            }
        )
    }
)
public class PrinterPlugin extends Plugin {

    private static final String USB_PERMISSION_ACTION = "com.dinemitras.USB_PERMISSION";
    private static final UUID SPP_UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");

    private final Map<String, BluetoothSocket> connectedBluetoothSockets = new HashMap<>();
    private final Map<String, UsbDeviceConnection> connectedUsbConnections = new HashMap<>();
    private final Map<String, UsbInterface> connectedUsbInterfaces = new HashMap<>();
    private final Map<String, UsbEndpoint> connectedUsbEndpoints = new HashMap<>();

    private BroadcastReceiver usbReceiver;

    @Override
    public void load() {
        super.load();
        registerUsbReceiver();
    }

    private void registerUsbReceiver() {
        usbReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                String action = intent.getAction();
                if (UsbManager.ACTION_USB_DEVICE_ATTACHED.equals(action)) {
                    UsbDevice device = intent.getParcelableExtra(UsbManager.EXTRA_DEVICE);
                    if (device != null) {
                        JSObject data = new JSObject();
                        data.put("deviceName", device.getDeviceName());
                        data.put("vendorId", device.getVendorId());
                        data.put("productId", device.getProductId());
                        data.put("productName", device.getProductName() != null ? device.getProductName() : "USB Printer");
                        notifyListeners("usbAttached", data);
                    }
                } else if (UsbManager.ACTION_USB_DEVICE_DETACHED.equals(action)) {
                    UsbDevice device = intent.getParcelableExtra(UsbManager.EXTRA_DEVICE);
                    if (device != null) {
                        JSObject data = new JSObject();
                        data.put("deviceName", device.getDeviceName());
                        data.put("vendorId", device.getVendorId());
                        data.put("productId", device.getProductId());
                        notifyListeners("usbDetached", data);

                        String name = device.getDeviceName();
                        if (connectedUsbConnections.containsKey(name)) {
                            disconnectUsbDevice(name);
                        }
                    }
                }
            }
        };

        IntentFilter filter = new IntentFilter();
        filter.addAction(UsbManager.ACTION_USB_DEVICE_ATTACHED);
        filter.addAction(UsbManager.ACTION_USB_DEVICE_DETACHED);
        
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getContext().registerReceiver(usbReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            getContext().registerReceiver(usbReceiver, filter);
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (usbReceiver != null) {
            try {
                getContext().unregisterReceiver(usbReceiver);
            } catch (Exception ignored) {}
        }
        disconnectAllPrinters();
        super.handleOnDestroy();
    }

    private void disconnectAllPrinters() {
        for (String address : connectedBluetoothSockets.keySet()) {
            BluetoothSocket socket = connectedBluetoothSockets.get(address);
            if (socket != null) {
                try { socket.close(); } catch (Exception ignored) {}
            }
        }
        connectedBluetoothSockets.clear();

        for (String name : connectedUsbConnections.keySet()) {
            disconnectUsbDevice(name);
        }
    }

    // ==========================================
    // Bluetooth API Methods
    // ==========================================

    @PluginMethod
    public void requestBluetoothPermissions(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (getPermissionState("bluetooth") != PermissionState.GRANTED) {
                requestPermissionForAlias("bluetooth", call, "bluetoothCallback");
                return;
            }
        }
        JSObject res = new JSObject();
        res.put("granted", true);
        call.resolve(res);
    }

    @PermissionCallback
    private void bluetoothCallback(PluginCall call) {
        if (getPermissionState("bluetooth") == PermissionState.GRANTED) {
            JSObject res = new JSObject();
            res.put("granted", true);
            call.resolve(res);
        } else {
            call.reject("Bluetooth permission denied.");
        }
    }

    @PluginMethod
    public void getBluetoothPrinters(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && getPermissionState("bluetooth") != PermissionState.GRANTED) {
            call.reject("Bluetooth permission not granted. Call requestBluetoothPermissions first.");
            return;
        }

        BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
        if (adapter == null) {
            call.reject("Bluetooth is not supported on this device.");
            return;
        }
        if (!adapter.isEnabled()) {
            call.reject("Bluetooth is currently disabled.");
            return;
        }

        try {
            Set<BluetoothDevice> pairedDevices = adapter.getBondedDevices();
            JSArray array = new JSArray();
            for (BluetoothDevice device : pairedDevices) {
                JSObject obj = new JSObject();
                obj.put("name", device.getName() != null ? device.getName() : "Unknown Printer");
                obj.put("address", device.getAddress());
                obj.put("type", "bluetooth");
                obj.put("bondState", "BONDED");
                array.put(obj);
            }
            JSObject result = new JSObject();
            result.put("devices", array);
            call.resolve(result);
        } catch (SecurityException se) {
            call.reject("Security exception when getting bonded devices. Ensure permission is requested.", se);
        }
    }

    @PluginMethod
    public void connectBluetooth(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && getPermissionState("bluetooth") != PermissionState.GRANTED) {
            call.reject("Bluetooth permission not granted.");
            return;
        }

        String address = call.getString("address");
        if (address == null || address.isEmpty()) {
            call.reject("address is required.");
            return;
        }

        if (connectedBluetoothSockets.containsKey(address)) {
            BluetoothSocket existing = connectedBluetoothSockets.get(address);
            if (existing != null && existing.isConnected()) {
                call.resolve();
                return;
            } else {
                connectedBluetoothSockets.remove(address);
            }
        }

        new Thread(() -> {
            BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
            if (adapter == null || !adapter.isEnabled()) {
                call.reject("Bluetooth adapter is unavailable or disabled.");
                return;
            }
            try {
                BluetoothDevice device = adapter.getRemoteDevice(address);
                BluetoothSocket socket = device.createRfcommSocketToServiceRecord(SPP_UUID);
                socket.connect();
                connectedBluetoothSockets.put(address, socket);
                call.resolve();
            } catch (Exception e) {
                call.reject("Connection failed: " + e.getMessage(), e);
            }
        }).start();
    }

    @PluginMethod
    public void disconnectBluetooth(PluginCall call) {
        String address = call.getString("address");
        if (address == null || address.isEmpty()) {
            call.reject("address is required.");
            return;
        }

        BluetoothSocket socket = connectedBluetoothSockets.remove(address);
        if (socket != null) {
            try {
                socket.close();
            } catch (Exception ignored) {}
        }
        call.resolve();
    }

    @PluginMethod
    public void isBluetoothConnected(PluginCall call) {
        String address = call.getString("address");
        if (address == null || address.isEmpty()) {
            call.reject("address is required.");
            return;
        }

        BluetoothSocket socket = connectedBluetoothSockets.get(address);
        JSObject result = new JSObject();
        result.put("connected", socket != null && socket.isConnected());
        call.resolve(result);
    }

    @PluginMethod
    public void printBluetooth(PluginCall call) {
        String address = call.getString("address");
        String dataBase64 = call.getString("dataBase64");

        if (address == null || dataBase64 == null) {
            call.reject("address and dataBase64 are required.");
            return;
        }

        BluetoothSocket socket = connectedBluetoothSockets.get(address);
        if (socket == null || !socket.isConnected()) {
            call.reject("Printer is not connected.");
            return;
        }

        new Thread(() -> {
            try {
                byte[] data = Base64.decode(dataBase64, Base64.DEFAULT);
                OutputStream outputStream = socket.getOutputStream();

                // Send data in chunks to prevent printer buffer overrun
                int chunkSize = 1024;
                for (int i = 0; i < data.length; i += chunkSize) {
                    int end = Math.min(data.length, i + chunkSize);
                    outputStream.write(data, i, end - i);
                    outputStream.flush();
                    Thread.sleep(30); // small delay between chunks
                }
                call.resolve();
            } catch (Exception e) {
                // Connection broken, cleanup connection
                try {
                    socket.close();
                } catch (Exception ignored) {}
                connectedBluetoothSockets.remove(address);
                call.reject("Print failed: " + e.getMessage());
            }
        }).start();
    }

    // ==========================================
    // USB API Methods
    // ==========================================

    @PluginMethod
    public void getUsbPrinters(PluginCall call) {
        UsbManager manager = (UsbManager) getContext().getSystemService(Context.USB_SERVICE);
        if (manager == null) {
            call.reject("USB Manager is not available.");
            return;
        }

        try {
            HashMap<String, UsbDevice> deviceList = manager.getDeviceList();
            JSArray array = new JSArray();
            for (UsbDevice device : deviceList.values()) {
                JSObject obj = new JSObject();
                obj.put("deviceName", device.getDeviceName());
                obj.put("productName", device.getProductName() != null ? device.getProductName() : "USB Printer");
                obj.put("manufacturerName", device.getManufacturerName() != null ? device.getManufacturerName() : "Generic");
                obj.put("vendorId", device.getVendorId());
                obj.put("productId", device.getProductId());
                obj.put("hasPermission", manager.hasPermission(device));
                array.put(obj);
            }
            JSObject result = new JSObject();
            result.put("devices", array);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Failed to list USB devices: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void requestUsbPermission(PluginCall call) {
        String deviceName = call.getString("deviceName");
        if (deviceName == null || deviceName.isEmpty()) {
            call.reject("deviceName is required.");
            return;
        }

        UsbManager manager = (UsbManager) getContext().getSystemService(Context.USB_SERVICE);
        UsbDevice device = findUsbDevice(manager, deviceName);
        if (device == null) {
            call.reject("USB device not found.");
            return;
        }

        if (manager.hasPermission(device)) {
            JSObject res = new JSObject();
            res.put("granted", true);
            call.resolve(res);
            return;
        }

        BroadcastReceiver permissionReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (USB_PERMISSION_ACTION.equals(intent.getAction())) {
                    synchronized (this) {
                        UsbDevice dev = intent.getParcelableExtra(UsbManager.EXTRA_DEVICE);
                        if (intent.getBooleanExtra(UsbManager.EXTRA_PERMISSION_GRANTED, false)) {
                            if (dev != null && dev.getDeviceName().equals(deviceName)) {
                                JSObject res = new JSObject();
                                res.put("granted", true);
                                call.resolve(res);
                            } else {
                                call.reject("USB Permission verification mismatch.");
                            }
                        } else {
                            call.reject("USB Permission denied.");
                        }
                    }
                }
                getContext().unregisterReceiver(this);
            }
        };

        IntentFilter filter = new IntentFilter(USB_PERMISSION_ACTION);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getContext().registerReceiver(permissionReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            getContext().registerReceiver(permissionReceiver, filter);
        }

        int flags = PendingIntent.FLAG_MUTABLE;
        PendingIntent pendingIntent = PendingIntent.getBroadcast(
            getContext(),
            0,
            new Intent(USB_PERMISSION_ACTION),
            flags
        );
        manager.requestPermission(device, pendingIntent);
    }

    @PluginMethod
    public void connectUsb(PluginCall call) {
        String deviceName = call.getString("deviceName");
        if (deviceName == null || deviceName.isEmpty()) {
            call.reject("deviceName is required.");
            return;
        }

        if (connectedUsbConnections.containsKey(deviceName)) {
            call.resolve();
            return;
        }

        UsbManager manager = (UsbManager) getContext().getSystemService(Context.USB_SERVICE);
        UsbDevice device = findUsbDevice(manager, deviceName);
        if (device == null) {
            call.reject("USB device not found.");
            return;
        }

        if (!manager.hasPermission(device)) {
            call.reject("Permission not granted for USB device. Call requestUsbPermission first.");
            return;
        }

        // Dynamically find bulk out interface/endpoint
        UsbInterface printerInterface = null;
        UsbEndpoint printerEndpoint = null;

        for (int i = 0; i < device.getInterfaceCount(); i++) {
            UsbInterface usbInterface = device.getInterface(i);
            for (int j = 0; j < usbInterface.getEndpointCount(); j++) {
                UsbEndpoint endpoint = usbInterface.getEndpoint(j);
                if (endpoint.getType() == UsbConstants.USB_ENDPOINT_XFER_BULK &&
                    endpoint.getDirection() == UsbConstants.USB_DIR_OUT) {
                    printerInterface = usbInterface;
                    printerEndpoint = endpoint;
                    break;
                }
            }
            if (printerEndpoint != null) break;
        }

        if (printerInterface == null || printerEndpoint == null) {
            call.reject("Could not find Bulk OUT printer endpoint on this USB device.");
            return;
        }

        UsbDeviceConnection connection = manager.openDevice(device);
        if (connection == null) {
            call.reject("Could not open USB connection.");
            return;
        }

        try {
            connection.claimInterface(printerInterface, true);
            connectedUsbConnections.put(deviceName, connection);
            connectedUsbInterfaces.put(deviceName, printerInterface);
            connectedUsbEndpoints.put(deviceName, printerEndpoint);
            call.resolve();
        } catch (Exception e) {
            try {
                connection.close();
            } catch (Exception ignored) {}
            call.reject("Failed to claim USB interface: " + e.getMessage());
        }
    }

    @PluginMethod
    public void disconnectUsb(PluginCall call) {
        String deviceName = call.getString("deviceName");
        if (deviceName == null || deviceName.isEmpty()) {
            call.reject("deviceName is required.");
            return;
        }

        disconnectUsbDevice(deviceName);
        call.resolve();
    }

    private void disconnectUsbDevice(String deviceName) {
        UsbDeviceConnection connection = connectedUsbConnections.remove(deviceName);
        UsbInterface iface = connectedUsbInterfaces.remove(deviceName);
        connectedUsbEndpoints.remove(deviceName);

        if (connection != null && iface != null) {
            try {
                connection.releaseInterface(iface);
                connection.close();
            } catch (Exception ignored) {}
        }
    }

    @PluginMethod
    public void printUsb(PluginCall call) {
        String deviceName = call.getString("deviceName");
        String dataBase64 = call.getString("dataBase64");

        if (deviceName == null || dataBase64 == null) {
            call.reject("deviceName and dataBase64 are required.");
            return;
        }

        UsbDeviceConnection connection = connectedUsbConnections.get(deviceName);
        UsbInterface iface = connectedUsbInterfaces.get(deviceName);
        UsbEndpoint endpoint = connectedUsbEndpoints.get(deviceName);

        if (connection == null || iface == null || endpoint == null) {
            call.reject("USB printer is not connected.");
            return;
        }

        new Thread(() -> {
            try {
                byte[] data = Base64.decode(dataBase64, Base64.DEFAULT);

                // Send data in chunks
                int chunkSize = 2048;
                for (int i = 0; i < data.length; i += chunkSize) {
                    int end = Math.min(data.length, i + chunkSize);
                    byte[] chunk = new byte[end - i];
                    System.arraycopy(data, i, chunk, 0, chunk.length);

                    int transferResult = connection.bulkTransfer(endpoint, chunk, chunk.length, 5000);
                    if (transferResult < 0) {
                        throw new Exception("USB bulk transfer failed with status: " + transferResult);
                    }
                    Thread.sleep(10);
                }
                call.resolve();
            } catch (Exception e) {
                call.reject("Print failed: " + e.getMessage());
            }
        }).start();
    }

    private UsbDevice findUsbDevice(UsbManager manager, String deviceName) {
        HashMap<String, UsbDevice> deviceList = manager.getDeviceList();
        for (UsbDevice device : deviceList.values()) {
            if (device.getDeviceName().equals(deviceName)) {
                return device;
            }
        }
        return null;
    }
}
