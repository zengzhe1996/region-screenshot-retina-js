function q(n, e) {
  return Math.max(1, Math.round(n * e));
}
function K(n, e) {
  const t = document.createElement("canvas");
  return t.width = n, t.height = e, t;
}
function ht(n, e, t) {
  const i = K(q(n, t), q(e, t));
  return i.style.width = n + "px", i.style.height = e + "px", i.getContext("2d").scale(i.width / n, i.height / e), i;
}
function dt(n, e, t) {
  const { startX: i, startY: r, endX: c, endY: a } = e, h = q(Math.max(1, c - i), t), s = q(Math.max(1, a - r), t), o = n.width - h, l = n.height - s, f = c === e.width ? o : Math.min(Math.round(i * t), o), M = a === e.height ? l : Math.min(Math.round(r * t), l), v = K(h, s);
  return v.getContext("2d").drawImage(n, f, M, h, s, 0, 0, h, s), v;
}
function ft(n, { startX: e, startY: t, endX: i, endY: r }) {
  const c = q(i - e, 1), a = q(r - t, 1);
  if (c === n.width && a === n.height) return n;
  const h = K(c, a), s = h.getContext("2d");
  return s.imageSmoothingQuality = "high", s.drawImage(n, 0, 0, c, a), h;
}
function mt(n, e, t) {
  return !e || e.readyState === "ended" ? Promise.reject(new Error("No active video track")) : new Promise((i, r) => {
    let c;
    const a = setTimeout(() => s(new Error("Timed out waiting for a video frame")), 1e4);
    function h() {
      clearTimeout(a), c != null && n.cancelVideoFrameCallback(c), t.removeEventListener("abort", l), e.removeEventListener("ended", f), n.removeEventListener("error", M), n.removeEventListener("loadeddata", o);
    }
    function s(v) {
      h(), r(v);
    }
    function o() {
      h(), i();
    }
    const l = () => s(new DOMException("Capture cancelled", "AbortError")), f = () => s(new Error("Screen sharing stopped before the first frame")), M = () => s(n.error || new Error("Could not play the capture stream"));
    t.addEventListener("abort", l, { once: !0 }), e.addEventListener("ended", f, { once: !0 }), n.addEventListener("error", M, { once: !0 });
    try {
      n.requestVideoFrameCallback ? c = n.requestVideoFrameCallback(o) : n.addEventListener("loadeddata", o, { once: !0 }), n.play().catch(s);
    } catch (v) {
      s(v);
    }
  });
}
async function gt(n, e) {
  const t = await navigator.mediaDevices.getDisplayMedia({
    video: { ...n(), cursor: "never" },
    preferCurrentTab: !0,
    audio: !1
  }), i = document.createElement("video"), r = document.createElement("div");
  let c = !1;
  const a = () => {
    c || (c = !0, e.removeEventListener("abort", a), r.remove(), t.getTracks().forEach((h) => h.stop()), i.srcObject = null);
  };
  try {
    if (e.aborted || (e.addEventListener("abort", a, { once: !0 }), r.style.cssText = "position:fixed;inset:0;z-index:9999;cursor:none", document.body.appendChild(r), i.muted = !0, i.playsInline = !0, i.srcObject = t, await mt(i, t.getVideoTracks()[0], e), e.aborted)) return;
    const { width: h, height: s } = n(), o = K(h, s);
    return o.getContext("2d").drawImage(i, 0, 0, h, s), o;
  } finally {
    a();
  }
}
class it {
  constructor(e) {
    this.session = e ?? this, this.events = (e == null ? void 0 : e.events) ?? /* @__PURE__ */ new Map(), this.dpr = (e == null ? void 0 : e.dpr) ?? (window.devicePixelRatio || 1);
  }
  getMouseRelativeXy({ clientX: e, clientY: t }) {
    const { left: i, top: r } = this.canvas.getBoundingClientRect();
    return { x: e - i, y: t - r };
  }
  // 每个采样点都进入路径。预览每帧最多绘制一次，松开时同步提交最后一帧。
  trackDrag(e, t, i) {
    var o;
    (o = this.stopDrag) == null || o.call(this);
    let r = null, c = !1;
    const a = () => {
      r = null, t();
    }, h = (l) => {
      e(l), c = !0, r === null && (r = requestAnimationFrame(a));
    }, s = () => {
      const l = r !== null;
      this.stopDrag(), l && a(), c && !this.session.closed && i();
    };
    this.stopDrag = () => {
      document.removeEventListener("mousemove", h), document.removeEventListener("mouseup", s), r !== null && cancelAnimationFrame(r), this.stopDrag = null;
    }, document.addEventListener("mousemove", h), document.addEventListener("mouseup", s);
  }
  emit(e, t) {
    const i = this.events.get(e);
    if (i)
      for (const r of [...i]) {
        if (this.session.closed) break;
        i.has(r) && r(t);
      }
  }
  on(e, t) {
    this.session.closed || (this.events.has(e) || this.events.set(e, /* @__PURE__ */ new Set()), this.events.get(e).add(t));
  }
  off(e, t) {
    var i;
    (i = this.events.get(e)) == null || i.delete(t);
  }
}
class pt extends it {
  constructor(e, t) {
    var i, r, c;
    super(t), this.canvas = null, this.ctx = null, this.startX = 0, this.startY = 0, this.endX = 0, this.endY = 0, this.regionColor = e.regionColor, this.screenshot = e.screenshot, this.initialRegion = e.initialRegion, this.regionSizeIndicator = {
      show: ((i = e.regionSizeIndicator) == null ? void 0 : i.show) ?? !0,
      color: ((r = e.regionSizeIndicator) == null ? void 0 : r.color) ?? "#ffffff",
      fontSize: ((c = e.regionSizeIndicator) == null ? void 0 : c.fontSize) ?? 14
    }, this.maskColor = e.maskColor ?? "rgba(0, 0, 0, 0.5)";
  }
  init() {
    if (this.width = innerWidth, this.height = innerHeight, this.canvas = ht(this.width, this.height, this.dpr), Object.assign(this.canvas.style, {
      cursor: "crosshair",
      position: "fixed",
      top: "0",
      left: "0",
      zIndex: "9999"
    }), document.body.appendChild(this.canvas), this.ctx = this.canvas.getContext("2d"), this.ctx.drawImage(this.screenshot, 0, 0, this.width, this.height), this.ctx.fillStyle = this.maskColor, this.ctx.fillRect(0, 0, this.width, this.height), this.emit("successCreated"), !this.session.closed)
      if (this.initialRegion) {
        let { left: e, top: t, width: i, height: r } = this.initialRegion, c = Math.min(Math.max(e, 0), this.width - 1), a = Math.min(Math.max(t, 0), this.height - 1), h = Math.max(c + 1, Math.min(i + e, this.width)), s = Math.max(a + 1, Math.min(r + t, this.height)), o = {
          startX: c,
          startY: a,
          endX: h,
          endY: s
        };
        this.emit("regionDragStart", o), this.setRegionSize(c, a, h, s), this.allowDragRegion(), this.emit("regionDragEnd", o);
      } else
        this.canvas.onmousedown = (e) => this.beginDrag(e, "select");
  }
  hitTest({ x: e, y: t }) {
    const { startX: r, startY: c, endX: a, endY: h } = this;
    if (e < r - 2 || e > a + 2 || t < c - 2 || t > h + 2) return "";
    const s = Math.abs(e - r) <= 2 ? "w" : Math.abs(e - a) <= 2 ? "e" : "";
    return (Math.abs(t - c) <= 2 ? "n" : Math.abs(t - h) <= 2 ? "s" : "") + s || "move";
  }
  allowDragRegion() {
    this.session.closed || (this.canvas.style.cursor = "default", this.canvas.onmousemove = (e) => {
      if (this.stopDrag) return;
      const t = this.hitTest(this.getMouseRelativeXy(e));
      this.canvas.style.cursor = t ? t === "move" ? t : t + "-resize" : "default";
    }, this.canvas.onmousedown = (e) => {
      const t = this.hitTest(this.getMouseRelativeXy(e));
      t && this.beginDrag(e, t);
    });
  }
  beginDrag(e, t) {
    const i = this.getMouseRelativeXy(e), { startX: r, startY: c, endX: a, endY: h } = this;
    let s = !1, o, l;
    const f = (v) => {
      const P = this.getMouseRelativeXy(v);
      o = Math.max(0, Math.min(P.x, this.width)), l = Math.max(0, Math.min(P.y, this.height));
    }, M = () => {
      if (s || (s = !0, this.emit("regionDragStart", t === "select" ? { startX: i.x, startY: i.y, endX: o, endY: l } : { startX: r, startY: c, endX: a, endY: h })), t === "select")
        this.setRegionSize(i.x, i.y, o, l);
      else if (t === "move") {
        const v = Math.max(-r, Math.min(this.width - a, o - i.x)), P = Math.max(-c, Math.min(this.height - h, l - i.y));
        this.setRegionSize(r + v, c + P, a + v, h + P);
      } else
        this.setRegionSize(
          t.includes("w") ? o : r,
          t.includes("n") ? l : c,
          t.includes("e") ? o : a,
          t.includes("s") ? l : h
        );
    };
    this.trackDrag(f, M, () => {
      t === "select" && this.allowDragRegion(), this.emit("regionDragEnd", {
        startX: this.startX,
        startY: this.startY,
        endX: this.endX,
        endY: this.endY
      });
    });
  }
  notAllowDragRegion() {
    var e;
    (e = this.stopDrag) == null || e.call(this), this.canvas.onmousedown = null, this.canvas.onmousemove = null;
  }
  setRegionSize(e, t, i, r) {
    if (this.session.closed) return;
    const c = 2, a = 6, h = 5, s = this.regionSizeIndicator.fontSize;
    this.ctx.clearRect(0, 0, this.width, this.height), this.ctx.drawImage(this.screenshot, 0, 0, this.width, this.height), this.startX = Math.min(e, i), this.endX = Math.max(e, i), this.startY = Math.min(t, r), this.endY = Math.max(t, r);
    const o = this.endX - this.startX, l = this.endY - this.startY;
    this.ctx.beginPath(), this.ctx.rect(0, 0, this.width, this.height), this.ctx.rect(this.startX, this.startY, o, l), this.ctx.fillStyle = this.maskColor, this.ctx.fill("evenodd"), this.ctx.lineWidth = c, this.ctx.strokeStyle = this.regionColor, this.ctx.strokeRect(this.startX, this.startY, o, l), this.ctx.font = s + "px Arial", this.ctx.textBaseline = "bottom", this.ctx.textAlign = "left";
    let f = `${Math.max(
      1,
      Math.round(this.endX - this.startX)
    )} x ${Math.max(1, Math.round(this.endY - this.startY))}`;
    const M = this.ctx.measureText(f).fontBoundingBoxAscent ?? s, v = this.startY - c - h;
    if (this.regionSizeIndicator.show) {
      const S = v >= M;
      this.ctx.fillStyle = this.regionSizeIndicator.color, this.ctx.fillText(
        f,
        this.startX + (S ? 2 : h),
        S ? v : this.startY + c + s + h
      );
    }
    const P = a / 2;
    this.ctx.fillStyle = this.regionColor;
    for (let S = 0; S <= 2; S++)
      for (let A = 0; A <= 2; A++)
        S === 1 && A === 1 || this.ctx.fillRect(
          this.startX + A * o / 2 - P,
          this.startY + S * l / 2 - P,
          a,
          a
        );
    this.emit("regionDragging", {
      startX: this.startX,
      startY: this.startY,
      endX: this.endX,
      endY: this.endY
    });
  }
}
const lt = "image/png";
function vt(n, e) {
  return new Promise((t, i) => {
    if (!n || e.aborted) {
      i(new DOMException("Capture cancelled", "AbortError"));
      return;
    }
    n.toBlob((r) => {
      e.aborted ? i(new DOMException("Capture cancelled", "AbortError")) : r ? t(r) : i(new Error("Could not encode PNG"));
    }, lt);
  });
}
function xt(n) {
  return new Promise((e, t) => {
    const i = new FileReader();
    i.onload = () => e(i.result), i.onerror = () => t(i.error), i.readAsDataURL(n);
  });
}
async function wt(n) {
  var e;
  try {
    if (!((e = navigator.clipboard) != null && e.write) || typeof ClipboardItem > "u")
      throw new DOMException("Image clipboard is unavailable", "NotSupportedError");
    return await navigator.clipboard.write([new ClipboardItem({ [lt]: n })]), { event: "clipboardSuccess" };
  } catch (t) {
    return { event: "clipboardError", error: t };
  }
}
async function yt(n, e) {
  const t = n.then((c) => vt(c, e)), i = wt(t);
  return { url: await t.then(xt), ...await i };
}
const bt = 64 * 1024 * 1024;
function rt(n, e, { x: t, y: i, width: r, height: c }) {
  const a = e.getContext("2d");
  a.save(), a.resetTransform(), a.clearRect(t, i, r, c), a.drawImage(n, t, i, r, c, t, i, r, c), a.restore();
}
class Mt {
  constructor(e, t) {
    this.canvas = e, this.committed = K(e.width, e.height), this.limit = Number.isInteger(t) && t >= 0 ? t : 30, this.entries = [], this.bytes = 0;
  }
  restore(e) {
    rt(this.committed, this.canvas, e);
  }
  // 自定义工具可修改整张画布，未指定范围时保留全图。
  save({ x: e = 0, y: t = 0, width: i = this.canvas.width, height: r = this.canvas.height } = {}) {
    const c = Math.min(this.canvas.width, Math.ceil(e + i)), a = Math.min(this.canvas.height, Math.ceil(t + r));
    if (e = Math.max(0, Math.floor(e)), t = Math.max(0, Math.floor(t)), i = c - e, r = a - t, i <= 0 || r <= 0) return;
    const h = { x: e, y: t, width: i, height: r };
    if (this.limit > 0) {
      const s = i * r * 4;
      for (; this.entries.length && (this.entries.length >= this.limit || this.bytes + s > bt); )
        this.release(this.entries.shift());
      const o = K(i, r);
      o.getContext("2d").drawImage(this.committed, e, t, i, r, 0, 0, i, r), this.entries.push({ area: h, before: o, bytes: s }), this.bytes += s;
    }
    rt(this.canvas, this.committed, h);
  }
  undo() {
    const e = this.entries.pop();
    if (!e) return;
    const { area: t, before: i } = e, r = this.committed.getContext("2d");
    r.clearRect(t.x, t.y, t.width, t.height), r.drawImage(i, t.x, t.y), this.restore(t), this.release(e);
  }
  release(e) {
    this.bytes -= e.bytes, e.before.width = 0;
  }
  close() {
    this.entries.forEach((e) => this.release(e)), this.entries.length = 0, this.committed.width = 0;
  }
}
function Ct(n, e) {
  const t = n.getContext("2d"), { width: i, height: r } = n, c = t.getImageData(0, 0, i, r), a = c.data, h = new Uint32Array(a.buffer, a.byteOffset, a.length / 4), s = 10 * e;
  for (let o = 0, l = 0; l < r; o++) {
    const f = Math.min(r, Math.round((o + 1) * s));
    for (let M = 0, v = 0; v < i; M++) {
      const P = Math.min(i, Math.round((M + 1) * s));
      let S = 0, A = 0, D = 0, _ = 0;
      for (let R = l; R < f; R++)
        for (let m = v; m < P; m++) {
          const u = (R * i + m) * 4;
          S += a[u], A += a[u + 1], D += a[u + 2], _ += a[u + 3];
        }
      const V = (P - v) * (f - l), F = l * i + v;
      a[F * 4] = S / V, a[F * 4 + 1] = A / V, a[F * 4 + 2] = D / V, a[F * 4 + 3] = _ / V;
      const G = h[F];
      for (let R = l; R < f; R++)
        h.fill(G, R * i + v, R * i + P);
      v = P;
    }
    l = f;
  }
  return t.putImageData(c, 0, 0), n;
}
const Et = {
  rectangle(n, e, t, i, r) {
    n.strokeRect(e, t, i - e, r - t);
  },
  circle(n, e, t, i, r) {
    n.beginPath(), n.ellipse(
      (e + i) / 2,
      (t + r) / 2,
      Math.abs(i - e) / 2,
      Math.abs(r - t) / 2,
      0,
      0,
      Math.PI * 2
    ), n.stroke();
  },
  arrow(n, e, t, i, r) {
    const c = Math.atan2(r - t, i - e), a = Math.hypot(i - e, r - t), h = Math.PI / 18, s = Math.PI / 9, o = Math.min(n.lineWidth, a / 3) / 2 / Math.sin(h), l = o * 1.2, f = (M, v) => {
      n.lineTo(
        i - M * Math.cos(c + v),
        r - M * Math.sin(c + v)
      );
    };
    n.beginPath(), n.moveTo(e, t), f(o, -h), f(l, -s), n.lineTo(i, r), f(l, s), f(o, h), n.closePath(), n.fill();
  }
};
function Pt(n, e, t) {
  const i = Et[e], r = e === "paint" || e === "mosaic";
  if (e === "mosaic" && !n.mosaicPattern) {
    const c = Ct(n.getOriginImg(), n.dpr);
    n.mosaicPattern = n.ctx.createPattern(c, "no-repeat"), n.mosaicPattern.setTransform(n.ctx.getTransform().inverse());
  }
  return n.canvas.style.cursor = "crosshair", n.canvas.onmousedown = (c) => {
    const a = n.getMouseRelativeXy(c), h = r ? new Path2D() : null;
    h == null || h.moveTo(a.x, a.y);
    const { a: s, d: o } = n.ctx.getTransform(), l = t.size, f = 5 * l + 2;
    let M = a.x, v = a.x, P = a.y, S = a.y, A, D, _;
    const V = (G) => {
      const { x: R, y: m } = n.getMouseRelativeXy(G);
      A = Math.max(0, Math.min(R, n.width)), D = Math.max(0, Math.min(m, n.height)), h == null || h.lineTo(A, D), M = Math.min(M, A), v = Math.max(v, A), P = Math.min(P, D), S = Math.max(S, D);
    }, F = () => {
      _ && n.history.restore(_);
      const G = Math.max(0, Math.floor((M - f) * s)), R = Math.max(0, Math.floor((P - f) * o));
      _ = {
        x: G,
        y: R,
        width: Math.min(n.canvas.width, Math.ceil((v + f) * s)) - G,
        height: Math.min(n.canvas.height, Math.ceil((S + f) * o)) - R
      }, n.ctx.save(), n.ctx.lineWidth = l, n.ctx.strokeStyle = e === "mosaic" ? n.mosaicPattern : t.color, r ? n.ctx.stroke(h) : (n.ctx.fillStyle = t.color, i(n.ctx, a.x, a.y, A, D)), n.ctx.restore();
    };
    n.trackDrag(V, F, () => n.saveHistory(_));
  }, () => {
    var c;
    (c = n.stopDrag) == null || c.call(n), n.canvas.onmousedown = null, n.canvas.style.cursor = "default";
  };
}
function Tt(n) {
  return n && n.__esModule && Object.prototype.hasOwnProperty.call(n, "default") ? n.default : n;
}
var ut = { exports: {} };
(function(n) {
  (function(e) {
    var t = V(), i = F(), r = G(), c = R(), a = {
      // Default is to fail on error, no placeholder
      imagePlaceholder: void 0,
      // Default cache bust is false, it will use the cache
      cacheBust: !1
    }, h = {
      toSvg: s,
      toPng: l,
      toJpeg: f,
      toBlob: M,
      toPixelData: o,
      impl: {
        fontFaces: r,
        images: c,
        util: t,
        inliner: i,
        options: {}
      }
    };
    n.exports = h;
    function s(m, u) {
      return u = u || {}, v(u), Promise.resolve(m).then(function(x) {
        return S(x, u.filter, !0);
      }).then(A).then(D).then(g).then(function(x) {
        return _(
          x,
          u.width || t.width(m),
          u.height || t.height(m)
        );
      });
      function g(x) {
        return u.bgcolor && (x.style.backgroundColor = u.bgcolor), u.width && (x.style.width = u.width + "px"), u.height && (x.style.height = u.height + "px"), u.style && Object.keys(u.style).forEach(function(C) {
          x.style[C] = u.style[C];
        }), x;
      }
    }
    function o(m, u) {
      return P(m, u || {}).then(function(g) {
        return g.getContext("2d").getImageData(
          0,
          0,
          t.width(m),
          t.height(m)
        ).data;
      });
    }
    function l(m, u) {
      return P(m, u || {}).then(function(g) {
        return g.toDataURL();
      });
    }
    function f(m, u) {
      return u = u || {}, P(m, u).then(function(g) {
        return g.toDataURL("image/jpeg", u.quality || 1);
      });
    }
    function M(m, u) {
      return P(m, u || {}).then(t.canvasToBlob);
    }
    function v(m) {
      typeof m.imagePlaceholder > "u" ? h.impl.options.imagePlaceholder = a.imagePlaceholder : h.impl.options.imagePlaceholder = m.imagePlaceholder, typeof m.cacheBust > "u" ? h.impl.options.cacheBust = a.cacheBust : h.impl.options.cacheBust = m.cacheBust;
    }
    function P(m, u) {
      return s(m, u).then(t.makeImage).then(t.delay(100)).then(function(x) {
        var C = g(m);
        return C.getContext("2d").drawImage(x, 0, 0), C;
      });
      function g(x) {
        var C = document.createElement("canvas");
        if (C.width = u.width || t.width(x), C.height = u.height || t.height(x), u.bgcolor) {
          var b = C.getContext("2d");
          b.fillStyle = u.bgcolor, b.fillRect(0, 0, C.width, C.height);
        }
        return C;
      }
    }
    function S(m, u, g) {
      if (!g && u && !u(m)) return Promise.resolve();
      return Promise.resolve(m).then(x).then(function(p) {
        return C(m, p, u);
      }).then(function(p) {
        return b(m, p);
      });
      function x(p) {
        return p instanceof HTMLCanvasElement ? t.makeImage(p.toDataURL()) : p.cloneNode(!1);
      }
      function C(p, w, X) {
        var O = p.childNodes;
        if (O.length === 0) return Promise.resolve(w);
        return I(w, t.asArray(O), X).then(function() {
          return w;
        });
        function I(J, z, L) {
          var B = Promise.resolve();
          return z.forEach(function($) {
            B = B.then(function() {
              return S($, L);
            }).then(function(U) {
              U && J.appendChild(U);
            });
          }), B;
        }
      }
      function b(p, w) {
        if (!(w instanceof Element)) return w;
        return Promise.resolve().then(X).then(O).then(I).then(J).then(function() {
          return w;
        });
        function X() {
          z(window.getComputedStyle(p), w.style);
          function z(L, B) {
            L.cssText ? B.cssText = L.cssText : $(L, B);
            function $(U, N) {
              t.asArray(U).forEach(function(d) {
                N.setProperty(
                  d,
                  U.getPropertyValue(d),
                  U.getPropertyPriority(d)
                );
              });
            }
          }
        }
        function O() {
          [":before", ":after"].forEach(function(L) {
            z(L);
          });
          function z(L) {
            var B = window.getComputedStyle(p, L), $ = B.getPropertyValue("content");
            if ($ === "" || $ === "none") return;
            var U = t.uid();
            w.className = w.className + " " + U;
            var N = document.createElement("style");
            N.appendChild(d(U, L, B)), w.appendChild(N);
            function d(y, T, E) {
              var k = "." + y + ":" + T, Y = E.cssText ? et(E) : nt(E);
              return document.createTextNode(k + "{" + Y + "}");
              function et(W) {
                var j = W.getPropertyValue("content");
                return W.cssText + " content: " + j + ";";
              }
              function nt(W) {
                return t.asArray(W).map(j).join("; ") + ";";
                function j(Z) {
                  return Z + ": " + W.getPropertyValue(Z) + (W.getPropertyPriority(Z) ? " !important" : "");
                }
              }
            }
          }
        }
        function I() {
          p instanceof HTMLTextAreaElement && (w.innerHTML = p.value), p instanceof HTMLInputElement && w.setAttribute("value", p.value);
        }
        function J() {
          w instanceof SVGElement && (w.setAttribute("xmlns", "http://www.w3.org/2000/svg"), w instanceof SVGRectElement && ["width", "height"].forEach(function(z) {
            var L = w.getAttribute(z);
            L && w.style.setProperty(z, L);
          }));
        }
      }
    }
    function A(m) {
      return r.resolveAll().then(function(u) {
        var g = document.createElement("style");
        return m.appendChild(g), g.appendChild(document.createTextNode(u)), m;
      });
    }
    function D(m) {
      return c.inlineAll(m).then(function() {
        return m;
      });
    }
    function _(m, u, g) {
      return Promise.resolve(m).then(function(x) {
        return x.setAttribute("xmlns", "http://www.w3.org/1999/xhtml"), new XMLSerializer().serializeToString(x);
      }).then(t.escapeXhtml).then(function(x) {
        return '<foreignObject x="0" y="0" width="100%" height="100%">' + x + "</foreignObject>";
      }).then(function(x) {
        return '<svg xmlns="http://www.w3.org/2000/svg" width="' + u + '" height="' + g + '">' + x + "</svg>";
      }).then(function(x) {
        return "data:image/svg+xml;charset=utf-8," + x;
      });
    }
    function V() {
      return {
        escape: J,
        parseExtension: u,
        mimeType: g,
        dataAsUrl: I,
        isDataUrl: x,
        canvasToBlob: b,
        resolveUrl: p,
        getAndEncode: O,
        uid: w(),
        delay: z,
        asArray: L,
        escapeXhtml: B,
        makeImage: X,
        width: $,
        height: U
      };
      function m() {
        var d = "application/font-woff", y = "image/jpeg";
        return {
          woff: d,
          woff2: d,
          ttf: "application/font-truetype",
          eot: "application/vnd.ms-fontobject",
          png: "image/png",
          jpg: y,
          jpeg: y,
          gif: "image/gif",
          tiff: "image/tiff",
          svg: "image/svg+xml"
        };
      }
      function u(d) {
        var y = /\.([^\.\/]*?)$/g.exec(d);
        return y ? y[1] : "";
      }
      function g(d) {
        var y = u(d).toLowerCase();
        return m()[y] || "";
      }
      function x(d) {
        return d.search(/^(data:)/) !== -1;
      }
      function C(d) {
        return new Promise(function(y) {
          for (var T = window.atob(d.toDataURL().split(",")[1]), E = T.length, k = new Uint8Array(E), Y = 0; Y < E; Y++)
            k[Y] = T.charCodeAt(Y);
          y(new Blob([k], {
            type: "image/png"
          }));
        });
      }
      function b(d) {
        return d.toBlob ? new Promise(function(y) {
          d.toBlob(y);
        }) : C(d);
      }
      function p(d, y) {
        var T = document.implementation.createHTMLDocument(), E = T.createElement("base");
        T.head.appendChild(E);
        var k = T.createElement("a");
        return T.body.appendChild(k), E.href = y, k.href = d, k.href;
      }
      function w() {
        var d = 0;
        return function() {
          return "u" + y() + d++;
          function y() {
            return ("0000" + (Math.random() * Math.pow(36, 4) << 0).toString(36)).slice(-4);
          }
        };
      }
      function X(d) {
        return new Promise(function(y, T) {
          var E = new Image();
          E.onload = function() {
            y(E);
          }, E.onerror = T, E.src = d;
        });
      }
      function O(d) {
        var y = 3e4;
        return h.impl.options.cacheBust && (d += (/\?/.test(d) ? "&" : "?") + (/* @__PURE__ */ new Date()).getTime()), new Promise(function(T) {
          var E = new XMLHttpRequest();
          E.onreadystatechange = et, E.ontimeout = nt, E.responseType = "blob", E.timeout = y, E.open("GET", d, !0), E.send();
          var k;
          if (h.impl.options.imagePlaceholder) {
            var Y = h.impl.options.imagePlaceholder.split(/,/);
            Y && Y[1] && (k = Y[1]);
          }
          function et() {
            if (E.readyState === 4) {
              if (E.status !== 200) {
                k ? T(k) : W("cannot fetch resource: " + d + ", status: " + E.status);
                return;
              }
              var j = new FileReader();
              j.onloadend = function() {
                var Z = j.result.split(/,/)[1];
                T(Z);
              }, j.readAsDataURL(E.response);
            }
          }
          function nt() {
            k ? T(k) : W("timeout of " + y + "ms occured while fetching resource: " + d);
          }
          function W(j) {
            console.error(j), T("");
          }
        });
      }
      function I(d, y) {
        return "data:" + y + ";base64," + d;
      }
      function J(d) {
        return d.replace(/([.*+?^${}()|\[\]\/\\])/g, "\\$1");
      }
      function z(d) {
        return function(y) {
          return new Promise(function(T) {
            setTimeout(function() {
              T(y);
            }, d);
          });
        };
      }
      function L(d) {
        for (var y = [], T = d.length, E = 0; E < T; E++) y.push(d[E]);
        return y;
      }
      function B(d) {
        return d.replace(/#/g, "%23").replace(/\n/g, "%0A");
      }
      function $(d) {
        var y = N(d, "border-left-width"), T = N(d, "border-right-width");
        return d.scrollWidth + y + T;
      }
      function U(d) {
        var y = N(d, "border-top-width"), T = N(d, "border-bottom-width");
        return d.scrollHeight + y + T;
      }
      function N(d, y) {
        var T = window.getComputedStyle(d).getPropertyValue(y);
        return parseFloat(T.replace("px", ""));
      }
    }
    function F() {
      var m = /url\(['"]?([^'"]+?)['"]?\)/g;
      return {
        inlineAll: C,
        shouldProcess: u,
        impl: {
          readUrls: g,
          inline: x
        }
      };
      function u(b) {
        return b.search(m) !== -1;
      }
      function g(b) {
        for (var p = [], w; (w = m.exec(b)) !== null; )
          p.push(w[1]);
        return p.filter(function(X) {
          return !t.isDataUrl(X);
        });
      }
      function x(b, p, w, X) {
        return Promise.resolve(p).then(function(I) {
          return w ? t.resolveUrl(I, w) : I;
        }).then(X || t.getAndEncode).then(function(I) {
          return t.dataAsUrl(I, t.mimeType(p));
        }).then(function(I) {
          return b.replace(O(p), "$1" + I + "$3");
        });
        function O(I) {
          return new RegExp(`(url\\(['"]?)(` + t.escape(I) + `)(['"]?\\))`, "g");
        }
      }
      function C(b, p, w) {
        if (X()) return Promise.resolve(b);
        return Promise.resolve(b).then(g).then(function(O) {
          var I = Promise.resolve(b);
          return O.forEach(function(J) {
            I = I.then(function(z) {
              return x(z, J, p, w);
            });
          }), I;
        });
        function X() {
          return !u(b);
        }
      }
    }
    function G() {
      return {
        resolveAll: m,
        impl: {
          readAll: u
        }
      };
      function m() {
        return u().then(function(g) {
          return Promise.all(
            g.map(function(x) {
              return x.resolve();
            })
          );
        }).then(function(g) {
          return g.join(`
`);
        });
      }
      function u() {
        return Promise.resolve(t.asArray(document.styleSheets)).then(x).then(g).then(function(b) {
          return b.map(C);
        });
        function g(b) {
          return b.filter(function(p) {
            return p.type === CSSRule.FONT_FACE_RULE;
          }).filter(function(p) {
            return i.shouldProcess(p.style.getPropertyValue("src"));
          });
        }
        function x(b) {
          var p = [];
          return b.forEach(function(w) {
            try {
              t.asArray(w.cssRules || []).forEach(p.push.bind(p));
            } catch (X) {
              console.log("Error while reading CSS rules from " + w.href, X.toString());
            }
          }), p;
        }
        function C(b) {
          return {
            resolve: function() {
              var w = (b.parentStyleSheet || {}).href;
              return i.inlineAll(b.cssText, w);
            },
            src: function() {
              return b.style.getPropertyValue("src");
            }
          };
        }
      }
    }
    function R() {
      return {
        inlineAll: u,
        impl: {
          newImage: m
        }
      };
      function m(g) {
        return {
          inline: x
        };
        function x(C) {
          return t.isDataUrl(g.src) ? Promise.resolve() : Promise.resolve(g.src).then(C || t.getAndEncode).then(function(b) {
            return t.dataAsUrl(b, t.mimeType(g.src));
          }).then(function(b) {
            return new Promise(function(p, w) {
              g.onload = p, g.onerror = w, g.src = b;
            });
          });
        }
      }
      function u(g) {
        if (!(g instanceof Element)) return Promise.resolve(g);
        return x(g).then(function() {
          return g instanceof HTMLImageElement ? m(g).inline() : Promise.all(
            t.asArray(g.childNodes).map(function(C) {
              return u(C);
            })
          );
        });
        function x(C) {
          var b = C.style.getPropertyValue("background");
          return b ? i.inlineAll(b).then(function(p) {
            C.style.setProperty(
              "background",
              p,
              C.style.getPropertyPriority("background")
            );
          }).then(function() {
            return C;
          }) : Promise.resolve(C);
        }
      }
    }
  })();
})(ut);
var St = ut.exports;
const Dt = /* @__PURE__ */ Tt(St);
function At(n, e) {
  n.canvas.style.cursor = "text";
  let t = null;
  const i = 3, r = 1;
  let c;
  const a = async () => {
    const o = t.children[0];
    if (o.innerText) {
      const l = o.getBoundingClientRect(), f = n.canvas.getBoundingClientRect(), { a: M, d: v } = n.ctx.getTransform(), P = Math.round((l.left - f.left) * M), S = Math.round((l.top - f.top) * v), A = await Dt.toPng(o, {
        width: Math.ceil(l.width * M),
        height: Math.ceil(l.height * v),
        style: {
          boxSizing: "border-box",
          maxWidth: "none",
          maxHeight: "none",
          width: l.width + "px",
          height: l.height + "px",
          transformOrigin: "top left",
          transform: `scale(${M}, ${v})`
        }
      }), D = new Image();
      if (D.src = A, await D.decode(), !t || n.session.closed) return;
      n.ctx.save(), n.ctx.resetTransform(), n.ctx.drawImage(D, P, S), n.ctx.restore(), n.saveHistory({ x: P, y: S, width: D.width, height: D.height });
    }
    t.remove(), n.textInputs.delete(t), t = null;
  };
  n.drawTextActivity = () => {
    !t || c || (c = a().catch((o) => {
      n.session.finish("errorCreated", o);
    }).finally(() => {
      n.pendingText.delete(c), c = null;
    }), n.pendingText.add(c));
  };
  function h(o) {
    if (t) {
      n.drawTextActivity();
      return;
    }
    const { x: l, y: f } = n.getMouseRelativeXy(o), M = 30, v = (i + r) * 2, P = Math.max(r, Math.min(l - i, n.width - M - v)), S = Math.max(r, Math.min(
      f - e.size / 2 - i,
      n.height - e.size - v
    )), A = n.canvas.getBoundingClientRect();
    t = document.createElement("div"), Object.assign(t.style, {
      position: "fixed",
      left: A.left + P + "px",
      top: A.top + S + "px",
      zIndex: "10000",
      overflow: "hidden",
      fontWeight: "bolder",
      border: r + "px solid " + e.color
    });
    const D = document.createElement("div");
    D.contentEditable = "true", Object.assign(D.style, {
      minWidth: M + "px",
      maxWidth: Math.max(0, n.width - P - v) + "px",
      minHeight: e.size + "px",
      maxHeight: Math.max(0, n.height - S - v) + "px",
      background: "transparent",
      outline: "none",
      padding: i + "px",
      fontSize: e.size + "px",
      color: e.color,
      fontFamily: "Arial"
    }), t.appendChild(D), n.textInputs.add(t), document.body.appendChild(t), D.focus();
  }
  function s(o) {
    t && o.target !== n.canvas && !t.contains(o.target) && n.drawTextActivity();
  }
  return n.canvas.addEventListener("click", h), document.addEventListener("click", s), (o = !1) => {
    o && t ? n.drawTextActivity() : (t == null || t.remove(), n.textInputs.delete(t), t = null), n.drawTextActivity = null, n.canvas.removeEventListener("click", h), document.removeEventListener("click", s), n.canvas.style.cursor = "default";
  };
}
const Q = "region-screenshot_", tt = Q + "active", It = ["#ff3a3a", "#f8b60f", "#0083ff", "#40ff00", "#363636", "#e9e9e9"], Rt = ["rectangle", "circle", "paint", "mosaic", "text", "arrow"], Lt = { mosaic: [6, 8, 10], text: [16, 18, 20] };
function H(n, e, ...t) {
  const i = document.createElement(e);
  return i.className = t.map((r) => Q + r).join(" "), n.appendChild(i), i;
}
function st(n, e, t, i, r) {
  const c = H(n, "li", "tools_" + t + "_instruction_list"), a = e.name === "text", h = t === "color" ? a ? "text-color" : "line-color" : a ? "text-size" : "line-width";
  for (const s of i) {
    const o = H(c, "div", "tools_" + t);
    if (o.setAttribute(h, s), t === "color")
      o.style.backgroundColor = s;
    else if (a)
      o.textContent = "T", o.style.fontSize = s + "px";
    else {
      const f = H(o, "div");
      f.style.width = f.style.height = s + "px";
    }
    const l = () => {
      var f;
      (f = c.querySelector("." + tt)) == null || f.classList.remove(tt), o.classList.add(tt), e.settings[t] = s;
    };
    o.addEventListener("click", l, { signal: r }), o === c.firstChild && l();
  }
}
function ot(n, e, t, i, r) {
  const c = H(n, "li", t ? "draw_item" : "other_item", "tools_item", e), a = H(c, "button", "tools_btn");
  return a.type = "button", a.setAttribute("aria-label", e), a.addEventListener("click", i, { signal: r }), c;
}
class kt {
  constructor(e, t, i) {
    var h;
    this.element = document.createElement("div"), this.element.className = Q + "tools", this.element.style.setProperty("--active-color", e.regionColor ?? "#409eff"), this.hide();
    const r = H(this.element, "ul", "tools_drawing"), c = (s, o) => {
      const l = { name: s, custom: o, settings: {} };
      return l.item = ot(r, s, !0, () => {
        var M;
        const f = this.selected === l ? null : l;
        (M = this.selected) == null || M.item.classList.remove(tt), this.selected = f, f && (f.item.classList.add(tt), f.menu && this.positionMenu(f.menu)), t.select(f);
      }, i), l;
    };
    for (const s of Rt) {
      const o = c(s), l = e[s + "Options"] ?? {}, f = H(o.item, "ul", "tools_options");
      o.menu = f, st(f, o, "size", l.size ?? Lt[s] ?? [4, 6, 8], i), s !== "mosaic" && st(f, o, "color", l.color ?? e.globalColorOptions ?? It, i);
    }
    for (const s of e.customDrawing ?? []) {
      const o = c("custom_tools", s);
      o.item.classList.add(s.className), o.item.firstElementChild.setAttribute("aria-label", s.className), s.optionsHtml && (o.menu = H(o.item, "div", "tools_options"), o.menu.innerHTML = s.optionsHtml), (h = s.onOptionsCreated) == null || h.call(s, o.menu);
    }
    H(this.element, "div", "tools_split");
    const a = H(this.element, "ul");
    for (const s of ["revocation", "close", "download", "finish"]) {
      const o = ot(a, s, !1, t[s], i);
      s === "revocation" && (this.undo = o);
    }
    this.setUndoEnabled(!1), document.body.appendChild(this.element);
  }
  setUndoEnabled(e) {
    this.undo.classList.toggle(Q + "disabled", !e), this.undo.firstElementChild.disabled = !e;
  }
  positionMenu(e) {
    e.style.transform = "", e.classList.remove(Q + "top");
    const t = e.getBoundingClientRect(), i = Math.max(-t.left, Math.min(0, innerWidth - t.right - 1));
    e.style.transform = `translateX(${i}px)`, e.style.setProperty("--tools_inner_translate_x", -i + "px"), (t.bottom > innerHeight || this.above) && (e.classList.add(Q + "top"), e.getBoundingClientRect().top < 0 && e.classList.remove(Q + "top"));
  }
  show({ startX: e, startY: t, endX: i, endY: r }) {
    const a = this.element.style;
    a.display = "flex";
    const { offsetWidth: h, offsetHeight: s } = this.element, o = i > h ? i - h : e, l = r + 10 + s <= innerHeight;
    this.above = !l && t >= 10 + s;
    const f = l ? r + 10 : (this.above ? t : r) - 10 - s;
    a.left = Math.max(0, Math.min(innerWidth - h, o)) + "px", a.top = Math.max(0, f) + "px";
  }
  hide() {
    this.element.style.display = "none";
  }
}
class Xt extends it {
  constructor(e, t) {
    super(t), this.region = t.region, this.downloadName = e.downloadName ?? "screenshot", this.exportMode = e.exportMode ?? "retina", this.copyToClipboard = e.copyToClipboard === !0, this.textInputs = /* @__PURE__ */ new Set(), this.pendingText = /* @__PURE__ */ new Set(), this.historyLimit = e.historyLimit, this.toolbar = new kt(e, {
      select: (i) => this.selectTool(i),
      revocation: () => this.revocation(),
      close: () => t.finish("closed"),
      finish: () => this.exportImage(!1),
      download: () => this.exportImage(!0)
    }, t.controller.signal), this.handle = this.toolbar.element;
  }
  selectTool(e) {
    var t;
    (t = this.closeCurrentDraw) == null || t.call(this, !0), this.closeCurrentDraw = null, !(!e || this.session.closed) && (this.createCanvas(), !this.session.closed && (e.custom ? this.closeCurrentDraw = this.drawCustom(e) : e.name === "text" ? this.closeCurrentDraw = At(this, e.settings) : this.closeCurrentDraw = Pt(this, e.name, e.settings)));
  }
  createCanvas() {
    if (this.canvas || this.session.closed) return;
    const { startX: e, startY: t, endX: i, endY: r } = this.region;
    this.width = Math.max(1, i - e), this.height = Math.max(1, r - t), this.canvas = ht(this.width, this.height, this.dpr), this.history = new Mt(this.canvas, this.historyLimit), this.ctx = this.canvas.getContext("2d"), Object.assign(this.canvas.style, {
      position: "fixed",
      top: t + "px",
      left: e + "px",
      zIndex: "9999"
    }), document.body.appendChild(this.canvas), this.emit("toolsCanvasCreated");
  }
  getOriginImg() {
    return dt(this.screenshot, this.region, this.dpr);
  }
  updateUndoButton() {
    this.toolbar.setUndoEnabled(this.history.entries.length > 0);
  }
  revocation() {
    !this.history || this.stopDrag || (this.history.undo(), this.updateUndoButton());
  }
  async exportImage(e) {
    if (!(this.exporting || this.session.closed)) {
      this.exporting = !0;
      try {
        if (e)
          this.session.finish("screenshotDownload", await this.screenshotDownload());
        else if (this.copyToClipboard) {
          const t = await yt(this.renderOutput(), this.session.controller.signal);
          if (this.session.closed) return;
          try {
            this.emit(t.event, t.error);
          } finally {
            this.session.finish("screenshotGenerated", t.url);
          }
        } else
          this.session.finish("screenshotGenerated", await this.screenshotGenerate());
      } catch (t) {
        this.session.finish("errorCreated", t);
      }
    }
  }
  async renderOutput() {
    var t;
    if ((t = this.drawTextActivity) == null || t.call(this), this.pendingText.size && await Promise.all(this.pendingText), this.session.closed) return;
    const e = this.getOriginImg();
    return this.canvas && e.getContext("2d").drawImage(this.canvas, 0, 0), this.exportMode === "retina" ? e : ft(e, this.region);
  }
  async screenshotGenerate() {
    const e = await this.renderOutput();
    return e == null ? void 0 : e.toDataURL("image/png");
  }
  async screenshotDownload() {
    let e = await this.screenshotGenerate();
    if (this.session.closed) return;
    let t = document.createElement("a");
    return t.href = e, t.download = this.downloadName + ".png", t.click(), e;
  }
  drawCustom({ item: e, custom: t }) {
    var r;
    this.ctx.save();
    const i = () => this.saveHistory();
    return (r = t.onDrawingOpen) == null || r.call(e, this.canvas, e, i), () => {
      var c;
      try {
        (c = t.onDrawingClose) == null || c.call(e, this.canvas, e);
      } finally {
        this.ctx.restore();
      }
    };
  }
  saveHistory(e) {
    this.session.closed || (this.history.save(e), this.updateUndoButton());
  }
  close() {
    var e, t;
    try {
      (e = this.closeCurrentDraw) == null || e.call(this);
    } finally {
      this.closeCurrentDraw = null, this.drawTextActivity = null, this.textInputs.forEach((i) => i.remove()), this.textInputs.clear(), this.pendingText.clear(), (t = this.history) == null || t.close(), this.mosaicPattern = null, this.canvas && (this.canvas.remove(), this.canvas.width = 0), this.screenshot = null, this.handle.remove();
    }
  }
}
let at = 0, ct;
function zt() {
  const n = document.body.style;
  return at++ === 0 && (ct = ["overflow-x", "overflow-y", "user-select"].map((e) => [
    e,
    n.getPropertyValue(e),
    n.getPropertyPriority(e)
  ]), n.overflow = "hidden", n.userSelect = "none"), () => {
    if (--at === 0)
      for (const [e, t, i] of ct)
        n.setProperty(e, t, i);
  };
}
class Bt extends it {
  constructor(e = {}) {
    super(), this.controller = new AbortController(), this.closed = !1, this.region = new pt({ ...e, regionColor: e.regionColor ?? "#409eff" }, this), this.tools = new Xt(e, this), this.unlockPage = zt(), this.on("regionDragStart", () => this.tools.toolbar.hide()), this.on("regionDragEnd", () => this.tools.toolbar.show(this.region)), this.on("toolsCanvasCreated", () => this.region.notAllowDragRegion()), this.screenshot().then((t) => {
      this.closed || (this.region.screenshot = t, this.tools.screenshot = t, this.region.init());
    }).catch((t) => this.finish("errorCreated", t));
  }
  screenshot() {
    return gt(() => ({
      width: q(innerWidth, this.dpr),
      height: q(innerHeight, this.dpr)
    }), this.controller.signal);
  }
  finish(e, t) {
    if (!(this.closed || this.finishing)) {
      this.finishing = !0;
      try {
        this.emit(e, t);
      } finally {
        this.close();
      }
    }
  }
  close() {
    if (!this.closed) {
      this.closed = !0, this.controller.abort(), this.events.clear(), this.region.canvas && (this.region.notAllowDragRegion(), this.region.canvas.remove(), this.region.canvas.width = 0), this.region.screenshot = null;
      try {
        this.tools.close();
      } finally {
        this.unlockPage();
      }
    }
  }
}
export {
  Bt as default
};
(function(){"use strict";try{if(typeof document<"u"){var A=document.createElement("style");A.appendChild(document.createTextNode('.region-screenshot_canvas{cursor:crosshair;position:fixed;z-index:9999}.region-screenshot_tools{position:fixed;z-index:10000;background-color:#fff;list-style:none;padding:10px;box-shadow:0 0 4px #9b9b9b}.region-screenshot_tools *{padding:0;margin:0}.region-screenshot_tools>ul{display:flex}.region-screenshot_tools_item{height:100%;display:flex;align-items:center;margin-right:10px;position:relative}.region-screenshot_tools_item:last-child{margin-right:0}.region-screenshot_tools_btn{-webkit-appearance:none;-moz-appearance:none;appearance:none;border:0;background-color:transparent;width:20px;height:20px;cursor:pointer;background-size:100% 100%}.region-screenshot_tools_item.region-screenshot_disabled .region-screenshot_tools_btn{filter:brightness(2);cursor:no-drop}.region-screenshot_tools_options{display:none;list-style:none;position:absolute;background:#fff;top:40px;left:-10px;padding:10px;box-shadow:0 0 4px #9b9b9b;border-radius:3px;--tools_inner_translate_x: 0px;--tools_inner_translate_y: 0px}.region-screenshot_tools_options.region-screenshot_top{bottom:40px;top:unset}.region-screenshot_tools_options:after{content:"";display:block;-webkit-clip-path:polygon(50% 0%,0% 100%,100% 100%);clip-path:polygon(50% 0%,0% 100%,100% 100%);width:10px;height:7px;background-color:#fff;position:absolute;left:15px;top:-6px;transform:translate(var(--tools_inner_translate_x),var(--tools_inner_translate_y))}.region-screenshot_tools_options.region-screenshot_top:after{bottom:-6px;top:unset;transform:translate(var(--tools_inner_translate_x),var(--tools_inner_translate_y)) rotate(180deg)}.region-screenshot_tools_options li{display:flex;align-items:center;margin-right:10px}.region-screenshot_tools_options li:last-child{margin-right:0}.region-screenshot_tools_item.region-screenshot_active .region-screenshot_tools_options{display:flex}.region-screenshot_tools_item.region-screenshot_active .region-screenshot_tools_btn img{filter:drop-shadow(var(--active-color) 20px 0)}.region-screenshot_tools_size_instruction_list>.region-screenshot_tools_size{color:#bdbdbd}.region-screenshot_tools_size_instruction_list>.region-screenshot_tools_size.region-screenshot_active{color:var(--active-color)}.region-screenshot_tools_size_instruction_list>.region-screenshot_tools_size{min-width:10px;min-height:10px;margin-right:10px;cursor:pointer;display:flex}.region-screenshot_tools_size_instruction_list>.region-screenshot_tools_size>div{background-color:#bdbdbd;border-radius:50%;margin:auto}.region-screenshot_tools_size_instruction_list>.region-screenshot_tools_size.region-screenshot_active>div{background-color:var(--active-color)}.region-screenshot_tools_size_instruction_list>.region-screenshot_tools_size:last-child{margin-right:0}.region-screenshot_tools_color_instruction_list>div{margin-right:10px;width:15px;height:15px;cursor:pointer;box-sizing:border-box;position:relative}.region-screenshot_tools_color_instruction_list>div:last-child{margin-right:0}.region-screenshot_tools_color_instruction_list>div.region-screenshot_active:before{content:"";display:block;width:7px;height:7px;background-color:#fff;position:absolute;left:50%;top:50%;margin-left:-3.5px;margin-top:-3.5px}.region-screenshot_tools_split{width:1px;background:#878787;margin:0 10px}.region-screenshot_rectangle .region-screenshot_tools_btn{background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAARJJREFUWIXtljFOAzEQAMcrCtKB4AupqFNBCe/wPeHafCC0PMHSlYgXQJlUqVPxBZCguqt2KWKE5LOg8Ikg4W3s80qeOa8trTMzDhlyUHoVAI5yi03TXKjqHXAFHBcyBmAtIm0IYZcmXXoJI3wLzArBafQiskglRicQ/3zmnHtW1aWIvBeCT4CVmc3j3jffCrA/dlR12XXdQyEcAO89wD1wmeZyl/Cz5q9TwAFU9SVOR2U9+CuoAlWgClSBKlAFqkBOYIjj2WQQkfM47dNcriNaA9cicuu9d8BbCdzMToFV/Nz8KCAirapuzWzOvo2aKnoRaUe8dCGEsBORBfDEVzlKYgAecx0xZNry344/+Qr+l8AHQ4RWoekXbowAAAAASUVORK5CYII=)}.region-screenshot_rectangle.region-screenshot_active .region-screenshot_tools_btn{background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAAQpJREFUWIXt1zFKA0EUh/HfWyySTtErpLJOpU1EzxHwBGlzAW29QbAWT6CkipV1Kq+goFVSZSx2QdgsWkwghfOqYR/s9828WfhvpJTss6q90osADroeXtw7TRt3OEcvk7HGIiqT+diy3Yz2JWzgr+hngtu1isqwLbF1As3O+3iLZJrCVyb4EDcYNO+++lVAfewimc6vPWbCwWgGHnDW7nVdwh6kyscu4CC8N6utse79KygCRaAIFIEiUASKQJfAGmLjeGeU5KRZrdqtrkS0wGUKt6OZwGcWOxxFHcng5U+BqEyaUDpQx6isip/Mu4rKpN3fGsF8bBmVIZ4148isNZ66EnEtWP4N/7vAN0/fQ9xs7Al1AAAAAElFTkSuQmCC)}.region-screenshot_circle .region-screenshot_tools_btn{background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAAy5JREFUWIXFl0+PFEUYxn9v9fgJxAOgB92VyI2sGjhAiEE5IP8SNkR3prt3PgcclrjfYzNTM8REYlgREhNjopts0ASJJ4MgmghoXD4BSdfrod/e7Z0ZenvcmexzqenuSj2/qumu9ylRVfZSbk/dgUbdjiIicRy/C1xU1RPOuf2qetCePVXVZ8AasOq9v6c1l1Z26icikiTJZVVdBmZr8v4GXPXe39gJpBIgjuNZEbkOvD8w+C0ReRxCeOKcE+BgCGHGOXdOVd8uwd9V1YVut/vH2ABpmn6gql8Ar9qtm6q65L3/pWpG7Xb7SAjhmqqet1vPgflut/t9bQAz/wZ4BdgAPul2u99VGQ+q1Wqdcs59DuwDXgCnR0EMAdiy3yWf+a9RFJ1ZWVn5cxzzQkmSvAncBg4Dz7MsO9rv9x+X+2z7DCXXdTP/dzfmAPbff0y+ivsajUZfROSlAEmSXGbrhft0N+ZlCBFZAFDVY3Ecz48EMLLP7PLmuP95lTqdzrci8pVdLpdXYROg2Wy+V3xCqro0KfOSijEPpWk6NwQQRdFFABF5uNOn9n/U6XTuk+8hZFl2YQgghHDc2luTNi/pDoCInBgCEJFiX384RYBHZa9tAMB+e/j3tNxV9am1IwECQAhBmJKsbmx6DQL8Y50OTAsghFDM/NkogGJ56pbcseWcK8YeCbBm7blpAQBnAERksyiVAVatnW2320cm7RzH8Vyx0YUQil1xC8B7fw/bKEII1yYNICLFmA96vd79IQCLTlft9/k0TT+clPni4uJp4KyNfaUc07blAct/66p6jLyEHq2KU3VkmeAn8mCy7r0/XgbYVo411wJ5jHoNuG0D7Mb8jplvRFHUHAypQ+cCm/E8eYw6DPzYarVOjWsex/FH5DN/B3ihqpdG5YuXhtIkSU4CN4weq+dLVtWqjOfshTtrtzZU9ZL3fm1U/8pY3mw232o0Gn17Jwo9Ar5W1d+dc38BhBDeEJEZ8j1kptR3PYqiZlWyqnUwsRi1DByq7LylB6p6pdfrfbmrg8kgSJqmc1mWXbB6fgB43R4/Id9ef1DVVe/9zzVB6wNMS3t+Ov4Pf4B/Yk4ydUUAAAAASUVORK5CYII=)}.region-screenshot_circle.region-screenshot_active .region-screenshot_tools_btn{background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAAyJJREFUWIXF181vVFUYx/HPc4t/gbgAdIFUIjtSJbCAtEOFBfKW0BiFDVP4L2ABkT8DabvAmEgML0JilMJIQtAEiSvDi2AioLH8BYTex8XcKVOmDFPaht/q3HNPnt/3vD8nMtObVPFG3bGs14ZBDJ3ykbA3w5ZIK5JV1b9HeIxr0rmro24mPQ1tvGoKghga8xlOoL+XoJnuKBxtHHTmVSBdAWpf6Vf4Ghvag0e4EOG+0kMhhFVlaU2EXfigLcSNctr+xmEP5g0wdEotwrd4u+nsbHBsctTv3XpUG7c+0/Fgd1X1JBiZrGv0DFCZ/4C3MFXw+eW6yW7GL2rrhOEsfYPlydOC7XNBdABUw35Ds+d/CDuuHPTXfMxbGjxpddHnItbhyTI2/lh3v73NrG0YRDXnbyf/LcQcGoc9KKd9iiksf8bpIF4KUK32DdDHFwsxb4fA/upz0+C4kTkBKrIvQTo73znvpit1PyXnQelE+yjMAAyO+1i1hYJji2XeUpbNmBHW1iYMdAAo7a1Kd1+11V5HjUNuZbrTpLGnE6CwGTJdWGzzlqJwqfLY0gEQOXOu310qAKV7VWlVB0CyAiL8s2QAhUeVVydAUELG7H26mMqyGbvlNQsA/1Y/Vy4VQESz55kezwXwqInZ25X7muqvQOYEuNb0t2sJAXZomsxcSs8B0rmq1F8bt36xnYfHDKgOuiKqU7Ed4Oqom62DItPxxQYozcS8PVl3qwMgSYWjEOyujflkscyHT9mOnRDpSHuaNisfqPK/69iEqXLaxm7pVC+qcoJfNROT6426ze0As67jJMtp+/EE7xR9Lg6etHqB5pewHFMRDryYpHa8CxqHPQhGkqdYV/T5ZeuE4fmaD43bVvX8w+Rphn1z5RcvTUq3jhlMzlT0kvNZOtY49HwBzaXhMQPVgttZVU1l2Hf1YHOb9wwA28a8/4zTmmuipXvC99Kfwd8V3HvCGmkX1rQaJtcjHOiWWfX0MBkcN6J0IsLaro2f63akI1dGfbegh8mLILUJA9KeTFsyrRTeBelhhMfJz32cu1z3W4+gvQMsld746/h/qVcufEyjrBYAAAAASUVORK5CYII=)}.region-screenshot_paint .region-screenshot_tools_btn{background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAA21JREFUWIXNl01oHGUYx3/PzDSdhB4siC0iNdjVgx78QDwkag8KxYsXTSzZ7E7W1gpi8yEaTaiu09omVZst6sHUppPdicTGg156qEUQRGqpHooEemgQxS8q2BioWTa783jQLdPN7mYbk43vafjv8zy/H++8+y4rqspaLmNN6f8HAateoGg0eqtlWc+r6h/ZbPbI1NTUfN0EotHoRtM0v1DVZgDbtpuBZ6FOr8A0zQ+A5lDUWnxYdYF4PL4beKIk/rQuAp2dnXcCqXAmIt+ZpvnGqgt0d3evF5EPgaZQfMUwjHbP87KrLjA7O/uWiNwTzlT1Oc/zLoQzWY2b0HGcx1T1JCBXQSJT6XT6qdLaFd+Bjo6OTarqheHATKFQeKZcfSUBqZBXXa7rGpZlTQCbQvECEJ2YmJgr17PoIjo4cvwTDHkA5YRYDA3sSfxeq8DMzMzLwKMl8UAmkzlbqWfxDhh6DOUHoE/zXDyYGt9RCzwej98PvF4Sn/J9f6RaX8VDOJQaf0ghDboFNbYPvuB8XmlIe3v7Btu2vwXuCMWXTNO82/O836oJVDyEA31dXyK5VuCySLC32hDbtt8vgQeq2rkUvKoAwGDv7l9BzytsrVQTi8XiQLQkftP3/dNLwZcUOHD4+IMgLQrny33uuq4hIj3hTES+bmxsfK0WOFT4Od6fSt9lStAvhkSBy6bQU1ojItLW1tYEbLNt+12gS0T+VNWO0dHRhWUJuG/7NzVY+fdMeBKlAJywFvSl/v6nfyltdBynRVU9Ve3IZDKJWCz2marmfN//vlb4NQKH3vG3rLPyZ1TZjHA0yBcO7X1xV8VhQRDEgduBM47jHIhEIvuSyWRwPfBrBPKF/D6BzUjw+GDvzpPVmhKJhA20FWcEQbB1enp6PTC/bAFBHgY9uxQcIAiC7cBGICsivZlMZvR6wcUV+hZoHvSvWppyudw5YFxVW9Pp9LLhED6EIl+h7BhOjUVe6dt5sVyx637c0LDhym2Tk5MXgMR/AV/FFq/i4dRYJMA4BzIvBK+aVnCqf8+unwDcw0dvtGTdIyLsB25emPvxhmQymV9RAYDhkbF7AzGOAff9G83xzy41AQhcUqRnsK/ro5WALxIoZkNH0i2oblPRW1SlAfRnkG/yc5xOJruy5QatpEBd15r/N1xzgb8BNHA+t65ZrO8AAAAASUVORK5CYII=)}.region-screenshot_paint.region-screenshot_active .region-screenshot_tools_btn{background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAA0hJREFUWIXNl0toVFcYx3/fneuo0ywq1AdS0uCjC11UiwhN1CQaEF104xMj6Z0YI4hiYtvUBHU6Wk1sNSNVpNVkJsEHahd2Y0FFJyJqRV2IGxdKae0LC5XGR8Lkzv26sBMmk7mTUTNJz+re/znf+f0499yXqCrD2Yxhpf8fBMyhAi1o5R3HYIPC37E89l9bRteQCcw9wRjToAMoEMD7lAJgHQzRJTBjHAEKEucCRb19uYbPj1ANLEmJv08c5HQFyiJMcyCUEt9F+CLnAosPMDIOxwV8SfEzhOVRi+6cC3S/wVfAjORMlPVRi3t9sxw8CUvCLBLhLCCJTOF0h58VqWMHfQXKWhgvQiQZDjzweVmbbrybgLjkGZsEMeIejgHjk+IegfIfyulMV9PvNtzdHD6DIbNRTolJY/1G/1/ZChTn8xlQ1idU6i9VcsOtpv8KGNqC8jNQqzb3d4faVmYDLw0zC/g8JT7XUUlzpjrXTdgYapur0A6ajxoLGzZ/dNEVfog8HcVtEd5NZAqPRHgvavFnJgHXTVhfa11BYkXAYxFna6ZJ8PFNCtxBWD0QPKMAQENN9R+gdxQmu42ZH6YCpTw5E+HLDosLA8EHFNi1LzwHpFDhTrp+CWI4wqaU+McnMbZnAweXl9HOUPt0jzh1Ykg58NjTH4KAlIzFRxfF+DiAYgH/OHFW3aqm55UEgnuPjvOa9kEPLEWJA6fMHv20rq7y99TC0nYKdTQRlFVRC39JhPOGErtcxU/ZwvsI7Pn6aP4I076uygSEw44d37P1kyrXyRyHCoGpCNdLw+y6/JAdGsB5GXgfATtu7xCYgDgfNtSsOZupqLSNUQLLeucQJn8wjZHw4jPrlQQEmQd6YyA4gCgLFcYA3UBN1M+3LwtOtKS7QG3Q59kUmcpNhDYDil4HDsmbUOQqysqmUOuULbVr7qcbHAx+5/XmPZt0/mPrHuB/HXAvNvEobgq1TnEwboJ0Cc42j+mcq9tY9StAcN/ht0wZsUCEncDEns5f3gwEAvagCgA0NbfOdMRoAd7/L+rkxSr5AAQeKbKpodY6ORjwfgKJrHF/eyGqxSr6tqp4QX8DuWV3ciEQsLrTTTSYAkPahv3fcNgF/gUHfRK9X5iTWQAAAABJRU5ErkJggg==)}.region-screenshot_mosaic .region-screenshot_tools_btn{background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAAU9JREFUWIXtlzFOw0AQRd8QBJHi0wANRDkG7rzyEaiRoEoocwevU/kWUCQuwmlIpCjCuxTEkr2FQbDRpvA0K8/X+n99z4zGYq0lZJwFZT8FAeduIk3TcVVVLyJyDYw88WyBtbX2Mc/zZROQZg2kaTo2xrwCA0/EblQiMsmybFUnWg4YY2bAwFo7F5FnrfXWB6tSagRMgQdgDtzWmFsDNwA+yQG01tvdbvcEYK29amJuDYzqC799uVKq6MJFpMyybF4UxUYpBXDRJeAvcd8F/jRngrdhL6AX0AvonAOHIdPZ51pr+Y+A4A70AnoBvYDOOSAi5bH/G1pLqVJqw/dWFPlcyQDiOI6Gw+EHsNdaX9Z59xOsD+c0juPIM/ns8PjexFoOJElyJyJvHG8t/zTGTBaLRVknWg7keb4UkYmIlMDeI/EeWLnk4DgQIoK3YXABXw1vesmSLj/iAAAAAElFTkSuQmCC)}.region-screenshot_mosaic.region-screenshot_active .region-screenshot_tools_btn{background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAAU9JREFUWIXtlrFOwlAUhr8LCCHladRFCUPr4BM4klBHJ2cTncCRkbUhbrwBAxYdoAM+jeDQSI8LNe0dioZrrkP/8Zzb/l9Oz7k9SkSwqYpV9/8AUNMD3ph2Ijwq4QRwDPlsgFUF7mY+i2xCZXvAG9OWhBegashY11aEzvyaZRrIVUASBkBVhGHjiIdpl40J18snnHhLH+FWKYbAWZrTe+AUwKQ5wLTLhg/uAQSOszm9B5zvB34oL2BSeEARPfcYhjes3QAU1IsAfi2Bq0L/PdeM9TEsAUqAEqDwHvACJvvmPPRRhwBYr0AJUAKUAMX7gCLa9z8/VLml1A1YA069RsvkSgbgjmjR5F0gnvs00rj+CVYA8Za+O6Jl0lyaDAAUvGVzuQpcBJwn8MrfreWfKDphjygN5Cow81mI0AEigdiU6+5dS90ctArYkPUxtA7wBTIzaWOd+fwuAAAAAElFTkSuQmCC)}.region-screenshot_text .region-screenshot_tools_btn{background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAANNJREFUWIXt1rEKwjAQBuD/knQoZHfVF3Dq6FN0cdClT5ZFxK1v4QP4AjoVfIJAaXNuDqXYGIRSuZuOg9x9wwWOmBlzhpp1ugAAmGGhLMszgD0icHmeAwC89zGzAjNf6ro+fAQAKGKGExG01u88YpkVERXD4hhgp5TaTnUzxqwAnAAgy7Jj13XPqTchhNuwRqnfsKqqdd/3dwDQWm+cc4+UPrMvoQAEIAABCEAAAhDAcgFt2/JY/m2MHaVRYa1tvPdXZmZrbZPaJ/ko/VUsdwf+BvACFsE7mJMe4HQAAAAASUVORK5CYII=)}.region-screenshot_text.region-screenshot_active .region-screenshot_tools_btn{background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAAOZJREFUWIXtljFqAlEQhr95bmERC7WwjVWwsbLTxitskyIpcpF0OYhFCHZ7BDsP4AW0WhCxWAik0LeTQkixLL64CIsyfzUMzP9/xQyMqCp1ytWabgBAVGzEcfwFPBOAU2nwPf5AVWkt3xH1oaxcVedJkrycBQBGoXAAbXY4tp/+avnZhUaciIyKzTKAiXNuGHI7dAc94BPAdwevUbrfhmbyPF8Ve1L1DKczHlHWJxf6izc2VXxqX0IDMAADMAADMAADMIDbBXAeLasvVdlT+i9lnvTBsRRFM09a1afyU3ot3e4O3A3AL04FPO/v7IR3AAAAAElFTkSuQmCC)}.region-screenshot_arrow .region-screenshot_tools_btn{background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAAUBJREFUWIXtlkFKw0AUQN+fuKrgATyBpyhUtMcI2eUE3qG48wghgxdQ3Ej34gFceAChKxGEuMkfNylITWgmmSFd9EMghD95Lz/5ky/OOaYMMyn9KHAIAicxb57n+ayqqntVXVlrX9pyJFYXpGl66px7EpG5iHwBy6IoXnfzolQgz/MZ8CAicwDn3I+qfrflBv8GmrI/Aovm0kZVL621b9EFfOFBBYbAgwkMhQcRGAOHli7IsmypqjcAzrnbsiyfuxb/bTUAEfkAFtba974P8E9AVc+BKwBjjO1auNtqwKau62sfOAx8BWPLPkogJNxbIDTcSyAGvLdALHgvgZjwvQKqGhUOe37HIrICzppz701mtMAWzsBNJoTANj6NMXdpmnYmNGPXOpbARXN0RpIkhS8cDmAqjjaU9o3JK3AUmFzgF9Gc75AgVGnuAAAAAElFTkSuQmCC)}.region-screenshot_arrow.region-screenshot_active .region-screenshot_tools_btn{background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAAURJREFUWIXtljtOw0AQQN84TuNIHIATcAok8wmdjwBBnIE7WHS0LkAIlAsE0ZAAJeIAFBwAKRVCUEBEvBSsKIJNdu1dOUVGcmPN+j3PakYjSimajKBR+lJgEQRCnx9PMqK3Nn2E9LbHfVGO+OqCnXM6n1OuRLEOvAY53dEBD7N5Xq4gyYgmXww0HOBDAt6Lcp0L6LJfArF+NW7BxnCfR+8CtnCnAlXgzgSqwp0I1IFDQRtuntDNhUMAJRzd9bguOzzTaih4DlvEw12eTH/gzyDKYRXY+rHjouxgkhFN2gyE31Ybh7BtA4eKV1C37LUEXMKtBVzDrQR8wI0FfMGNBHzC5woo/MJh/kKSAitaxnrImMS/FRANp+KQMQnTlexlCsfxaXmCBKQ3e4x8CazppzRUzpktHBZgK/a2lJpG4xVYCjQu8A0X1ZG/HE+CigAAAABJRU5ErkJggg==)}.region-screenshot_revocation .region-screenshot_tools_btn{background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAAe9JREFUWIXtl79v00AYhp9zqkRWWcPCwE5b0YGZoRUDGwseqHKSjdQNsfRPaYeIkh92WDKXBdJIbJUQUocGMVZdkGAFkYDPH0PtyqTBEo1jM/RdfLo7+X3uu/NrW4kIZcoq1f0a4H8AWMoa9DyvHobhgYicBUHwuFAArfVN4BBYVUotwhv4yxZ4nldXSg2AVeCTiDwqDMDzvLox5lBE1mLzjSAIPhcCULT5HwBlmAOoJIq11u+Bezne+ztwqpQaiMi+7/snsyaltyDK0RxgGVgRkefAsdZ613Gc6vSkiwpMbcEJsOn7/perumutlzl/iraAbaAGDMfj8cN+v//zEsAiIBK5rrtujDkAbimldrvd7rOZAAlEGIbDmH4EbOQIcQQsWZZ1t9PpjGBGDrRara/AJucVWAGGcSrOpXa7fayUegFUoih6mvTPTMJ4xWmI1/MCABhjXsXNB5kAUxAfgB95ANRqtVHcvJ30Zb4NY4jcsmEymSjLsgAuDl7R3wN34utZKQCVSmUrbr4tHMB13XUR2QZMFEX7hQKkgqgK7PV6vY/JWOYhnEeO49ywbXsNeBKvvAoMbNveSc+7lIRZajQa75RS96/AY4A927Z3ms3mr/TAwioAfANOReSNiLxMlz2tf6rAIlT6f8E1QOkAvwF4y/HzpBvWEgAAAABJRU5ErkJggg==)}.region-screenshot_close .region-screenshot_tools_btn{background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAAp5JREFUWIXtV81OE2EUPXfEtB02PAAQHTe+gezMbNy6kCCUzhcmVNGY9BXKvINgiij9IWAGTNPExGUTH8CN6a7TRacrfACYAF4XdszH5Jt2Rgyw4GyanLkz53yn997JEDPjOqFdq/qtgRttwLbte0KIx5cVEEI8sm37Ydx1Uk2BEOI+gB8AJolo2zCMtXK5/CuNsOM4Wrfb3SSiNQCnzDzXaDS+R+uUCWiaNgNgEgCYueh53pbjOIn/LsdxNM/ztobiAHCXiB4otVRktVr9RkTbErWa1EQoDmBVolu+7zcTGwCAer3+kojeRUy8H2WCiKjX672NiH+Zmpp63m63z5T3jNqERERCiA1mfi1xO4ZhFKM9QURkWdYmgFchx8yHuq7nK5XKaZzGyEiZmev1+hs5CWa2e73etpyEShzAwThxYEwCskBcEuvr6xwVJyK33+8vx8We2gAQ21wfhr9/OWbeDYJgxXXd8yTPTWwAUCcRub7f7/dFkpOHSLWKVT0h4aNhGIU04qkNSEZIQWc7nY6K/38GYro9RD6bze6apjmR6pmXaUIi2gH+jGbIpW3CRAkQEXmet4GLE/Dp+Pj4hWEYRWauSbWFXC63lzSJsQnE7IALcz5MpwrACmuSbMGxBmLG7sD3/Xy02xcWFu5kMpkqERUk+nMul1v6p1WsEmfmQ5U4ALiuex4EwQqAPYl+dnJy0iyVSplYHVUCQ/EtZi7K4oPBYGncnJumOTE9Pb1PRPMS3fJ9f151rzIBy7KeRMSbuq4rTx5Fu90+03U9z8zy+//p7OzssqpeaYCZfwIIX7etIAgWxzWTjEqlchoEwSKAlkQfqWpjm7BQKMxpmjbj+34z7XoNYZrmxPDkR7Va7WsqA1eFm/tdcGvgqvAbDu2HJArxOWkAAAAASUVORK5CYII=)}.region-screenshot_download .region-screenshot_tools_btn{background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAAT1JREFUWIXtl01OwzAQRt9gXyGVuEPZwL6IFhaAOIKzyMESyZfohiwiuAFd5ASoKmeIzMZIIaTNrxohZTaxlPF8LzOjsSPOOaa0i0nVZ4AxAIwxmTEm67tfDwUQkdWQ/f+/BDPADDADDLXWgygMwy0QAE/W2kOD7wLYAntr7fMp3y4ZCIAbIPUCp8RT4Bo46tcZQGv9KCIfwBLIjDGXVZ8oigIRefU+uVLqpSmudLmQRFEUFEWROueugNw5txaRTw+4KL9TSt0lSbIfFQB+pXgJ7PyT0noHbJr6pDdADUTZOolDTQ+0Od+9wMYLdhKvxv8DICKrNme8tfagtV77xsyVUg9tvrwaf9AgiuP4yzl3D9y2abg6G3wj6lLvOpt8FE8OcLQEYRie5ZepLgPvZ9B9+1n0GkRj2uQ9MAN8A0iYdcIARBgzAAAAAElFTkSuQmCC)}.region-screenshot_finish .region-screenshot_tools_btn{background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAAgxJREFUWIXtlsFu0zAYx/8fI1nNqW/Ak3AZQ6IdPQClHJDtceo78AA8AlIkKhS13UaEiihC4jRptLATt73HJECLe2g+LvHmlmZNy9Je+l0c2Yl+P//tOCFmxjrr1lrpG4GNAIDbq4RJKe8R0T4RvQvDcLhSAaVUlYh6ALaZeRfAXWBFSyCl3APQA7Cddp3ZscIFtNYVIvrgwH/6vi/tOBV5EmqtK8zcA1Cy8PF4/KDb7Z7bewpLIIV/dOCnSZLsuHCgoE2olKpics1PkyR52Ol0fk3fe+MJzNhwP7LggJOA1rrOzIqZ37Tb7a/LwLXWj4noPQAPAJj5u+/7lVar9TvrGTeBtwBqRNSXUj5dFK6UesLMl3AAw3nwCQFmHqSXHhEdaq3reeGp8JEDHxhj5sInBIQQzwEcWwlmPpJSvsgDJ6JDBz70PG8viqI/eeQvBYIguBBC1ByJLSIKr5PQWtdnwKt5Zm7rn4Oo2WzeieP4M4CdtGtMRPthGHam4cx84MKNMZW8M88UsBLGmD4z358loZR6BuAAV2/RwBhTXRSeKWAl4jj+BGDXSgB4CcDcFPxaASsxnUTabqXtsRCiFgTBxTLwuQIA0Gg0RKlU6uMqCQAAM38bjUa5d3tWzT2KoyiKy+XyIyL64nSfENHSsbuV+3OcJvEKAIwxr6Moiv8XvpBAUbX2v+KNwEbgL4W1/0SNuoZZAAAAAElFTkSuQmCC)}')),document.head.appendChild(A)}}catch(e){console.error("vite-plugin-css-injected-by-js",e)}})();
