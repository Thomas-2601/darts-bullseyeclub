package de.bullseyeclub.app;

import android.content.res.AssetManager;
import java.io.*;
import java.net.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Kleiner Webserver nur auf 127.0.0.1: liefert die mitgelieferte App aus den Assets (ES-Module brauchen http). */
final class LocalServer {
    static final int PORT = 38086;
    private final AssetManager assets;
    private ServerSocket socket;
    private final ExecutorService pool = Executors.newFixedThreadPool(6);

    LocalServer(AssetManager assets) { this.assets = assets; }

    void start() throws IOException {
        socket = new ServerSocket(PORT, 20, InetAddress.getByName("127.0.0.1"));
        Thread t = new Thread(() -> {
            while (!socket.isClosed()) {
                try { final Socket s = socket.accept(); pool.execute(() -> handle(s)); }
                catch (IOException e) { break; }
            }
        }, "bc-server");
        t.setDaemon(true);
        t.start();
    }

    void stop() { try { if (socket != null) socket.close(); } catch (IOException ignored) {} pool.shutdownNow(); }

    private static String mime(String p) {
        if (p.endsWith(".html")) return "text/html; charset=utf-8";
        if (p.endsWith(".css")) return "text/css; charset=utf-8";
        if (p.endsWith(".js") || p.endsWith(".mjs")) return "text/javascript; charset=utf-8";
        if (p.endsWith(".json") || p.endsWith(".webmanifest")) return "application/json; charset=utf-8";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        return "application/octet-stream";
    }

    private void handle(Socket s) {
        try (Socket c = s) {
            c.setSoTimeout(8000);
            BufferedReader in = new BufferedReader(new InputStreamReader(c.getInputStream(), "ISO-8859-1"));
            String line = in.readLine();
            if (line == null) return;
            String h; while ((h = in.readLine()) != null && !h.isEmpty()) { /* Header ignorieren */ }
            String[] p = line.split(" ");
            OutputStream out = new BufferedOutputStream(c.getOutputStream());
            if (p.length < 2 || !p[0].equals("GET")) { respond(out, 405, "text/plain", "Nur GET".getBytes()); return; }
            String path = p[1]; int q = path.indexOf('?'); if (q >= 0) path = path.substring(0, q);
            path = URLDecoder.decode(path, "UTF-8");
            if (path.equals("/")) { redirect(out, "/web/"); return; }
            if (path.endsWith("/")) path += "index.html";
            if (path.contains("..") || !path.matches("^/(web|engine/src|engine-compat/src|modules/src|legacy)/.*")) {
                respond(out, 404, "text/plain", "Nicht gefunden".getBytes()); return;
            }
            try (InputStream f = assets.open("app" + path)) {
                ByteArrayOutputStream b = new ByteArrayOutputStream();
                byte[] buf = new byte[16384]; int n; while ((n = f.read(buf)) > 0) b.write(buf, 0, n);
                respond(out, 200, mime(path), b.toByteArray());
            } catch (FileNotFoundException e) { respond(out, 404, "text/plain", "Nicht gefunden".getBytes()); }
        } catch (IOException ignored) {}
    }

    private static void redirect(OutputStream o, String to) throws IOException {
        o.write(("HTTP/1.1 302 Found\r\nLocation: " + to + "\r\nContent-Length: 0\r\nConnection: close\r\n\r\n").getBytes());
        o.flush();
    }

    private static void respond(OutputStream o, int code, String type, byte[] body) throws IOException {
        String msg = code == 200 ? "OK" : code == 404 ? "Not Found" : "Error";
        o.write(("HTTP/1.1 " + code + " " + msg + "\r\nContent-Type: " + type + "\r\nContent-Length: " + body.length
                + "\r\nCache-Control: no-cache\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n").getBytes());
        o.write(body);
        o.flush();
    }
}
