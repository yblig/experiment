package com.yblig.lirikin;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** A very small WebSocket server that Minecraft Bedrock joins with "/connect 127.0.0.1:19555".
 *  It only listens on this device. Commands go out, chat lines come back.
 *  Plain Java on purpose, so it can be tested without a phone. */
public class MinecraftLink {
    public static final int PORT = 19555;
    public interface Listener { void onLink(boolean connected); void onMessage(String json); }

    private final Listener on;
    private final int port;
    private final List<ServerSocket> doors = new ArrayList<>();
    private final ExecutorService out = Executors.newSingleThreadExecutor();
    private volatile Socket client;
    private volatile boolean open = false;

    public MinecraftLink(int port, Listener on) { this.port = port; this.on = on; }

    /** true when at least one loopback address could be opened */
    public synchronized boolean start() {
        if (open) return true;
        open = true;
        for (String host : new String[]{"127.0.0.1", "::1"}) {
            try {
                ServerSocket s = new ServerSocket();
                s.setReuseAddress(true);
                s.bind(new InetSocketAddress(InetAddress.getByName(host), port), 4);
                doors.add(s);
                Thread t = new Thread(() -> accept(s), "mc-link"); t.setDaemon(true); t.start();
            } catch (Exception ignored) { /* no IPv6 here, or the port is taken */ }
        }
        if (doors.isEmpty()) open = false;
        return open;
    }

    public synchronized void stop() {
        open = false;
        for (ServerSocket s : doors) try { s.close(); } catch (IOException ignored) {}
        doors.clear();
        drop(client);
        out.shutdownNow();
    }

    public boolean connected() { return client != null; }

    /** runs a command in the game as the player */
    public void command(String line) {
        send("{\"header\":{\"version\":1,\"requestId\":\"" + UUID.randomUUID() + "\",\"messagePurpose\":\"commandRequest\",\"messageType\":\"commandRequest\"},"
            + "\"body\":{\"version\":1,\"commandLine\":" + quote(line) + ",\"origin\":{\"type\":\"player\"}}}");
    }

    private void listenToChat() {
        send("{\"header\":{\"version\":1,\"requestId\":\"" + UUID.randomUUID() + "\",\"messagePurpose\":\"subscribe\",\"messageType\":\"commandRequest\"},"
            + "\"body\":{\"eventName\":\"PlayerMessage\"}}");
    }

