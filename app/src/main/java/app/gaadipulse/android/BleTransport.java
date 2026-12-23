package app.gaadipulse.android;

import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothGattCharacteristic;
import android.bluetooth.BluetoothGattDescriptor;
import android.bluetooth.BluetoothGattService;
import android.content.Context;

import app.gaadipulse.obd.QueueTransport;

import java.io.IOException;
import java.util.Arrays;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;

/** Bluetooth Low Energy adapters. There is no standard UART service, so the best match is picked. */
class BleTransport extends QueueTransport {
    private static final UUID CCCD = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");
    /** Known {service, notify, write} prefixes, best first. */
    private static final String[][] KNOWN = {
            {"0000fff0", "0000fff1", "0000fff2"}, {"000018f0", "00002af0", "00002af1"},
            {"e7810a71", "bef8d6c9", "bef8d6c9"}, {"0000ffe0", "0000ffe1", "0000ffe1"},
            {"6e400001", "6e400003", "6e400002"}, {"49535343", "49535343-1e4d", "49535343-8841"}};
    private static final int WRITABLE = BluetoothGattCharacteristic.PROPERTY_WRITE | BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE;
    private static final int NOTIFY = BluetoothGattCharacteristic.PROPERTY_NOTIFY | BluetoothGattCharacteristic.PROPERTY_INDICATE;

    private final Context context;
    private final String address;
    private final CountDownLatch ready = new CountDownLatch(1);
    private final Semaphore writeDone = new Semaphore(0);
    private volatile String problem;
    private BluetoothGatt gatt;
    private volatile BluetoothGattCharacteristic tx;

    BleTransport(Context c, String address) { this.context = c; this.address = address; }

    @Override public void open() throws IOException {
        BluetoothAdapter a = BluetoothAdapter.getDefaultAdapter();
        if (a == null || !a.isEnabled()) throw new IOException("Bluetooth is off");
        try {
            a.cancelDiscovery();
            gatt = a.getRemoteDevice(address).connectGatt(context, false, callback, BluetoothDevice.TRANSPORT_LE);
            if (gatt == null) throw new IOException("Bluetooth is busy. Try again.");
            if (!ready.await(15, TimeUnit.SECONDS)) throw new IOException("The adapter did not answer. Unplug it, plug it back in and retry.");
        } catch (SecurityException e) {
            throw new IOException("Bluetooth permission is needed");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException("Stopped");
        }
        if (problem != null) throw new IOException(problem);
    }

    private void stop(String why) {
        problem = why;
        ready.countDown();
        fail(why);
    }

    private final BluetoothGattCallback callback = new BluetoothGattCallback() {
        @Override public void onConnectionStateChange(BluetoothGatt g, int status, int state) {
            if (state == 2) g.discoverServices();
            else if (state == 0) stop("The adapter disconnected");
        }

        @Override public void onServicesDiscovered(BluetoothGatt g, int status) {
            BluetoothGattCharacteristic rx = null, w = null;
            for (String[] k : KNOWN) {
                for (BluetoothGattService s : g.getServices()) {
                    if (!s.getUuid().toString().startsWith(k[0])) continue;
                    BluetoothGattCharacteristic r = null, t = null;
                    for (BluetoothGattCharacteristic c : s.getCharacteristics()) {
                        String u = c.getUuid().toString();
                        if (u.startsWith(k[1]) && (c.getProperties() & NOTIFY) != 0) r = c;
                        if (u.startsWith(k[2]) && (c.getProperties() & WRITABLE) != 0) t = c;
                    }
                    if (rx == null && r != null && t != null) { rx = r; w = t; }
                }
            }
            if (rx == null) for (BluetoothGattService s : g.getServices()) {      // unknown brand
                if (s.getUuid().toString().startsWith("0000180")) continue;        // GAP, GATT, device info, battery
                BluetoothGattCharacteristic r = null, t = null;
                for (BluetoothGattCharacteristic c : s.getCharacteristics()) {
                    if (r == null && (c.getProperties() & NOTIFY) != 0) r = c;
                    if (t == null && (c.getProperties() & WRITABLE) != 0) t = c;
                }
                if (r != null && t != null) { rx = r; w = t; break; }
            }
            if (rx == null) { stop("This Bluetooth device is not an ELM327 adapter"); return; }
            tx = w;
            g.setCharacteristicNotification(rx, true);
            BluetoothGattDescriptor d = rx.getDescriptor(CCCD);
            if (d == null) { ready.countDown(); return; }
            d.setValue((rx.getProperties() & BluetoothGattCharacteristic.PROPERTY_NOTIFY) != 0
                    ? BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE : BluetoothGattDescriptor.ENABLE_INDICATION_VALUE);
            if (!g.writeDescriptor(d)) stop("Could not start listening to the adapter");
        }

        @Override public void onDescriptorWrite(BluetoothGatt g, BluetoothGattDescriptor d, int status) {
            if (status == BluetoothGatt.GATT_SUCCESS) ready.countDown();
            else stop("The adapter refused the connection. Try pairing it in Android's Bluetooth settings.");
        }

        @Override public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) {
            byte[] v = c.getValue();
            if (v != null && v.length > 0) feed(v.clone());
        }

        @Override public void onCharacteristicWrite(BluetoothGatt g, BluetoothGattCharacteristic c, int status) {
            writeDone.release();
        }
    };

    @Override public void write(byte[] data) throws IOException {
        BluetoothGattCharacteristic t = tx;
        if (t == null || closed) throw new IOException("Not connected");
        t.setWriteType((t.getProperties() & BluetoothGattCharacteristic.PROPERTY_WRITE) != 0
                ? BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT : BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE);
        try {
            for (int i = 0; i < data.length; i += 20) {
                byte[] part = Arrays.copyOfRange(data, i, Math.min(data.length, i + 20));
                writeDone.drainPermits();
                boolean sent = false;
                for (int k = 0; k < 10 && !sent; k++) {
                    t.setValue(part);
                    sent = gatt.writeCharacteristic(t);
                    if (!sent) Thread.sleep(20);
                }
                if (!sent) throw new IOException("Could not send to the adapter");
                writeDone.tryAcquire(2, TimeUnit.SECONDS);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException("Stopped");
        } catch (SecurityException e) { throw new IOException("Bluetooth permission is needed"); }
    }

    @Override public void close() {
        closed = true;
        ready.countDown();
        if (problem == null) problem = "Stopped";
        try { if (gatt != null) { gatt.disconnect(); gatt.close(); } } catch (RuntimeException ignored) { }
    }
}
