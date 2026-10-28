/* Test helper: a stand-in for window.Peer (PeerJS 1.5.5 API surface used by js/net/transport.js), so the
 * whole 'peer' code path (host id retry, connect, json serialization limit, data/close events, peer-unavailable,
 * hung signaling) can be exercised in a sandbox where the PeerJS cloud is unreachable.
 * Pages in one browser context talk through BroadcastChannel('mockpeer'). Not used by the game.
 * Usage (Playwright): await page.evaluate(require('./net-peermock').install, { takenFirst: 0, hang: false }); */
'use strict';

function install(cfg) {
  cfg = cfg || {};
  var bus = new BroadcastChannel('mockpeer');
  var peers = {};          // id → MockPeer (this page)
  var dcs = {};            // cid → MockDC (this page)
  var pendingConnect = {}; // cid → timer
  var claims = {};         // id → callback(taken)
  var takenLeft = cfg.takenFirst || 0;
  var LIMIT = 16300;

  function Emitter() { this._h = {}; }
  Emitter.prototype.on = function (t, f) { (this._h[t] = this._h[t] || []).push(f); return this; };
  Emitter.prototype.emit = function (t, a) { var l = (this._h[t] || []).slice(); for (var i = 0; i < l.length; i++) l[i](a); };

  function MockDC(peer, remoteId, cid, opts) {
    Emitter.call(this);
    this.peer = remoteId; this.provider = peer; this.cid = cid; this.open = false;
    this.serialization = (opts && opts.serialization) || 'binary';
    this.dataChannel = { bufferedAmount: 0 };
    this.bufferSize = 0;
    dcs[cid] = this;
  }
  MockDC.prototype = Object.create(Emitter.prototype);
  MockDC.prototype.send = function (data) {
    if (!this.open) { this.emit('error', { type: 'NotOpenYet' }); return; }
    var s = JSON.stringify(data);
    if (new TextEncoder().encode(s).byteLength >= LIMIT) { this.emit('error', { type: 'MessageToBig' }); return; }
    window.__mockPeerStats.maxWire = Math.max(window.__mockPeerStats.maxWire, new TextEncoder().encode(s).byteLength);
    window.__mockPeerStats.frames++;
    bus.postMessage({ k: 'data', cid: this.cid, to: this.peer, s: s });
  };
  MockDC.prototype.close = function () {
    if (!dcs[this.cid]) return;
    delete dcs[this.cid];
    var was = this.open; this.open = false;
    bus.postMessage({ k: 'close', cid: this.cid, to: this.peer });
    if (was) this.emit('close');
  };

  function MockPeer(id, opts) {
    Emitter.call(this);
    var self = this;
    this.id = typeof id === 'string' ? id : 'mock-' + Math.random().toString(36).slice(2);
    this.destroyed = false; this.disconnected = false; this.open = false;
    window.__mockPeerStats.created.push(this.id);
    if (cfg.hang) return; // signaling never answers
    setTimeout(function () {
      if (self.destroyed) return;
      if (takenLeft > 0 && self.id.indexOf('ubzm-g-') !== 0) { takenLeft--; self.emit('error', { type: 'unavailable-id', message: 'ID "' + self.id + '" is taken' }); return; }
      claims[self.id] = function (taken) {
        delete claims[self.id];
        if (self.destroyed) return;
        if (taken) { self.emit('error', { type: 'unavailable-id' }); return; }
        peers[self.id] = self; self.open = true; self.emit('open', self.id);
      };
      bus.postMessage({ k: 'claim', id: self.id });
      setTimeout(function () { if (claims[self.id]) claims[self.id](false); }, 60);
    }, 30);
  }
  MockPeer.prototype = Object.create(Emitter.prototype);
  MockPeer.prototype.connect = function (remoteId, opts) {
    var self = this, cid = Math.random().toString(36).slice(2);
    var dc = new MockDC(this, remoteId, cid, opts);
    bus.postMessage({ k: 'connect', cid: cid, from: this.id, to: remoteId, ser: dc.serialization });
    pendingConnect[cid] = setTimeout(function () {
      delete pendingConnect[cid]; delete dcs[cid];
      self.emit('error', { type: 'peer-unavailable', message: 'Could not connect to peer ' + remoteId });
    }, 1500);
    return dc;
  };
  MockPeer.prototype.destroy = function () {
    if (this.destroyed) return;
    this.destroyed = true; this.open = false;
    delete peers[this.id];
    for (var k in dcs) if (dcs[k].provider === this) dcs[k].close();
    this.emit('close');
  };
  MockPeer.prototype.disconnect = function () { this.disconnected = true; this.emit('disconnected', this.id); };
  MockPeer.prototype.reconnect = function () { this.disconnected = false; this.emit('open', this.id); };

  bus.onmessage = function (e) {
    var d = e.data, dc;
    if (d.k === 'claim') { if (peers[d.id]) bus.postMessage({ k: 'taken', id: d.id }); return; }
    if (d.k === 'taken') { if (claims[d.id]) claims[d.id](true); return; }
    if (d.k === 'connect') {
      var host = peers[d.to];
      if (!host) return;
      dc = new MockDC(host, d.from, d.cid, { serialization: d.ser });
      host.emit('connection', dc);
      bus.postMessage({ k: 'accept', cid: d.cid, to: d.from });
      setTimeout(function () { dc.open = true; dc.emit('open'); }, 5);
      return;
    }
    if (d.k === 'accept') {
      dc = dcs[d.cid];
      if (!dc) return;
      clearTimeout(pendingConnect[d.cid]); delete pendingConnect[d.cid];
      if (cfg.lateOpen) setTimeout(function () { dc.open = true; dc.emit('open'); }, 40); // stress: remote data can arrive first
      else { dc.open = true; dc.emit('open'); } // like WebRTC: 'open' strictly before the first message from the remote
      return;
    }
    dc = dcs[d.cid];
    if (!dc) return;
    if (d.k === 'data') dc.emit('data', JSON.parse(d.s));
    else if (d.k === 'close') { delete dcs[d.cid]; var was = dc.open; dc.open = false; if (was) dc.emit('close'); }
  };

  window.__mockPeerStats = { created: [], maxWire: 0, frames: 0 };
  window.Peer = MockPeer;
  return true;
}

module.exports = { install: install };