    static String quote(String s) {
        StringBuilder b = new StringBuilder("\"");
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c < 32) b.append(String.format("\\u%04x", (int) c));
            else b.append(c);
        }
        return b.append('"').toString();
    }

    private void accept(ServerSocket s) {
        while (open) {
            try {
                Socket c = s.accept();
                Thread t = new Thread(() -> serve(c), "mc-client"); t.setDaemon(true); t.start();
            } catch (IOException e) { if (!open || s.isClosed()) return; }
        }
    }

    private void serve(Socket c) {
        boolean mine = false;
        try {
            c.setTcpNoDelay(true);
            c.setSoTimeout(8000);
            InputStream in = new BufferedInputStream(c.getInputStream());
            String key = handshake(in);
            if (key == null) { c.getOutputStream().write("HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".getBytes(StandardCharsets.US_ASCII)); return; }
            byte[] sha = MessageDigest.getInstance("SHA-1").digest((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").getBytes(StandardCharsets.US_ASCII));
            c.getOutputStream().write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + base64(sha) + "\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
            c.getOutputStream().flush();
            c.setSoTimeout(0);
            Socket old = client; client = c; mine = true;
            if (old != null) drop(old);
            listenToChat();
            on.onLink(true);
            read(c, in);
        } catch (Exception ignored) {
        } finally {
            try { c.close(); } catch (IOException ignored) {}
            if (mine && client == c) { client = null; on.onLink(false); }
        }
    }

    private static String handshake(InputStream in) throws IOException {
        String key = null; boolean first = true;
        for (int n = 0; n < 60; n++) {
            StringBuilder b = new StringBuilder(); int ch;
            while ((ch = in.read()) != '\n') { if (ch < 0 || b.length() > 4096) return null; if (ch != '\r') b.append((char) ch); }
            String l = b.toString();
            if (first) { if (!l.startsWith("GET ")) return null; first = false; continue; }
            if (l.isEmpty()) return key;
            int i = l.indexOf(':');
            if (i > 0 && l.substring(0, i).trim().equalsIgnoreCase("Sec-WebSocket-Key")) key = l.substring(i + 1).trim();
        }
        return null;
    }

    private static int need(InputStream in) throws IOException { int b = in.read(); if (b < 0) throw new IOException("closed"); return b; }

    private void read(Socket c, InputStream in) throws IOException {
        ByteArrayOutputStream whole = new ByteArrayOutputStream();
        while (open && client == c) {
            int a = need(in), b = need(in), op = a & 15; long len = b & 127;
            if (len == 126) len = (need(in) << 8) | need(in);
            else if (len == 127) { len = 0; for (int i = 0; i < 8; i++) len = (len << 8) | need(in); }
            if (len < 0 || len > 1 << 20 || whole.size() + len > 1 << 20) throw new IOException("too long");
            byte[] mask = new byte[4]; boolean masked = (b & 128) != 0;
            if (masked) for (int i = 0; i < 4; i++) mask[i] = (byte) need(in);
            byte[] d = new byte[(int) len]; int got = 0;
            while (got < d.length) { int r = in.read(d, got, d.length - got); if (r < 0) throw new IOException("closed"); got += r; }
            if (masked) for (int i = 0; i < d.length; i++) d[i] ^= mask[i & 3];
            if (op == 8) { frame(c, 8, d.length >= 2 ? new byte[]{3, (byte) 0xE8} : new byte[0]); return; } // whatever code the game used, answer with a normal one
            if (op == 9) { frame(c, 10, d); continue; }
            if (op == 10) continue;
            whole.write(d, 0, d.length);
            if ((a & 128) != 0) { String s = new String(whole.toByteArray(), StandardCharsets.UTF_8); whole.reset(); try { on.onMessage(s); } catch (Exception ignored) {} }
        }
    }

    private void send(String text) { Socket c = client; if (c != null) frame(c, 1, text.getBytes(StandardCharsets.UTF_8)); }

    private void frame(Socket c, int op, byte[] d) {
        try {
            out.execute(() -> {
                try {
                    int n = d.length; ByteArrayOutputStream b = new ByteArrayOutputStream(n + 10);
                    b.write(128 | op);
                    if (n < 126) b.write(n); else if (n < 65536) { b.write(126); b.write(n >> 8); b.write(n); } else { b.write(127); for (int i = 7; i >= 0; i--) b.write((int) ((long) n >> (8 * i))); }
                    b.write(d, 0, n);
                    OutputStream o = c.getOutputStream(); o.write(b.toByteArray()); o.flush();
                } catch (IOException e) { drop(c); }
            });
        } catch (Exception ignored) { /* stopped meanwhile */ }
    }

    private static void drop(Socket c) { if (c != null) try { c.close(); } catch (IOException ignored) {} }

    // java.util.Base64 needs Android 8, this does not
    private static String base64(byte[] d) {
        String t = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"; StringBuilder b = new StringBuilder();
        for (int i = 0; i < d.length; i += 3) {
            int v = (d[i] & 255) << 16 | (i + 1 < d.length ? (d[i + 1] & 255) << 8 : 0) | (i + 2 < d.length ? d[i + 2] & 255 : 0);
            b.append(t.charAt(v >> 18 & 63)).append(t.charAt(v >> 12 & 63)).append(i + 1 < d.length ? t.charAt(v >> 6 & 63) : '=').append(i + 2 < d.length ? t.charAt(v & 63) : '=');
        }
        return b.toString();
    }
}
