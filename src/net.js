/**
 * Unified Networking Manager supporting:
 * 1. WebSocket Room Relay (for VS LAN or Online Signaling Server)
 * 2. WebRTC DataChannel P2P (for VS Online without any public server)
 */
const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

export class NetManager {
  constructor() {
    this.transport = null; // "ws" | "webrtc" | null
    this.role = null; // "host" (P1) | "client" (P2) | null
    this.ws = null;
    this.pc = null;
    this.dc = null;
    this.roomCode = null;
    this.roomMode = "1v1"; // "1v1" | "br"
    this.peerId = null;
    this.peers = [];
    this.connected = false;

    // Callbacks
    this.onRoomsList = () => {};
    this.onRoomCreated = () => {};
    this.onRoomJoined = () => {};
    this.onPeerConnected = () => {};
    this.onPeerLeft = () => {};
    this.onData = () => {};
    this.onError = () => {};
  }

  disconnect() {
    this.connected = false;
    this.role = null;
    this.roomCode = null;
    this.roomMode = "1v1";
    this.peerId = null;
    this.peers = [];
    this.transport = null;
    if (this.ws) {
      try { this.ws.close(); } catch {}
      this.ws = null;
    }
    if (this.dc) {
      try { this.dc.close(); } catch {}
      this.dc = null;
    }
    if (this.pc) {
      try { this.pc.close(); } catch {}
      this.pc = null;
    }
  }

  // ==================== WEBSOCKET (LAN / SERVER) ====================
  connectWs(customUrl = null) {
    return new Promise((resolve, reject) => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        resolve();
        return;
      }
      if (this.ws) {
        try { this.ws.close(); } catch {}
      }
      const proto = location.protocol === "https:" ? "wss:" : "ws:";
      const url = customUrl || `${proto}//${location.host}/ws`;
      const ws = new WebSocket(url);
      this.ws = ws;
      this.transport = "ws";

      ws.onopen = () => resolve();
      ws.onerror = () => {
        this.onError("Không thể kết nối tới máy chủ WebSocket.");
        reject(new Error("WS connection failed"));
      };
      ws.onclose = () => {
        if (this.connected) {
          this.connected = false;
          this.onPeerLeft();
        }
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          this.handleWsMsg(msg);
        } catch {}
      };
    });
  }

  handleWsMsg(msg) {
    switch (msg.type) {
      case "rooms_list":
        this.onRoomsList(msg.rooms || []);
        break;
      case "room_created":
        this.role = "host";
        this.roomCode = msg.code;
        this.roomMode = msg.mode || "1v1";
        this.peerId = msg.peerId || 1;
        this.peers = msg.peers || [1];
        if (this.roomMode === "br") this.connected = true;
        this.onRoomCreated(msg.code, msg.name, msg);
        break;
      case "room_joined":
        this.role = "client";
        this.roomCode = msg.code;
        this.roomMode = msg.mode || "1v1";
        this.peerId = msg.peerId || 2;
        this.peers = msg.peers || [1, 2];
        this.connected = true;
        this.onRoomJoined(msg.code, msg.name, msg);
        this.onPeerConnected(msg);
        break;
      case "peer_joined":
        this.connected = true;
        if (msg.peers) this.peers = msg.peers;
        this.onPeerConnected(msg);
        break;
      case "peer_left":
        if (msg.peers) this.peers = msg.peers;
        if (this.roomMode !== "br" || msg.isHost) {
          this.connected = false;
        }
        this.onPeerLeft(msg);
        break;
      case "relay":
        this.onData(msg.data, msg.from);
        break;
      case "error":
        this.onError(msg.message || "Lỗi kết nối");
        break;
    }
  }

  listRooms(mode = null) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: "list_rooms", mode }));
    }
  }

  createRoom(name = "Phòng Đấu", options = {}) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: "create_room", name, ...options }));
    }
  }

  joinRoom(code, mode = null) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: "join_room", code, mode }));
    }
  }

  // ==================== WEBRTC P2P (ONLINE DIRECT) ====================
  async createP2POffer() {
    this.disconnect();
    this.transport = "webrtc";
    this.role = "host";
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    this.pc = pc;

    const dc = pc.createDataChannel("game", { ordered: false, maxRetransmits: 0 });
    this.setupDataChannel(dc);

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await this.waitIceComplete(pc);
    return btoa(unescape(encodeURIComponent(JSON.stringify(pc.localDescription))));
  }

  async acceptP2POfferAndCreateAnswer(offerCode) {
    this.disconnect();
    this.transport = "webrtc";
    this.role = "client";
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    this.pc = pc;

    pc.ondatachannel = (ev) => {
      this.setupDataChannel(ev.channel);
    };

    const desc = JSON.parse(decodeURIComponent(escape(atob(offerCode.trim()))));
    await pc.setRemoteDescription(desc);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await this.waitIceComplete(pc);
    return btoa(unescape(encodeURIComponent(JSON.stringify(pc.localDescription))));
  }

  async acceptP2PAnswer(answerCode) {
    if (!this.pc) throw new Error("Chưa tạo Offer!");
    const desc = JSON.parse(decodeURIComponent(escape(atob(answerCode.trim()))));
    await this.pc.setRemoteDescription(desc);
  }

  waitIceComplete(pc) {
    return new Promise((resolve) => {
      if (pc.iceGatheringState === "complete") {
        resolve();
        return;
      }
      const timer = setTimeout(resolve, 2500);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === "complete") {
          clearTimeout(timer);
          resolve();
        }
      };
    });
  }

  setupDataChannel(dc) {
    this.dc = dc;
    dc.onopen = () => {
      this.connected = true;
      this.onPeerConnected();
    };
    dc.onclose = () => {
      if (this.connected) {
        this.connected = false;
        this.onPeerLeft();
      }
    };
    dc.onmessage = (ev) => {
      try {
        this.onData(JSON.parse(ev.data));
      } catch {}
    };
  }

  // ==================== SEND GAME DATA ====================
  send(data, to = null) {
    if (!this.connected) return;
    if (this.transport === "ws" && this.ws && this.ws.readyState === WebSocket.OPEN) {
      const msg = { type: "relay", data };
      if (to != null) msg.to = to;
      this.ws.send(JSON.stringify(msg));
    } else if (this.transport === "webrtc" && this.dc && this.dc.readyState === "open") {
      try {
        this.dc.send(JSON.stringify(data));
      } catch {}
    }
  }
}
