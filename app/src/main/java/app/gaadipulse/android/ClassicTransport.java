package app.gaadipulse.android;

import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothSocket;

import app.gaadipulse.obd.QueueTransport;

import java.io.IOException;
import java.util.UUID;

/** Classic Bluetooth (SPP) adapters: the common blue ELM327 dongles, OBDLink, Vgate and others. */
class ClassicTransport extends QueueTransport {
    private static final UUID SPP = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");
    private final String address;
    private BluetoothSocket socket;

    ClassicTransport(String address) { this.address = address; }

    @Override public void open() throws IOException {
        BluetoothAdapter a = BluetoothAdapter.getDefaultAdapter();
        if (a == null) throw new IOException("This phone has no Bluetooth");
        if (!a.isEnabled()) throw new IOException("Bluetooth is off");
        try {
            a.cancelDiscovery();
            BluetoothDevice d = a.getRemoteDevice(address);
            // Clone adapters often publish a broken service record, so fall back twice.
            for (int i = 0; i < 3 && !closed; i++) {
                BluetoothSocket s = null;
                try {
                    if (i == 0) s = d.createRfcommSocketToServiceRecord(SPP);
                    else if (i == 1) s = d.createInsecureRfcommSocketToServiceRecord(SPP);
                    else s = (BluetoothSocket) BluetoothDevice.class.getMethod("createRfcommSocket", int.class).invoke(d, 1);
                    socket = s;
                    s.connect();
                    pump(s.getInputStream(), "elm-bt");
                    return;
                } catch (SecurityException e) {
                    throw e;
                } catch (Exception e) {
                    if (s != null) try { s.close(); } catch (IOException ignored) { }
                }
            }
        } catch (SecurityException e) { throw new IOException("Bluetooth permission is needed"); }
        throw new IOException("Could not reach the adapter. Check it is plugged in, and close other OBD apps.");
    }

    @Override public void write(byte[] d) throws IOException {
        if (socket == null) throw new IOException("Not connected");
        socket.getOutputStream().write(d);
    }

    @Override public void close() {
        closed = true;
        try { if (socket != null) socket.close(); } catch (IOException ignored) { }
    }
}
