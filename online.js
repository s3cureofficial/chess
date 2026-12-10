// Online-Spiel über eine direkte Browser-zu-Browser-Verbindung (WebRTC via PeerJS).
// Der PeerJS-Vermittlungsdienst wird nur zum Finden des Gegenübers gebraucht.
const Online = (() => {
  const PREFIX = 'schach-s3c-';
  let peer = null, conn = null, h = {};

  const code = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');

  function newPeer(id) {
    // window.PEER_OPTIONS erlaubt einen eigenen Vermittlungsserver (z. B. für Tests)
    const opts = { debug: 0, ...(window.PEER_OPTIONS || {}) };
    const p = id ? new Peer(id, opts) : new Peer(opts);
    // Verbindung zum Vermittlungsdienst verloren: höchstens 5 neue Versuche mit wachsender Pause
    let tries = 0;
    p.on('open', () => { tries = 0; });
    p.on('disconnected', () => {
      if (p.destroyed || tries >= 5) return;
      setTimeout(() => { if (!p.destroyed && p.disconnected) p.reconnect(); }, 1000 * 2 ** tries++);
    });
    return p;
  }

  // Lebenszeichen: alle 4 s ein Ping; nach 15 s Stille gilt die Verbindung als getrennt
  let beat = null, lastSeen = 0;
  function stopBeat() { clearInterval(beat); beat = null; }

  function lost(c) {
    if (conn !== c) return;
    conn = null; stopBeat();
    try { c.close(); } catch {}
    h.onClose?.();
  }

  function attach(c, isHost) {
    conn = c;
    c.on('open', () => {
      lastSeen = Date.now();
      stopBeat();
      beat = setInterval(() => {
        if (Date.now() - lastSeen > 15000) return lost(c);
        if (c.open) c.send({ t: 'ping' });
      }, 4000);
      h.onConnect?.(isHost);
    });
    c.on('data', d => {
      lastSeen = Date.now();
      if (d && d.t === 'ping') return;
      if (d && d.t === 'bye') return lost(c);
      h.onData?.(d);
    });
    c.on('close', () => lost(c));
    c.on('error', () => h.onError?.('Verbindungsfehler'));
  }

  function host(attempt = 0) {
    leave();
    const c = code();
    peer = newPeer(PREFIX + c);
    peer.on('open', () => h.onHostReady?.(c));
    peer.on('connection', incoming => {
      if (conn && conn.open) { incoming.on('open', () => { incoming.send({ t: 'full' }); setTimeout(() => incoming.close(), 300); }); return; }
      attach(incoming, true);
    });
    peer.on('error', e => {
      if (e.type === 'unavailable-id' && attempt < 3) return host(attempt + 1);
      if (!conn) leave();
      h.onError?.(message(e));
    });
  }

  function join(c) {
    leave();
    peer = newPeer();
    peer.on('open', () => attach(peer.connect(PREFIX + c, { reliable: true }), false));
    peer.on('error', e => { if (!conn) leave(); h.onError?.(message(e)); });
  }

  function message(e) {
    switch (e.type) {
      case 'peer-unavailable': return 'Spiel nicht gefunden. Ist der Link noch offen?';
      case 'network': case 'server-error': case 'socket-error': case 'socket-closed':
        return 'Keine Verbindung zum Vermittlungsdienst.';
      case 'browser-incompatible': return 'Dieser Browser unterstützt kein Online-Spiel.';
      default: return 'Verbindung fehlgeschlagen.';
    }
  }

  function send(msg) { if (conn && conn.open) conn.send(msg); }
  function leave() {
    stopBeat();
    const c = conn, p = peer;
    try { if (c?.open) c.send({ t: 'bye' }); } catch {}
    conn = null; peer = null;
    try { c?.close(); } catch {}
    try { p?.destroy(); } catch {}
  }

  window.addEventListener('pagehide', () => leave());

  return {
    host, join, send, leave,
    on(handlers) { h = handlers; },
    get connected() { return !!(conn && conn.open); },
    supported: () => typeof Peer !== 'undefined' && 'RTCPeerConnection' in window,
  };
})();
