package app.gaadipulse.android;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;

import app.gaadipulse.obd.TcpTransport;

import java.io.IOException;
import java.net.Socket;

/** Keeps the socket on Wi-Fi. Otherwise Android prefers mobile data, since the adapter has no internet. */
class WifiTransport extends TcpTransport {
    private final Context context;

    WifiTransport(Context c, String host, int port) { super(host, port); context = c; }

    @Override protected void prepare(Socket s) throws IOException {
        ConnectivityManager cm = (ConnectivityManager) context.getSystemService(Context.CONNECTIVITY_SERVICE);
        for (Network n : cm.getAllNetworks()) {
            NetworkCapabilities c = cm.getNetworkCapabilities(n);
            if (c != null && c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) { n.bindSocket(s); return; }
        }
    }
}
