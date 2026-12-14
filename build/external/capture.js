// Network capture hook injected into the live betpanda page.
// Records fetch / XHR / EventSource / WebSocket traffic and posts NDJSON to the local receiver.
// v2: sends immediately on every record (no timers, work in hidden tabs).
(function () {
  if (window.__bpCap && window.__bpCap.v >= 3) return "already-installed-v3";

  var SEND = "http://127.0.0.1:8787/cap";
  var MAXB = 200000;
  var LOCAL = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//;
  var cap = { v: 3, installed: true, n: 0, sent: 0, errors: 0, last: null };
  window.__bpCap = cap;

  function trunc(s) {
    if (s === null || s === undefined) return null;
    if (typeof s !== "string") {
      try {
        s = typeof s === "object" ? JSON.stringify(s) : String(s);
      } catch (e) {
        s = "[unserializable]";
      }
    }
    if (s.length > MAXB) return s.slice(0, MAXB) + "…[truncated, total " + s.length + "]";
    return s;
  }

  function send(payload) {
    try {
      fetch(SEND, {
        method: "POST",
        body: payload,
        keepalive: true,
        mode: "no-cors",
        headers: { "content-type": "text/plain" },
      }).then(
        function () { cap.sent++; },
        function (e) { cap.errors++; }
      );
    } catch (e) {
      cap.errors++;
    }
  }

  function store(rec) {
    if (!rec.url || LOCAL.test(String(rec.url))) return;
    rec.t = Date.now();
    rec.n = ++cap.n;
    rec.page = location.href;
    if (rec.reqBody) rec.reqBody = trunc(rec.reqBody);
    if (rec.resBody) rec.resBody = trunc(rec.resBody);
    var line;
    try {
      line = JSON.stringify(rec);
    } catch (e) {
      return;
    }
    cap.last = rec.url;
    send(line);
  }

  // ---- fetch ----
  var origFetch = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    if (LOCAL.test(String(url))) return origFetch.apply(this, arguments);
    var method = (init && init.method) || (input && input.method) || "GET";
    var reqBody = null;
    try {
      reqBody = init && init.body ? String(init.body) : null;
    } catch (e) {}
    var reqHeaders = {};
    try {
      var h = (init && init.headers) || (input && input.headers);
      if (h && typeof h.forEach === "function") h.forEach(function (v, k) { reqHeaders[k] = v; });
      else if (h && typeof h === "object") reqHeaders = h;
    } catch (e) {}
    var t0 = performance.now();
    return origFetch.apply(this, arguments).then(
      function (res) {
        var ct = "";
        try { ct = res.headers.get("content-type") || ""; } catch (e) {}
        var base = {
          kind: "fetch",
          method: method,
          url: url,
          reqHeaders: reqHeaders,
          reqBody: reqBody,
          status: res.status,
          resCT: ct,
          ms: Math.round(performance.now() - t0),
        };
        var clone;
        try { clone = res.clone(); } catch (e) { store(base); return res; }
        clone.text().then(
          function (txt) { base.resBody = txt; store(base); },
          function () { base.resBody = "[unreadable]"; store(base); }
        );
        return res;
      },
      function (err) {
        store({
          kind: "fetch",
          method: method,
          url: url,
          reqHeaders: reqHeaders,
          reqBody: reqBody,
          error: String(err),
          ms: Math.round(performance.now() - t0),
        });
        throw err;
      }
    );
  };

  // ---- XMLHttpRequest ----
  var XP = XMLHttpRequest.prototype;
  var oOpen = XP.open;
  var oSend = XP.send;
  var oSetHeader = XP.setRequestHeader;
  XP.open = function (m, u) {
    this.__bp = { method: m, url: u, headers: {}, skip: LOCAL.test(String(u)) };
    return oOpen.apply(this, arguments);
  };
  XP.setRequestHeader = function (k, v) {
    try { if (this.__bp) this.__bp.headers[k] = v; } catch (e) {}
    return oSetHeader.apply(this, arguments);
  };
  XP.send = function (body) {
    var self = this;
    if (self.__bp && self.__bp.skip) return oSend.apply(this, arguments);
    var t0 = performance.now();
    var meta = self.__bp || {};
    self.addEventListener("loadend", function () {
      var txt = null;
      try {
        txt = self.responseType === "" || self.responseType === "text" ? self.responseText : "[binary " + self.responseType + "]";
      } catch (e) {
        txt = "[unreadable]";
      }
      var headers = {};
      try {
        (self.getAllResponseHeaders() || "").trim().split(/[\r\n]+/).forEach(function (line) {
          var i = line.indexOf(":");
          if (i > 0) headers[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
        });
      } catch (e) {}
      store({
        kind: "xhr",
        method: meta.method,
        url: meta.url,
        reqHeaders: meta.headers,
        reqBody: body ? String(body) : null,
        status: self.status,
        resCT: headers["content-type"] || null,
        resHeaders: headers,
        ms: Math.round(performance.now() - t0),
        resBody: txt,
      });
    });
    return oSend.apply(this, arguments);
  };

  // ---- EventSource (SSE) ----
  var OrigES = window.EventSource;
  if (OrigES) {
    window.EventSource = function (url, cfg) {
      var es = cfg ? new OrigES(url, cfg) : new OrigES(url);
      store({ kind: "eventsource", method: "GET", url: String(url), status: "open" });
      es.addEventListener("message", function (e) {
        store({ kind: "sse-message", url: String(url), resBody: e.data });
      });
      ["rewards-changed", "open", "error"].forEach(function (name) {
        es.addEventListener(name, function () {
          store({ kind: "sse-event", url: String(url), event: name });
        });
      });
      return es;
    };
    window.EventSource.prototype = OrigES.prototype;
    window.EventSource.CONNECTING = 0;
    window.EventSource.OPEN = 1;
    window.EventSource.CLOSED = 2;
  }

  // ---- WebSocket (metadata only) ----
  var OrigWS = window.WebSocket;
  if (OrigWS) {
    window.WebSocket = function (url, protocols) {
      store({ kind: "websocket", url: String(url), status: "connect" });
      var ws = protocols ? new OrigWS(url, protocols) : new OrigWS(url);
      ws.addEventListener("message", function (e) {
        if (typeof e.data === "string") store({ kind: "ws-message", url: String(url), resBody: e.data });
      });
      return ws;
    };
    window.WebSocket.prototype = OrigWS.prototype;
    window.WebSocket.CONNECTING = 0;
    window.WebSocket.OPEN = 1;
    window.WebSocket.CLOSING = 2;
    window.WebSocket.CLOSED = 3;
  }

  return "installed-v2:" + location.href;
})();
