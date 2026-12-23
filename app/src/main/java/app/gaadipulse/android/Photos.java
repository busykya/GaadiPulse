package app.gaadipulse.android;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/** Copies a chosen photo into private storage: upright, at most 1600 px, as JPEG without its metadata. */
final class Photos {
    private static final int MAX = 1600;

    static void store(Context c, Uri from, File to) throws IOException {
        File tmp = File.createTempFile("photo", null, c.getCacheDir());
        try {
            InputStream in = c.getContentResolver().openInputStream(from);
            if (in == null) throw new IOException("No data");
            try { copy(in, tmp); } finally { in.close(); }
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            BitmapFactory.decodeFile(tmp.getPath(), o);
            int big = Math.max(o.outWidth, o.outHeight);
            if (big <= 0) throw new IOException("Not a photo");
            o = new BitmapFactory.Options();
            o.inSampleSize = Math.max(1, Integer.highestOneBit(big / MAX));
            Bitmap b = BitmapFactory.decodeFile(tmp.getPath(), o);
            if (b == null) throw new IOException("Not a photo");
            Matrix m = new Matrix();
            float s = Math.min(1f, MAX / (float) Math.max(b.getWidth(), b.getHeight()));
            m.postScale(s, s);
            int r = new ExifInterface(tmp.getPath()).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1);
            m.postRotate(r == 6 ? 90 : r == 3 ? 180 : r == 8 ? 270 : 0);
            b = Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
            FileOutputStream out = new FileOutputStream(to);
            try { b.compress(Bitmap.CompressFormat.JPEG, 82, out); } finally { out.close(); }
        } catch (OutOfMemoryError e) {
            throw new IOException("Photo is too large");
        } finally { tmp.delete(); }
    }

    private static void copy(InputStream in, File to) throws IOException {
        OutputStream out = new FileOutputStream(to);
        try {
            byte[] b = new byte[16384];
            int n; long total = 0;
            while ((n = in.read(b)) > 0) {
                out.write(b, 0, n);
                if ((total += n) > 60000000L) throw new IOException("Photo is too large");
            }
        } finally { out.close(); }
    }
}
