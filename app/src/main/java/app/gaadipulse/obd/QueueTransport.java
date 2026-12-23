package app.gaadipulse.obd;

import java.io.IOException;
import java.io.InputStream;
import java.util.Arrays;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

/** Shared plumbing: whatever receives bytes calls feed(); a dropped link calls fail(). */
public abstract class QueueTransport implements Transport {
    private final LinkedBlockingQueue<byte[]> queue = new LinkedBlockingQueue<byte[]>();
    private volatile IOException failure;
    protected volatile boolean closed;

    protected void feed(byte[] b) { queue.offer(b); }

    protected void fail(String why) {
        if (failure == null) failure = new IOException(why);
        queue.offer(new byte[0]);
    }

    @Override public byte[] read(int timeoutMs) throws IOException {
        try {
            byte[] b = queue.poll(Math.max(1, timeoutMs), TimeUnit.MILLISECONDS);
            if (b != null && b.length > 0) return b;
            if (failure != null) throw failure;
            if (closed) throw new IOException("Connection closed");
            return null;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException("Stopped");
        }
    }

    /** Pump a blocking stream into the queue on its own thread. */
    protected void pump(final InputStream in, String name) {
        Thread t = new Thread(name) {
            @Override public void run() {
                byte[] buf = new byte[512];
                try {
                    while (!closed) {
                        int n = in.read(buf);
                        if (n < 0) { fail("Adapter closed the connection"); return; }
                        if (n > 0) feed(Arrays.copyOf(buf, n));
                    }
                } catch (IOException e) {
                    fail("Connection to the adapter was lost");
                }
            }
        };
        t.setDaemon(true);
        t.start();
    }
}
