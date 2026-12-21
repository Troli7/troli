const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

export class WebRTCManager {
  constructor(socket, { onRemoteStream, onRemoteRemoved } = {}) {
    this.socket = socket;
    this.onRemoteStream = onRemoteStream || (() => {});
    this.onRemoteRemoved = onRemoteRemoved || (() => {});

    this.localStream = null;
    this.camEnabled = false;
    this.selfId = null;

    this.peers = new Map(); // peerId -> { pc, pendingIce }
    this.remoteVideos = new Map(); // peerId -> HTMLVideoElement

    this._bindSignaling();
  }

  _bindSignaling() {
    this.socket.on('webrtc-offer', async ({ from, offer }) => {
      try {
        const pc = this._getOrCreatePeer(from);
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        await this._flushIce(from);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        this.socket.emit('webrtc-answer', { to: from, answer });
      } catch (err) {
        console.warn('WebRTC offer error:', err);
      }
    });

    this.socket.on('webrtc-answer', async ({ from, answer }) => {
      const entry = this.peers.get(from);
      if (!entry) return;
      try {
        await entry.pc.setRemoteDescription(new RTCSessionDescription(answer));
        await this._flushIce(from);
      } catch (err) {
        console.warn('WebRTC answer error:', err);
      }
    });

    this.socket.on('webrtc-ice', async ({ from, candidate }) => {
      if (!candidate) return;
      const entry = this.peers.get(from);
      if (!entry) return;
      try {
        if (entry.pc.remoteDescription && entry.pc.remoteDescription.type) {
          await entry.pc.addIceCandidate(new RTCIceCandidate(candidate));
        } else {
          entry.pendingIce.push(candidate);
        }
      } catch (err) {
        console.warn('WebRTC ICE error:', err);
      }
    });

    this.socket.on('peer-left', ({ peerId }) => {
      this.closePeer(peerId);
    });
  }

  async _flushIce(peerId) {
    const entry = this.peers.get(peerId);
    if (!entry) return;
    while (entry.pendingIce.length > 0) {
      const cand = entry.pendingIce.shift();
      try {
        await entry.pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch (_) {}
    }
  }

  async initLocalMedia({ video = true } = {}) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return {
        ok: false,
        reason: 'Przeglądarka blokuje kamerkę (wymagany localhost lub HTTPS).'
      };
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: video ? { width: { ideal: 480 }, height: { ideal: 400 }, facingMode: 'user' } : false,
        audio: false
      });
      this._setLocalStream(stream);
      return { ok: true, stream };
    } catch (_) {
      return {
        ok: false,
        reason: 'Brak dostępu do kamerki — zagrasz jako awatar.'
      };
    }
  }

  _setLocalStream(stream) {
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
    }
    this.localStream = stream;
    this.camEnabled = stream.getVideoTracks().some((t) => t.enabled);
  }

  setSelfId(id) {
    this.selfId = id;
  }

  async toggleCam() {
    if (this.localStream && this.localStream.getVideoTracks().length > 0) {
      this.camEnabled = !this.camEnabled;
      this.localStream.getVideoTracks().forEach((t) => {
        t.enabled = this.camEnabled;
      });
      return this.camEnabled;
    }

    // Try acquiring video track on demand (video only, no microphone)
    if (!navigator.mediaDevices?.getUserMedia) return false;
    try {
      const vStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 480 }, height: { ideal: 400 }, facingMode: 'user' },
        audio: false
      });
      const track = vStream.getVideoTracks()[0];
      if (!this.localStream) this.localStream = new MediaStream();
      this.localStream.addTrack(track);
      this.camEnabled = true;
      await this._renegotiateAllWithTrack(track);
      return true;
    } catch (_) {
      return false;
    }
  }

  async _renegotiateAllWithTrack(track) {
    for (const [peerId, entry] of this.peers.entries()) {
      try {
        const sender = entry.pc.getSenders().find((s) => s.track && s.track.kind === track.kind);
        if (sender) {
          await sender.replaceTrack(track);
        } else {
          entry.pc.addTrack(track, this.localStream);
          const offer = await entry.pc.createOffer();
          await entry.pc.setLocalDescription(offer);
          this.socket.emit('webrtc-offer', { to: peerId, offer });
        }
      } catch (err) {
        console.warn('Renegotiate error:', err);
      }
    }
  }

  _getOrCreatePeer(peerId) {
    if (this.peers.has(peerId)) return this.peers.get(peerId).pc;

    const pc = new RTCPeerConnection(RTC_CONFIG);
    const entry = { pc, pendingIce: [] };
    this.peers.set(peerId, entry);

    if (this.localStream) {
      for (const track of this.localStream.getVideoTracks()) {
        pc.addTrack(track, this.localStream);
      }
    }

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        this.socket.emit('webrtc-ice', { to: peerId, candidate: e.candidate });
      }
    };

    pc.ontrack = (e) => {
      if (e.track && e.track.kind !== 'video') return;
      const stream = e.streams[0] || new MediaStream([e.track]);
      let video = this.remoteVideos.get(peerId);
      if (!video) {
        video = document.createElement('video');
        video.autoplay = true;
        video.playsInline = true;
        video.muted = true;
        video.style.position = 'fixed';
        video.style.width = '1px';
        video.style.height = '1px';
        video.style.opacity = '0.001';
        video.style.pointerEvents = 'none';
        document.body.appendChild(video);
        this.remoteVideos.set(peerId, video);
      }
      if (video.srcObject !== stream) {
        video.srcObject = stream;
        video.play().catch(() => {});
      }
      this.onRemoteStream(peerId, video, stream);
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        this.closePeer(peerId);
      }
    };

    return pc;
  }

  async connectToPeers(peerIds) {
    for (const peerId of peerIds) {
      try {
        const pc = this._getOrCreatePeer(peerId);
        // Ensure we can receive video even if we have no local camera
        const hasVideo = this.localStream?.getVideoTracks().length > 0;
        if (!hasVideo) pc.addTransceiver('video', { direction: 'recvonly' });

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        this.socket.emit('webrtc-offer', { to: peerId, offer });
      } catch (err) {
        console.warn('WebRTC connect error:', err);
      }
    }
  }

  closePeer(peerId) {
    const entry = this.peers.get(peerId);
    if (entry) {
      try { entry.pc.close(); } catch (_) {}
      this.peers.delete(peerId);
    }
    const video = this.remoteVideos.get(peerId);
    if (video) {
      video.srcObject = null;
      video.remove();
      this.remoteVideos.delete(peerId);
    }
    this.onRemoteRemoved(peerId);
  }

  closeAllPeers() {
    for (const peerId of [...this.peers.keys()]) {
      this.closePeer(peerId);
    }
  }
}
