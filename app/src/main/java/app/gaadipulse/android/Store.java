package app.gaadipulse.android;

import android.content.Context;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;

/** Plain JSON files in the app's private storage, written atomically. */
final class Store {
    private final File dir, images;

    Store(Context c) {
        dir = new File(c.getFilesDir(), "data");
        dir.mkdirs();
        images = new File(c.getFilesDir(), "img");
        images.mkdirs();
    }

    private File file(String key) {
        if (!key.matches("[A-Za-z0-9_-]{1,64}")) throw new IllegalArgumentException("Bad key");
        return new File(dir, key + ".json");
    }

    synchronized String load(String key) {
        File f = file(key);
        if (!f.exists()) return "";
        try { return read(new FileInputStream(f)); } catch (IOException e) { return ""; }
    }

    synchronized boolean save(String key, String text) {
        File f = file(key), t = new File(dir, key + ".tmp");
        try {
            FileOutputStream o = new FileOutputStream(t);
            try { o.write(text.getBytes("UTF-8")); o.getFD().sync(); } finally { o.close(); }
            return t.renameTo(f);
        } catch (IOException e) { return false; }
    }

    synchronized void delete(String key) { file(key).delete(); }

    File image(String id) {
        if (!id.matches("[a-z0-9]{4,32}")) throw new IllegalArgumentException("Bad id");
        return new File(images, id + ".jpg");
    }

    static String read(InputStream in) throws IOException {
        try {
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) {
                b.write(buf, 0, n);
                if (b.size() > 40000000) throw new IOException("File is too large");
            }
            return b.toString("UTF-8");
        } finally { in.close(); }
    }
}
