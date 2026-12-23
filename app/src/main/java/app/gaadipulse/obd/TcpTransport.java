package app.gaadipulse.obd;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.Socket;

/** Wi-Fi ELM327 adapters: a plain TCP socket, usually 192.168.0.10:35000. */
public class TcpTransport extends QueueTransport {
    private final String host;
    private final int port;
    private Socket socket;

    public TcpTransport(String host, int port) { this.host = host; this.port = port; }

    /** Overridden on Android to pin the socket to Wi-Fi, since these adapters have no internet. */
    protected void prepare(Socket s) throws IOException { }

    @Override public void open() throws IOException {
        Socket s = new Socket();
        socket = s;
        prepare(s);
        try {
            s.connect(new InetSocketAddress(host, port), 6000);
        } catch (IOException e) {
            throw new IOException("No adapter at " + host + ":" + port + ". Join the adapter's Wi-Fi network first.");
        }
        s.setTcpNoDelay(true);
        pump(s.getInputStream(), "elm-wifi");
    }

    @Override public void write(byte[] d) throws IOException {
        socket.getOutputStream().write(d);
        socket.getOutputStream().flush();
    }

    @Override public void close() {
        closed = true;
        try { if (socket != null) socket.close(); } catch (IOException ignored) { }
    }
}
