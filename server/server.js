#!/usr/bin/env node
/**
 * Zero-dependency HTTP + RFC 6455 WebSocket server for Multiverse Brawl.
 * Serves static game files, exposes LAN IP info, and relays LAN/Online rooms.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, "..", "public");
const PORT = Number(process.env.PORT || 8123);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function getLanIps() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

// ==================== ROOMS STATE ====================
// roomCode -> { code, name, hostWs, clientWs, createdAt }
const rooms = new Map();

function genCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return rooms.has(code) ? genCode() : code;
}

function getOpenRooms(filterMode = null) {
  const list = [];
  for (const r of rooms.values()) {
    if (filterMode && r.mode !== filterMode) continue;
    if (r.peers.size < r.maxPlayers) {
      list.push({
        code: r.code,
        name: r.name,
        mode: r.mode,
        players: r.peers.size,
        maxPlayers: r.maxPlayers,
        createdAt: r.createdAt,
      });
    }
  }
  return list;
}

// ==================== MINIMAL RFC 6455 WEBSOCKET ====================
function sendWs(socket, obj) {
  if (!socket || socket.destroyed) return;
  const payload = Buffer.from(JSON.stringify(obj), "utf8");
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x81, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  try {
    socket.write(Buffer.concat([header, payload]));
  } catch {
    // ignore broken pipe
  }
}

function attachWs(socket) {
  let buf = Buffer.alloc(0);
  const client = { socket, roomCode: null, role: null, peerId: null };

  const cleanup = () => {
    if (client.roomCode && rooms.has(client.roomCode)) {
      const room = rooms.get(client.roomCode);
      room.peers.delete(client.peerId);
      if (client.role === "host") {
        for (const p of room.peers.values()) {
          sendWs(p.socket, { type: "peer_left", peerId: client.peerId, isHost: true });
        }
        rooms.delete(client.roomCode);
      } else {
        for (const p of room.peers.values()) {
          sendWs(p.socket, {
            type: "peer_left",
            peerId: client.peerId,
            isHost: false,
            peers: Array.from(room.peers.keys()),
          });
        }
      }
      client.roomCode = null;
      client.role = null;
      client.peerId = null;
    }
  };

  socket.on("data", (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 2) {
      const b0 = buf[0];
      const b1 = buf[1];
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let offset = 2;

      if (len === 126) {
        if (buf.length < 4) return;
        len = buf.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (buf.length < 10) return;
        len = Number(buf.readBigUInt64BE(2));
        offset = 10;
      }

      const maskLen = masked ? 4 : 0;
      if (buf.length < offset + maskLen + len) return;

      let payload = buf.subarray(offset + maskLen, offset + maskLen + len);
      if (masked) {
        const mask = buf.subarray(offset, offset + 4);
        const unmasked = Buffer.alloc(len);
        for (let i = 0; i < len; i++) unmasked[i] = payload[i] ^ mask[i % 4];
        payload = unmasked;
      }
      buf = buf.subarray(offset + maskLen + len);

      if (opcode === 0x8) {
        socket.end();
        cleanup();
        return;
      }
      if (opcode === 0x9) {
        // Pong
        const pong = Buffer.from([0x8a, 0x00]);
        socket.write(pong);
        continue;
      }
      if (opcode === 0x1) {
        try {
          const msg = JSON.parse(payload.toString("utf8"));
          handleWsMessage(client, msg);
        } catch {
          // ignore malformed JSON
        }
      }
    }
  });

  socket.on("close", cleanup);
  socket.on("error", cleanup);
}

function handleWsMessage(client, msg) {
  switch (msg.type) {
    case "list_rooms": {
      sendWs(client.socket, { type: "rooms_list", rooms: getOpenRooms(msg.mode || null) });
      break;
    }
    case "create_room": {
      const code = genCode();
      const mode = msg.mode === "br" ? "br" : "1v1";
      const maxPlayers = mode === "br" ? Math.max(2, Math.min(8, Number(msg.maxPlayers) || 8)) : 2;
      const room = {
        code,
        name: String(msg.name || (mode === "br" ? "Phòng Battle Royale" : "Phòng Đấu LAN")).slice(0, 28),
        mode,
        maxPlayers,
        nextPeerId: 2,
        peers: new Map([[1, client]]),
        createdAt: Date.now(),
      };
      rooms.set(code, room);
      client.roomCode = code;
      client.role = "host";
      client.peerId = 1;
      sendWs(client.socket, {
        type: "room_created",
        code,
        name: room.name,
        mode: room.mode,
        maxPlayers: room.maxPlayers,
        peerId: 1,
        peers: [1],
      });
      break;
    }
    case "join_room": {
      const code = String(msg.code || "").trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        sendWs(client.socket, { type: "error", message: `Không tìm thấy phòng ${code}` });
        return;
      }
      if (msg.mode && room.mode !== msg.mode) {
        sendWs(client.socket, {
          type: "error",
          message: `Phòng ${code} là phòng ${room.mode === "br" ? "Battle Royale" : "1v1"}!`,
        });
        return;
      }
      if (room.peers.size >= room.maxPlayers) {
        sendWs(client.socket, { type: "error", message: `Phòng ${code} đã đủ ${room.maxPlayers} người!` });
        return;
      }
      const peerId = room.nextPeerId++;
      room.peers.set(peerId, client);
      client.roomCode = code;
      client.role = "client";
      client.peerId = peerId;
      const peerIds = Array.from(room.peers.keys());
      sendWs(client.socket, {
        type: "room_joined",
        code,
        name: room.name,
        mode: room.mode,
        maxPlayers: room.maxPlayers,
        peerId,
        peers: peerIds,
      });
      for (const [id, p] of room.peers.entries()) {
        if (id !== peerId) {
          sendWs(p.socket, { type: "peer_joined", code, peerId, peers: peerIds });
        }
      }
      break;
    }
    case "relay": {
      const room = rooms.get(client.roomCode);
      if (!room) return;
      if (msg.to != null) {
        const target = room.peers.get(msg.to);
        if (target) sendWs(target.socket, { type: "relay", from: client.peerId, data: msg.data });
      } else {
        for (const [id, p] of room.peers.entries()) {
          if (id !== client.peerId) {
            sendWs(p.socket, { type: "relay", from: client.peerId, data: msg.data });
          }
        }
      }
      break;
    }
  }
}

// ==================== HTTP SERVER ====================
const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);

  if (urlPath === "/healthz") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size }));
    return;
  }

  if (urlPath === "/api/info") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(
      JSON.stringify({
        port: PORT,
        lanIps: getLanIps(),
        openRooms: getOpenRooms(),
      })
    );
    return;
  }

  let filePath = path.join(PUBLIC_DIR, urlPath === "/" ? "index.html" : urlPath);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.on("upgrade", (req, socket) => {
  const key = req.headers["sec-websocket-key"];
  if (!key) {
    socket.destroy();
    return;
  }
  const accept = crypto
    .createHash("sha1")
    .update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")
    .digest("base64");

  socket.write(
    [
      "HTTP/1.1 101 Switching Protocols",
      "Upgrade: websocket",
      "Connection: Upgrade",
      `Sec-WebSocket-Accept: ${accept}`,
      "\r\n",
    ].join("\r\n")
  );
  attachWs(socket);
});

server.listen(PORT, "0.0.0.0", () => {
  const ips = getLanIps();
  console.log(`Multiverse Brawl Server running:`);
  console.log(`  Local : http://localhost:${PORT}`);
  for (const ip of ips) {
    console.log(`  LAN   : http://${ip}:${PORT}`);
  }
});
