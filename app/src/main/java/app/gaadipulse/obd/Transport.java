package app.gaadipulse.obd;

import java.io.IOException;

/** A byte pipe to an ELM327 adapter (Bluetooth, BLE, Wi-Fi or the built-in demo). */
public interface Transport {
    void open() throws IOException;
    void write(byte[] data) throws IOException;
    /** Next chunk, or null if nothing arrived in time. Throws if the link is gone. */
    byte[] read(int timeoutMs) throws IOException;
    void close();
}
