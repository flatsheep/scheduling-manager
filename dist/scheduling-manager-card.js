// node_modules/@lit/reactive-element/css-tag.js
var t = globalThis;
var e = t.ShadowRoot && (void 0 === t.ShadyCSS || t.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype;
var s = Symbol();
var o = /* @__PURE__ */ new WeakMap();
var n = class {
  constructor(t5, e5, o5) {
    if (this._$cssResult$ = true, o5 !== s) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t5, this.t = e5;
  }
  get styleSheet() {
    let t5 = this.o;
    const s5 = this.t;
    if (e && void 0 === t5) {
      const e5 = void 0 !== s5 && 1 === s5.length;
      e5 && (t5 = o.get(s5)), void 0 === t5 && ((this.o = t5 = new CSSStyleSheet()).replaceSync(this.cssText), e5 && o.set(s5, t5));
    }
    return t5;
  }
  toString() {
    return this.cssText;
  }
};
var r = (t5) => new n("string" == typeof t5 ? t5 : t5 + "", void 0, s);
var i = (t5, ...e5) => {
  const o5 = 1 === t5.length ? t5[0] : e5.reduce((e6, s5, o6) => e6 + ((t6) => {
    if (true === t6._$cssResult$) return t6.cssText;
    if ("number" == typeof t6) return t6;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + t6 + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s5) + t5[o6 + 1], t5[0]);
  return new n(o5, t5, s);
};
var S = (s5, o5) => {
  if (e) s5.adoptedStyleSheets = o5.map((t5) => t5 instanceof CSSStyleSheet ? t5 : t5.styleSheet);
  else for (const e5 of o5) {
    const o6 = document.createElement("style"), n4 = t.litNonce;
    void 0 !== n4 && o6.setAttribute("nonce", n4), o6.textContent = e5.cssText, s5.appendChild(o6);
  }
};
var c = e ? (t5) => t5 : (t5) => t5 instanceof CSSStyleSheet ? ((t6) => {
  let e5 = "";
  for (const s5 of t6.cssRules) e5 += s5.cssText;
  return r(e5);
})(t5) : t5;

// node_modules/@lit/reactive-element/reactive-element.js
var { is: i2, defineProperty: e2, getOwnPropertyDescriptor: h, getOwnPropertyNames: r2, getOwnPropertySymbols: o2, getPrototypeOf: n2 } = Object;
var a = globalThis;
var c2 = a.trustedTypes;
var l = c2 ? c2.emptyScript : "";
var p = a.reactiveElementPolyfillSupport;
var d = (t5, s5) => t5;
var u = { toAttribute(t5, s5) {
  switch (s5) {
    case Boolean:
      t5 = t5 ? l : null;
      break;
    case Object:
    case Array:
      t5 = null == t5 ? t5 : JSON.stringify(t5);
  }
  return t5;
}, fromAttribute(t5, s5) {
  let i7 = t5;
  switch (s5) {
    case Boolean:
      i7 = null !== t5;
      break;
    case Number:
      i7 = null === t5 ? null : Number(t5);
      break;
    case Object:
    case Array:
      try {
        i7 = JSON.parse(t5);
      } catch (t6) {
        i7 = null;
      }
  }
  return i7;
} };
var f = (t5, s5) => !i2(t5, s5);
var b = { attribute: true, type: String, converter: u, reflect: false, useDefault: false, hasChanged: f };
Symbol.metadata ??= Symbol("metadata"), a.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var y = class extends HTMLElement {
  static addInitializer(t5) {
    this._$Ei(), (this.l ??= []).push(t5);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t5, s5 = b) {
    if (s5.state && (s5.attribute = false), this._$Ei(), this.prototype.hasOwnProperty(t5) && ((s5 = Object.create(s5)).wrapped = true), this.elementProperties.set(t5, s5), !s5.noAccessor) {
      const i7 = Symbol(), h4 = this.getPropertyDescriptor(t5, i7, s5);
      void 0 !== h4 && e2(this.prototype, t5, h4);
    }
  }
  static getPropertyDescriptor(t5, s5, i7) {
    const { get: e5, set: r5 } = h(this.prototype, t5) ?? { get() {
      return this[s5];
    }, set(t6) {
      this[s5] = t6;
    } };
    return { get: e5, set(s6) {
      const h4 = e5?.call(this);
      r5?.call(this, s6), this.requestUpdate(t5, h4, i7);
    }, configurable: true, enumerable: true };
  }
  static getPropertyOptions(t5) {
    return this.elementProperties.get(t5) ?? b;
  }
  static _$Ei() {
    if (this.hasOwnProperty(d("elementProperties"))) return;
    const t5 = n2(this);
    t5.finalize(), void 0 !== t5.l && (this.l = [...t5.l]), this.elementProperties = new Map(t5.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(d("finalized"))) return;
    if (this.finalized = true, this._$Ei(), this.hasOwnProperty(d("properties"))) {
      const t6 = this.properties, s5 = [...r2(t6), ...o2(t6)];
      for (const i7 of s5) this.createProperty(i7, t6[i7]);
    }
    const t5 = this[Symbol.metadata];
    if (null !== t5) {
      const s5 = litPropertyMetadata.get(t5);
      if (void 0 !== s5) for (const [t6, i7] of s5) this.elementProperties.set(t6, i7);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t6, s5] of this.elementProperties) {
      const i7 = this._$Eu(t6, s5);
      void 0 !== i7 && this._$Eh.set(i7, t6);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(s5) {
    const i7 = [];
    if (Array.isArray(s5)) {
      const e5 = new Set(s5.flat(1 / 0).reverse());
      for (const s6 of e5) i7.unshift(c(s6));
    } else void 0 !== s5 && i7.push(c(s5));
    return i7;
  }
  static _$Eu(t5, s5) {
    const i7 = s5.attribute;
    return false === i7 ? void 0 : "string" == typeof i7 ? i7 : "string" == typeof t5 ? t5.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = false, this.hasUpdated = false, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((t5) => this.enableUpdating = t5), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t5) => t5(this));
  }
  addController(t5) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(t5), void 0 !== this.renderRoot && this.isConnected && t5.hostConnected?.();
  }
  removeController(t5) {
    this._$EO?.delete(t5);
  }
  _$E_() {
    const t5 = /* @__PURE__ */ new Map(), s5 = this.constructor.elementProperties;
    for (const i7 of s5.keys()) this.hasOwnProperty(i7) && (t5.set(i7, this[i7]), delete this[i7]);
    t5.size > 0 && (this._$Ep = t5);
  }
  createRenderRoot() {
    const t5 = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return S(t5, this.constructor.elementStyles), t5;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(true), this._$EO?.forEach((t5) => t5.hostConnected?.());
  }
  enableUpdating(t5) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((t5) => t5.hostDisconnected?.());
  }
  attributeChangedCallback(t5, s5, i7) {
    this._$AK(t5, i7);
  }
  _$ET(t5, s5) {
    const i7 = this.constructor.elementProperties.get(t5), e5 = this.constructor._$Eu(t5, i7);
    if (void 0 !== e5 && true === i7.reflect) {
      const h4 = (void 0 !== i7.converter?.toAttribute ? i7.converter : u).toAttribute(s5, i7.type);
      this._$Em = t5, null == h4 ? this.removeAttribute(e5) : this.setAttribute(e5, h4), this._$Em = null;
    }
  }
  _$AK(t5, s5) {
    const i7 = this.constructor, e5 = i7._$Eh.get(t5);
    if (void 0 !== e5 && this._$Em !== e5) {
      const t6 = i7.getPropertyOptions(e5), h4 = "function" == typeof t6.converter ? { fromAttribute: t6.converter } : void 0 !== t6.converter?.fromAttribute ? t6.converter : u;
      this._$Em = e5;
      const r5 = h4.fromAttribute(s5, t6.type);
      this[e5] = r5 ?? this._$Ej?.get(e5) ?? r5, this._$Em = null;
    }
  }
  requestUpdate(t5, s5, i7, e5 = false, h4) {
    if (void 0 !== t5) {
      const r5 = this.constructor;
      if (false === e5 && (h4 = this[t5]), i7 ??= r5.getPropertyOptions(t5), !((i7.hasChanged ?? f)(h4, s5) || i7.useDefault && i7.reflect && h4 === this._$Ej?.get(t5) && !this.hasAttribute(r5._$Eu(t5, i7)))) return;
      this.C(t5, s5, i7);
    }
    false === this.isUpdatePending && (this._$ES = this._$EP());
  }
  C(t5, s5, { useDefault: i7, reflect: e5, wrapped: h4 }, r5) {
    i7 && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(t5) && (this._$Ej.set(t5, r5 ?? s5 ?? this[t5]), true !== h4 || void 0 !== r5) || (this._$AL.has(t5) || (this.hasUpdated || i7 || (s5 = void 0), this._$AL.set(t5, s5)), true === e5 && this._$Em !== t5 && (this._$Eq ??= /* @__PURE__ */ new Set()).add(t5));
  }
  async _$EP() {
    this.isUpdatePending = true;
    try {
      await this._$ES;
    } catch (t6) {
      Promise.reject(t6);
    }
    const t5 = this.scheduleUpdate();
    return null != t5 && await t5, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [t7, s6] of this._$Ep) this[t7] = s6;
        this._$Ep = void 0;
      }
      const t6 = this.constructor.elementProperties;
      if (t6.size > 0) for (const [s6, i7] of t6) {
        const { wrapped: t7 } = i7, e5 = this[s6];
        true !== t7 || this._$AL.has(s6) || void 0 === e5 || this.C(s6, void 0, i7, e5);
      }
    }
    let t5 = false;
    const s5 = this._$AL;
    try {
      t5 = this.shouldUpdate(s5), t5 ? (this.willUpdate(s5), this._$EO?.forEach((t6) => t6.hostUpdate?.()), this.update(s5)) : this._$EM();
    } catch (s6) {
      throw t5 = false, this._$EM(), s6;
    }
    t5 && this._$AE(s5);
  }
  willUpdate(t5) {
  }
  _$AE(t5) {
    this._$EO?.forEach((t6) => t6.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = true, this.firstUpdated(t5)), this.updated(t5);
  }
  _$EM() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = false;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(t5) {
    return true;
  }
  update(t5) {
    this._$Eq &&= this._$Eq.forEach((t6) => this._$ET(t6, this[t6])), this._$EM();
  }
  updated(t5) {
  }
  firstUpdated(t5) {
  }
};
y.elementStyles = [], y.shadowRootOptions = { mode: "open" }, y[d("elementProperties")] = /* @__PURE__ */ new Map(), y[d("finalized")] = /* @__PURE__ */ new Map(), p?.({ ReactiveElement: y }), (a.reactiveElementVersions ??= []).push("2.1.2");

// node_modules/lit-html/lit-html.js
var t2 = globalThis;
var i3 = (t5) => t5;
var s2 = t2.trustedTypes;
var e3 = s2 ? s2.createPolicy("lit-html", { createHTML: (t5) => t5 }) : void 0;
var h2 = "$lit$";
var o3 = `lit$${Math.random().toFixed(9).slice(2)}$`;
var n3 = "?" + o3;
var r3 = `<${n3}>`;
var l2 = document;
var c3 = () => l2.createComment("");
var a2 = (t5) => null === t5 || "object" != typeof t5 && "function" != typeof t5;
var u2 = Array.isArray;
var d2 = (t5) => u2(t5) || "function" == typeof t5?.[Symbol.iterator];
var f2 = "[ 	\n\f\r]";
var v = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g;
var _ = /-->/g;
var m = />/g;
var p2 = RegExp(`>|${f2}(?:([^\\s"'>=/]+)(${f2}*=${f2}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g");
var g = /'/g;
var $ = /"/g;
var y2 = /^(?:script|style|textarea|title)$/i;
var x = (t5) => (i7, ...s5) => ({ _$litType$: t5, strings: i7, values: s5 });
var b2 = x(1);
var w = x(2);
var T = x(3);
var E = Symbol.for("lit-noChange");
var A = Symbol.for("lit-nothing");
var C = /* @__PURE__ */ new WeakMap();
var P = l2.createTreeWalker(l2, 129);
function V(t5, i7) {
  if (!u2(t5) || !t5.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return void 0 !== e3 ? e3.createHTML(i7) : i7;
}
var N = (t5, i7) => {
  const s5 = t5.length - 1, e5 = [];
  let n4, l4 = 2 === i7 ? "<svg>" : 3 === i7 ? "<math>" : "", c5 = v;
  for (let i8 = 0; i8 < s5; i8++) {
    const s6 = t5[i8];
    let a3, u5, d3 = -1, f3 = 0;
    for (; f3 < s6.length && (c5.lastIndex = f3, u5 = c5.exec(s6), null !== u5); ) f3 = c5.lastIndex, c5 === v ? "!--" === u5[1] ? c5 = _ : void 0 !== u5[1] ? c5 = m : void 0 !== u5[2] ? (y2.test(u5[2]) && (n4 = RegExp("</" + u5[2], "g")), c5 = p2) : void 0 !== u5[3] && (c5 = p2) : c5 === p2 ? ">" === u5[0] ? (c5 = n4 ?? v, d3 = -1) : void 0 === u5[1] ? d3 = -2 : (d3 = c5.lastIndex - u5[2].length, a3 = u5[1], c5 = void 0 === u5[3] ? p2 : '"' === u5[3] ? $ : g) : c5 === $ || c5 === g ? c5 = p2 : c5 === _ || c5 === m ? c5 = v : (c5 = p2, n4 = void 0);
    const x2 = c5 === p2 && t5[i8 + 1].startsWith("/>") ? " " : "";
    l4 += c5 === v ? s6 + r3 : d3 >= 0 ? (e5.push(a3), s6.slice(0, d3) + h2 + s6.slice(d3) + o3 + x2) : s6 + o3 + (-2 === d3 ? i8 : x2);
  }
  return [V(t5, l4 + (t5[s5] || "<?>") + (2 === i7 ? "</svg>" : 3 === i7 ? "</math>" : "")), e5];
};
var S2 = class _S {
  constructor({ strings: t5, _$litType$: i7 }, e5) {
    let r5;
    this.parts = [];
    let l4 = 0, a3 = 0;
    const u5 = t5.length - 1, d3 = this.parts, [f3, v3] = N(t5, i7);
    if (this.el = _S.createElement(f3, e5), P.currentNode = this.el.content, 2 === i7 || 3 === i7) {
      const t6 = this.el.content.firstChild;
      t6.replaceWith(...t6.childNodes);
    }
    for (; null !== (r5 = P.nextNode()) && d3.length < u5; ) {
      if (1 === r5.nodeType) {
        if (r5.hasAttributes()) for (const t6 of r5.getAttributeNames()) if (t6.endsWith(h2)) {
          const i8 = v3[a3++], s5 = r5.getAttribute(t6).split(o3), e6 = /([.?@])?(.*)/.exec(i8);
          d3.push({ type: 1, index: l4, name: e6[2], strings: s5, ctor: "." === e6[1] ? I : "?" === e6[1] ? L : "@" === e6[1] ? z : H }), r5.removeAttribute(t6);
        } else t6.startsWith(o3) && (d3.push({ type: 6, index: l4 }), r5.removeAttribute(t6));
        if (y2.test(r5.tagName)) {
          const t6 = r5.textContent.split(o3), i8 = t6.length - 1;
          if (i8 > 0) {
            r5.textContent = s2 ? s2.emptyScript : "";
            for (let s5 = 0; s5 < i8; s5++) r5.append(t6[s5], c3()), P.nextNode(), d3.push({ type: 2, index: ++l4 });
            r5.append(t6[i8], c3());
          }
        }
      } else if (8 === r5.nodeType) if (r5.data === n3) d3.push({ type: 2, index: l4 });
      else {
        let t6 = -1;
        for (; -1 !== (t6 = r5.data.indexOf(o3, t6 + 1)); ) d3.push({ type: 7, index: l4 }), t6 += o3.length - 1;
      }
      l4++;
    }
  }
  static createElement(t5, i7) {
    const s5 = l2.createElement("template");
    return s5.innerHTML = t5, s5;
  }
};
function M(t5, i7, s5 = t5, e5) {
  if (i7 === E) return i7;
  let h4 = void 0 !== e5 ? s5._$Co?.[e5] : s5._$Cl;
  const o5 = a2(i7) ? void 0 : i7._$litDirective$;
  return h4?.constructor !== o5 && (h4?._$AO?.(false), void 0 === o5 ? h4 = void 0 : (h4 = new o5(t5), h4._$AT(t5, s5, e5)), void 0 !== e5 ? (s5._$Co ??= [])[e5] = h4 : s5._$Cl = h4), void 0 !== h4 && (i7 = M(t5, h4._$AS(t5, i7.values), h4, e5)), i7;
}
var R = class {
  constructor(t5, i7) {
    this._$AV = [], this._$AN = void 0, this._$AD = t5, this._$AM = i7;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(t5) {
    const { el: { content: i7 }, parts: s5 } = this._$AD, e5 = (t5?.creationScope ?? l2).importNode(i7, true);
    P.currentNode = e5;
    let h4 = P.nextNode(), o5 = 0, n4 = 0, r5 = s5[0];
    for (; void 0 !== r5; ) {
      if (o5 === r5.index) {
        let i8;
        2 === r5.type ? i8 = new k(h4, h4.nextSibling, this, t5) : 1 === r5.type ? i8 = new r5.ctor(h4, r5.name, r5.strings, this, t5) : 6 === r5.type && (i8 = new Z(h4, this, t5)), this._$AV.push(i8), r5 = s5[++n4];
      }
      o5 !== r5?.index && (h4 = P.nextNode(), o5++);
    }
    return P.currentNode = l2, e5;
  }
  p(t5) {
    let i7 = 0;
    for (const s5 of this._$AV) void 0 !== s5 && (void 0 !== s5.strings ? (s5._$AI(t5, s5, i7), i7 += s5.strings.length - 2) : s5._$AI(t5[i7])), i7++;
  }
};
var k = class _k {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t5, i7, s5, e5) {
    this.type = 2, this._$AH = A, this._$AN = void 0, this._$AA = t5, this._$AB = i7, this._$AM = s5, this.options = e5, this._$Cv = e5?.isConnected ?? true;
  }
  get parentNode() {
    let t5 = this._$AA.parentNode;
    const i7 = this._$AM;
    return void 0 !== i7 && 11 === t5?.nodeType && (t5 = i7.parentNode), t5;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(t5, i7 = this) {
    t5 = M(this, t5, i7), a2(t5) ? t5 === A || null == t5 || "" === t5 ? (this._$AH !== A && this._$AR(), this._$AH = A) : t5 !== this._$AH && t5 !== E && this._(t5) : void 0 !== t5._$litType$ ? this.$(t5) : void 0 !== t5.nodeType ? this.T(t5) : d2(t5) ? this.k(t5) : this._(t5);
  }
  O(t5) {
    return this._$AA.parentNode.insertBefore(t5, this._$AB);
  }
  T(t5) {
    this._$AH !== t5 && (this._$AR(), this._$AH = this.O(t5));
  }
  _(t5) {
    this._$AH !== A && a2(this._$AH) ? this._$AA.nextSibling.data = t5 : this.T(l2.createTextNode(t5)), this._$AH = t5;
  }
  $(t5) {
    const { values: i7, _$litType$: s5 } = t5, e5 = "number" == typeof s5 ? this._$AC(t5) : (void 0 === s5.el && (s5.el = S2.createElement(V(s5.h, s5.h[0]), this.options)), s5);
    if (this._$AH?._$AD === e5) this._$AH.p(i7);
    else {
      const t6 = new R(e5, this), s6 = t6.u(this.options);
      t6.p(i7), this.T(s6), this._$AH = t6;
    }
  }
  _$AC(t5) {
    let i7 = C.get(t5.strings);
    return void 0 === i7 && C.set(t5.strings, i7 = new S2(t5)), i7;
  }
  k(t5) {
    u2(this._$AH) || (this._$AH = [], this._$AR());
    const i7 = this._$AH;
    let s5, e5 = 0;
    for (const h4 of t5) e5 === i7.length ? i7.push(s5 = new _k(this.O(c3()), this.O(c3()), this, this.options)) : s5 = i7[e5], s5._$AI(h4), e5++;
    e5 < i7.length && (this._$AR(s5 && s5._$AB.nextSibling, e5), i7.length = e5);
  }
  _$AR(t5 = this._$AA.nextSibling, s5) {
    for (this._$AP?.(false, true, s5); t5 !== this._$AB; ) {
      const s6 = i3(t5).nextSibling;
      i3(t5).remove(), t5 = s6;
    }
  }
  setConnected(t5) {
    void 0 === this._$AM && (this._$Cv = t5, this._$AP?.(t5));
  }
};
var H = class {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t5, i7, s5, e5, h4) {
    this.type = 1, this._$AH = A, this._$AN = void 0, this.element = t5, this.name = i7, this._$AM = e5, this.options = h4, s5.length > 2 || "" !== s5[0] || "" !== s5[1] ? (this._$AH = Array(s5.length - 1).fill(new String()), this.strings = s5) : this._$AH = A;
  }
  _$AI(t5, i7 = this, s5, e5) {
    const h4 = this.strings;
    let o5 = false;
    if (void 0 === h4) t5 = M(this, t5, i7, 0), o5 = !a2(t5) || t5 !== this._$AH && t5 !== E, o5 && (this._$AH = t5);
    else {
      const e6 = t5;
      let n4, r5;
      for (t5 = h4[0], n4 = 0; n4 < h4.length - 1; n4++) r5 = M(this, e6[s5 + n4], i7, n4), r5 === E && (r5 = this._$AH[n4]), o5 ||= !a2(r5) || r5 !== this._$AH[n4], r5 === A ? t5 = A : t5 !== A && (t5 += (r5 ?? "") + h4[n4 + 1]), this._$AH[n4] = r5;
    }
    o5 && !e5 && this.j(t5);
  }
  j(t5) {
    t5 === A ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t5 ?? "");
  }
};
var I = class extends H {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t5) {
    this.element[this.name] = t5 === A ? void 0 : t5;
  }
};
var L = class extends H {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t5) {
    this.element.toggleAttribute(this.name, !!t5 && t5 !== A);
  }
};
var z = class extends H {
  constructor(t5, i7, s5, e5, h4) {
    super(t5, i7, s5, e5, h4), this.type = 5;
  }
  _$AI(t5, i7 = this) {
    if ((t5 = M(this, t5, i7, 0) ?? A) === E) return;
    const s5 = this._$AH, e5 = t5 === A && s5 !== A || t5.capture !== s5.capture || t5.once !== s5.once || t5.passive !== s5.passive, h4 = t5 !== A && (s5 === A || e5);
    e5 && this.element.removeEventListener(this.name, this, s5), h4 && this.element.addEventListener(this.name, this, t5), this._$AH = t5;
  }
  handleEvent(t5) {
    "function" == typeof this._$AH ? this._$AH.call(this.options?.host ?? this.element, t5) : this._$AH.handleEvent(t5);
  }
};
var Z = class {
  constructor(t5, i7, s5) {
    this.element = t5, this.type = 6, this._$AN = void 0, this._$AM = i7, this.options = s5;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t5) {
    M(this, t5);
  }
};
var j = { M: h2, P: o3, A: n3, C: 1, L: N, R, D: d2, V: M, I: k, H, N: L, U: z, B: I, F: Z };
var B = t2.litHtmlPolyfillSupport;
B?.(S2, k), (t2.litHtmlVersions ??= []).push("3.3.3");
var D = (t5, i7, s5) => {
  const e5 = s5?.renderBefore ?? i7;
  let h4 = e5._$litPart$;
  if (void 0 === h4) {
    const t6 = s5?.renderBefore ?? null;
    e5._$litPart$ = h4 = new k(i7.insertBefore(c3(), t6), t6, void 0, s5 ?? {});
  }
  return h4._$AI(t5), h4;
};

// node_modules/lit-element/lit-element.js
var s3 = globalThis;
var i4 = class extends y {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const t5 = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= t5.firstChild, t5;
  }
  update(t5) {
    const r5 = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t5), this._$Do = D(r5, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(true);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(false);
  }
  render() {
    return E;
  }
};
i4._$litElement$ = true, i4["finalized"] = true, s3.litElementHydrateSupport?.({ LitElement: i4 });
var o4 = s3.litElementPolyfillSupport;
o4?.({ LitElement: i4 });
(s3.litElementVersions ??= []).push("4.2.2");

// node_modules/lit-html/directive.js
var t3 = { ATTRIBUTE: 1, CHILD: 2, PROPERTY: 3, BOOLEAN_ATTRIBUTE: 4, EVENT: 5, ELEMENT: 6 };
var e4 = (t5) => (...e5) => ({ _$litDirective$: t5, values: e5 });
var i5 = class {
  constructor(t5) {
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AT(t5, e5, i7) {
    this._$Ct = t5, this._$AM = e5, this._$Ci = i7;
  }
  _$AS(t5, e5) {
    return this.update(t5, e5);
  }
  update(t5, e5) {
    return this.render(...e5);
  }
};

// node_modules/lit-html/directive-helpers.js
var { I: t4 } = j;
var i6 = (o5) => o5;
var r4 = (o5) => void 0 === o5.strings;
var s4 = () => document.createComment("");
var v2 = (o5, n4, e5) => {
  const l4 = o5._$AA.parentNode, d3 = void 0 === n4 ? o5._$AB : n4._$AA;
  if (void 0 === e5) {
    const i7 = l4.insertBefore(s4(), d3), n5 = l4.insertBefore(s4(), d3);
    e5 = new t4(i7, n5, o5, o5.options);
  } else {
    const t5 = e5._$AB.nextSibling, n5 = e5._$AM, c5 = n5 !== o5;
    if (c5) {
      let t6;
      e5._$AQ?.(o5), e5._$AM = o5, void 0 !== e5._$AP && (t6 = o5._$AU) !== n5._$AU && e5._$AP(t6);
    }
    if (t5 !== d3 || c5) {
      let o6 = e5._$AA;
      for (; o6 !== t5; ) {
        const t6 = i6(o6).nextSibling;
        i6(l4).insertBefore(o6, d3), o6 = t6;
      }
    }
  }
  return e5;
};
var u3 = (o5, t5, i7 = o5) => (o5._$AI(t5, i7), o5);
var m2 = {};
var p3 = (o5, t5 = m2) => o5._$AH = t5;
var M2 = (o5) => o5._$AH;
var h3 = (o5) => {
  o5._$AR(), o5._$AA.remove();
};

// node_modules/lit-html/directives/live.js
var l3 = e4(class extends i5 {
  constructor(r5) {
    if (super(r5), r5.type !== t3.PROPERTY && r5.type !== t3.ATTRIBUTE && r5.type !== t3.BOOLEAN_ATTRIBUTE) throw Error("The `live` directive is not allowed on child or event bindings");
    if (!r4(r5)) throw Error("`live` bindings can only contain a single expression");
  }
  render(r5) {
    return r5;
  }
  update(i7, [t5]) {
    if (t5 === E || t5 === A) return t5;
    const o5 = i7.element, l4 = i7.name;
    if (i7.type === t3.PROPERTY) {
      if (t5 === o5[l4]) return E;
    } else if (i7.type === t3.BOOLEAN_ATTRIBUTE) {
      if (!!t5 === o5.hasAttribute(l4)) return E;
    } else if (i7.type === t3.ATTRIBUTE && o5.getAttribute(l4) === t5 + "") return E;
    return p3(i7), t5;
  }
});

// node_modules/lit-html/directives/repeat.js
var u4 = (e5, s5, t5) => {
  const r5 = /* @__PURE__ */ new Map();
  for (let l4 = s5; l4 <= t5; l4++) r5.set(e5[l4], l4);
  return r5;
};
var c4 = e4(class extends i5 {
  constructor(e5) {
    if (super(e5), e5.type !== t3.CHILD) throw Error("repeat() can only be used in text expressions");
  }
  dt(e5, s5, t5) {
    let r5;
    void 0 === t5 ? t5 = s5 : void 0 !== s5 && (r5 = s5);
    const l4 = [], o5 = [];
    let i7 = 0;
    for (const s6 of e5) l4[i7] = r5 ? r5(s6, i7) : i7, o5[i7] = t5(s6, i7), i7++;
    return { values: o5, keys: l4 };
  }
  render(e5, s5, t5) {
    return this.dt(e5, s5, t5).values;
  }
  update(s5, [t5, r5, c5]) {
    const d3 = M2(s5), { values: p4, keys: a3 } = this.dt(t5, r5, c5);
    if (!Array.isArray(d3)) return this.ut = a3, p4;
    const h4 = this.ut ??= [], v3 = [];
    let m3, y3, x2 = 0, j2 = d3.length - 1, k2 = 0, w2 = p4.length - 1;
    for (; x2 <= j2 && k2 <= w2; ) if (null === d3[x2]) x2++;
    else if (null === d3[j2]) j2--;
    else if (h4[x2] === a3[k2]) v3[k2] = u3(d3[x2], p4[k2]), x2++, k2++;
    else if (h4[j2] === a3[w2]) v3[w2] = u3(d3[j2], p4[w2]), j2--, w2--;
    else if (h4[x2] === a3[w2]) v3[w2] = u3(d3[x2], p4[w2]), v2(s5, v3[w2 + 1], d3[x2]), x2++, w2--;
    else if (h4[j2] === a3[k2]) v3[k2] = u3(d3[j2], p4[k2]), v2(s5, d3[x2], d3[j2]), j2--, k2++;
    else if (void 0 === m3 && (m3 = u4(a3, k2, w2), y3 = u4(h4, x2, j2)), m3.has(h4[x2])) if (m3.has(h4[j2])) {
      const e5 = y3.get(a3[k2]), t6 = void 0 !== e5 ? d3[e5] : null;
      if (null === t6) {
        const e6 = v2(s5, d3[x2]);
        u3(e6, p4[k2]), v3[k2] = e6;
      } else v3[k2] = u3(t6, p4[k2]), v2(s5, d3[x2], t6), d3[e5] = null;
      k2++;
    } else h3(d3[j2]), j2--;
    else h3(d3[x2]), x2++;
    for (; k2 <= w2; ) {
      const e5 = v2(s5, v3[w2 + 1]);
      u3(e5, p4[k2]), v3[k2++] = e5;
    }
    for (; x2 <= j2; ) {
      const e5 = d3[x2++];
      null !== e5 && h3(e5);
    }
    return this.ut = a3, p3(s5, v3), E;
  }
});

// src/dynamic.ts
var solarEvents = ["sunrise", "sunset", "dawn", "dusk", "noon", "midnight"];
function validDynamic(value) {
  return !value || solarEvents.some((event) => event === value.event) && Number.isInteger(value.offset) && Math.abs(value.offset) <= 300;
}
function predictedMinute(dynamic, solar = {}) {
  if (!dynamic || !validDynamic(dynamic)) return;
  const minute = solar[dynamic.event];
  return minute === void 0 || minute === null ? void 0 : minute + dynamic.offset;
}
function resolvedBand(band, solar = {}) {
  if (band.one_off_run?.minutes) return [...band.one_off_run.minutes];
  const values = ["start", "end"].map((endpoint) => {
    const dynamic = band[`${endpoint}_dynamic`];
    if (!dynamic) return band[`${endpoint}_minute`];
    const minute = predictedMinute(dynamic, solar);
    return minute === void 0 ? void 0 : Math.max(0, Math.min(1440, minute));
  });
  let [start, end] = values;
  if (start === void 0 || end === void 0) return;
  if (start > end) end = start;
  return [start, end];
}
function solarDate(zone, weekday, date = /* @__PURE__ */ new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const part = (type) => parts.find((p4) => p4.type === type).value;
  const local = /* @__PURE__ */ new Date(`${part("year")}-${part("month")}-${part("day")}T12:00:00Z`);
  if (weekday !== void 0) local.setUTCDate(local.getUTCDate() + (weekday - (local.getUTCDay() + 6) % 7 + 7) % 7);
  return local.toISOString().slice(0, 10);
}

// src/messages.ts
var messages = {
  description: ["Shared schedules with temperature and state editing.", "Programmes partag\xE9s avec r\xE9glage des temp\xE9ratures et des \xE9tats.", "Gemeinsame Zeitpl\xE4ne mit einstellbaren Temperaturen und Zust\xE4nden.", "Horarios compartidos con edici\xF3n de temperaturas y estados.", "Gedeelde schema\u2019s met instelbare temperaturen en toestanden."],
  language: ["Language", "Langue", "Sprache", "Idioma", "Taal"],
  preference: ["Applies immediately for your account in this browser.", "Ce choix s\u2019applique imm\xE9diatement \xE0 votre compte dans ce navigateur.", "Gilt sofort f\xFCr dein Konto in diesem Browser.", "Se aplica de inmediato a tu cuenta en este navegador.", "Geldt meteen voor je account in deze browser."],
  temporary: ["Language changed for this session only.", "Langue modifi\xE9e pour cette session uniquement.", "Sprache nur f\xFCr diese Sitzung ge\xE4ndert.", "El idioma solo se ha cambiado para esta sesi\xF3n.", "De taal is alleen voor deze sessie gewijzigd."],
  settings: ["Settings", "Param\xE8tres", "Einstellungen", "Ajustes", "Instellingen"],
  global: ["Global settings", "Param\xE8tres g\xE9n\xE9raux", "Globale Einstellungen", "Ajustes generales", "Algemene instellingen"],
  scheduleSettings: ["Schedule settings", "Param\xE8tres du programme", "Zeitplaneinstellungen", "Ajustes del horario", "Schema-instellingen"],
  enforcement: ["Schedule enforcement", "Application du programme", "Einhaltung des Zeitplans", "Cumplimiento del horario", "Schema volgen"],
  inherit: ["Inherit", "H\xE9riter", "Vorgabe verwenden", "Heredar", "Overnemen"],
  inheritEnforcement: ["Use the global enforcement setting.", "Appliquer le programme selon le r\xE9glage g\xE9n\xE9ral.", "Die globale Einstellung zur Einhaltung des Zeitplans verwenden.", "Usar el ajuste general de cumplimiento.", "Gebruik de algemene instelling voor het volgen van het schema."],
  inheritRecovery: ["Use the global recovery setting.", "Utiliser le r\xE9glage g\xE9n\xE9ral de rattrapage.", "Die globale Einstellung zum Nachholen verwenden.", "Usar el ajuste general de recuperaci\xF3n.", "Gebruik de algemene instelling voor het inhalen van acties."],
  bandEnforcement: ["Use the parent schedule enforcement setting.", "Utiliser le mode d\u2019application d\xE9fini pour ce programme.", "Die Vorgabe des \xFCbergeordneten Zeitplans f\xFCr dieses Zeitfenster verwenden.", "Usar el ajuste de cumplimiento del horario al que pertenece la franja.", "Volg het tijdvak op dezelfde manier als het bovenliggende schema."],
  bandRecovery: ["Use the parent schedule recovery setting.", "Utiliser le r\xE9glage de rattrapage de ce programme.", "Die Einstellung des \xFCbergeordneten Zeitplans zum Nachholen verwenden.", "Usar el ajuste de recuperaci\xF3n del horario al que pertenece la franja.", "Gebruik de instelling voor het inhalen van acties van het bovenliggende schema."],
  flexible: ["Flexible", "Souple", "Flexibel", "Flexible", "Flexibel"],
  flexibleHelp: ["Run scheduled actions at their times. Retain manual changes until the next scheduled action.", "Ex\xE9cuter les actions aux heures pr\xE9vues. Conserver les modifications manuelles jusqu\u2019\xE0 la prochaine action programm\xE9e.", "Aktionen zur geplanten Zeit ausf\xFChren. Manuelle \xC4nderungen bleiben bis zur n\xE4chsten geplanten Aktion bestehen.", "Ejecutar las acciones a la hora prevista y mantener los cambios manuales hasta la siguiente acci\xF3n programada.", "Voer acties op de geplande tijden uit. Handmatige wijzigingen blijven gelden tot de volgende geplande actie."],
  strict: ["Strict", "Strict", "Strikt", "Estricto", "Strikt"],
  strictHelp: [
    "Apply the target immediately when a band is created, enabled or switched to Strict during its active hours. Override manual changes until Stop, even with Recovery disabled.",
    "Si la plage est en cours, appliquer la consigne d\xE8s sa cr\xE9ation, sa r\xE9activation ou le passage en mode strict. Annuler les modifications manuelles jusqu\u2019\xE0 la fin, m\xEAme si le rattrapage est d\xE9sactiv\xE9.",
    "W\xE4hrend eines laufenden Zeitfensters gilt der Sollwert sofort beim Anlegen, Aktivieren oder Wechsel zu \u201EStrikt\u201C. Manuelle \xC4nderungen werden bis zum Ende r\xFCckg\xE4ngig gemacht, auch ohne Nachholen verpasster Aktionen.",
    "Si la franja est\xE1 en curso, aplicar el valor previsto al crearla, activarla o cambiar al modo estricto. Deshacer los cambios manuales hasta el fin de la franja, incluso con la recuperaci\xF3n desactivada.",
    "Pas de ingestelde waarde direct toe als je een lopend tijdvak aanmaakt, inschakelt of op Strikt zet. Draai handmatige wijzigingen terug tot het einde van het tijdvak, ook als gemiste acties niet worden ingehaald."
  ],
  recovery: ["Recovery", "Rattrapage", "Verpasste Aktionen nachholen", "Recuperaci\xF3n", "Gemiste acties inhalen"],
  enabled: ["Enabled", "Activ\xE9", "Aktiviert", "Activado", "Ingeschakeld"],
  disabled: ["Disabled", "D\xE9sactiv\xE9", "Deaktiviert", "Desactivado", "Uitgeschakeld"],
  recoverHelp: ["Catch up only on a missed scheduled action after restart or reconnection. If it already ran, retain manual changes in Flexible mode.", "Apr\xE8s un red\xE9marrage ou une reconnexion, rattraper uniquement les actions manqu\xE9es. Si l\u2019action a d\xE9j\xE0 eu lieu, conserver les modifications manuelles en mode souple.", "Nach einem Neustart oder einer erneuten Verbindung nur verpasste Aktionen nachholen. Wurde die Aktion bereits ausgef\xFChrt, bleiben manuelle \xC4nderungen im flexiblen Modus erhalten.", "Tras reiniciar o volver a conectarse, recuperar solo las acciones omitidas. Si la acci\xF3n ya se ejecut\xF3, conservar los cambios manuales en modo flexible.", "Haal na een herstart of opnieuw verbinden alleen gemiste acties in. Is de actie al uitgevoerd, dan blijven handmatige wijzigingen in de flexibele modus behouden."],
  skipHelp: ["Skip missed scheduled actions and wait for the next scheduled action.", "Ignorer les actions manqu\xE9es et attendre la prochaine action programm\xE9e.", "Verpasste Aktionen \xFCberspringen und auf die n\xE4chste geplante Aktion warten.", "Omitir las acciones que no se ejecutaron a tiempo y esperar a la siguiente acci\xF3n programada.", "Sla gemiste acties over en wacht op de volgende geplande actie."],
  recurrence: ["Recurrence", "R\xE9p\xE9tition", "Wiederholung", "Repetici\xF3n", "Herhaling"],
  recurring: ["Recurring", "R\xE9currente", "Wiederkehrend", "Recurrente", "Terugkerend"],
  repeatHelp: ["Repeats on the selected days.", "Se r\xE9p\xE8te les jours s\xE9lectionn\xE9s.", "Wird an den ausgew\xE4hlten Tagen wiederholt.", "Se repite los d\xEDas seleccionados.", "Wordt op de gekozen dagen herhaald."],
  once: ["One-off", "Ponctuelle", "Einmalig", "Una sola vez", "Eenmalig"],
  onceHelp: ["Runs once on the next eligible date, then is removed after Stop completes.", "S\u2019ex\xE9cute une seule fois \xE0 la prochaine date possible, puis est supprim\xE9e une fois l\u2019action de fin termin\xE9e.", "Wird am n\xE4chsten passenden Tag einmal ausgef\xFChrt und nach Abschluss der Stoppaktion entfernt.", "Se ejecuta una vez en la pr\xF3xima fecha v\xE1lida y se elimina al completarse la acci\xF3n de fin.", "Wordt \xE9\xE9n keer uitgevoerd op de eerstvolgende geldige datum en verwijderd zodra de stopactie is voltooid."],
  save: ["Save", "Enregistrer", "Speichern", "Guardar", "Opslaan"],
  cancel: ["Cancel", "Annuler", "Abbrechen", "Cancelar", "Annuleren"],
  apply: ["Apply", "Appliquer", "\xDCbernehmen", "Aplicar", "Toepassen"],
  add: ["Add", "Ajouter", "Hinzuf\xFCgen", "A\xF1adir", "Toevoegen"],
  done: ["Done", "Termin\xE9", "Fertig", "Listo", "Klaar"],
  ok: ["OK", "OK", "OK", "Aceptar", "OK"],
  yes: ["Yes", "Oui", "Ja", "S\xED", "Ja"],
  no: ["No", "Non", "Nein", "No", "Nee"],
  confirm: ["Confirm action", "Confirmer l\u2019action", "Aktion best\xE4tigen", "Confirmar acci\xF3n", "Actie bevestigen"],
  discard: ["Discard these unsaved changes?", "Abandonner les modifications non enregistr\xE9es ?", "Ungespeicherte \xC4nderungen verwerfen?", "\xBFDescartar los cambios sin guardar?", "Niet-opgeslagen wijzigingen weggooien?"],
  loading: ["Loading Visual Scheduler\u2026", "Chargement de Visual Scheduler\u2026", "Visual Scheduler wird geladen\u2026", "Cargando Visual Scheduler\u2026", "Visual Scheduler wordt geladen\u2026"],
  waiting: ["Waiting for Visual Scheduler to finish starting. Retrying automatically\u2026", "En attente du d\xE9marrage de Visual Scheduler. Nouvelle tentative automatique\u2026", "Warten auf den Start von Visual Scheduler. Automatischer Neuversuch\u2026", "Esperando a que se inicie Visual Scheduler. Se reintentar\xE1 autom\xE1ticamente\u2026", "Wachten tot Visual Scheduler is gestart. Er wordt automatisch opnieuw geprobeerd\u2026"],
  reconnect: ["Unable to connect to Visual Scheduler. Retrying automatically\u2026 ({error})", "Connexion \xE0 Visual Scheduler impossible. Nouvelle tentative automatique\u2026 ({error})", "Keine Verbindung zu Visual Scheduler. Automatischer Neuversuch\u2026 ({error})", "No se puede conectar con Visual Scheduler. Se reintentar\xE1 autom\xE1ticamente\u2026 ({error})", "Kan geen verbinding maken met Visual Scheduler. Er wordt automatisch opnieuw geprobeerd\u2026 ({error})"],
  reloadNotice: ["Reload the dashboard to use Visual Scheduler {version}.", "Rechargez le tableau de bord pour utiliser Visual Scheduler {version}.", "Lade das Dashboard neu, um Visual Scheduler {version} zu verwenden.", "Recarga el panel para usar Visual Scheduler {version}.", "Laad het dashboard opnieuw om Visual Scheduler {version} te gebruiken."],
  finishEdit: ["Save or cancel your schedule edits first.", "Enregistrez ou annulez d\u2019abord vos modifications.", "Speichere oder verwirf zuerst deine \xC4nderungen.", "Primero guarda o cancela los cambios del horario.", "Sla eerst je wijzigingen op of annuleer ze."],
  finishAction: ["Finish the current action first.", "Terminez d\u2019abord l\u2019action en cours.", "Schlie\xDFe zuerst die aktuelle Aktion ab.", "Primero termina la acci\xF3n actual.", "Rond eerst de huidige actie af."],
  reload: ["Reload dashboard", "Recharger le tableau de bord", "Dashboard neu laden", "Recargar panel", "Dashboard opnieuw laden"],
  storage: ["Storage: {error}", "Stockage : {error}", "Speicher: {error}", "Almacenamiento: {error}", "Opslag: {error}"],
  unconfirmed: ["Save could not be verified", "Enregistrement non v\xE9rifi\xE9", "Speichern nicht best\xE4tigt", "No se pudo verificar el guardado", "Opslaan niet bevestigd"],
  replacement: ["Entity replaced or missing. Check the saved target.", "Entit\xE9 remplac\xE9e ou absente. V\xE9rifiez la cible.", "Entit\xE4t ersetzt oder fehlt. Ziel pr\xFCfen.", "Entidad reemplazada o ausente. Compruebe el destino.", "Entiteit vervangen of ontbreekt. Controleer het doel."],
  feedbackPaused: ["Corrections paused: repeated changes", "Corrections suspendues : changements r\xE9p\xE9t\xE9s", "Korrekturen pausiert: wiederholte \xC4nderungen", "Correcciones pausadas: cambios repetidos", "Correcties gepauzeerd: herhaalde wijzigingen"],
  pendingTarget: ["Target unavailable or invalid; action pending", "Cible indisponible ou invalide ; action en attente", "Ziel nicht verf\xFCgbar oder ung\xFCltig; Aktion ausstehend", "Destino no disponible o no v\xE1lido; acci\xF3n pendiente", "Doel niet beschikbaar of ongeldig; actie in behandeling"],
  failedAction: ["Action failed", "\xC9chec de l\u2019action", "Aktion fehlgeschlagen", "Acci\xF3n fallida", "Actie mislukt"],
  rebind: ["Bind replacement", "Associer le remplacement", "Ersatz zuordnen", "Vincular reemplazo", "Vervanger koppelen"],
  confirmRebind: ["Use the new {id} in all schedules for future actions? Old Stops stay with the original entity.", "Utiliser le nouveau {id} pour les actions futures de tous les programmes ? Les arr\xEAts pr\xE9c\xE9dents restent li\xE9s \xE0 l\u2019ancienne entit\xE9.", "Neues {id} in allen Zeitpl\xE4nen f\xFCr k\xFCnftige Aktionen verwenden? Alte Stopps bleiben beim bisherigen Ziel.", "\xBFUsar el nuevo {id} en todos los horarios para futuras acciones? Las paradas anteriores siguen vinculadas a la entidad original.", "De nieuwe {id} voor toekomstige acties in alle schema\u2019s gebruiken? Eerdere stops blijven bij de vorige entiteit."],
  updating: ["Updating devices\u2026", "Mise \xE0 jour des appareils\u2026", "Ger\xE4te werden aktualisiert\u2026", "Actualizando dispositivos\u2026", "Apparaten worden bijgewerkt\u2026"],
  stale: ["Saved state changed elsewhere. Your unsaved changes are retained. Cancel and reopen to reload before saving.", "Les donn\xE9es ont \xE9t\xE9 modifi\xE9es ailleurs. Vos modifications sont conserv\xE9es. Annulez puis rouvrez l\u2019\xE9diteur pour actualiser les donn\xE9es avant d\u2019enregistrer.", "Die gespeicherten Daten wurden anderweitig ge\xE4ndert. Deine \xC4nderungen bleiben erhalten. Brich ab und \xF6ffne den Editor erneut, um vor dem Speichern die aktuellen Daten zu laden.", "Los datos guardados han cambiado en otro lugar. Tus cambios se conservan. Cancela y vuelve a abrir el editor para actualizar los datos antes de guardar.", "De opgeslagen gegevens zijn elders gewijzigd. Je wijzigingen zijn behouden. Annuleer en open de editor opnieuw om de nieuwste gegevens te laden voordat je opslaat."],
  empty: ["Add a schedule to begin.", "Ajoutez un programme pour commencer.", "F\xFCge zuerst einen Zeitplan hinzu.", "A\xF1ade un horario para empezar.", "Voeg een schema toe om te beginnen."],
  noMatch: ["No schedules match this filter.", "Aucun programme ne correspond \xE0 ce filtre.", "Kein Zeitplan entspricht diesem Filter.", "Ning\xFAn horario coincide con este filtro.", "Geen enkel schema voldoet aan dit filter."],
  showAll: ["Show all", "Tout afficher", "Alle anzeigen", "Mostrar todo", "Alles tonen"],
  hideAll: ["Hide all", "Tout masquer", "Alle ausblenden", "Ocultar todo", "Alles verbergen"],
  showCategories: ["Show all categories", "Afficher toutes les cat\xE9gories", "Alle Kategorien anzeigen", "Mostrar todas las categor\xEDas", "Alle categorie\xEBn tonen"],
  hideCategories: ["Hide all categories", "Masquer toutes les cat\xE9gories", "Alle Kategorien ausblenden", "Ocultar todas las categor\xEDas", "Alle categorie\xEBn verbergen"],
  filter: ["Filter", "Filtrer", "Filter", "Filtrar", "Filter"],
  filters: ["Filter schedules", "Filtrer les programmes", "Zeitpl\xE4ne filtern", "Filtrar horarios", "Schema\u2019s filteren"],
  clear: ["Clear schedule filters", "Effacer les filtres", "Zeitplanfilter l\xF6schen", "Borrar filtros de horarios", "Schemafilters wissen"],
  categories: ["Categories", "Cat\xE9gories", "Kategorien", "Categor\xEDas", "Categorie\xEBn"],
  areas: ["Areas", "Pi\xE8ces", "Bereiche", "\xC1reas", "Ruimtes"],
  floors: ["Floors", "\xC9tages", "Etagen", "Plantas", "Verdiepingen"],
  activity: ["Running now", "En cours", "Derzeit aktiv", "En ejecuci\xF3n", "Nu actief"],
  selectAll: ["Select all", "Tout s\xE9lectionner", "Alle ausw\xE4hlen", "Seleccionar todo", "Alles selecteren"],
  allCategories: ["Select all categories", "S\xE9lectionner toutes les cat\xE9gories", "Alle Kategorien ausw\xE4hlen", "Seleccionar todas las categor\xEDas", "Alle categorie\xEBn selecteren"],
  allAreas: ["Select all areas", "S\xE9lectionner toutes les pi\xE8ces", "Alle Bereiche ausw\xE4hlen", "Seleccionar todas las \xE1reas", "Alle ruimtes selecteren"],
  allFloors: ["Select all floors", "S\xE9lectionner tous les \xE9tages", "Alle Etagen ausw\xE4hlen", "Seleccionar todas las plantas", "Alle verdiepingen selecteren"],
  allActivity: ["Select all statuses", "S\xE9lectionner tous les \xE9tats", "Alle Status ausw\xE4hlen", "Seleccionar todos los estados", "Alle statussen selecteren"],
  noArea: ["No Area", "Sans pi\xE8ce", "Kein Bereich", "Sin \xE1rea", "Geen ruimte"],
  noFloor: ["No Floor", "Sans \xE9tage", "Keine Etage", "Sin planta", "Geen verdieping"],
  activeNow: ["Active now", "Actif actuellement", "Jetzt aktiv", "Activo ahora", "Nu actief"],
  inactiveNow: ["Inactive now", "Inactif actuellement", "Jetzt inaktiv", "Inactivo ahora", "Nu inactief"],
  unassigned: ["Unassigned", "Sans cat\xE9gorie", "Nicht zugewiesen", "Sin asignar", "Niet toegewezen"],
  category: ["Category", "Cat\xE9gorie", "Kategorie", "Categor\xEDa", "Categorie"],
  categoryName: ["Category: {name}", "Cat\xE9gorie : {name}", "Kategorie: {name}", "Categor\xEDa: {name}", "Categorie: {name}"],
  assign: ["Assign category", "Attribuer une cat\xE9gorie", "Kategorie zuweisen", "Asignar categor\xEDa", "Categorie toewijzen"],
  scheduleCategory: ["Schedule category", "Cat\xE9gorie du programme", "Zeitplankategorie", "Categor\xEDa del horario", "Schemacategorie"],
  newCategory: ["New category", "Nouvelle cat\xE9gorie", "Neue Kategorie", "Nueva categor\xEDa", "Nieuwe categorie"],
  createCategory: ["Create new category\u2026", "Cr\xE9er une cat\xE9gorie\u2026", "Neue Kategorie erstellen\u2026", "Crear una categor\xEDa\u2026", "Nieuwe categorie maken\u2026"],
  expand: ["Expand {name} category", "D\xE9velopper la cat\xE9gorie {name}", "Kategorie {name} aufklappen", "Expandir categor\xEDa {name}", "Categorie {name} uitvouwen"],
  collapse: ["Collapse {name} category", "R\xE9duire la cat\xE9gorie {name}", "Kategorie {name} einklappen", "Contraer categor\xEDa {name}", "Categorie {name} samenvouwen"],
  schedules: ["{name} schedules", "Programmes de la cat\xE9gorie {name}", "Zeitpl\xE4ne der Kategorie {name}", "Horarios de {name}", "Schema\u2019s in {name}"],
  activeOne: ["{count} active schedule", "{count} programme actif", "{count} aktiver Zeitplan", "{count} horario activo", "{count} actief schema"],
  activeOther: ["{count} active schedules", "{count} programmes actifs", "{count} aktive Zeitpl\xE4ne", "{count} horarios activos", "{count} actieve schema\u2019s"],
  schedule: ["Schedule", "Programme", "Zeitplan", "Horario", "Schema"],
  editor: ["Schedule editor", "\xC9diteur de programme", "Zeitplan bearbeiten", "Editor de horarios", "Schema bewerken"],
  newSchedule: ["New schedule", "Nouveau programme", "Neuer Zeitplan", "Nuevo horario", "Nieuw schema"],
  noSchedule: ["No Schedule", "Aucun programme", "Kein Zeitplan", "Sin horario", "Geen schema"],
  scheduleName: ["Schedule name", "Nom du programme", "Name des Zeitplans", "Nombre del horario", "Schemanaam"],
  name: ["Name", "Nom", "Name", "Nombre", "Naam"],
  rename: ["Rename section", "Renommer le programme", "Zeitplan umbenennen", "Cambiar nombre del horario", "Schema hernoemen"],
  edit: ["Edit {name}", "Modifier {name}", "{name} bearbeiten", "Editar {name}", "{name} bewerken"],
  removeSchedule: ["Delete section", "Supprimer le programme", "Zeitplan l\xF6schen", "Eliminar horario", "Schema verwijderen"],
  deleteSchedule: ["Delete schedule section", "Supprimer ce programme", "Diesen Zeitplan l\xF6schen", "Eliminar este horario", "Dit schema verwijderen"],
  confirmSchedule: ["Delete this whole section on Save?", "Supprimer tout le programme lors de l\u2019enregistrement ?", "Beim Speichern den gesamten Zeitplan l\xF6schen?", "\xBFEliminar todo el horario al guardar?", "Dit hele schema verwijderen bij het opslaan?"],
  deleting: ["Section pending deletion. Save commits; Cancel restores.", "Suppression du programme en attente. Enregistrez pour confirmer ou annulez pour le r\xE9tablir.", "Zeitplan zum L\xF6schen vorgemerkt. Speichern best\xE4tigt, Abbrechen stellt ihn wieder her.", "Horario marcado para eliminar. Guarda para confirmar o cancela para restaurarlo.", "Schema gemarkeerd voor verwijdering. Sla op om te bevestigen of annuleer om te herstellen."],
  order: ["Schedule order", "Ordre des programmes", "Reihenfolge der Zeitpl\xE4ne", "Orden de los horarios", "Volgorde van schema\u2019s"],
  up: ["Move schedule up", "Monter le programme", "Zeitplan nach oben verschieben", "Subir horario", "Schema omhoog verplaatsen"],
  down: ["Move schedule down", "Descendre le programme", "Zeitplan nach unten verschieben", "Bajar horario", "Schema omlaag verplaatsen"],
  upHint: ["Move up within this category", "Monter dans cette cat\xE9gorie", "In dieser Kategorie nach oben verschieben", "Subir en esta categor\xEDa", "Omhoog binnen deze categorie"],
  downHint: ["Move down within this category", "Descendre dans cette cat\xE9gorie", "In dieser Kategorie nach unten verschieben", "Bajar en esta categor\xEDa", "Omlaag binnen deze categorie"],
  enable: ["Enable", "Activer", "Aktivieren", "Activar", "Inschakelen"],
  disable: ["Disable", "D\xE9sactiver", "Deaktivieren", "Desactivar", "Uitschakelen"],
  enableName: ["Enable {name}", "Activer {name}", "{name} aktivieren", "Activar {name}", "{name} inschakelen"],
  disableName: ["Disable {name}", "D\xE9sactiver {name}", "{name} deaktivieren", "Desactivar {name}", "{name} uitschakelen"],
  disableHint: ["Suspend this schedule; climate entities receive setback", "Suspendre le programme et appliquer la temp\xE9rature r\xE9duite aux thermostats", "Zeitplan aussetzen und Thermostate auf die Absenktemperatur stellen", "Suspender el horario y aplicar la temperatura reducida a los termostatos", "Onderbreek dit schema en stel de thermostaten in op de verlaagde temperatuur"],
  enableHint: ["Resume this schedule; apply active start values", "Reprendre le programme et appliquer les valeurs de d\xE9but des plages actives", "Zeitplan fortsetzen und Startwerte aktiver Zeitfenster anwenden", "Reanudar el horario y aplicar los valores iniciales de las franjas activas", "Hervat dit schema en pas de startwaarden van actieve tijdvakken toe"],
  scheduleDisabled: ["Schedule disabled.", "Programme d\xE9sactiv\xE9.", "Zeitplan deaktiviert.", "Horario desactivado.", "Schema uitgeschakeld."],
  // Away and manual runs
  away: ["Away", "Absence", "Abwesenheit", "Ausente", "Afwezig"],
  awayMode: ["Away mode", "Mode absence", "Abwesenheitsmodus", "Modo ausente", "Afwezigheidsmodus"],
  setAway: ["Set Away mode", "Configurer le mode absence", "Abwesenheitsmodus einstellen", "Configurar el modo ausente", "Afwezigheidsmodus instellen"],
  awayIndefinite: ["Away until you turn it off", "Mode absence jusqu\u2019\xE0 sa d\xE9sactivation", "Abwesend bis zum Ausschalten", "Ausente hasta que lo desactives", "Afwezig tot je dit uitschakelt"],
  awayUntilDate: ["Away until {date}", "Absence jusqu\u2019au {date}", "Abwesend bis {date}", "Ausente hasta {date}", "Afwezig tot {date}"],
  untilDate: ["Until {date}", "Jusqu\u2019au {date}", "Bis {date}", "Hasta {date}", "Tot {date}"],
  awayParticipation: ["Schedule Away participation", "Participation au mode absence", "Zeitplan im Abwesenheitsmodus", "Participaci\xF3n en el modo ausente", "Schema bij afwezigheid"],
  included: ["Away included", "Absence prise en compte", "Bei Abwesenheit pausieren", "Pausar en modo ausente", "Pauze bij afwezigheid"],
  excluded: ["Away excluded", "Absence ignor\xE9e", "Abwesenheit ignorieren", "Ignorar modo ausente", "Afwezigheid negeren"],
  // Short editor captions. The tooltips and dialogs retain the full wording.
  includedShort: ["Away included", "Absence : pause", "Abwesend: Pause", "Ausente: pausa", "Afwezig: pauze"],
  excludedShort: ["Away excluded", "Absence ignor\xE9e", "Abwesend: normal", "Ausente: normal", "Afwezig: normaal"],
  manualShort: ["Manual Activation", "Manuel", "Manuell", "Manual", "Handmatig"],
  awayPaused: ["Away active \u2014 normal transitions are suspended.", "Mode absence actif : les actions habituelles sont suspendues.", "Abwesenheitsmodus aktiv \u2013 regul\xE4re Aktionen sind ausgesetzt.", "Modo ausente activo: las acciones habituales est\xE1n suspendidas.", "Afwezigheidsmodus actief: normale acties zijn onderbroken."],
  awayHelp: ["Starts now. Choose when normal scheduling resumes.", "Le mode s\u2019active maintenant. Choisissez quand reprendre les programmes.", "Beginnt jetzt. W\xE4hle, wann die Zeitpl\xE4ne fortgesetzt werden.", "Empieza ahora. Elige cu\xE1ndo se reanuda la programaci\xF3n habitual.", "Begint nu. Kies wanneer de normale planning wordt hervat."],
  awayNow: ["Away now", "Absent maintenant", "Jetzt abwesend", "Ausente ahora", "Nu afwezig"],
  now: ["Now", "Maintenant", "Jetzt", "Ahora", "Nu"],
  untilOff: ["Until I turn it off", "Jusqu\u2019\xE0 d\xE9sactivation manuelle", "Bis ich den Modus ausschalte", "Hasta que lo desactive", "Tot ik dit uitschakel"],
  awayUntil: ["Away until", "Absent jusqu\u2019\xE0", "Abwesend bis", "Ausente hasta", "Afwezig tot"],
  until: ["Until\u2026", "Jusqu\u2019au\u2026", "Bis\u2026", "Hasta\u2026", "Tot\u2026"],
  autoReturn: ["Return automatically", "Reprise automatique", "Automatisch fortsetzen", "Reanudar autom\xE1ticamente", "Automatisch hervatten"],
  returnTime: ["Return date and time", "Date et heure de retour", "Datum und Uhrzeit der R\xFCckkehr", "Fecha y hora de regreso", "Datum en tijd van terugkomst"],
  awayReturn: ["Away return date and time", "Date et heure de fin du mode absence", "Ende der Abwesenheit: Datum und Uhrzeit", "Fecha y hora de fin del modo ausente", "Einde afwezigheid: datum en tijd"],
  timezone: ["Times use {zone}.", "Fuseau horaire : {zone}.", "Zeitzone: {zone}.", "Zona horaria: {zone}.", "Tijdzone: {zone}."],
  turnOff: ["Turn Away off", "D\xE9sactiver le mode absence", "Abwesenheit beenden", "Desactivar modo ausente", "Afwezigheid uitschakelen"],
  updateAway: ["Update Away", "Modifier l\u2019absence", "Abwesenheit aktualisieren", "Actualizar ausencia", "Afwezigheid bijwerken"],
  enableAway: ["Enable Away", "Activer le mode absence", "Abwesenheit aktivieren", "Activar modo ausente", "Afwezigheid inschakelen"],
  settingAway: ["Setting Away\u2026", "Activation du mode absence\u2026", "Abwesenheit wird eingestellt\u2026", "Configurando el modo ausente\u2026", "Afwezigheid wordt ingesteld\u2026"],
  resuming: ["Resuming active schedules\u2026", "Reprise des programmes actifs\u2026", "Aktive Zeitpl\xE4ne werden fortgesetzt\u2026", "Reanudando horarios activos\u2026", "Actieve schema\u2019s worden hervat\u2026"],
  manual: ["Manual Activation", "Activation manuelle", "Manuelle Aktivierung", "Activaci\xF3n manual", "Handmatig activeren"],
  activateNow: ["Activate Now", "Activer maintenant", "Jetzt aktivieren", "Activar ahora", "Nu activeren"],
  activateName: ["Activate Now: {name}", "Activer maintenant : {name}", "Jetzt aktivieren: {name}", "Activar ahora: {name}", "Nu activeren: {name}"],
  activate: ["Activate", "Activer", "Aktivieren", "Activar", "Activeren"],
  remaining: ["{time} remaining.", "Temps restant : {time}.", "Restzeit: {time}.", "Tiempo restante: {time}.", "Nog {time}."],
  endManual: ["Press to end manual activation.", "Appuyez pour arr\xEAter l\u2019activation manuelle.", "Dr\xFCcken, um die manuelle Aktivierung zu beenden.", "Pulsa para finalizar la activaci\xF3n manual.", "Druk om de handmatige activering te be\xEBindigen."],
  endHint: ["{time} remaining \xB7 End manual activation", "Temps restant : {time} \xB7 Arr\xEAter l\u2019activation manuelle", "Restzeit: {time} \xB7 Manuelle Aktivierung beenden", "Quedan {time} \xB7 Finalizar activaci\xF3n manual", "Nog {time} \xB7 Handmatige activering be\xEBindigen"],
  denied: ["You do not have permission to control this schedule", "Vous n\u2019avez pas l\u2019autorisation de commander ce programme", "Du darfst diesen Zeitplan nicht steuern", "No tienes permiso para controlar este horario", "Je hebt geen toestemming om dit schema te bedienen"],
  enableFirst: ["Enable this schedule first", "Activez d\u2019abord ce programme", "Aktiviere zuerst diesen Zeitplan", "Primero habilita este horario", "Schakel eerst dit schema in"],
  suspended: ["This schedule is suspended by Away", "Le mode absence suspend ce programme", "Dieser Zeitplan ist wegen Abwesenheit ausgesetzt", "El modo ausente ha suspendido este horario", "Dit schema is onderbroken wegens afwezigheid"],
  alreadyActive: ["Schedule active already, this feature is to activate a schedule that is not active", "Ce programme est d\xE9j\xE0 actif. Seuls les programmes inactifs peuvent \xEAtre lanc\xE9s manuellement.", "Dieser Zeitplan ist bereits aktiv. Nur inaktive Zeitpl\xE4ne lassen sich manuell starten.", "Este horario ya est\xE1 activo. Solo puedes iniciar manualmente un horario inactivo.", "Dit schema is al actief. Je kunt alleen een inactief schema handmatig starten."],
  duration: ["Default duration", "Dur\xE9e par d\xE9faut", "Standarddauer", "Duraci\xF3n predeterminada", "Standaardduur"],
  activateFor: ["Activate for", "Activer pendant", "Aktivieren f\xFCr", "Activar durante", "Activeren voor"],
  off: ["Off", "D\xE9sactiv\xE9e", "Aus", "Desactivada", "Uit"],
  prompt: ["Selectable on activation", "Choisir \xE0 l\u2019activation", "Beim Aktivieren ausw\xE4hlen", "Elegir al activar", "Kiezen bij activering"],
  minutes: ["{n}m", "{n} min", "{n} Min.", "{n} min", "{n} min"],
  hoursShort: ["{n}h", "{n}h", "{n}h", "{n}h", "{n}u"],
  minutesShort: ["{n}m", "{n}m", "{n}m", "{n}m", "{n}m"],
  // Entity editor and predefined HA states (never custom options or text)
  entity: ["Entity", "Entit\xE9", "Entit\xE4t", "Entidad", "Entiteit"],
  addEntity: ["Add entity", "Ajouter une entit\xE9", "Entit\xE4t hinzuf\xFCgen", "A\xF1adir entidad", "Entiteit toevoegen"],
  loadingEntities: ["Loading entities\u2026", "Chargement des entit\xE9s\u2026", "Entit\xE4ten werden geladen\u2026", "Cargando entidades\u2026", "Entiteiten laden\u2026"],
  noEntities: ["No more supported entities are available.", "Aucune autre entit\xE9 compatible n\u2019est disponible.", "Keine weiteren unterst\xFCtzten Entit\xE4ten verf\xFCgbar.", "No hay m\xE1s entidades compatibles disponibles.", "Er zijn geen andere ondersteunde entiteiten beschikbaar."],
  clearEntity: ["Clear selection", "Effacer la s\xE9lection", "Auswahl l\xF6schen", "Borrar selecci\xF3n", "Selectie wissen"],
  entityType: ["Entity type", "Type d\u2019entit\xE9", "Entit\xE4tstyp", "Tipo de entidad", "Entiteitstype"],
  area: ["Area", "Pi\xE8ce", "Bereich", "\xC1rea", "Ruimte"],
  all: ["All", "Tous", "Alle", "Todos", "Alle"],
  filterBy: ["Filter by", "Filtrer par", "Filtern nach", "Filtrar por", "Filteren op"],
  allAreaChoices: ["All areas", "Toutes les pi\xE8ces", "Alle Bereiche", "Todas las \xE1reas", "Alle ruimtes"],
  allTypeChoices: ["All types", "Tous les types", "Alle Typen", "Todos los tipos", "Alle typen"],
  noEntityMatches: ["No available entities match these filters.", "Aucune entit\xE9 disponible ne correspond \xE0 ces filtres.", "Keine verf\xFCgbare Entit\xE4t entspricht diesen Filtern.", "Ninguna entidad disponible coincide con estos filtros.", "Geen beschikbare entiteiten voldoen aan deze filters."],
  entityFilteredOut: ["Selection cleared: the entity no longer matches.", "S\xE9lection effac\xE9e : l\u2019entit\xE9 ne correspond plus aux filtres.", "Auswahl aufgehoben: Die Entit\xE4t passt nicht mehr zu den Filtern.", "Se ha borrado la selecci\xF3n porque la entidad ya no coincide.", "Selectie gewist: de entiteit voldoet niet meer aan de filters."],
  removeEntity: ["Remove entity from section", "Retirer l\u2019entit\xE9 du programme", "Entit\xE4t aus dem Zeitplan entfernen", "Quitar entidad del horario", "Entiteit uit schema verwijderen"],
  remove: ["Remove {name}", "Retirer {name}", "{name} entfernen", "Quitar {name}", "{name} verwijderen"],
  confirmEntity: ["Remove this entity on Save?", "Retirer cette entit\xE9 lors de l\u2019enregistrement ?", "Diese Entit\xE4t beim Speichern entfernen?", "\xBFQuitar esta entidad al guardar?", "Deze entiteit verwijderen bij het opslaan?"],
  entitiesOne: ["{count} entity", "{count} entit\xE9", "{count} Entit\xE4t", "{count} entidad", "{count} entiteit"],
  entitiesOther: ["{count} entities", "{count} entit\xE9s", "{count} Entit\xE4ten", "{count} entidades", "{count} entiteiten"],
  entities: ["{name} entities", "Entit\xE9s de {name}", "Entit\xE4ten von {name}", "Entidades de {name}", "Entiteiten van {name}"],
  scrollUp: ["Scroll {name} entities up", "Faire d\xE9filer les entit\xE9s de {name} vers le haut", "Entit\xE4ten von {name} nach oben scrollen", "Desplazar hacia arriba las entidades de {name}", "Omhoog scrollen door entiteiten van {name}"],
  scrollDown: ["Scroll {name} entities down", "Faire d\xE9filer les entit\xE9s de {name} vers le bas", "Entit\xE4ten von {name} nach unten scrollen", "Desplazar hacia abajo las entidades de {name}", "Omlaag scrollen door entiteiten van {name}"],
  search: ["Search", "Rechercher", "Suche", "Buscar", "Zoeken"],
  searchEntities: ["Search entities", "Rechercher des entit\xE9s", "Entit\xE4ten suchen", "Buscar entidades", "Entiteiten zoeken"],
  unavailable: ["Unavailable", "Indisponible", "Nicht verf\xFCgbar", "No disponible", "Niet beschikbaar"],
  cached: ["Unavailable \xB7 cached settings", "Indisponible \xB7 r\xE9glages m\xE9moris\xE9s", "Nicht verf\xFCgbar \xB7 gespeicherte Einstellungen", "No disponible \xB7 ajustes en cach\xE9", "Niet beschikbaar \xB7 opgeslagen instellingen"],
  temperature: ["Edit temperature", "Modifier la temp\xE9rature", "Temperatur \xE4ndern", "Editar temperatura", "Temperatuur wijzigen"],
  target: ["Target", "Consigne", "Solltemperatur", "Temperatura objetivo", "Streeftemperatuur"],
  setback: ["Setback", "Temp\xE9rature r\xE9duite", "Absenktemperatur", "Temperatura reducida", "Verlaagde temperatuur"],
  shared: ["Shared setback", "Temp\xE9rature r\xE9duite partag\xE9e", "Gemeinsame Absenktemperatur", "Temperatura reducida compartida", "Gedeelde verlaagde temperatuur"],
  forEntity: ["{label} for {name}", "{label} pour {name}", "{label} f\xFCr {name}", "{label} de {name}", "{label} voor {name}"],
  share: ["Share setback across schedules", "Partager la temp\xE9rature r\xE9duite entre les programmes", "Absenktemperatur f\xFCr mehrere Zeitpl\xE4ne verwenden", "Compartir la temperatura reducida entre horarios", "Verlaagde temperatuur delen tussen schema\u2019s"],
  sharedHelp: ["Changes apply to schedules that opt in.", "Les modifications s\u2019appliquent aux programmes qui partagent cette valeur.", "\xC4nderungen gelten f\xFCr alle Zeitpl\xE4ne, die diesen Wert teilen.", "Los cambios se aplican a los horarios que comparten este valor.", "Wijzigingen gelden voor alle schema\u2019s die deze waarde delen."],
  localHelp: ["Only this schedule.", "Uniquement ce programme.", "Nur dieser Zeitplan.", "Solo este horario.", "Alleen dit schema."],
  range: ["Range {min}\u2013{max}; step {step}. Unavailable devices use cached capabilities.", "Plage : {min}\u2013{max} ; pas : {step}. Pour les appareils indisponibles, les caract\xE9ristiques m\xE9moris\xE9es sont utilis\xE9es.", "Bereich {min}\u2013{max}, Schrittweite {step}. F\xFCr nicht verf\xFCgbare Ger\xE4te gelten die gespeicherten Ger\xE4teeigenschaften.", "Intervalo {min}\u2013{max}; incremento {step}. Para los dispositivos no disponibles se usan las capacidades guardadas.", "Bereik {min}\u2013{max}; stapgrootte {step}. Voor niet-beschikbare apparaten worden de opgeslagen mogelijkheden gebruikt."],
  state: ["Edit state", "Modifier l\u2019\xE9tat", "Zustand \xE4ndern", "Editar estado", "Toestand wijzigen"],
  startState: ["Start state", "\xC9tat initial", "Startzustand", "Estado inicial", "Begintoestand"],
  stopState: ["Stop state", "\xC9tat final", "Endzustand", "Estado final", "Eindtoestand"],
  choose: ["Choose a state", "Choisir un \xE9tat", "Zustand ausw\xE4hlen", "Elegir estado", "Kies een toestand"],
  blank: ["(Empty)", "(Vide)", "(Leer)", "(Vac\xEDo)", "(Leeg)"],
  onState: ["ON", "MARCHE", "EIN", "ENCENDIDO", "AAN"],
  offState: ["OFF", "ARR\xCAT", "AUS", "APAGADO", "UIT"],
  open: ["open", "ouvert", "offen", "abierto", "open"],
  closed: ["closed", "ferm\xE9", "geschlossen", "cerrado", "dicht"],
  locked: ["locked", "verrouill\xE9", "verriegelt", "bloqueado", "vergrendeld"],
  unlocked: ["unlocked", "d\xE9verrouill\xE9", "entriegelt", "desbloqueado", "ontgrendeld"],
  active: ["active", "actif", "aktiv", "activo", "actief"],
  paused: ["paused", "en pause", "pausiert", "en pausa", "gepauzeerd"],
  idle: ["idle", "au repos", "inaktiv", "en reposo", "inactief"],
  cleaning: ["cleaning", "nettoyage", "Reinigung", "limpiando", "reinigen"],
  mowing: ["mowing", "tonte", "M\xE4hen", "segando", "maaien"],
  docked: ["docked", "\xE0 la base", "angedockt", "en la base", "op station"],
  playing: ["playing", "lecture", "Wiedergabe", "reproduciendo", "afspelen"],
  armed_home: ["Armed (home)", "arm\xE9 (pr\xE9sence)", "scharf (anwesend)", "armada en casa", "ingeschakeld (thuis)"],
  armed_away: ["Armed (away)", "arm\xE9 (absence)", "scharf (abwesend)", "armada fuera de casa", "ingeschakeld (afwezig)"],
  armed_night: ["Armed (night)", "arm\xE9 (nuit)", "scharf (Nacht)", "armada de noche", "ingeschakeld (nacht)"],
  armed_vacation: ["Armed (holiday)", "arm\xE9 (vacances)", "scharf (Urlaub)", "armada en vacaciones", "ingeschakeld (vakantie)"],
  armed_custom_bypass: ["Armed (custom bypass)", "arm\xE9 (exclusions personnalis\xE9es)", "scharf (benutzerdefinierte Ausnahmen)", "armada con exclusiones personalizadas", "ingeschakeld (eigen uitzonderingen)"],
  disarmed: ["disarmed", "d\xE9sarm\xE9", "unscharf", "desarmada", "uitgeschakeld"]
};

// src/time-messages.ts
var timeMessages = {
  timedDisable: ["Disabled until\u2026", "D\xE9sactiv\xE9 jusqu\u2019au\u2026", "Deaktiviert bis\u2026", "Desactivado hasta\u2026", "Uitgeschakeld tot\u2026"],
  scheduleDays: ["Schedule days", "Jours du programme", "Zeitplantage", "D\xEDas del horario", "Schemadagen"],
  noDay: ["{day}: No schedule", "{day} : aucun programme", "{day}: Kein Zeitplan", "{day}: sin horario", "{day}: geen schema"],
  currentDay: ["Show current {day} sub-schedule", "Afficher le sous-programme actuel du {day}", "Aktuellen Teilzeitplan f\xFCr {day} anzeigen", "Mostrar el subhorario actual del {day}", "Huidig deelschema voor {day} tonen"],
  previewDay: ["Preview {day} sub-schedule", "Aper\xE7u du sous-programme du {day}", "Vorschau des Teilzeitplans f\xFCr {day}", "Vista previa del subhorario del {day}", "Voorbeeld van deelschema voor {day}"],
  disabledSuffix: [", disabled", ", d\xE9sactiv\xE9", ", deaktiviert", ", desactivado", ", uitgeschakeld"],
  choosePreview: ["Choose a sub-schedule to preview", "Choisir un sous-programme \xE0 pr\xE9visualiser", "Teilzeitplan f\xFCr die Vorschau ausw\xE4hlen", "Elegir un subhorario para la vista previa", "Deelschema voor voorbeeld kiezen"],
  chooseCurrent: ["Choose preview sub-schedule; current {name}", "Choisir un aper\xE7u ; sous-programme actuel : {name}", "Teilzeitplan f\xFCr Vorschau ausw\xE4hlen; aktuell: {name}", "Elegir subhorario para vista previa; actual: {name}", "Deelschema kiezen voor voorbeeld; huidig: {name}"],
  chooseOther: ["Choose preview sub-schedule; preview {name}", "Choisir un aper\xE7u ; aper\xE7u de {name}", "Teilzeitplan f\xFCr Vorschau ausw\xE4hlen; Vorschau: {name}", "Elegir subhorario para vista previa; vista previa: {name}", "Deelschema kiezen voor voorbeeld; voorbeeld: {name}"],
  preview: ["Preview sub-schedule", "Aper\xE7u du sous-programme", "Teilzeitplan-Vorschau", "Vista previa del subhorario", "Voorbeeld deelschema"],
  current: ["Current", "Actuel", "Aktuell", "Actual", "Huidig"],
  noMore: ["No other sub-schedules.", "Aucun autre sous-programme.", "Keine weiteren Teilzeitpl\xE4ne.", "No hay m\xE1s subhorarios.", "Geen andere deelschema\u2019s."],
  disabledUntil: ["Disabled until {date}", "D\xE9sactiv\xE9 jusqu\u2019au {date}", "Deaktiviert bis {date}", "Desactivado hasta {date}", "Uitgeschakeld tot {date}"],
  readOnly: ["Selected one-off weekdays are read-only", "Les jours d\u2019une plage ponctuelle d\xE9j\xE0 planifi\xE9e ne sont plus modifiables", "Die Wochentage des festgelegten einmaligen Zeitfensters sind schreibgesch\xFCtzt", "No se pueden cambiar los d\xEDas de una franja \xFAnica ya programada", "De gekozen dagen van een vastgelegd eenmalig tijdvak zijn alleen-lezen"],
  assigned: ["Assigned to sub-schedule {n}", "Attribu\xE9 au sous-programme {n}", "Teilzeitplan {n} zugewiesen", "Asignado al subhorario {n}", "Toegewezen aan deelschema {n}"],
  chooseSub: ["Choose sub-schedule", "Choisir un sous-programme", "Teilzeitplan ausw\xE4hlen", "Elegir subhorario", "Deelschema kiezen"],
  noDays: ["No days yet", "Aucun jour s\xE9lectionn\xE9", "Noch keine Tage", "Sin d\xEDas seleccionados", "Nog geen dagen"],
  addSub: ["Add sub-schedule", "Ajouter un sous-programme", "Teilzeitplan hinzuf\xFCgen", "A\xF1adir subhorario", "Deelschema toevoegen"],
  enableSub: ["Enable sub-schedule", "Activer le sous-programme", "Teilzeitplan aktivieren", "Activar subhorario", "Deelschema inschakelen"],
  disableSub: ["Disable sub-schedule", "D\xE9sactiver le sous-programme", "Teilzeitplan deaktivieren", "Desactivar subhorario", "Deelschema uitschakelen"],
  deleteSub: ["Delete sub-schedule", "Supprimer le sous-programme", "Teilzeitplan l\xF6schen", "Eliminar subhorario", "Deelschema verwijderen"],
  confirmSub: ["Delete this sub-schedule on Save?", "Supprimer ce sous-programme lors de l\u2019enregistrement ?", "Diesen Teilzeitplan beim Speichern l\xF6schen?", "\xBFEliminar este subhorario al guardar?", "Dit deelschema verwijderen bij het opslaan?"],
  subOptional: ["Sub-schedule name (optional)", "Nom du sous-programme (facultatif)", "Name des Teilzeitplans (optional)", "Nombre del subhorario (opcional)", "Naam deelschema (optioneel)"],
  subName: ["Sub-schedule name", "Nom du sous-programme", "Name des Teilzeitplans", "Nombre del subhorario", "Naam deelschema"],
  subNumber: ["Sub-schedule {n}", "Sous-programme {n}", "Teilzeitplan {n}", "Subhorario {n}", "Deelschema {n}"],
  subs: ["Sub-schedules", "Sous-programmes", "Teilzeitpl\xE4ne", "Subhorarios", "Deelschema\u2019s"],
  subStatus: ["Sub-schedule status", "\xC9tat du sous-programme", "Status des Teilzeitplans", "Estado del subhorario", "Status deelschema"],
  subHelp: ["Disabled sub-schedules skip all band transitions and leave devices unchanged. Apply, then Save.", "Un sous-programme d\xE9sactiv\xE9 ignore toutes ses plages et laisse les appareils en l\u2019\xE9tat. Cliquez sur Appliquer, puis sur Enregistrer.", "Deaktivierte Teilzeitpl\xE4ne \xFCberspringen alle Schaltzeiten und lassen die Ger\xE4te unver\xE4ndert. Erst \xFCbernehmen, dann speichern.", "Los subhorarios desactivados omiten todas las acciones de sus franjas y dejan los dispositivos como est\xE1n. Pulsa Aplicar y luego Guardar.", "Uitgeschakelde deelschema\u2019s slaan alle schakelmomenten over en laten apparaten ongemoeid. Kies Toepassen en daarna Opslaan."],
  band: ["Time band", "Plage horaire", "Zeitfenster", "Franja horaria", "Tijdvak"],
  addBand: ["Add time band", "Ajouter une plage horaire", "Zeitfenster hinzuf\xFCgen", "A\xF1adir franja horaria", "Tijdvak toevoegen"],
  deleteBand: ["Delete time band", "Supprimer la plage horaire", "Zeitfenster l\xF6schen", "Eliminar franja horaria", "Tijdvak verwijderen"],
  confirmBand: ["Delete time band {start}\u2013{stop}? The change takes effect on Save.", "Supprimer la plage {start}\u2013{stop} ? La modification prendra effet lors de l\u2019enregistrement.", "Zeitfenster {start}\u2013{stop} l\xF6schen? Die \xC4nderung wird beim Speichern wirksam.", "\xBFEliminar la franja {start}\u2013{stop}? El cambio se aplicar\xE1 al guardar.", "Tijdvak {start}\u2013{stop} verwijderen? Dit wordt pas doorgevoerd bij het opslaan."],
  start: ["Start", "D\xE9but", "Start", "Inicio", "Start"],
  stop: ["Stop", "Fin", "Stopp", "Fin", "Stop"],
  time: ["{label} time", "Heure : {label}", "{label}zeit", "Hora de {label}", "{label}tijd"],
  hour: ["{label} hour", "{label} : heures", "{label}: Stunde", "Hora de {label}", "{label}: uur"],
  minute: ["{label} minute", "{label} : minutes", "{label}: Minute", "Minuto de {label}", "{label}: minuut"],
  solar: ["Solar event", "\xC9v\xE9nement solaire", "Sonnenereignis", "Evento solar", "Zonmoment"],
  solarLabel: ["{label} solar event", "{label} : \xE9v\xE9nement solaire", "{label}: Sonnenereignis", "Evento solar de {label}", "{label}: zonmoment"],
  sunrise: ["Sunrise", "Lever du soleil", "Sonnenaufgang", "Salida del sol", "Zonsopkomst"],
  sunset: ["Sunset", "Coucher du soleil", "Sonnenuntergang", "Puesta del sol", "Zonsondergang"],
  dawn: ["Dawn", "Aube", "Morgend\xE4mmerung", "Alba", "Dageraad"],
  dusk: ["Dusk", "Cr\xE9puscule", "Abendd\xE4mmerung", "Anochecer", "Avondschemering"],
  noon: ["Solar noon", "Midi solaire", "Sonnenh\xF6chststand", "Mediod\xEDa solar", "Zonnemiddag"],
  midnight: ["Solar midnight", "Minuit solaire", "Sonnentiefststand", "Medianoche solar", "Zonnemiddernacht"],
  before: ["(previous day)", "(veille)", "(Vortag)", "(d\xEDa anterior)", "(vorige dag)"],
  after: ["(next day)", "(lendemain)", "(Folgetag)", "(d\xEDa siguiente)", "(volgende dag)"],
  offset: ["Offset (minutes)", "D\xE9calage (minutes)", "Versatz (Minuten)", "Desfase (minutos)", "Verschuiving (minuten)"],
  offsetLabel: ["{label} offset minutes", "{label} : d\xE9calage en minutes", "{label}: Versatz in Minuten", "Desfase de {label} en minutos", "{label}: verschuiving in minuten"],
  resolved: ["{label} resolved time", "{label} : heure calcul\xE9e", "{label}: berechnete Zeit", "Hora calculada de {label}", "{label}: berekende tijd"],
  bandTimeLabel: ["{label} band time", "{label} : heure de la plage", "{label}: Zeit im Zeitfenster", "Hora de {label} de la franja", "{label}: tijd in het tijdvak"],
  bandTime: ["Band time: {time}", "Heure de la plage : {time}", "Zeit im Zeitfenster: {time}", "Hora de la franja: {time}", "Tijd in tijdvak: {time}"],
  matches: ["Stop matches start", "Fin identique au d\xE9but", "Stopp entspricht Start", "El fin coincide con el inicio", "Stop valt samen met start"],
  timesFor: ["Times for {date}", "Horaires du {date}", "Zeiten f\xFCr {date}", "Horas del {date}", "Tijden voor {date}"],
  bandHelp: ["Five-minute steps. Stop 23:59 means midnight.", "Par pas de cinq minutes. Une fin \xE0 23:59 correspond \xE0 minuit.", "In F\xFCnf-Minuten-Schritten. Stopp um 23:59 steht f\xFCr Mitternacht.", "Intervalos de cinco minutos. Finalizar a las 23:59 equivale a medianoche.", "Stappen van vijf minuten. Stop om 23:59 betekent middernacht."],
  bandStatus: ["Band status", "\xC9tat de la plage", "Status des Zeitfensters", "Estado de la franja", "Status tijdvak"],
  disableFor: ["Disable for", "Dur\xE9e de d\xE9sactivation", "Dauer der Deaktivierung", "Duraci\xF3n de la desactivaci\xF3n", "Duur van uitschakeling"],
  permanent: ["Permanent", "Permanente", "Dauerhaft", "Permanente", "Permanent"],
  permanently: ["Disabled permanently", "D\xE9sactiv\xE9 sans limite de dur\xE9e", "Dauerhaft deaktiviert", "Desactivado indefinidamente", "Permanent uitgeschakeld"],
  reenable: ["Re-enable date and time", "Date et heure de r\xE9activation", "Datum und Uhrzeit der Reaktivierung", "Fecha y hora de reactivaci\xF3n", "Datum en tijd van herinschakeling"],
  bandStatusHelp: ["Disabled bands are skipped. Enabling an active band runs its start settings. Apply, then Save.", "Les plages d\xE9sactiv\xE9es sont ignor\xE9es. R\xE9activer une plage en cours applique ses valeurs de d\xE9but. Cliquez sur Appliquer, puis sur Enregistrer.", "Deaktivierte Zeitfenster werden \xFCbersprungen. Beim Aktivieren eines laufenden Zeitfensters gelten sofort die Startwerte. Erst \xFCbernehmen, dann speichern.", "Se omiten las franjas desactivadas. Al activar una franja en curso se aplican sus valores iniciales. Pulsa Aplicar y luego Guardar.", "Uitgeschakelde tijdvakken worden overgeslagen. Bij inschakeling van een lopend tijdvak gelden meteen de startwaarden. Kies Toepassen en daarna Opslaan."],
  daily: ["Daily schedule, 00:00 to end of day midnight", "Programme de la journ\xE9e, de 00:00 \xE0 minuit", "Tagesplan von 00:00 Uhr bis Mitternacht", "Horario diario, de las 00:00 a medianoche", "Dagschema, van 00:00 tot middernacht"],
  onceBand: ["One-off time band", "Plage horaire ponctuelle", "Einmaliges Zeitfenster", "Franja de una sola vez", "Eenmalig tijdvak"],
  solarEdit: ["Edit unavailable dynamic time band", "Modifier la plage solaire indisponible", "Nicht verf\xFCgbares dynamisches Zeitfenster bearbeiten", "Editar franja din\xE1mica no disponible", "Niet-beschikbaar dynamisch tijdvak bewerken"],
  noSolar: ["Solar event unavailable", "\xC9v\xE9nement solaire indisponible", "Sonnenereignis nicht verf\xFCgbar", "Evento solar no disponible", "Zonmoment niet beschikbaar"],
  targetStart: ["Target start", "D\xE9but de la consigne", "Start des Sollwerts", "Inicio del valor objetivo", "Start streefwaarde"],
  setbackStop: ["Setback stop", "Fin et retour \xE0 la valeur r\xE9duite", "Stopp und Absenkung", "Fin y reducci\xF3n", "Stop en verlaging"],
  endDay: ["End of day / midnight", "Fin de journ\xE9e / minuit", "Tagesende / Mitternacht", "Fin del d\xEDa / medianoche", "Einde dag / middernacht"],
  editKeys: ["Enter edits, Delete removes band, arrows adjust five minutes.", "Entr\xE9e pour modifier, Suppr pour supprimer la plage, fl\xE8ches pour ajuster de cinq minutes.", "Eingabe zum Bearbeiten, Entf zum L\xF6schen, Pfeiltasten zum Verschieben um f\xFCnf Minuten.", "Intro para editar, Supr para eliminar la franja y flechas para ajustar cinco minutos.", "Enter om te bewerken, Delete om het tijdvak te verwijderen, pijltjes om vijf minuten te verschuiven."],
  selectKeys: ["Select to bring forward. Tab selects overlapping markers.", "S\xE9lectionnez pour placer au premier plan. Tab permet de parcourir les rep\xE8res superpos\xE9s.", "Zum Hervorheben ausw\xE4hlen. Mit Tab zwischen \xFCberlappenden Markierungen wechseln.", "Selecciona para traer al frente. Usa Tab para recorrer los marcadores superpuestos.", "Selecteer om naar voren te halen. Gebruik Tab voor overlappende markeringen."],
  currentTime: ["Current time {time}", "Heure actuelle : {time}", "Aktuelle Uhrzeit: {time}", "Hora actual: {time}", "Huidige tijd: {time}"],
  editTimes: ["Edit times", "Modifier les horaires", "Zeiten bearbeiten", "Editar horas", "Tijden wijzigen"],
  deleteMarker: ["Delete band\u2026", "Supprimer la plage\u2026", "Zeitfenster l\xF6schen\u2026", "Eliminar franja\u2026", "Tijdvak verwijderen\u2026"]
};

// src/validation-messages.ts
var validationMessages = {
  admin: ["Administrator required", "Droits d\u2019administration requis", "Administratorrechte erforderlich", "Se requieren permisos de administrador", "Beheerdersrechten vereist"],
  setup: ["Set up Visual Scheduler first", "Configurez d\u2019abord Visual Scheduler", "Richte zuerst Visual Scheduler ein", "Configura primero Visual Scheduler", "Stel eerst Visual Scheduler in"],
  unloaded: ["Integration unloaded", "Int\xE9gration d\xE9charg\xE9e", "Integration entladen", "La integraci\xF3n se ha descargado de la memoria", "Integratie niet geladen"],
  unknownSchedule: ["Unknown section", "Programme introuvable", "Zeitplan nicht gefunden", "Horario desconocido", "Onbekend schema"],
  unknownBand: ["Unknown band", "Plage introuvable", "Zeitfenster nicht gefunden", "Franja desconocida", "Onbekend tijdvak"],
  pending: ["Entity unavailable; newest transition is pending", "Entit\xE9 indisponible ; la derni\xE8re action est en attente", "Entit\xE4t nicht verf\xFCgbar; die letzte Aktion steht noch aus", "Entidad no disponible; la \xFAltima acci\xF3n est\xE1 pendiente", "Entiteit niet beschikbaar; de laatste actie staat nog in de wachtrij"],
  unitChanged: ["Entity unit changed; choose the state value again", "L\u2019unit\xE9 de l\u2019entit\xE9 a chang\xE9. Choisissez \xE0 nouveau la valeur.", "Die Einheit hat sich ge\xE4ndert. W\xE4hle den Wert erneut.", "La unidad ha cambiado. Vuelve a elegir el valor.", "De eenheid is gewijzigd. Kies de waarde opnieuw."],
  unavailableEntity: ["New entity must be available and supported", "La nouvelle entit\xE9 doit \xEAtre disponible et prise en charge.", "Die neue Entit\xE4t muss verf\xFCgbar sein und unterst\xFCtzt werden.", "La nueva entidad debe estar disponible y ser compatible.", "De nieuwe entiteit moet beschikbaar zijn en ondersteund worden."],
  unsupportedState: ["Entity has no supported state-setting action", "Aucune action prise en charge ne permet de modifier l\u2019\xE9tat de l\u2019entit\xE9.", "F\xFCr diese Entit\xE4t gibt es keine unterst\xFCtzte Aktion zum \xC4ndern des Zustands.", "La entidad no admite acciones para cambiar su estado.", "De entiteit ondersteunt geen actie om de toestand in te stellen."],
  unsupportedTemp: ["Device cannot accept a single target temperature", "L\u2019appareil n\u2019accepte pas de consigne de temp\xE9rature unique.", "Das Ger\xE4t unterst\xFCtzt keine einzelne Solltemperatur.", "El dispositivo no admite una \xFAnica temperatura objetivo.", "Het apparaat ondersteunt geen afzonderlijke streeftemperatuur."],
  numberStep: ["Value must follow the entity's limits and increments", "La valeur doit respecter les limites et le pas de l\u2019entit\xE9.", "Der Wert muss den Grenzen und der Schrittweite der Entit\xE4t entsprechen.", "El valor debe respetar los l\xEDmites y los incrementos de la entidad.", "De waarde moet binnen de grenzen en stapgrootte van de entiteit passen."],
  tempRange: ["Must be between {min} and {max} {unit}", "La valeur doit \xEAtre comprise entre {min} et {max} {unit}.", "Der Wert muss zwischen {min} und {max} {unit} liegen.", "El valor debe estar entre {min} y {max} {unit}.", "De waarde moet tussen {min} en {max} {unit} liggen."],
  tempStep: ["Must follow {step} increments from {min}; unit conversion may require correction", "Utilisez un pas de {step} \xE0 partir de {min}. V\xE9rifiez la conversion des unit\xE9s.", "Verwende Schritte von {step} ab {min}. Pr\xFCfe die Einheitenumrechnung.", "Usa incrementos de {step} a partir de {min}. Revisa la conversi\xF3n de unidades.", "Gebruik stappen van {step} vanaf {min}. Controleer de omrekening van de eenheid."],
  textLength: ["Text length is outside the supported limits", "La longueur du texte d\xE9passe les limites autoris\xE9es.", "Die Textl\xE4nge liegt au\xDFerhalb des zul\xE4ssigen Bereichs.", "La longitud del texto est\xE1 fuera de los l\xEDmites admitidos.", "De tekstlengte valt buiten de toegestane grenzen."],
  textPattern: ["Text does not match the entity's pattern", "Le texte ne respecte pas le format exig\xE9 par l\u2019entit\xE9.", "Der Text entspricht nicht dem Muster der Entit\xE4t.", "El texto no coincide con el patr\xF3n de la entidad.", "De tekst voldoet niet aan het patroon van de entiteit."],
  pattern: ["Entity advertises an invalid text pattern", "Le format de texte fourni par l\u2019entit\xE9 est invalide.", "Die Entit\xE4t meldet ein ung\xFCltiges Textmuster.", "La entidad indica un patr\xF3n de texto no v\xE1lido.", "De entiteit geeft een ongeldig tekstpatroon door."],
  dateTime: ["Choose a valid date/time state", "Choisissez une date ou une heure valide.", "W\xE4hle ein g\xFCltiges Datum oder eine g\xFCltige Uhrzeit.", "Elige una fecha u hora v\xE1lida.", "Kies een geldige datum of tijd."],
  future: ["Return time must be in the future", "Choisissez une date et une heure \xE0 venir.", "W\xE4hle einen Zeitpunkt in der Zukunft.", "Elige una fecha y hora futuras.", "Kies een tijdstip in de toekomst."],
  missingTime: ["This time does not exist in Home Assistant's timezone", "Cette heure n\u2019existe pas dans le fuseau horaire de Home Assistant.", "Diese Uhrzeit existiert in der Zeitzone von Home Assistant nicht.", "Esta hora no existe en la zona horaria de Home Assistant.", "Deze tijd bestaat niet in de tijdzone van Home Assistant."],
  durationRange: ["Choose 15\u2013360 minutes in 15-minute increments", "Choisissez entre 15 et 360 minutes par pas de 15 minutes.", "W\xE4hle 15 bis 360 Minuten in Schritten von 15 Minuten.", "Elige entre 15 y 360 minutos en intervalos de 15 minutos.", "Kies 15 tot 360 minuten in stappen van 15 minuten."],
  fixed: ["This schedule has a fixed duration", "Ce programme a une dur\xE9e fixe.", "Dieser Zeitplan hat eine feste Dauer.", "Este horario tiene una duraci\xF3n fija.", "Dit schema heeft een vaste duur."],
  activateFirst: ["Enable Activate Now in the schedule editor first", "Activez d\u2019abord l\u2019activation manuelle dans l\u2019\xE9diteur.", "Schalte zuerst die manuelle Aktivierung im Zeitplaneditor ein.", "Habilita primero la activaci\xF3n manual en el editor.", "Schakel eerst handmatige activering in de schema-editor in."],
  onceMembers: ["Keep participating entities until the one-off Stop is resolved", "Conservez les entit\xE9s concern\xE9es jusqu\u2019\xE0 la fin de la plage ponctuelle.", "Entferne beteiligte Entit\xE4ten erst nach Abschluss der einmaligen Stoppaktion.", "Mant\xE9n las entidades participantes hasta que finalice la acci\xF3n de fin de la franja \xFAnica.", "Behoud de betrokken entiteiten tot de eenmalige stopactie is afgehandeld."],
  immutable: ["One-off can only be chosen during creation", "Le type de r\xE9p\xE9tition ne peut \xEAtre choisi qu\u2019\xE0 la cr\xE9ation.", "Die Wiederholung l\xE4sst sich nur beim Erstellen festlegen.", "La repetici\xF3n solo puede elegirse al crear la franja.", "Herhaling kan alleen bij het aanmaken worden gekozen."],
  onceDisable: ["One-off bands cannot be disabled individually", "Impossible de d\xE9sactiver une plage ponctuelle s\xE9par\xE9ment.", "Einmalige Zeitfenster k\xF6nnen nicht einzeln deaktiviert werden.", "Las franjas \xFAnicas no se pueden desactivar por separado.", "Eenmalige tijdvakken kunnen niet afzonderlijk worden uitgeschakeld."],
  onceInterval: ["Edited occurrence must have an available, positive-duration interval", "Choisissez un intervalle disponible dont la fin est post\xE9rieure au d\xE9but.", "W\xE4hle ein verf\xFCgbares Zeitfenster mit positiver Dauer.", "Elige un intervalo disponible con duraci\xF3n positiva.", "Kies een beschikbaar tijdvak met een positieve duur."],
  invalidData: ["Invalid schedule data", "Donn\xE9es de programmation invalides", "Ung\xFCltige Zeitplandaten", "Datos del horario no v\xE1lidos", "Ongeldige schemagegevens"],
  invalidMembers: ["Invalid memberships", "Liste d\u2019entit\xE9s invalide", "Ung\xFCltige Entit\xE4tszuordnung", "Lista de entidades no v\xE1lida", "Ongeldige entiteitenlijst"],
  invalidBands: ["Invalid bands", "Plages horaires invalides", "Ung\xFCltige Zeitfenster", "Franjas no v\xE1lidas", "Ongeldige tijdvakken"],
  invalidSubs: ["Invalid sub-schedules", "Sous-programmes invalides", "Ung\xFCltige Teilzeitpl\xE4ne", "Subhorarios no v\xE1lidos", "Ongeldige deelschema\u2019s"],
  invalidId: ["Invalid or duplicate entity", "Entit\xE9 invalide ou en double", "Ung\xFCltige oder doppelte Entit\xE4t", "Entidad no v\xE1lida o duplicada", "Ongeldige of dubbele entiteit"],
  invalidSetting: ["Invalid setting", "Param\xE8tre invalide", "Ung\xFCltige Einstellung", "Ajuste no v\xE1lido", "Ongeldige instelling"],
  useToggle: ["Use the Enable/Disable control to change this state", "Utilisez le bouton Activer/D\xE9sactiver pour changer cet \xE9tat.", "Verwende zum \xC4ndern dieses Zustands die Schaltfl\xE4che Aktivieren/Deaktivieren.", "Usa el bot\xF3n Activar/Desactivar para cambiar este estado.", "Gebruik de knop Inschakelen/Uitschakelen om deze toestand te wijzigen."],
  invalidSolar: ["Choose a solar event and an offset from -300 to 300 minutes.", "Choisissez un \xE9v\xE9nement solaire et un d\xE9calage de \u2212300 \xE0 300 minutes.", "W\xE4hle ein Sonnenereignis und einen Versatz von \u2212300 bis 300 Minuten.", "Elige un evento solar y un desfase de \u2212300 a 300 minutos.", "Kies een zonmoment en een verschuiving van \u2212300 tot 300 minuten."],
  invalidTime: ["Use five-minute times, with start before end. 23:59 means midnight.", "Utilisez des pas de cinq minutes et placez le d\xE9but avant la fin. 23:59 correspond \xE0 minuit.", "Verwende F\xFCnf-Minuten-Schritte mit Start vor Stopp. 23:59 steht f\xFCr Mitternacht.", "Usa intervalos de cinco minutos con el inicio antes del fin. 23:59 equivale a medianoche.", "Gebruik stappen van vijf minuten met de start v\xF3\xF3r de stop. 23:59 betekent middernacht."],
  limit: ["Maximum ten time bands per sub-schedule.", "Dix plages horaires maximum par sous-programme.", "H\xF6chstens zehn Zeitfenster pro Teilzeitplan.", "M\xE1ximo de diez franjas por subhorario.", "Maximaal tien tijdvakken per deelschema."],
  overlap: ["Time bands cannot overlap.", "Les plages horaires ne peuvent pas se chevaucher.", "Zeitfenster d\xFCrfen sich nicht \xFCberschneiden.", "Las franjas no pueden solaparse.", "Tijdvakken mogen niet overlappen."],
  noHour: ["A one-hour band does not fit here. Use Add time band to choose another interval.", "Il n\u2019y a pas assez de place pour une heure. Utilisez \xAB Ajouter une plage horaire \xBB pour choisir un autre intervalle.", "Hier ist keine ganze Stunde frei. W\xE4hle \xFCber \u201EZeitfenster hinzuf\xFCgen\u201C ein anderes Intervall.", "No cabe una hora aqu\xED. Usa \xABA\xF1adir franja horaria\xBB para elegir otro intervalo.", "Hier past geen heel uur. Kies een ander interval via Tijdvak toevoegen."],
  shorter: ["A full one-hour band does not fit here. Choose a shorter free interval explicitly.", "Une heure enti\xE8re n\u2019est pas disponible ici. Choisissez un intervalle libre plus court.", "Hier ist keine ganze Stunde frei. W\xE4hle einen k\xFCrzeren freien Zeitraum.", "No cabe una hora completa aqu\xED. Elige un intervalo libre m\xE1s corto.", "Hier past geen heel uur. Kies een korter vrij tijdvak."],
  enterName: ["Enter a name.", "Saisissez un nom.", "Gib einen Namen ein.", "Introduce un nombre.", "Voer een naam in."],
  enterSchedule: ["Enter a section name.", "Saisissez un nom de programme.", "Gib einen Namen f\xFCr den Zeitplan ein.", "Introduce un nombre para el horario.", "Voer een schemanaam in."],
  enterCategory: ["Enter a category name.", "Saisissez un nom de cat\xE9gorie.", "Gib einen Kategorienamen ein.", "Introduce un nombre de categor\xEDa.", "Voer een categorienaam in."],
  needEntity: ["Add at least one writable entity.", "Ajoutez au moins une entit\xE9 contr\xF4lable.", "F\xFCge mindestens eine steuerbare Entit\xE4t hinzu.", "A\xF1ade al menos una entidad controlable.", "Voeg minstens \xE9\xE9n bedienbare entiteit toe."],
  chooseEntity: ["Select a writable entity.", "S\xE9lectionnez une entit\xE9 contr\xF4lable.", "W\xE4hle eine steuerbare Entit\xE4t.", "Selecciona una entidad controlable.", "Kies een bedienbare entiteit."],
  needDays: ["Select at least one day in every sub-schedule.", "S\xE9lectionnez au moins un jour par sous-programme.", "W\xE4hle f\xFCr jeden Teilzeitplan mindestens einen Tag.", "Elige al menos un d\xEDa por subhorario.", "Kies minstens \xE9\xE9n dag per deelschema."],
  duplicateDay: ["A weekday can belong to only one sub-schedule.", "Un jour ne peut appartenir qu\u2019\xE0 un seul sous-programme.", "Jeder Wochentag darf nur einem Teilzeitplan zugeordnet sein.", "Cada d\xEDa de la semana solo puede pertenecer a un subhorario.", "Elke weekdag kan maar bij \xE9\xE9n deelschema horen."],
  unsupported: ["Unsupported device: {name}", "Appareil non pris en charge : {name}", "Nicht unterst\xFCtztes Ger\xE4t: {name}", "Dispositivo no compatible: {name}", "Niet-ondersteund apparaat: {name}"],
  invalidStatesFor: ["Choose valid Start and Stop states for {name}.", "Choisissez des \xE9tats initial et final valides pour {name}.", "W\xE4hle g\xFCltige Start- und Endzust\xE4nde f\xFCr {name}.", "Elige estados inicial y final v\xE1lidos para {name}.", "Kies geldige begin- en eindtoestanden voor {name}."],
  newUnit: ["Unit changed; choose both values again for {name}.", "L\u2019unit\xE9 a chang\xE9. S\xE9lectionnez \xE0 nouveau les deux valeurs pour {name}.", "Die Einheit hat sich ge\xE4ndert. W\xE4hle beide Werte f\xFCr {name} erneut.", "La unidad ha cambiado. Vuelve a elegir ambos valores de {name}.", "De eenheid is gewijzigd. Kies beide waarden voor {name} opnieuw."],
  needTemp: ["Choose temperatures for {name}.", "Choisissez les temp\xE9ratures de {name}.", "W\xE4hle die Temperaturen f\xFCr {name}.", "Elige las temperaturas de {name}.", "Kies temperaturen voor {name}."],
  fixTemp: ["Correct temperature for {name}.", "Corrigez la temp\xE9rature de {name}.", "Korrigiere die Temperatur f\xFCr {name}.", "Corrige la temperatura de {name}.", "Corrigeer de temperatuur voor {name}."],
  invalidTemp: ["Temperature is out of range or off the supported step.", "La temp\xE9rature est hors limites ou ne respecte pas le pas autoris\xE9.", "Die Temperatur liegt au\xDFerhalb des zul\xE4ssigen Bereichs oder passt nicht zur Schrittweite.", "La temperatura est\xE1 fuera del intervalo o no respeta el incremento permitido.", "De temperatuur valt buiten het bereik of past niet bij de toegestane stapgrootte."],
  invalidState: ["Choose a valid state for this entity.", "Choisissez un \xE9tat valide pour cette entit\xE9.", "W\xE4hle einen g\xFCltigen Zustand f\xFCr diese Entit\xE4t.", "Elige un estado v\xE1lido para esta entidad.", "Kies een geldige toestand voor deze entiteit."],
  invalidTemps: ["Choose valid temperatures.", "Choisissez des temp\xE9ratures valides.", "W\xE4hle g\xFCltige Temperaturen.", "Elige temperaturas v\xE1lidas.", "Kies geldige temperaturen."],
  invalidStates: ["Choose valid Start and Stop states.", "Choisissez des \xE9tats initial et final valides.", "W\xE4hle g\xFCltige Start- und Endzust\xE4nde.", "Elige estados inicial y final v\xE1lidos.", "Kies geldige begin- en eindtoestanden."],
  subDate: ["Choose a date and time to re-enable the sub-schedule.", "Choisissez quand r\xE9activer le sous-programme.", "W\xE4hle Datum und Uhrzeit f\xFCr die Reaktivierung des Teilzeitplans.", "Elige cu\xE1ndo reactivar el subhorario.", "Kies wanneer het deelschema weer ingeschakeld wordt."],
  bandDate: ["Choose a date and time to re-enable the band.", "Choisissez quand r\xE9activer la plage horaire.", "W\xE4hle Datum und Uhrzeit f\xFCr die Reaktivierung des Zeitfensters.", "Elige cu\xE1ndo reactivar la franja.", "Kies wanneer het tijdvak weer ingeschakeld wordt."]
};

// src/i18n.ts
var languages = { auto: "Auto", en: "English", fr: "Fran\xE7ais", de: "Deutsch", es: "Espa\xF1ol", nl: "Nederlands" };
var column = { en: 0, fr: 1, de: 2, es: 3, nl: 4 };
var catalogue = { ...messages, ...timeMessages, ...validationMessages };
function preference(value) {
  return value && Object.hasOwn(languages, value) ? value : "auto";
}
function resolveLanguage(choice, ha) {
  const candidate = choice === "auto" ? preference(ha?.trim().toLowerCase().split(/[-_]/)[0]) : choice;
  return candidate === "auto" ? "en" : candidate;
}
var preferenceKey = (id) => `scheduling-manager:language:${id}`;
function readPreference(id) {
  try {
    return id ? preference(localStorage.getItem(preferenceKey(id))) : "auto";
  } catch {
    return "auto";
  }
}
function savePreference(id, choice) {
  if (!id) return false;
  try {
    if (choice === "auto") localStorage.removeItem(preferenceKey(id));
    else localStorage.setItem(preferenceKey(id), choice);
    window.dispatchEvent(new Event("scheduling-manager-language"));
    return true;
  } catch {
    return false;
  }
}
function format(row, language, values = {}) {
  return (row[column[language]] || row[0] || "").replace(/\{(\w+)\}/g, (_2, key) => String(values[key] ?? "\u2014"));
}
var reasons = new Map([
  ...Object.entries(validationMessages).map(([key, row]) => [row[0], key]),
  ["You do not have permission to control this schedule", "denied"],
  ["Enable this schedule first", "enableFirst"],
  ["This schedule is suspended by Away", "suspended"],
  ["Selected one-off weekdays are read-only", "readOnly"],
  ["One-off bands have no individual enable/disable control", "onceDisable"],
  ["Choose a return date and time", "dateTime"],
  ["Choose a valid return date and time", "dateTime"],
  ["Choose one of the entity's available states", "invalidState"],
  ["Bands cannot overlap", "overlap"],
  ["Use endpoints with positive duration", "invalidTime"],
  ["Use five-minute fixed endpoints", "invalidTime"],
  ["Select at least one weekday", "needDays"],
  ["Weekdays must be disjoint", "duplicateDay"],
  ["Use at most ten bands", "limit"],
  ["Enter a name", "enterName"],
  ["Add at least one writable entity", "needEntity"],
  ["Use one to seven sub-schedules", "invalidSubs"],
  ["Unknown or duplicate entity", "invalidId"],
  ["Expected solar event and offset", "invalidSolar"],
  ["Unknown solar event", "invalidSolar"],
  ["Offset must be integer minutes from -300 to 300", "invalidSolar"],
  ["Conflict: reload saved state", "stale"],
  ["Conflict: reload saved state; your unsaved changes are retained", "stale"]
]);
var states = /* @__PURE__ */ new Set([
  "open",
  "closed",
  "locked",
  "unlocked",
  "active",
  "paused",
  "idle",
  "cleaning",
  "mowing",
  "docked",
  "playing",
  "armed_home",
  "armed_away",
  "armed_night",
  "armed_vacation",
  "armed_custom_bypass",
  "disarmed"
]);
var Localizer = class {
  constructor(language) {
    this.language = language;
    this.t = (key, values) => format(catalogue[key] ?? [], this.language, values);
    this.locale = language === "en" ? "en-GB" : language;
    this.plurals = new Intl.PluralRules(this.locale);
    this.numbers = new Intl.NumberFormat(this.locale, { useGrouping: false, maximumFractionDigits: 15 });
    const names = (weekday) => {
      const formatter = new Intl.DateTimeFormat(this.locale, { timeZone: "UTC", weekday });
      return Array.from({ length: 7 }, (_2, i7) => formatter.format(Date.UTC(2024, 0, 1 + i7)));
    };
    this.days = names("short").map((name) => name.replace(/\.$/, "").toLocaleUpperCase(this.locale));
    this.weekdays = names("long");
  }
  count(kind, count) {
    return this.t(`${kind}${this.plurals.select(count) === "one" ? "One" : "Other"}`, { count: this.number(count) });
  }
  number(value) {
    return value === void 0 ? "\u2014" : this.numbers.format(value);
  }
  feedback(message, code) {
    if (message === "identity_changed") return this.t("replacement");
    if (message === "cooldown" || message === "feedback_paused") return this.t("feedbackPaused");
    if (message === "unavailable" || message === "invalid_target") return this.t("pendingTarget");
    if (["RuntimeError", "TimeoutError", "delivery_failed", "Operation failed"].includes(message)) return this.t("failedAction");
    if (this.language === "en") return message;
    if (code === "conflict") return this.t("stale");
    if (code === "schedule_active") return this.t("alreadyActive");
    if (code === "not_loaded") return this.t("setup");
    const parts = message.split(": ");
    const reason = parts.at(-1);
    const key = reasons.get(message) ?? reasons.get(reason);
    if (key) return this.t(key);
    const range = reason.match(/^Must be between ([\d.-]+) and ([\d.-]+) (°[CF])$/);
    if (range) return this.t("tempRange", { min: this.number(+range[1]), max: this.number(+range[2]), unit: range[3] });
    const step = reason.match(/^Must follow ([\d.-]+) increments from ([\d.-]+); unit conversion may require correction$/);
    if (step) return this.t("tempStep", { step: this.number(+step[1]), min: this.number(+step[2]) });
    if (code === "validation") return `${this.t(parts.length > 1 ? "invalidSetting" : "invalidData")}${parts.length > 1 ? `: ${parts[0]}` : ""}`;
    return message;
  }
  date(iso) {
    return new Intl.DateTimeFormat(this.locale, { dateStyle: "medium", timeZone: "UTC" }).format(/* @__PURE__ */ new Date(`${iso}T12:00:00Z`));
  }
  state(value, eid, zone = "UTC") {
    if (typeof value === "number") return this.number(value);
    const domain = eid.split(".")[0];
    if (["date", "datetime", "input_datetime"].includes(domain) && /^\d{4}-\d\d-\d\d/.test(value)) {
      const zoned = /(?:Z|[+-]\d\d:\d\d)$/.test(value);
      const date = /* @__PURE__ */ new Date(value.length === 10 ? `${value}T12:00Z` : value.replace(" ", "T") + (zoned ? "" : "Z"));
      if (Number.isFinite(date.getTime())) return new Intl.DateTimeFormat(this.locale, {
        timeZone: zoned ? zone : "UTC",
        dateStyle: "short",
        timeStyle: value.length === 10 ? void 0 : "medium",
        hourCycle: "h23"
      }).format(date);
    }
    if (["select", "input_select", "text", "input_text", "water_heater"].includes(domain)) return value;
    if (value === "on" || value === "off") return this.t(value === "on" ? "onState" : "offState");
    return states.has(value) ? this.t(value) : value;
  }
};
var english = new Localizer("en");

// src/categories.ts
var allFilters = () => ({ categories: null, areas: null, floors: null, activity: null });
var categoryKey = (section) => section.category?.trim() ? `category:${section.category.trim()}` : "none";
function categories(sections) {
  return [...new Set(sections.map((section) => section.category?.trim()).filter((name) => !!name))].sort((a3, b3) => a3.localeCompare(b3));
}
function categoryOptions(sections) {
  return [...sections.some((section) => categoryKey(section) === "none") ? ["none"] : [], ...categories(sections).map((name) => `category:${name}`)];
}
function normalizeFilter(selection, options) {
  if (selection === null) return null;
  const retained = [...new Set(selection)].filter((value) => options.includes(value));
  return retained.length === options.length || selection.length > 0 && retained.length === 0 ? null : retained;
}
function filterOptions(sections, locations = {}, t5 = english.t) {
  const locationOptions = (dimension) => {
    const found = /* @__PURE__ */ new Map();
    for (const section of sections) for (const member of section.entities) {
      const location = locations[member.entity_key], id = location?.[`${dimension}_id`];
      const value = id ? `${dimension}:${id}` : "none";
      found.set(value, id ? location[`${dimension}_name`] ?? id : t5(dimension === "area" ? "noArea" : "noFloor"));
    }
    return [...found].map(([value, label]) => ({ value, label })).sort((a3, b3) => a3.value === "none" ? -1 : b3.value === "none" ? 1 : a3.label.localeCompare(b3.label));
  };
  return {
    categories: categoryOptions(sections).map((value) => ({ value, label: value === "none" ? t5("unassigned") : value.slice(9) })),
    areas: locationOptions("area"),
    floors: locationOptions("floor"),
    activity: [{ value: "active", label: t5("activeNow") }, { value: "inactive", label: t5("inactiveNow") }]
  };
}
function normalizeFilters(filters, options) {
  return Object.fromEntries(Object.entries(options).map(([key, values]) => [key, normalizeFilter(filters[key], values.map((value) => value.value))]));
}
function isFiltered(filters) {
  return Object.values(filters).some((value) => value !== null);
}
function visibleSchedules(sections, filters, locations = {}, active = {}, editingId) {
  const includes = (selection, value) => selection === null || selection.includes(value);
  return sections.filter((section) => section.id === editingId || includes(filters.categories, categoryKey(section)) && includes(filters.activity, active[section.id] ? "active" : "inactive") && (filters.areas === null && filters.floors === null || section.entities.some((member) => {
    const location = locations[member.entity_key];
    return includes(filters.areas, location?.area_id ? `area:${location.area_id}` : "none") && includes(filters.floors, location?.floor_id ? `floor:${location.floor_id}` : "none");
  })));
}
function categoryGroups(sections, active = {}, preview, t5 = english.t) {
  const groups = /* @__PURE__ */ new Map();
  for (const section of sections) {
    const key = categoryKey(section);
    if (!groups.has(key)) groups.set(key, { key, name: section.category?.trim() || t5("unassigned"), sections: [], active: 0 });
    const group2 = groups.get(key);
    group2.sections.push(section);
    if (active[section.id]) group2.active++;
  }
  for (const group2 of groups.values()) {
    const positions = new Map(group2.sections.map((section, index) => [section.id, index]));
    group2.sections.sort((a3, b3) => (a3.display_order ?? positions.get(a3.id)) - (b3.display_order ?? positions.get(b3.id)));
    if (preview) {
      const at = group2.sections.findIndex((section) => section.id === preview.id);
      if (at !== -1) {
        const [edited] = group2.sections.splice(at, 1);
        group2.sections.splice(Math.max(0, Math.min(preview.position, group2.sections.length)), 0, edited);
      }
    }
  }
  return [...groups.values()];
}

// src/setbacks.ts
function setbackFor(member, setting) {
  return member.setback_shared ? setting.setback : member.setback ?? setting.setback;
}

// src/draft.ts
function uuid() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = bytes[6] & 15 | 64;
  bytes[8] = bytes[8] & 63 | 128;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
var clone = (value) => structuredClone(value);
var snap = (minute) => Math.floor(minute / 5 + 0.5) * 5;
var time = (minute) => minute === 1440 ? "23:59" : `${Math.floor(minute / 60).toString().padStart(2, "0")}:${(minute % 60).toString().padStart(2, "0")}`;
function parseTime(value) {
  if (value === "23:59") return 1440;
  if (!/^\d{2}:\d{2}$/.test(value)) return NaN;
  const [hour, minute] = value.split(":").map(Number);
  return hour <= 23 && minute < 60 ? hour * 60 + minute : NaN;
}
function newSub() {
  return { id: uuid(), days: [], bands: [] };
}
function begin(model, section, name = "") {
  const value = section ? clone(section) : { id: uuid(), name, enabled: true, away_enabled: true, entities: [], sub_schedules: [newSub()] };
  const peers = categoryGroups(model.schedules).find((group2) => group2.key === categoryKey(value))?.sections ?? [];
  return {
    section: value,
    settings: clone(model.entity_settings),
    revision: model.revision,
    selected: 0,
    deleted: false,
    isNew: !section,
    display_position: section ? Math.max(0, peers.findIndex((peer) => peer.id === section.id)) : peers.length
  };
}
function bandError(sub, start, end, except, definition, t5 = english.t) {
  const dynamic = !!(definition?.start_dynamic || definition?.end_dynamic);
  if (!validDynamic(definition?.start_dynamic) || !validDynamic(definition?.end_dynamic)) return t5("invalidSolar");
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start > 1440 || end < 0 || end > 1440 || !dynamic && start >= end || start % 5 || end % 5) return t5("invalidTime");
  if (!except && sub.bands.length >= 10) return t5("limit");
  if (!dynamic && sub.bands.some((b3) => b3.id !== except && !b3.start_dynamic && !b3.end_dynamic && start < b3.end_minute && end > b3.start_minute)) return t5("overlap");
  return "";
}
function clampEndpoint(sub, band, endpoint, minute, solar) {
  const fixed = sub.bands.filter((b3) => !b3.start_dynamic && !b3.end_dynamic).sort((a3, b3) => a3.start_minute - b3.start_minute), index = fixed.findIndex((b3) => b3.id === band.id);
  const own = resolvedBand(band, solar);
  let low = endpoint === "start_minute" ? index < 0 ? 0 : fixed[index - 1]?.end_minute ?? 0 : band.start_dynamic ? Math.ceil((own?.[0] ?? 0) / 5) * 5 : band.start_minute + 5;
  let high = endpoint === "end_minute" ? index < 0 ? 1440 : fixed[index + 1]?.start_minute ?? 1440 : band.end_dynamic ? Math.floor((own?.[1] ?? 1440) / 5) * 5 : band.end_minute - 5;
  for (const other of sub.bands) if (other !== band && (other.start_dynamic || other.end_dynamic)) {
    const resolved = resolvedBand(other, solar);
    if (resolved) {
      if (resolved[1] <= band.start_minute) low = Math.max(low, Math.ceil(resolved[1] / 5) * 5);
      if (resolved[0] >= band.end_minute) high = Math.min(high, Math.floor(resolved[0] / 5) * 5);
    }
  }
  if (low > high) return band[endpoint];
  return Math.max(low, Math.min(high, snap(minute)));
}
function validTemperature(value, cap) {
  if (cap.min === void 0 || cap.max === void 0 || cap.step === void 0 || cap.step <= 0) return false;
  const grid = (value - cap.min) / cap.step;
  return Number.isFinite(value) && value >= cap.min && value <= cap.max && Math.abs(grid - Math.round(grid)) < 1e-7;
}
function validState(value, cap) {
  if (cap.kind === "number") return typeof value === "number" && validTemperature(value, cap);
  if (typeof value !== "string") return false;
  if (cap.kind === "text") {
    try {
      return value.length >= (cap.min_length ?? 0) && value.length <= (cap.max_length ?? 255) && (!cap.pattern || new RegExp(`^(?:${cap.pattern})$`).test(value));
    } catch {
      return false;
    }
  }
  if (["date", "time", "datetime"].includes(cap.kind ?? "")) return value.length > 0;
  return (cap.options ?? []).includes(value);
}
function draftError(draft, caps, t5 = english.t) {
  if (draft.deleted) return "";
  const section = draft.section;
  if (!section.name.trim()) return t5("enterSchedule");
  if (!section.entities.length) return t5("needEntity");
  const seen = /* @__PURE__ */ new Set();
  for (const sub of section.sub_schedules) {
    if (!sub.days.length) return t5("needDays");
    if (sub.days.some((d3) => seen.has(d3))) return t5("duplicateDay");
    sub.days.forEach((d3) => seen.add(d3));
    for (const b3 of sub.bands) {
      const error = bandError(sub, b3.start_minute, b3.end_minute, b3.id, b3, t5);
      if (error) return error;
    }
  }
  for (const member of section.entities) {
    const setting = draft.settings[member.entity_key];
    const cap = caps.find((c5) => c5.entity_id === setting.entity_id);
    if (!cap?.supported) return t5("unsupported", { name: setting.entity_id });
    if (!setting.entity_id.startsWith("climate.")) {
      if (!validState(member.start_state, cap) || !validState(member.end_state, cap)) return t5("invalidStatesFor", { name: cap.name });
      if (cap.kind === "number" && [member.start_unit, member.end_unit].some((unit) => unit !== void 0 && unit !== (cap.unit ?? ""))) return t5("newUnit", { name: cap.name });
      continue;
    }
    for (const value of [setbackFor(member, setting), member.target]) {
      if (!value) return t5("needTemp", { name: cap.name });
      if (value.unit === cap.unit && !validTemperature(value.value, cap)) return t5("fixTemp", { name: cap.name });
    }
  }
  return "";
}
function localClock(zone, date = /* @__PURE__ */ new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: zone, weekday: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const part = (type) => parts.find((p4) => p4.type === type)?.value ?? "";
  const weekday = part("weekday");
  return { weekday, day: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].indexOf(weekday), minute: Number(part("hour")) * 60 + Number(part("minute")) };
}

// src/view-title.ts
function viewTitle(element) {
  let node = element;
  while (node) {
    if (["hui-view", "hui-panel-view", "hui-masonry-view", "hui-sections-view"].includes(node.localName)) {
      const view = node;
      const config = view.lovelace?.rawConfig ?? view.lovelace?.config;
      const title = config?.views?.[view.index ?? -1]?.title;
      if (config) return typeof title === "string" ? title : "";
    }
    node = node.parentElement ?? node.getRootNode().host ?? null;
  }
  return "";
}

// src/bands.ts
function bandDisabled(band, now = Date.now()) {
  return band.enabled === false && (!band.disabled_until || !/(Z|[+-]\d\d:\d\d)$/.test(band.disabled_until) || now < Date.parse(band.disabled_until));
}

// src/timeline.ts
var calendarClockPath = "M15,13H16.5V15.82L18.94,17.23L18.19,18.53L15,16.69V13M19,8H5V19H9.67C9.24,18.09 9,17.07 9,16A7,7 0 0,1 16,9C17.07,9 18.09,9.24 19,9.67V8M5,21C3.89,21 3,20.1 3,19V5C3,3.89 3.89,3 5,3H6V1H8V3H16V1H18V3H19A2,2 0 0,1 21,5V11.1C22.24,12.36 23,14.09 23,16A7,7 0 0,1 16,23C14.09,23 12.36,22.24 11.1,21H5M16,11.15A4.85,4.85 0 0,0 11.15,16C11.15,18.68 13.32,20.85 16,20.85A4.85,4.85 0 0,0 20.85,16C20.85,13.32 18.68,11.15 16,11.15Z";
var SchedulingTimeline = class extends i4 {
  constructor() {
    super(...arguments);
    this.t = english.t;
    this.sub = { id: "", days: [], bands: [] };
    this.previewDay = "";
    this.edit = false;
    this.minute = 0;
    this.showCurrentTime = true;
    this.canvasWidth = 900;
  }
  static {
    this.properties = { t: { attribute: false }, sub: { attribute: false }, solarMinutes: { attribute: false }, previewSolarMinutes: { attribute: false }, previewSub: { attribute: false }, previewDay: { type: String }, edit: { type: Boolean }, minute: { type: Number }, showCurrentTime: { type: Boolean }, canvasWidth: { state: true }, activeMarker: { state: true } };
  }
  static {
    this.styles = i`
    :host {display:block;overflow-x:auto;overscroll-behavior-x:contain;}
    svg {width:100%;min-width:var(--timeline-min-width,900px);height:150px;display:block;touch-action:pan-x pan-y;color:var(--primary-text-color,#222);user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
    line,path {vector-effect:non-scaling-stroke} text {font:12px sans-serif;fill:currentColor}
    .marker {cursor:pointer;touch-action:pan-x pan-y;outline:none}svg.editing .marker{touch-action:none}.marker:focus path,.marker.selected path {stroke:var(--primary-text-color,#222);stroke-width:3}
    .start {fill:var(--orange,#ff861f)} .end {fill:var(--blue,#009edc)}
    .marker.disabled path{fill:#555}.disabled-band{color:#555}.disabled-label{fill:#555;font-weight:700;paint-order:stroke;stroke:var(--card-background-color,#fff);stroke-width:3px}
    .marker.one-off path,.marker.one-off:focus path,.marker.one-off.selected path{stroke:#e53935;stroke-width:2.5}.one-off-badge{pointer-events:none}.one-off-badge circle{fill:var(--ha-card-background,var(--card-background-color,#fff));stroke:#e53935;stroke-width:2}.one-off-badge .one-off-icon{fill:#e53935;stroke:none}.ghost-preview .one-off-preview .ghost-marker{stroke:#e53935}
    .current-label rect{fill:var(--ha-card-background,var(--card-background-color,#fff));stroke:var(--orange,#ff861f);stroke-width:2}
    .current-label text{fill:var(--orange,#ff861f);font-weight:700;font-size:16px}
    .marker-tools{display:flex;gap:6px;margin:4px 0;min-height:44px;flex-wrap:wrap}button{font:inherit;min-height:44px;padding:6px 12px;border:1px solid var(--divider-color,#777);border-radius:7px;background:var(--secondary-background-color,#eee);color:var(--primary-text-color,#222);cursor:pointer}button:focus-visible{outline:3px solid var(--primary-color,#03a9f4)}
    @media(max-width:850px){.odd{display:none}}
    svg.compact .axis-label{font-size:8px}
    .active-schedule.dimmed{opacity:.25}.ghost-preview{pointer-events:none}.ghost-connector{stroke:var(--blue,#009edc);stroke-dasharray:7 5;stroke-width:2}.ghost-marker{fill:none;stroke-width:2;stroke-dasharray:4 3}.ghost-marker.start{stroke:var(--orange,#ff861f)}.ghost-marker.end{stroke:var(--blue,#009edc)}.ghost-preview text{fill:var(--primary-text-color,#222);font-weight:700}.ghost-caption{font-size:12px}
    .disabled-preview .ghost-marker,.disabled-preview .ghost-connector{stroke:#555}.disabled-preview .disabled-label{fill:#555}
    .disabled-preview .ghost-marker{fill:#555;fill-opacity:.15}
  `;
  }
  emit(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }
  disabled(band, sub = this.sub) {
    const now = Date.now();
    return bandDisabled(sub, now) || bandDisabled(band, now);
  }
  oneOffBadge(center) {
    return w`<g class="one-off-badge" transform=${`translate(${center} 16) scale(1.3)`} role="img" aria-label=${this.t("onceBand")}><circle r="10"/><path class="one-off-icon" transform="scale(.5833333333) translate(-13 -12)" d=${calendarClockPath} aria-hidden="true"/></g>`;
  }
  position(event) {
    const canvas = this.shadowRoot.querySelector("svg");
    const matrix = canvas.getScreenCTM();
    if (!matrix) return 0;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return (point.x - 40) / (this.canvasWidth - 80) * 1440;
  }
  doubleClick(event) {
    if (!this.edit || event.button !== 0) return;
    const start = Math.max(0, Math.min(1440, snap(this.position(event))));
    const hit = Array.from(this.shadowRoot.querySelectorAll(".hit-area")).some((node) => {
      const rect = node.getBoundingClientRect();
      return event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    });
    if (hit || this.sub.bands.some((b3) => start >= b3.start_minute && start <= b3.end_minute)) return;
    clearTimeout(this.hold);
    clearTimeout(this.tap);
    this.gesture = void 0;
    this.lastTap = void 0;
    event.preventDefault();
    this.emit("band-add", { start, end: start + 60, reason: bandError(this.sub, start, start + 60), method: "doubleclick" });
  }
  markers() {
    return this.sub.bands.filter((band) => resolvedBand(band, this.solarMinutes)).flatMap((band) => ["start_minute", "end_minute"].map((endpoint) => ({ key: `${band.id}:${endpoint}`, band, endpoint })));
  }
  promote(key, focus = false) {
    this.activeMarker = key;
    if (focus) void this.updateComplete.then(() => this.shadowRoot?.querySelector(`[data-marker="${key}"]`)?.focus());
  }
  markerHits(event, key) {
    const nodes = Array.from(this.shadowRoot.querySelectorAll("g.marker"));
    const boxes = nodes.map((node) => ({ key: node.dataset.marker, rect: node.querySelector(".hit-area").getBoundingClientRect() }));
    const current = boxes.find((box) => box.key === key);
    const overlap = boxes.some((box) => box.key !== key && current.rect.left < box.rect.right && current.rect.right > box.rect.left && current.rect.top < box.rect.bottom && current.rect.bottom > box.rect.top);
    const candidates = boxes.filter((box) => event.clientX >= box.rect.left && event.clientX <= box.rect.right && event.clientY >= box.rect.top && event.clientY <= box.rect.bottom).map((box) => box.key).reverse();
    return { overlap, candidates };
  }
  down(event, band, endpoint) {
    if (event.button !== 0 || !this.edit && !band) return;
    const minute = Math.max(0, Math.min(1440, snap(this.position(event))));
    if (!band && this.sub.bands.some((b3) => minute >= b3.start_minute - 15 && minute <= b3.end_minute + 15)) return;
    const key = band && endpoint ? `${band.id}:${endpoint}` : void 0;
    const hit = key ? this.markerHits(event, key) : {};
    this.gesture = { x: event.clientX, y: event.clientY, minute, band, endpoint, moved: false, id: event.pointerId, key, previous: this.activeMarker, ...hit };
    if (band) {
      event.preventDefault();
      event.stopPropagation();
      this.shadowRoot.querySelector("svg").setPointerCapture(event.pointerId);
      if (key) this.promote(key);
    } else {
      this.hold = setTimeout(() => {
        this.gesture = void 0;
        this.emit("band-add", { start: minute, end: minute + 60, reason: bandError(this.sub, minute, minute + 60) });
      }, 600);
    }
  }
  move(event) {
    const g2 = this.gesture;
    if (!g2 || g2.id !== event.pointerId) return;
    if (Math.hypot(event.clientX - g2.x, event.clientY - g2.y) > 8) {
      g2.moved = true;
      clearTimeout(this.hold);
    }
    if (this.edit && g2.band && g2.endpoint && !(g2.endpoint === "start_minute" ? g2.band.start_dynamic : g2.band.end_dynamic) && g2.moved) {
      clearTimeout(this.tap);
      this.lastTap = void 0;
      g2.band[g2.endpoint] = clampEndpoint(this.sub, g2.band, g2.endpoint, this.position(event), this.solarMinutes);
      if (g2.band.one_off_run) delete g2.band.one_off_run.minutes;
      this.requestUpdate();
      this.emit("band-change", {});
    }
  }
  up(event) {
    clearTimeout(this.hold);
    const g2 = this.gesture;
    this.gesture = void 0;
    if (!g2?.band || g2.moved) return;
    if (this.edit && (g2.band.start_dynamic || g2.band.end_dynamic || !g2.endpoint)) {
      if (event.pointerType === "touch") this.tap = setTimeout(() => this.emit("band-edit", g2.band), 0);
      else this.emit("band-edit", g2.band);
      return;
    }
    if (g2.overlap || !this.edit) {
      clearTimeout(this.tap);
      this.lastTap = void 0;
      const candidates = g2.candidates ?? [];
      const index = candidates.indexOf(g2.previous ?? "");
      const key = index >= 0 && g2.previous === g2.key && candidates.length > 1 ? candidates[(index + 1) % candidates.length] : g2.key;
      if (key) this.promote(key);
      return;
    }
    const at = Date.now();
    if (this.lastTap?.id === g2.band.id && at - this.lastTap.at < 320) {
      clearTimeout(this.tap);
      this.lastTap = void 0;
      this.emit("band-delete", g2.band);
    } else {
      this.lastTap = { id: g2.band.id, at };
      this.tap = setTimeout(() => {
        this.lastTap = void 0;
        this.emit("band-edit", g2.band);
      }, 320);
    }
  }
  cancel() {
    clearTimeout(this.hold);
    this.gesture = void 0;
  }
  connectedCallback() {
    super.connectedCallback();
    this.resize = new ResizeObserver((entries) => {
      const minimum = parseFloat(getComputedStyle(this).getPropertyValue("--timeline-min-width")) || 900;
      this.canvasWidth = Math.max(minimum, entries[0].contentRect.width);
    });
    this.resize.observe(this);
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this.resize?.disconnect();
    this.cancel();
    clearTimeout(this.tap);
  }
  firstUpdated() {
    const canvas = this.shadowRoot.querySelector("svg");
    if (!this.edit && canvas.clientWidth > this.clientWidth) {
      this.scrollLeft = 40 + this.minute / 1440 * (this.canvasWidth - 80) - this.clientWidth / 2;
    }
  }
  updated(changes) {
    if (changes.has("canvasWidth") || changes.has("sub") || changes.has("solarMinutes")) this.emit("timeline-layout", {});
  }
  render() {
    const x2 = (minute) => 40 + minute / 1440 * (this.canvasWidth - 80);
    const markers = this.markers();
    markers.sort((a3, b3) => Number(a3.key === this.activeMarker) - Number(b3.key === this.activeMarker));
    const selected = markers.find((marker) => marker.key === this.activeMarker);
    const unavailable = this.sub.bands.filter((band) => !resolvedBand(band, this.solarMinutes));
    return b2`<svg class=${`${this.edit ? "editing " : ""}${this.canvasWidth < 760 ? "compact" : ""}`} viewBox=${`0 0 ${this.canvasWidth} 150`} aria-label=${this.t("daily")} @dblclick=${this.doubleClick} @contextmenu=${(e5) => e5.preventDefault()} @pointerdown=${(e5) => this.down(e5)} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${this.cancel} @pointerleave=${() => {
      if (!this.gesture?.band) this.cancel();
    }}>
      <line class="axis" x1="40" y1="108" x2=${this.canvasWidth - 40} y2="108" stroke="currentColor" stroke-width="3"/>
      ${Array.from({ length: 25 }, (_2, hour) => w`<line x1=${x2(hour * 60)} y1="100" x2=${x2(hour * 60)} y2="117" stroke="currentColor"/><text class=${`axis-label ${hour % 2 ? "odd" : ""}`} x=${x2(hour * 60)} y="141" text-anchor="middle">${time(hour * 60)}</text>`)}
      ${unavailable.map((band, index) => w`<text class=${`unavailable-band ${this.disabled(band) ? "disabled-label" : ""}`} x="40" y=${18 + index * 14} role=${this.edit ? "button" : "img"} tabindex=${this.edit ? "0" : "-1"} aria-label=${this.edit ? this.t("solarEdit") : this.t("noSolar")} @click=${() => {
      if (this.edit) this.emit("band-edit", band);
    }} @keydown=${(e5) => {
      if (this.edit && e5.key === "Enter") {
        this.emit("band-edit", band);
        e5.preventDefault();
      }
    }}>${this.disabled(band) ? this.t("disabled") + " \xB7 " : ""}${this.t("noSolar")} *</text>`)}
      <g class=${`active-schedule ${this.previewSub ? "dimmed" : ""}`}>
      ${this.sub.bands.map((b3) => {
      const minutes = resolvedBand(b3, this.solarMinutes);
      return minutes ? w`<g class=${this.disabled(b3) ? "disabled-band" : ""}><rect class="band-hit" x=${x2(minutes[0]) + 14} y="30" width=${Math.max(0, x2(minutes[1]) - x2(minutes[0]) - 28)} height="78" fill="transparent" @pointerdown=${(e5) => {
        if (this.edit) this.down(e5, b3);
      }}/><line x1=${x2(minutes[0])} y1="78" x2=${x2(minutes[1])} y2="78" stroke="currentColor" stroke-dasharray="6 5" pointer-events="none"/>${this.disabled(b3) ? w`<text class="disabled-label" x=${x2((minutes[0] + minutes[1]) / 2)} y=${b3.one_off ? 126 : 24} text-anchor="middle">${this.t("disabled")}</text>` : A}</g>` : A;
    })}
      ${c4(markers, (marker) => marker.key, ({ key, band: b3, endpoint }) => {
      const start = endpoint === "start_minute";
      const minutes = resolvedBand(b3, this.solarMinutes);
      const minute = minutes[start ? 0 : 1], dynamic = start ? b3.start_dynamic : b3.end_dynamic, label = `${time(minute)}${dynamic ? " *" : ""}`;
      const touching = this.sub.bands.some((other) => other.id !== b3.id && resolvedBand(other, this.solarMinutes)?.[start ? 1 : 0] === minute);
      const offset = touching ? start ? 12 : -12 : 0;
      const compact = minutes[1] - minutes[0] < 15;
      const top = !start && compact ? 66 : 36;
      const bottom = !start && compact ? 104 : 88;
      const center = x2(minute) + offset;
      const labelY = (top + bottom) / 2;
      return w`<g data-marker=${key} class="marker ${start ? "start" : "end"} ${b3.one_off ? "one-off" : ""} ${this.disabled(b3) ? "disabled" : ""} ${key === this.activeMarker ? "selected" : ""}" role="button" tabindex="0" aria-pressed=${key === this.activeMarker} aria-label=${`${b3.one_off ? this.t("once") + ". " : ""}${this.disabled(b3) ? this.t("disabled") + ". " : ""}${start ? this.t("targetStart") : this.t("setbackStop")} ${time(minute)}${minute === 1440 ? " " + this.t("endDay") : ""}. ${this.edit ? this.t("editKeys") : this.t("selectKeys")}`}
            @pointerdown=${(e5) => this.down(e5, b3, endpoint)}
            @focus=${() => {
        if (this.activeMarker !== key) this.promote(key, true);
      }}
            @keydown=${(e5) => {
        if (!this.edit) {
          if (e5.key === "Enter" || e5.key === " ") {
            this.promote(key);
            e5.preventDefault();
          }
          return;
        }
        if (e5.key === "Enter") {
          this.emit("band-edit", b3);
          e5.preventDefault();
        }
        if (e5.key === "Delete") {
          this.emit("band-delete", b3);
          e5.preventDefault();
        }
        if (["ArrowLeft", "ArrowRight"].includes(e5.key)) {
          if (!(endpoint === "start_minute" ? b3.start_dynamic : b3.end_dynamic)) {
            b3[endpoint] = clampEndpoint(this.sub, b3, endpoint, minute + (e5.key === "ArrowLeft" ? -5 : 5), this.solarMinutes);
            if (b3.one_off_run) delete b3.one_off_run.minutes;
            this.emit("band-change", {});
            this.requestUpdate();
          }
          e5.preventDefault();
        }
      }}>
            <rect class="hit-area" x=${center - 14} y=${top} width="28" height=${108 - top} fill="transparent"/>
            <path d=${`M ${x2(minute)} 108 L ${center - 9} ${bottom} L ${center - 9} ${top} L ${center + 9} ${top} L ${center + 9} ${bottom} Z`}/>
            <text x=${center} y=${labelY} transform=${`rotate(-90 ${center} ${labelY})`} text-anchor="middle" dominant-baseline="central" style="fill:white;pointer-events:none">${label}</text>
          </g>`;
    })}
      </g>
      ${this.sub.bands.filter((b3) => b3.one_off).map((b3) => {
      const minutes = resolvedBand(b3, this.solarMinutes);
      return minutes ? this.oneOffBadge(x2((minutes[0] + minutes[1]) / 2)) : A;
    })}
      ${this.showCurrentTime ? w`<line class="current-line" x1=${x2(this.minute)} y1="31" x2=${x2(this.minute)} y2="149" stroke="var(--orange,#ff861f)" stroke-width="3.5" pointer-events="none"/>` : A}
      ${this.previewSub ? w`<g class="ghost-preview" role="img" aria-label=${this.t("previewDay", { day: this.previewDay })}>${this.previewSub.bands.map((band) => {
      const minutes = resolvedBand(band, this.previewSolarMinutes);
      return minutes ? w`<g class=${`${this.disabled(band, this.previewSub) ? "disabled-preview" : ""} ${band.one_off ? "one-off-preview" : ""}`}><line class="ghost-connector" x1=${x2(minutes[0])} y1="68" x2=${x2(minutes[1])} y2="68"/>${band.one_off ? this.oneOffBadge(x2((minutes[0] + minutes[1]) / 2)) : A}${this.disabled(band, this.previewSub) ? w`<text class="disabled-label" x=${x2((minutes[0] + minutes[1]) / 2)} y=${band.one_off ? 126 : 24} text-anchor="middle">${this.t("disabled")}</text>` : A}${["start_minute", "end_minute"].map((endpoint) => {
        const start = endpoint === "start_minute", minute = minutes[start ? 0 : 1], center = x2(minute), dynamic = start ? band.start_dynamic : band.end_dynamic;
        return w`<g class="ghost-endpoint"><path class=${`ghost-marker ${start ? "start" : "end"}`} d=${`M ${center} 108 L ${center - 9} 82 L ${center - 9} 30 L ${center + 9} 30 L ${center + 9} 82 Z`}/><text x=${center} y="56" text-anchor="middle" dominant-baseline="central" transform=${`rotate(-90 ${center} 56)`}>${time(minute)}${dynamic ? " *" : ""}</text></g>`;
      })}</g>` : A;
    })}</g>` : A}
      ${this.showCurrentTime ? w`<g class="current-label" role="img" aria-label=${this.t("currentTime", { time: time(this.minute) })} pointer-events="none">
        <rect x=${x2(this.minute) - 32} y="1" width="64" height="30" rx="8"/>
        <text x=${x2(this.minute)} y="22" text-anchor="middle">${time(this.minute)}</text>
      </g>` : A}
    </svg>${this.edit ? b2`<div class="marker-tools">${selected ? b2`<button @click=${() => this.emit("band-edit", selected.band)}>${this.t("editTimes")}</button><button @click=${() => this.emit("band-delete", selected.band)}>${this.t("deleteMarker")}</button>` : A}</div>` : A}`;
  }
};
if (!customElements.get("hsm-timeline")) customElements.define("hsm-timeline", SchedulingTimeline);

// src/away.ts
function localDateTime(zone, date = /* @__PURE__ */ new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const part = (type) => parts.find((value) => value.type === type).value;
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}
function awayUntilLabel(value, zone, locale = "en-GB") {
  return new Intl.DateTimeFormat(locale, { timeZone: zone, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZoneName: "short" }).format(new Date(value));
}

// src/policy.ts
function group(name, title, selected, choices, set, locked = false) {
  return b2`<fieldset class="policy" ?disabled=${locked}>
    <legend>${title}</legend>
    ${choices.map(([value, label, description]) => b2`
      <label class=${selected === value ? "chosen" : ""}>
        <input type="radio" name=${name} value=${value} aria-label=${label} aria-describedby=${`${name}-${value}`}
          .checked=${selected === value} @change=${() => set(value)}>
        <span><strong>${label}</strong><small id=${`${name}-${value}`}>${description}</small></span>
      </label>`)}
  </fieldset>`;
}
function policyFields(scope, draft, changed, t5) {
  const inherit = (field) => scope === "global" ? [] : [["inherit", t5("inherit"), t5(`${scope === "band" ? "band" : "inherit"}${field}`)]];
  return b2`
    ${group("enforcement", t5("enforcement"), draft.enforcement ?? (scope === "global" ? "flexible" : "inherit"), [
    ...inherit("Enforcement"),
    ["flexible", t5("flexible"), t5("flexibleHelp")],
    ["strict", t5("strict"), t5("strictHelp")]
  ], (value) => {
    draft.enforcement = value;
    changed();
  })}
    ${group("recovery", t5("recovery"), draft.recovery ?? (scope === "global" ? "enabled" : "inherit"), [
    ...inherit("Recovery"),
    ["enabled", t5("enabled"), t5("recoverHelp")],
    ["disabled", t5("disabled"), t5("skipHelp")]
  ], (value) => {
    draft.recovery = value;
    changed();
  })}`;
}
function recurrence(oneOff, locked, set, t5) {
  return group("recurrence", t5("recurrence"), oneOff ? "once" : "recurring", [
    ["recurring", t5("recurring"), t5("repeatHelp")],
    ["once", t5("once"), t5("onceHelp")]
  ], (value) => set(value === "once"), locked);
}

// src/entity-picker.ts
var pickerTag = "ha-entity-picker";
function hasPickerContext(host, contexts) {
  return contexts.every((context) => {
    let provided = false;
    host.dispatchEvent(Object.assign(new Event("context-request", { bubbles: true, composed: true }), {
      context,
      contextTarget: host,
      subscribe: false,
      callback: (value) => {
        provided = !!value;
      }
    }));
    return provided;
  });
}
async function loadPicker() {
  let card = customElements.get("hui-entities-card");
  if (!card?.getConfigElement) {
    const load = window.loadCardHelpers;
    if (!load) return;
    const helpers = await load();
    helpers.createCardElement({ type: "entities", entities: [] });
    card = await customElements.whenDefined("hui-entities-card");
  }
  if (!customElements.get(pickerTag) && card.getConfigElement) {
    await card.getConfigElement();
    await customElements.whenDefined(pickerTag);
  }
}
async function nativePickerReady(host) {
  let timeout;
  try {
    if (!hasPickerContext(host, ["states", "hassRegistries", "hassInternationalization", "hassConfig"])) return false;
    if (!customElements.get(pickerTag)) {
      await Promise.race([
        loadPicker(),
        customElements.whenDefined(pickerTag),
        new Promise((resolve) => {
          timeout = setTimeout(resolve, 2e3);
        })
      ]);
    }
    const picker = customElements.get(pickerTag);
    return !!picker && "includeEntities" in picker.prototype && "value" in picker.prototype;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}
async function nativeAreaReady(host, hass) {
  let loader;
  let timer;
  try {
    if (!hasPickerContext(host, ["areas", "floors", "entities", "devices", "states", "hassApi", "hassInternationalization"])) return false;
    if (!customElements.get("ha-area-picker") && customElements.get("ha-selector") && host.shadowRoot) {
      loader = Object.assign(document.createElement("ha-selector"), {
        hass,
        selector: { area: {} },
        required: false,
        disabled: true,
        hidden: true,
        inert: true
      });
      host.shadowRoot.append(loader);
      await Promise.race([customElements.whenDefined("ha-area-picker"), new Promise((resolve) => {
        timer = setTimeout(resolve, 1500);
      })]);
    }
    const proto = customElements.get("ha-area-picker")?.prototype;
    return !!proto && "noAdd" in proto && "excludeAreas" in proto && "value" in proto;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
    loader?.remove();
  }
}
var allEntities = () => ({ domain: "", areaId: "" });
var domainOf = (cap) => cap.entity_id.split(".")[0];
function areaOf(hass, id) {
  const entity = hass.entities?.[id];
  return entity?.area_id || (entity?.device_id ? hass.devices?.[entity.device_id]?.area_id : void 0);
}
function matchesEntity(cap, hass, filters) {
  return (!filters.domain || domainOf(cap) === filters.domain) && (!filters.areaId || !!hass.areas?.[filters.areaId] && areaOf(hass, cap.entity_id) === filters.areaId);
}
function filterChoices(choices, hass) {
  const eligible = choices.filter((c5) => selectable(c5, hass));
  const domains = [...new Set(eligible.map(domainOf))];
  const ids = new Set(eligible.map((c5) => areaOf(hass, c5.entity_id)));
  const areas = Object.values(hass.areas ?? {}).filter((area) => ids.has(area.area_id));
  return { domains, areas };
}
function entityChoices(caps, draft) {
  const existing = new Set(draft.section.entities.map((m3) => draft.settings[m3.entity_key].entity_id));
  return caps.filter((c5) => c5.supported && !existing.has(c5.entity_id));
}
function selectable(cap, hass) {
  if (!cap?.available || !cap.supported) return false;
  const entry = hass.entities?.[cap.entity_id];
  if (entry?.disabled_by || entry?.device_id && hass.devices?.[entry.device_id]?.disabled_by) return false;
  const state = hass.states[cap.entity_id];
  return !!state && state.state !== "unavailable" && state.state !== "unknown";
}

// src/entity-types.ts
var entityTypes = {
  light: ["Lights", "\xC9clairages", "Lichter", "Luces", "Lampen"],
  switch: ["Switches", "Interrupteurs", "Schalter", "Interruptores", "Schakelaars"],
  climate: ["Climate", "Climatisation et chauffage", "Klima", "Climatizaci\xF3n", "Klimaat"],
  cover: ["Covers", "Volets et stores", "Rolll\xE4den und Markisen", "Persianas y toldos", "Zonwering"],
  input_boolean: ["Toggles", "Interrupteurs virtuels", "Schalter-Helfer", "Interruptores virtuales", "Schakelhulpen"],
  automation: ["Automations", "Automatisations", "Automatisierungen", "Automatizaciones", "Automatiseringen"],
  script: ["Scripts", "Scripts", "Skripte", "Scripts", "Scripts"],
  remote: ["Remotes", "T\xE9l\xE9commandes", "Fernbedienungen", "Mandos a distancia", "Afstandsbedieningen"],
  humidifier: ["Humidifiers", "Humidificateurs", "Luftbefeuchter", "Humidificadores", "Luchtbevochtigers"],
  fan: ["Fans", "Ventilateurs", "Ventilatoren", "Ventiladores", "Ventilatoren"],
  siren: ["Sirens", "Sir\xE8nes", "Sirenen", "Sirenas", "Sirenes"],
  valve: ["Valves", "Vannes", "Ventile", "V\xE1lvulas", "Kleppen"],
  vacuum: ["Vacuums", "Aspirateurs", "Staubsauger", "Aspiradoras", "Stofzuigers"],
  lawn_mower: ["Lawn mowers", "Tondeuses", "Rasenm\xE4her", "Cortac\xE9spedes", "Grasmaaiers"],
  media_player: ["Media players", "Lecteurs multim\xE9dias", "Medienspieler", "Reproductores multimedia", "Mediaspelers"],
  alarm_control_panel: ["Alarm panels", "Centrales d\u2019alarme", "Alarmanlagen", "Paneles de alarma", "Alarmpanelen"],
  number: ["Numbers", "Nombres", "Zahlen", "N\xFAmeros", "Getallen"],
  input_number: ["Number helpers", "Entr\xE9es num\xE9riques", "Zahlen-Helfer", "Entradas num\xE9ricas", "Numerieke invoer"],
  text: ["Text", "Texte", "Text", "Texto", "Tekst"],
  input_text: ["Text helpers", "Entr\xE9es de texte", "Text-Helfer", "Entradas de texto", "Tekstinvoer"],
  select: ["Selects", "Listes de choix", "Auswahlfelder", "Selectores", "Keuzelijsten"],
  input_select: ["Dropdown helpers", "Listes d\xE9roulantes", "Auswahl-Helfer", "Listas desplegables", "Keuzehulpen"],
  date: ["Dates", "Dates", "Datumsangaben", "Fechas", "Datums"],
  time: ["Times", "Heures", "Uhrzeiten", "Horas", "Tijden"],
  datetime: ["Dates and times", "Dates et heures", "Datum und Uhrzeit", "Fechas y horas", "Datums en tijden"],
  input_datetime: ["Date/time helpers", "Entr\xE9es de date et heure", "Datums- und Zeithelfer", "Entradas de fecha y hora", "Datum- en tijdinvoer"],
  lock: ["Locks", "Serrures", "Schl\xF6sser", "Cerraduras", "Sloten"],
  water_heater: ["Water heaters", "Chauffe-eau", "Warmwasserbereiter", "Calentadores de agua", "Boilers"],
  timer: ["Timers", "Minuteurs", "Timer", "Temporizadores", "Timers"],
  group: ["Groups", "Groupes", "Gruppen", "Grupos", "Groepen"]
};
function typeName(domain, language) {
  return Object.hasOwn(entityTypes, domain) ? format(entityTypes[domain], language) : domain.replaceAll("_", " ");
}

// src/card.ts
var activationDurations = Array.from({ length: 24 }, (_2, i7) => (i7 + 1) * 15);
var minuteMs = 6e4;
function activationCountdown(deadline, t5) {
  const minutes = Math.max(0, Math.ceil((Date.parse(deadline) - Date.now()) / minuteMs));
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  return (hours ? t5("hoursShort", { n: hours }) : "") + (rest || !hours ? t5("minutesShort", { n: rest }) : "");
}
var SchedulingManagerCard = class extends i4 {
  constructor() {
    super(...arguments);
    this.i18n = english;
    this.choice = "auto";
    this.temporary = false;
    this.refreshLanguage = () => {
      this.temporary = false;
      this.choice = readPreference(this.userId);
      this.resolveLocale();
      this.requestUpdate();
    };
    this.hassViewSignature = "";
    this.caps = [];
    this.error = "";
    this.busy = false;
    this.clock = localClock("UTC");
    this.filters = allFilters();
    this.collapsedCategories = /* @__PURE__ */ new Set();
    this.followCurrentOnResize = false;
    this.emptyTimeline = { id: "empty-view", days: [], bands: [] };
    this.peekInteraction = (event) => {
      if (this.popup?.kind === "preview-subs") {
        if (event instanceof KeyboardEvent && event.key === "Escape") {
          this.closePreviewChooser();
          return;
        }
        const chooser = event.composedPath().some((node) => node instanceof HTMLElement && node.dataset.previewChooser === this.popup.sectionId);
        if (chooser) return;
        if (event.type === "pointerdown") this.closePreviewChooser();
      }
      if (!this.peek) return;
      if (event instanceof KeyboardEvent && event.key === "Escape") {
        this.hidePeek();
        return;
      }
      const path = event.composedPath();
      const inside = path.some((node) => node instanceof HTMLElement && node.dataset.previewScope === this.peek.sectionId);
      const day = path.some((node) => node instanceof HTMLElement && (node.classList.contains("view-day") || node.classList.contains("view-sub-number")));
      if (event.type === "pointerdown" && !(inside && day)) this.hidePeek();
    };
    this.epoch = 0;
    this.operation = 0;
    this.discovery = 0;
    this.read = 0;
    this.retryDelay = 1e3;
    this.connectionMessage = "";
    this.connectionReady = () => {
      void this.connect();
    };
    this.connectionLost = () => {
      this.stopConnectionAttempt();
    };
    this.beforeClose = (event) => {
      if (this.draft) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    this.resume = () => {
      this.updateClock();
      void this.load();
    };
    this.previewLayout = () => {
      if (this.popup?.kind === "preview-subs") this.placePreviewOptions();
      if (this.popup?.kind === "global") {
        const rect = this.shadowRoot.querySelector(".settings-cog").getBoundingClientRect();
        const menu = this.shadowRoot.querySelector(".popup-global");
        if (!menu) return;
        const top = Math.max(8, Math.min(rect.bottom + 6, innerHeight - 200));
        menu.style.top = `${top}px`;
        menu.style.maxHeight = `calc(100dvh - ${top + 8}px)`;
        menu.style.right = `${Math.max(8, Math.min(innerWidth - rect.right, innerWidth - menu.offsetWidth - 8))}px`;
      }
    };
    this.preferenceChanged = (event) => {
      if (!event.key || this.userId && event.key === preferenceKey(this.userId)) this.refreshLanguage();
    };
  }
  static {
    this.properties = { hass: { attribute: false, noAccessor: true }, saved: { state: true }, draft: { state: true }, popup: { state: true }, confirmation: { state: true }, error: { state: true }, connectionMessage: { state: true }, busy: { state: true }, awayAction: { state: true }, clock: { state: true }, caps: { state: true }, filters: { state: true }, collapsedCategories: { state: true }, sharedTime: { state: true }, peek: { state: true } };
  }
  get t() {
    return this.i18n.t;
  }
  get canSetPolicy() {
    return this.saved?.editable && !this.draft;
  }
  resolveLocale() {
    const language = resolveLanguage(this.choice, this._hass?.language);
    if (language !== this.i18n.language) {
      this.i18n = new Localizer(language);
      this.requestUpdate("i18n");
    }
  }
  changeLanguage(event) {
    this.choice = preference(event.target.value);
    this.temporary = !savePreference(this.userId, this.choice);
    this.resolveLocale();
    this.requestUpdate();
  }
  languageField() {
    const { t: t5 } = this.i18n;
    return b2`<label class="language">${t5("language")}
      <select aria-label=${t5("language")} aria-describedby="language-help" .value=${l3(this.choice)} @change=${this.changeLanguage}>
        ${Object.entries(languages).map(([code, name]) => b2`<option value=${code} lang=${code === "auto" ? A : code} ?selected=${this.choice === code}>${name}</option>`)}
      </select></label>
      <small id="language-help" role="status">${t5(this.temporary ? "temporary" : "preference")}</small>`;
  }
  accept(data, previous) {
    if (this.saved && (data.model.revision < this.saved.model.revision || previous && this.saved !== previous && data.model.revision === this.saved.model.revision)) return;
    this.saved = data;
    this.updateClock();
  }
  async mutate(message) {
    const token = ++this.operation, previous = this.saved, popup = this.popup, draft = this.draft;
    const current = () => token === this.operation && this.isConnected && this.popup === popup && this.draft === draft;
    this.busy = true;
    this.error = "";
    try {
      const data = await this.hass.callWS(message);
      if (!current()) return false;
      this.accept(data, previous);
      return true;
    } catch (error) {
      if (current()) {
        if (error?.code === "schedule_active") this.popup = { kind: "activation-notice" };
        else this.fail(error);
      }
      return false;
    } finally {
      if (token === this.operation) {
        this.busy = false;
        this.awayAction = void 0;
      }
    }
  }
  set hass(value) {
    this._hass = value;
    const changedUser = this.userId !== value.user?.id;
    if (changedUser) {
      this.userId = value.user?.id;
      this.refreshLanguage();
      this.saved = void 0;
      this.draft = void 0;
      this.popup = void 0;
      this.error = "";
      this.caps = [];
      this.filters = allFilters();
      this.collapsedCategories = /* @__PURE__ */ new Set();
      this.hidePeek();
      this.confirmation?.resolve(false);
      this.confirmation = void 0;
    } else this.resolveLocale();
    const reconnect = this.isConnected && (changedUser || this.connection !== value.connection);
    if (reconnect) void this.connect();
    const ids = new Set(Object.values({ ...this.saved?.model.entity_settings, ...this.draft?.settings }).map((setting) => setting.entity_id));
    const registry = [];
    if (this.popup?.kind === "entities") {
      const p4 = this.popup;
      for (const cap of this.caps) if (cap.supported) {
        ids.add(cap.entity_id);
        registry.push([areaOf(value, cap.entity_id), selectable(cap, value)]);
        if (cap.entity_id === p4.selected && !matchesEntity(cap, value, p4.filters)) this.changeFilters(p4, p4.filters);
      }
      registry.push(Object.values(value.areas ?? {}).map((a3) => [a3.area_id, a3.name]));
    }
    const signature = JSON.stringify([viewTitle(this), registry, ...Array.from(ids, (eid) => {
      const state = value.states[eid];
      return [eid, state?.attributes.friendly_name, !!state, state?.state === "unknown" || state?.state === "unavailable"];
    })]);
    if (reconnect || signature !== this.hassViewSignature) {
      this.hassViewSignature = signature;
      this.requestUpdate();
    }
  }
  get hass() {
    return this._hass;
  }
  setConfig(_config) {
    this.requestUpdate();
  }
  getCardSize() {
    return 3 + (this.saved?.model.schedules.length ?? 0) * 3;
  }
  connectedCallback() {
    super.connectedCallback();
    this.refreshLanguage();
    window.addEventListener("storage", this.preferenceChanged);
    window.addEventListener("scheduling-manager-language", this.refreshLanguage);
    this.interval = setInterval(() => this.updateClock(), 3e4);
    document.addEventListener("visibilitychange", this.resume);
    window.addEventListener("beforeunload", this.beforeClose);
    document.addEventListener("pointerdown", this.peekInteraction, true);
    document.addEventListener("keydown", this.peekInteraction, true);
    document.addEventListener("scroll", this.previewLayout, true);
    window.addEventListener("resize", this.previewLayout);
    this.layoutResize = new ResizeObserver((entries) => {
      const width = entries[0].contentRect.width;
      if (this.lastLayoutWidth === void 0 || Math.abs(width - this.lastLayoutWidth) > 1) this.followCurrentOnResize = true;
      this.lastLayoutWidth = width;
      this.queueTimeLayout();
    });
    this.layoutResize.observe(this);
    if (this._hass) void this.connect();
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this.stopConnectionAttempt();
    this.unwatchConnection();
    window.removeEventListener("storage", this.preferenceChanged);
    window.removeEventListener("scheduling-manager-language", this.refreshLanguage);
    clearInterval(this.interval);
    document.removeEventListener("visibilitychange", this.resume);
    clearTimeout(this.activationTimer);
    window.removeEventListener("beforeunload", this.beforeClose);
    document.removeEventListener("pointerdown", this.peekInteraction, true);
    document.removeEventListener("keydown", this.peekInteraction, true);
    clearTimeout(this.peekTimer);
    this.peekTimer = void 0;
    this.peek = void 0;
    document.removeEventListener("scroll", this.previewLayout, true);
    window.removeEventListener("resize", this.previewLayout);
    this.layoutResize?.disconnect();
    if (this.layoutFrame !== void 0) cancelAnimationFrame(this.layoutFrame);
    this.layoutFrame = void 0;
  }
  async connect() {
    if (!this.isConnected || !this._hass) return;
    this.stopConnectionAttempt();
    const token = this.epoch, connection = this.hass.connection;
    if (this.connection !== connection) {
      this.unwatchConnection();
      this.connection = connection;
      connection.addEventListener?.("ready", this.connectionReady);
      connection.addEventListener?.("disconnected", this.connectionLost);
    }
    try {
      if (!await this.load(token)) return;
      const unsubscribe = await connection.subscribeMessage((data) => {
        if (token === this.epoch) this.accept(data);
      }, { type: "scheduling_manager/subscribe" });
      if (token !== this.epoch) unsubscribe();
      else this.unsubscribe = unsubscribe;
      if (token === this.epoch) {
        this.retryDelay = 1e3;
        this.connectionMessage = "";
      }
    } catch (e5) {
      this.retryConnection(e5, token);
    }
  }
  stopConnectionAttempt() {
    this.operation++;
    this.discovery++;
    this.read++;
    this.busy = false;
    this.awayAction = void 0;
    if (this.popup?.kind === "entities" && this.popup.loading) this.popup = void 0;
    this.epoch++;
    clearTimeout(this.retry);
    this.retry = void 0;
    this.unsubscribe?.();
    this.unsubscribe = void 0;
  }
  unwatchConnection() {
    this.connection?.removeEventListener?.("ready", this.connectionReady);
    this.connection?.removeEventListener?.("disconnected", this.connectionLost);
    this.connection = void 0;
  }
  retryConnection(error, token) {
    if (token !== this.epoch || !this.isConnected) return;
    const failure = error;
    this.connectionMessage = failure?.code === "unknown_command" || failure?.code === "not_loaded" ? () => this.t("waiting") : () => this.t("reconnect", { error: failure?.message ?? String(error) });
    clearTimeout(this.retry);
    this.retry = setTimeout(() => void this.connect(), this.retryDelay);
    this.retryDelay = Math.min(this.retryDelay * 2, 3e4);
  }
  async load(token = this.epoch) {
    if (!this._hass) return false;
    const hass = this.hass, previous = this.saved, read = ++this.read;
    try {
      const saved = await hass.callWS({ type: "scheduling_manager/get" });
      if (token !== this.epoch || !this.isConnected) return false;
      if (read === this.read) this.accept(saved, previous);
      return true;
    } catch (e5) {
      if (read === this.read) this.retryConnection(e5, token);
      return false;
    }
  }
  async refreshCaps() {
    const token = ++this.discovery, draft = this.draft, popup = this.popup;
    const current = () => token === this.discovery && this.isConnected && draft === this.draft && popup === this.popup;
    try {
      const caps = await this.hass.callWS({ type: "scheduling_manager/capabilities" });
      if (!current()) return false;
      this.caps = caps;
      return true;
    } catch (e5) {
      if (current()) this.fail(e5);
      return false;
    }
  }
  updateClock() {
    const clock = localClock(this.saved?.timezone ?? "UTC");
    if (clock.day !== this.clock.day || clock.minute !== this.clock.minute || clock.weekday !== this.clock.weekday) this.clock = clock;
  }
  get reloadBlocked() {
    return !!(this.draft || this.busy || this.popup || this.confirmation);
  }
  reloadDashboard() {
    if (!this.reloadBlocked) window.location.reload();
  }
  cardUpdateNotice() {
    const available = this.saved?.card_version;
    if (!available || available === "2.3.0") return A;
    return b2`<div class="card-update"><p role="status">${this.t("reloadNotice", { version: available })}${this.reloadBlocked ? " " + this.t(this.draft ? "finishEdit" : "finishAction") : ""}</p><button type="button" ?disabled=${this.reloadBlocked} @click=${this.reloadDashboard}>${this.t("reload")}</button></div>`;
  }
  hidePeek() {
    clearTimeout(this.peekTimer);
    this.peekTimer = void 0;
    this.peek = void 0;
  }
  resetPeekTimer() {
    clearTimeout(this.peekTimer);
    this.peekTimer = setTimeout(() => this.hidePeek(), 1e4);
  }
  openPreviewChooser(section) {
    if (this.popup?.kind === "preview-subs" && this.popup.sectionId === section.id) {
      this.closePreviewChooser();
      return;
    }
    clearTimeout(this.peekTimer);
    this.peekTimer = void 0;
    this.popup = { kind: "preview-subs", sectionId: section.id };
  }
  closePreviewChooser() {
    this.popup = void 0;
    if (this.peek) this.resetPeekTimer();
  }
  previewDay(section, day) {
    if (this.peek?.sectionId === section.id && this.peek.day === day) {
      this.hidePeek();
      return;
    }
    const sub = section.sub_schedules.find((schedule) => schedule.days.includes(day));
    if (!sub) return;
    if (sub.days.includes(this.clock.day)) {
      this.hidePeek();
      return;
    }
    this.peek = { sectionId: section.id, subId: sub.id, day };
    this.resetPeekTimer();
  }
  queueTimeLayout() {
    if (this.layoutFrame !== void 0 || !this.isConnected) return;
    this.layoutFrame = requestAnimationFrame(() => {
      this.layoutFrame = void 0;
      this.measureEntityLists();
      this.positionDisabledLabels();
      this.measureSharedTime();
      this.previewLayout();
    });
  }
  syncTimelineScroll(event) {
    const source = event.currentTarget;
    this.sharedScroll = source.scrollLeft;
    this.shadowRoot?.querySelectorAll("hsm-timeline").forEach((timeline) => {
      if (timeline !== source && Math.abs(timeline.scrollLeft - source.scrollLeft) > 1) timeline.scrollLeft = source.scrollLeft;
    });
    this.queueTimeLayout();
  }
  measureSharedTime() {
    const root = this.shadowRoot, card = root?.querySelector("ha-card"), sections = Array.from(root?.querySelectorAll("section") ?? []);
    if (!card || !sections.length) {
      if (this.sharedTime) this.sharedTime = void 0;
      return;
    }
    const bounds = card.getBoundingClientRect();
    const timeline = root.querySelector("hsm-timeline");
    const canvas = timeline?.shadowRoot?.querySelector("svg");
    const region = sections[0].querySelector(".timeline-region").getBoundingClientRect();
    let screenX;
    if (canvas?.getScreenCTM()) {
      const width = canvas.viewBox.baseVal.width;
      screenX = new DOMPoint(40 + this.clock.minute / 1440 * (width - 80), 0).matrixTransform(canvas.getScreenCTM()).x;
      const viewport = timeline.getBoundingClientRect();
      if (screenX < viewport.left || screenX > viewport.right) {
        if (this.followCurrentOnResize) {
          this.followCurrentOnResize = false;
          timeline.scrollLeft = 40 + this.clock.minute / 1440 * (width - 80) - viewport.width / 2;
          this.sharedScroll = timeline.scrollLeft;
          root.querySelectorAll("hsm-timeline").forEach((row) => {
            row.scrollLeft = timeline.scrollLeft;
          });
          this.queueTimeLayout();
          return;
        }
        if (this.sharedTime) this.sharedTime = void 0;
        return;
      }
    } else {
      const minimum = parseFloat(getComputedStyle(this).getPropertyValue("--timeline-min-width")) || 900;
      const width = Math.max(minimum, region.width), point = 40 + this.clock.minute / 1440 * (width - 80);
      const scroll = this.sharedScroll ?? Math.max(0, Math.min(width - region.width, point - region.width / 2));
      screenX = region.left + point - scroll;
    }
    this.followCurrentOnResize = false;
    const firstCanvas = sections[0].querySelector("hsm-timeline")?.shadowRoot?.querySelector("svg");
    const top = (firstCanvas?.getBoundingClientRect().top ?? sections[0].getBoundingClientRect().top + 36) - bounds.top;
    const height = sections[sections.length - 1].getBoundingClientRect().bottom - bounds.top - top - 8;
    const next = { left: screenX - bounds.left, top, height };
    if (!this.sharedTime || Object.keys(next).some((key) => Math.abs(next[key] - this.sharedTime[key]) > 0.5)) this.sharedTime = next;
  }
  fail(error) {
    const failure = error;
    this.error = () => this.i18n.feedback(failure?.message ?? String(error), failure?.code);
  }
  changed() {
    this.draft = { ...this.draft };
    this.openEditingCategory();
  }
  orderPeers() {
    const draft = this.draft;
    return this.saved.model.schedules.filter((section) => section.id !== draft.section.id && categoryKey(section) === categoryKey(draft.section));
  }
  moveSchedule(direction) {
    const draft = this.draft;
    draft.display_position = Math.max(0, Math.min(this.orderPeers().length, (draft.display_position ?? 0) + direction));
    this.changed();
  }
  openEditingCategory() {
    if (this.draft && this.collapsedCategories.has(categoryKey(this.draft.section))) {
      const next = new Set(this.collapsedCategories);
      next.delete(categoryKey(this.draft.section));
      this.collapsedCategories = next;
    }
  }
  ask(message) {
    const epoch = this.epoch, draft = this.draft;
    return new Promise((resolve) => {
      this.confirmation = { message, resolve: (yes) => resolve(yes && epoch === this.epoch && draft === this.draft) };
    });
  }
  async discard() {
    if (this.draft && !await this.ask(() => this.t("discard"))) return false;
    this.draft = void 0;
    this.popup = void 0;
    this.error = "";
    return true;
  }
  async edit(section) {
    this.hidePeek();
    if (!await this.discard() || !await this.refreshCaps() || this.draft || this.popup) return;
    const current = this.saved.model.schedules.find((s5) => s5.id === section.id);
    if (current) {
      this.draft = begin(this.saved.model, current);
      this.openEditingCategory();
    }
  }
  async save() {
    const draft = this.draft;
    const invalid = draftError(draft, this.caps);
    if (invalid) {
      this.error = () => draftError(draft, this.caps, this.t);
      return;
    }
    for (const sub of draft.section.sub_schedules) {
      const name = this.subName(sub);
      if (name) sub.name = name;
      else delete sub.name;
    }
    if (draft.deleted && draft.isNew) {
      this.draft = void 0;
      return;
    }
    this.busy = true;
    this.error = "";
    const settings = {};
    if (!draft.deleted) for (const member of draft.section.entities) settings[member.entity_key] = draft.settings[member.entity_key];
    if (await this.mutate({ type: "scheduling_manager/save_section", expected_revision: draft.revision, operation: draft.deleted ? "delete" : "upsert", section_id: draft.section.id, ...!draft.deleted ? { section: draft.section, settings, display_position: draft.display_position } : {} }) && this.draft === draft) {
      this.draft = void 0;
      this.popup = void 0;
    }
  }
  openAway() {
    this.hidePeek();
    this.error = "";
    const until = this.saved.model.away_until;
    this.popup = { kind: "away", revision: this.saved.model.revision, mode: until ? "until" : "now", until: localDateTime(this.saved.timezone, until ? new Date(until) : new Date(Date.now() + 864e5)) };
  }
  async rebind(key, replacement) {
    const saved = this.saved, id = saved.model.entity_settings[key].entity_id;
    if (await this.ask(() => this.t("confirmRebind", { id })) && this.saved === saved) {
      await this.mutate({ type: "scheduling_manager/rebind", entity_key: key, replacement_id: replacement, expected_revision: saved.model.revision });
    }
  }
  async away(enabled, until) {
    this.busy = true;
    this.awayAction = enabled ? "on" : "off";
    this.error = "";
    const revision = this.popup?.kind === "away" ? this.popup.revision : this.saved.model.revision;
    return this.mutate({ type: "scheduling_manager/set_away", away: enabled, expected_revision: revision, ...until !== void 0 ? { until } : {} });
  }
  async toggleSection(section) {
    await this.mutate({ type: "scheduling_manager/set_section_enabled", expected_revision: this.saved.model.revision, section_id: section.id, enabled: section.enabled === false });
  }
  toggleActivation(section) {
    this.hidePeek();
    this.error = "";
    if (this.saved.active_schedules?.[section.id]) {
      this.popup = { kind: "activation-notice" };
      return;
    }
    if (this.saved.activation_until?.[section.id]) {
      void this.setActivation(section.id, false);
      return;
    }
    if (section.activate_now === "prompt") {
      this.popup = { kind: "activation-start", sectionId: section.id, minutes: 15 };
      return;
    }
    void this.setActivation(section.id, true);
  }
  armActivationCountdown() {
    clearTimeout(this.activationTimer);
    if (!this.isConnected) return;
    const now = Date.now();
    let next = Infinity;
    for (const deadline of Object.values(this.saved?.activation_until ?? {})) {
      const remaining = Date.parse(deadline) - now;
      if (remaining > 0) next = Math.min(next, remaining % minuteMs || minuteMs);
    }
    if (Number.isFinite(next)) this.activationTimer = setTimeout(() => {
      this.requestUpdate();
      this.armActivationCountdown();
    }, next);
  }
  async setActivation(sectionId, active, minutes) {
    const popup = this.popup;
    if (await this.mutate({ type: "scheduling_manager/set_activation", expected_revision: this.saved.model.revision, section_id: sectionId, active, ...minutes !== void 0 ? { minutes } : {} }) && popup === this.popup && popup?.kind === "activation-start") this.popup = void 0;
  }
  addBand(detail) {
    const sub = this.draft.section.sub_schedules[this.draft.selected];
    if (sub.bands.length >= 10) {
      this.error = () => this.t("limit");
      return;
    }
    if (detail.reason) {
      if (detail.method === "doubleclick") {
        this.error = () => this.t("noHour");
        return;
      }
      this.popup = { kind: "band", start: time(Math.min(detail.start, 1435)), end: time(Math.min(detail.end, 1440)), reason: true };
      return;
    }
    sub.bands.push({ id: uuid(), start_minute: detail.start, end_minute: detail.end });
    sub.bands.sort((a3, b3) => a3.start_minute - b3.start_minute);
    this.changed();
  }
  async removeBand(band) {
    if (await this.ask(() => this.t("confirmBand", { start: time(band.start_minute), stop: time(band.end_minute) }))) {
      const sub = this.draft.section.sub_schedules[this.draft.selected];
      sub.bands = sub.bands.filter((b3) => b3.id !== band.id);
      this.changed();
      return true;
    }
    return false;
  }
  editBand(band) {
    this.popup = { kind: "band", band, settings: this.overrides(band), start: time(band.start_minute), end: time(band.end_minute), start_dynamic: band.start_dynamic ? { ...band.start_dynamic } : void 0, end_dynamic: band.end_dynamic ? { ...band.end_dynamic } : void 0, disabled: bandDisabled(band), disableMode: band.disabled_until ? "until" : "permanent", until: band.disabled_until };
  }
  overrides(value) {
    return { enforcement: value.enforcement ?? "inherit", recovery: value.recovery ?? "inherit" };
  }
  openSettings() {
    const model = this.saved.model;
    this.error = "";
    const original = { enforcement: model.enforcement ?? "flexible", recovery: model.recovery ?? "enabled" };
    this.popup = { kind: "global", revision: model.revision, original, settings: { ...original } };
  }
  settingsButton(section) {
    const kind = section ? "schedule" : "global";
    const label = this.t(section ? "scheduleSettings" : "global");
    return b2`<button type="button" class=${section ? "schedule-settings" : "settings-cog"}
      aria-label=${label} title=${label} aria-haspopup="dialog" aria-expanded=${this.popup?.kind === kind}
      ?disabled=${this.busy} @click=${() => {
      if (!section) {
        this.openSettings();
        return;
      }
      this.error = "";
      this.popup = { kind: "schedule", settings: this.overrides(section) };
    }}><ha-icon icon=${section ? "mdi:tune" : "mdi:cog"} aria-hidden="true"></ha-icon></button>`;
  }
  solarFor(sub) {
    return this.saved?.solar_times?.[solarDate(this.saved.timezone, sub && !sub.days.includes(this.clock.day) ? sub.days[0] : void 0)];
  }
  async temperature(key, target) {
    const sectionId = this.draft?.section.id;
    if (!await this.refreshCaps() || !this.draft || this.draft.section.id !== sectionId) return;
    const member = this.draft.section.entities.find((m3) => m3.entity_key === key);
    const value = target ? member?.target : member ? setbackFor(member, this.draft.settings[key]) : void 0;
    if (!value) return;
    const cap = this.cap(key);
    let converted = value.value;
    if (value.unit !== cap?.unit && cap) converted = cap.unit === "\xB0F" ? value.value * 9 / 5 + 32 : (value.value - 32) * 5 / 9;
    this.popup = { kind: "temperature", key, target, value: converted, shared: member?.setback_shared ?? false };
  }
  cap(key) {
    return this.caps.find((c5) => c5.entity_id === (this.draft?.settings[key] ?? this.saved?.model.entity_settings[key])?.entity_id);
  }
  async editState(key, start) {
    const sectionId = this.draft?.section.id;
    if (!await this.refreshCaps() || !this.draft || this.draft.section.id !== sectionId) return;
    const member = this.draft.section.entities.find((m3) => m3.entity_key === key);
    if (!member) return;
    let value = start ? member.start_state : member.end_state;
    const oldUnit = start ? member.start_unit : member.end_unit, cap = this.cap(key);
    if (typeof value === "number" && oldUnit && cap?.unit && oldUnit !== cap.unit && ["\xB0C", "\xB0F"].includes(oldUnit) && ["\xB0C", "\xB0F"].includes(cap.unit)) value = cap.unit === "\xB0F" ? value * 9 / 5 + 32 : (value - 32) * 5 / 9;
    this.popup = { kind: "state", key, start, value };
  }
  async showNewDraft(draft) {
    await this.updateComplete;
    if (!this.isConnected || this.draft !== draft || this.popup) return;
    const editor = this.shadowRoot?.querySelector("section.editing");
    const header = this.shadowRoot?.querySelector("header");
    if (!editor || !header) return;
    const inset = parseFloat(getComputedStyle(header).top) || 0;
    const margin = inset + header.getBoundingClientRect().height + 8;
    editor.style.scrollMarginTop = `${margin}px`;
    editor.scrollIntoView({ block: "start", inline: "nearest", behavior: "instant" });
    const overlap = header.getBoundingClientRect().bottom + 8 - editor.getBoundingClientRect().top;
    if (overlap > 1) {
      editor.style.scrollMarginTop = `${margin + overlap}px`;
      editor.scrollIntoView({ block: "start", inline: "nearest", behavior: "instant" });
    }
    editor.style.removeProperty("scroll-margin-top");
    await this.addEntity();
  }
  async addEntity() {
    const token = ++this.discovery;
    const draft = this.draft;
    if (!draft || this.popup || !this.saved?.editable || this.busy) return;
    const pending = { kind: "entities", loading: true, native: false, nativeArea: false, filters: allEntities(), query: "" };
    this.error = "";
    this.popup = pending;
    try {
      const [caps, native, nativeArea] = await Promise.all([
        this.hass.callWS({ type: "scheduling_manager/capabilities" }),
        nativePickerReady(this),
        nativeAreaReady(this, this.hass)
      ]);
      if (token !== this.discovery || this.popup !== pending) return;
      if (!this.isConnected || this.draft !== draft || this.busy || !this.saved?.editable) {
        this.popup = void 0;
        return;
      }
      this.caps = caps;
      this.popup = { ...pending, loading: false, native, nativeArea };
    } catch (error) {
      if (token === this.discovery && this.popup === pending) {
        this.popup = void 0;
        this.fail(error);
      }
    }
  }
  async applyPopup(event) {
    event.preventDefault();
    const p4 = this.popup;
    this.error = "";
    if (p4.kind === "global") {
      if (this.busy) return;
      if (!this.canSetPolicy || p4.settings.enforcement === p4.original.enforcement && p4.settings.recovery === p4.original.recovery) {
        this.popup = void 0;
        return;
      }
      if (await this.mutate({ type: "scheduling_manager/set_settings", expected_revision: p4.revision, ...p4.settings }) && this.popup === p4) this.popup = void 0;
      return;
    }
    if (p4.kind === "schedule") {
      Object.assign(this.draft.section, p4.settings);
      this.changed();
      this.popup = void 0;
      return;
    }
    if (p4.kind === "activation-notice") {
      this.popup = void 0;
      return;
    }
    if (p4.kind === "activation-start") {
      await this.setActivation(p4.sectionId, true, p4.minutes);
      return;
    }
    if (p4.kind === "activation-config") {
      if (p4.choice === "off") delete this.draft.section.activate_now;
      else this.draft.section.activate_now = p4.choice === "prompt" ? "prompt" : Number(p4.choice);
      this.changed();
      this.popup = void 0;
      return;
    }
    if (p4.kind === "away") {
      if (!await this.away(true, p4.mode === "until" ? p4.until : null)) return;
    } else if (p4.kind === "name") {
      if (!p4.value.trim()) {
        this.error = () => this.t("enterName");
        return;
      }
      try {
        this.draft = begin(this.saved.model, void 0, p4.value.trim());
      } catch (error) {
        this.fail(error);
        return;
      }
      this.openEditingCategory();
      this.popup = void 0;
      return this.showNewDraft(this.draft);
    } else if (p4.kind === "category") {
      const name = p4.choice === "new" ? p4.name.trim() : p4.choice.startsWith("category:") ? p4.choice.slice(9) : null;
      if (p4.choice === "new" && !name) {
        this.error = () => this.t("enterCategory");
        return;
      }
      if (categoryKey(this.draft.section) !== (name ? `category:${name}` : "none")) {
        this.draft.section.category = name;
        this.draft.display_position = this.orderPeers().length;
      }
      this.changed();
    } else if (p4.kind === "filters") {
      this.filters = normalizeFilters(p4.filters, filterOptions(this.saved.model.schedules, this.saved.locations, this.t));
      this.openEditingCategory();
    } else if (p4.kind === "temperature") {
      const cap = this.cap(p4.key);
      if (!cap || !validTemperature(p4.value, cap)) {
        this.error = () => this.t("invalidTemp");
        return;
      }
      const value = { value: p4.value, unit: cap.unit };
      const member = this.draft.section.entities.find((m3) => m3.entity_key === p4.key);
      if (p4.target) member.target = value;
      else {
        member.setback = value;
        member.setback_shared = !!p4.shared;
        if (p4.shared) this.draft.settings[p4.key].setback = value;
      }
      this.changed();
    } else if (p4.kind === "state") {
      const cap = this.cap(p4.key);
      if (!cap || !validState(p4.value, cap)) {
        this.error = () => this.t("invalidState");
        return;
      }
      const member = this.draft.section.entities.find((m3) => m3.entity_key === p4.key);
      if (p4.start) {
        member.start_state = p4.value;
        if (cap.kind === "number") member.start_unit = cap.unit ?? "";
      } else {
        member.end_state = p4.value;
        if (cap.kind === "number") member.end_unit = cap.unit ?? "";
      }
      this.changed();
    } else if (p4.kind === "entities") {
      const cap = entityChoices(this.caps, this.draft).find((c5) => c5.entity_id === p4.selected);
      if (!cap || !this.saved?.editable || !selectable(cap, this.hass) || !matchesEntity(cap, this.hass, p4.filters)) {
        this.error = () => this.t("chooseEntity");
        return;
      }
      const climate = cap.entity_id.startsWith("climate.");
      if (climate ? p4.target === void 0 || p4.setback === void 0 || !validTemperature(p4.target, cap) || !validTemperature(p4.setback, cap) : !validState(p4.start, cap) || !validState(p4.end, cap)) {
        this.error = () => climate ? this.t("invalidTemps") : this.t("invalidStates");
        return;
      }
      const existing = Object.entries(this.draft.settings).find(([, s5]) => s5.entity_id === cap.entity_id);
      const key = existing?.[0] ?? uuid();
      this.draft.settings[key] = existing?.[1] ?? { entity_id: cap.entity_id, registry_id: cap.registry_id, ...climate ? { setback: { value: p4.setback, unit: cap.unit } } : {} };
      if (climate && p4.shared) this.draft.settings[key].setback = { value: p4.setback, unit: cap.unit };
      this.draft.section.entities.push(climate ? { entity_key: key, target: { value: p4.target, unit: cap.unit }, setback: { value: p4.setback, unit: cap.unit }, setback_shared: !!p4.shared } : { entity_key: key, start_state: p4.start, end_state: p4.end, ...cap.kind === "number" ? { start_unit: cap.unit ?? "", end_unit: cap.unit ?? "" } : {} });
      this.changed();
    } else if (p4.kind === "sub-disable") {
      if (p4.disabled && p4.disableMode === "until" && !p4.until) {
        this.error = () => this.t("subDate");
        return;
      }
      delete p4.sub.enabled;
      delete p4.sub.disabled_until;
      if (p4.disabled) {
        p4.sub.enabled = false;
        if (p4.disableMode === "until") p4.sub.disabled_until = p4.until;
      }
      this.changed();
    } else if (p4.kind === "band") {
      const start = parseTime(p4.start);
      let end = parseTime(p4.end);
      const sub = this.draft.section.sub_schedules[this.draft.selected];
      if (!p4.end_dynamic && Number.isInteger(end)) {
        if (!p4.start_dynamic && Number.isInteger(start) && end < start + 5 && start < 1440) end = Math.min(1440, start + 5);
        if (p4.start_dynamic) {
          const minutes = resolvedBand({ id: "popup", start_minute: start, end_minute: end, start_dynamic: p4.start_dynamic }, this.solarFor(sub));
          if (minutes && end <= minutes[0]) end = Math.floor(end / 5) * 5;
        }
      }
      const band = { id: p4.band?.id ?? uuid(), start_minute: start, end_minute: end, ...p4.start_dynamic ? { start_dynamic: { ...p4.start_dynamic } } : {}, ...p4.end_dynamic ? { end_dynamic: { ...p4.end_dynamic } } : {} };
      Object.assign(band, this.overrides(p4.settings ?? {}));
      if (p4.band?.one_off || !p4.band && p4.one_off) band.one_off = true;
      if (p4.disabled && !band.one_off) {
        band.enabled = false;
        if (p4.disableMode === "until") {
          if (!p4.until) {
            this.error = () => this.t("bandDate");
            return;
          }
          band.disabled_until = p4.until;
        }
      }
      const error = bandError(sub, start, end, p4.band?.id, band);
      if (error) {
        this.error = () => bandError(sub, start, end, p4.band?.id, band, this.t);
        return;
      }
      if (p4.band) {
        delete p4.band.start_dynamic;
        delete p4.band.end_dynamic;
        delete p4.band.enabled;
        delete p4.band.disabled_until;
        Object.assign(p4.band, band);
        if (p4.band.one_off_run) delete p4.band.one_off_run.minutes;
      } else sub.bands.push(band);
      sub.bands.sort((a3, b3) => a3.start_minute - b3.start_minute);
      this.changed();
    }
    this.popup = void 0;
  }
  changeFilters(p4, filters) {
    if (this.popup !== p4 || !this.draft) return;
    const cap = entityChoices(this.caps, this.draft).find((c5) => c5.entity_id === p4.selected);
    this.error = "";
    if (p4.selected && (!cap || !matchesEntity(cap, this.hass, filters))) {
      this.popup = { kind: "entities", native: p4.native, nativeArea: p4.nativeArea, filters, query: p4.query };
      this.error = () => this.t("entityFilteredOut");
    } else this.popup = { ...p4, filters };
  }
  chooseEntity(p4, id) {
    if (this.popup !== p4 || !this.draft || !this.saved?.editable) return;
    const cap = entityChoices(this.caps, this.draft).find((c5) => c5.entity_id === id);
    const empty = { kind: "entities", native: p4.native, nativeArea: p4.nativeArea, filters: p4.filters, query: p4.query };
    this.error = "";
    if (!cap || !selectable(cap, this.hass) || !matchesEntity(cap, this.hass, p4.filters)) {
      this.popup = empty;
      if (id) this.error = () => this.t("chooseEntity");
      return;
    }
    if (p4.selected === id) return;
    if (!cap.entity_id.startsWith("climate.")) {
      let suggested2 = cap.current ?? "";
      if (!validState(suggested2, cap)) suggested2 = cap.kind === "number" ? cap.min ?? 0 : cap.options?.[0] ?? "";
      this.popup = { ...empty, selected: cap.entity_id, start: suggested2, end: suggested2 };
      return;
    }
    const existing = Object.values(this.draft.settings).find((s5) => s5.entity_id === cap.entity_id);
    const suggested = typeof cap.current === "number" && validTemperature(cap.current, cap) ? cap.current : cap.min;
    let setback = existing?.setback?.value ?? suggested;
    if (existing?.setback && existing.setback.unit !== cap.unit) setback = cap.unit === "\xB0F" ? setback * 9 / 5 + 32 : (setback - 32) * 5 / 9;
    this.popup = { ...empty, selected: cap.entity_id, target: suggested, setback, shared: false };
  }
  sharingField(p4, field, key) {
    return b2`<div class="setback-sharing"><label class="filter-check"><input type="checkbox" aria-label=${this.t("share")} .checked=${!!p4.shared} @change=${(event) => {
      p4.shared = event.target.checked;
      if (p4.shared && key) {
        const other = this.saved.model.schedules.some((section) => section.id !== this.draft.section.id && section.entities.some((member) => member.entity_key === key && member.setback_shared));
        const current = this.draft.section.entities.find((member) => member.entity_key === key)?.setback_shared;
        const value = this.draft.settings[key]?.setback, cap = this.cap(key);
        if (value && (other || current)) {
          p4[field] = value.unit === cap?.unit ? value.value : cap?.unit === "\xB0F" ? value.value * 9 / 5 + 32 : (value.value - 32) * 5 / 9;
        }
      }
      this.requestUpdate();
    }}>${this.t("share")}</label><small>${p4.shared ? this.t("sharedHelp") : this.t("localHelp")}</small></div>`;
  }
  trashIcon() {
    return b2`<svg class="trash-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg>`;
  }
  subName(sub) {
    return typeof sub?.name === "string" ? sub.name.trim() : "";
  }
  subLabel(sub, index) {
    const name = this.subName(sub);
    return `${index + 1}${name ? ` \xB7 ${name}` : ""}`;
  }
  section(section, editing) {
    const { t: t5, days } = this.i18n;
    const draft = editing ? this.draft : void 0;
    const settings = draft?.settings ?? this.saved.model.entity_settings;
    const selected = draft?.selected ?? section.sub_schedules.findIndex((s5) => s5.days.includes(this.clock.day));
    const sub = section.sub_schedules[selected];
    const subDisabled = !!sub && bandDisabled(sub);
    const allDaysAssigned = new Set(section.sub_schedules.flatMap((schedule) => schedule.days)).size === 7;
    const away = this.saved.model.away && section.away_enabled !== false;
    const enabled = section.enabled !== false;
    const canActivate = this.saved.activation_allowed?.includes(section.id) ?? this.saved.editable;
    const deadline = this.saved.active_schedules?.[section.id] ? void 0 : this.saved.activation_until?.[section.id];
    const countdown = deadline ? activationCountdown(deadline, t5) : void 0;
    const duration = typeof section.activate_now === "number" ? ` (${t5("minutes", { n: section.activate_now })})` : "";
    const activationLabel = t5(editing ? "manual" : "activateNow") + duration;
    const preview = !editing && this.peek?.sectionId === section.id ? section.sub_schedules.find((schedule) => schedule.id === this.peek.subId) : void 0;
    const displayedSub = preview ?? sub;
    const displayedSubNumber = displayedSub ? section.sub_schedules.indexOf(displayedSub) + 1 : void 0;
    const displayedSubLabel = displayedSub ? this.subLabel(displayedSub, displayedSubNumber - 1) : "";
    const viewStatus = !editing ? away ? "away" : !enabled ? "disabled" : !sub ? "noSchedule" : void 0 : void 0;
    return b2`<section class=${`${editing ? "editing " : !enabled ? "disabled-schedule " : ""}${this.popup?.kind === "preview-subs" && this.popup.sectionId === section.id ? "preview-open " : ""}${section.category ? "has-category" : ""}`} aria-label=${section.name} ?inert=${editing && this.busy}>
      ${editing && !draft?.deleted ? b2`<div class="editor-order-controls" role="group" aria-label=${this.t("order")}><button aria-label=${this.t("up")} title=${this.t("upHint")} ?disabled=${(draft?.display_position ?? 0) <= 0} @click=${() => this.moveSchedule(-1)}>↑</button><button aria-label=${this.t("down")} title=${this.t("downHint")} ?disabled=${(draft?.display_position ?? 0) >= this.orderPeers().length} @click=${() => this.moveSchedule(1)}>↓</button></div>` : A}
      ${section.category ? b2`<span class="category-watermark" aria-label=${t5("categoryName", { name: section.category })}>${section.category}</span>` : A}
      <div class="schedule-panel">
      <div class="section-meta">
        <button class="name" ?disabled=${!editing} @click=${() => {
      const name = prompt(this.t("rename"), section.name);
      if (name !== null) {
        section.name = name;
        this.changed();
      }
    }}>${section.name}</button>
        ${!editing ? b2`<div class="tools">${section.activate_now !== void 0 ? b2`<button class=${`activate-now ${countdown ? "running" : "disable"}`} ?disabled=${!canActivate || this.busy || !enabled || away} aria-pressed=${!!countdown} aria-label=${t5("activateName", { name: section.name })} aria-description=${countdown ? t5("remaining", { time: countdown }) + (canActivate ? " " + t5("endManual") : "") : A} title=${!canActivate ? this.t("denied") : !enabled ? this.t("enableFirst") : away ? this.t("suspended") : countdown ? t5("endHint", { time: countdown }) : activationLabel} @click=${() => this.toggleActivation(section)}>${countdown ? b2`<span>${countdown}</span>` : b2`<ha-icon icon="mdi:lightning-bolt" aria-hidden="true"></ha-icon>`}</button>` : A}<button class=${enabled ? "disable" : "enable"} ?disabled=${!this.saved.editable || this.busy} aria-label=${t5(enabled ? "disableName" : "enableName", { name: section.name })} title=${enabled ? this.t("disableHint") : this.t("enableHint")} @click=${() => this.toggleSection(section)}>${enabled ? this.t("disable") : this.t("enable")}</button>
          <button class="burger" ?disabled=${!this.saved.editable || this.busy} aria-label=${t5("edit", { name: section.name })}
            title=${t5("edit", { name: section.name })} @click=${() => this.edit(section)}><ha-icon icon="mdi:pencil" aria-hidden="true"></ha-icon></button></div>` : A}
      </div>
      ${section.entities.length > 6 ? b2`<div class="entity-scroll-controls"><span>${this.i18n.count("entities", section.entities.length)}</span><button aria-label=${t5("scrollUp", { name: section.name })} @click=${(e5) => this.scrollEntities(e5, -1)}>↑</button><button aria-label=${t5("scrollDown", { name: section.name })} @click=${(e5) => this.scrollEntities(e5, 1)}>↓</button></div>` : A}
      <div class=${`entity-list ${section.entities.length > 6 ? "overflowing" : ""}`} role="region" aria-label=${t5("entities", { name: section.name })} tabindex=${section.entities.length > 6 ? "0" : "-1"}><div class="entities">${section.entities.map((member) => {
      const setting = settings[member.entity_key];
      const cap = this.caps.find((c5) => c5.entity_id === setting.entity_id);
      const liveState = this.hass.states[setting.entity_id];
      const available = !!liveState && (liveState.state === void 0 ? !!cap?.available : !["unknown", "unavailable"].includes(liveState.state));
      const temp = (value, target) => b2`<button class=${target ? "target" : "setback"} ?disabled=${!editing} aria-label=${t5("forEntity", { label: t5(target ? "target" : member.setback_shared ? "shared" : "setback"), name: cap?.name ?? setting.entity_id })} @click=${() => this.temperature(member.entity_key, target)}>${this.i18n.number(value.value)}<small>${value.unit}</small></button>`;
      const state = (value, start) => b2`<button class=${start ? "target" : "setback"} ?disabled=${!editing} aria-label=${t5("forEntity", { label: t5(start ? "startState" : "stopState"), name: cap?.name ?? setting.entity_id })} @click=${() => this.editState(member.entity_key, start)}>${this.i18n.state(value, setting.entity_id, this.saved.timezone)}${start ? member.start_unit ? b2`<small>${member.start_unit}</small>` : A : member.end_unit ? b2`<small>${member.end_unit}</small>` : A}</button>`;
      const climate = setting.entity_id.startsWith("climate.");
      return b2`<div class="entity">${climate ? temp(member.target, true) : state(member.start_state, true)}<span title=${setting.entity_id}>${liveState?.attributes.friendly_name ?? cap?.name ?? setting.entity_id}${!available ? b2`<small>${t5("cached")}</small>` : A}</span>${climate ? temp(setbackFor(member, setting), false) : state(member.end_state, false)}${editing ? b2`<button class="trash-button entity-trash" aria-label=${t5("remove", { name: setting.entity_id })} title=${t5("removeEntity")} @click=${async () => {
        if (await this.ask(() => this.t("confirmEntity"))) {
          section.entities = section.entities.filter((m3) => m3.entity_key !== member.entity_key);
          this.changed();
        }
      }}>${this.trashIcon()}</button>` : A}</div>`;
    })}</div></div>
      ${editing ? b2`<div class="edit-footer"><div class="edit-actions">
        <button class="add" title=${t5("addEntity")} @click=${this.addEntity}>＋ ${t5("entity")}</button>
        <button class=${section.away_enabled !== false ? "selected" : "disable"} title=${t5(section.away_enabled !== false ? "included" : "excluded")}
          aria-label=${t5("awayParticipation")} aria-pressed=${section.away_enabled !== false}
          @click=${() => {
      section.away_enabled = section.away_enabled === false;
      this.changed();
    }}>${t5(section.away_enabled !== false ? "includedShort" : "excludedShort")}</button>
        <div class="activation-actions">
          <button class=${section.activate_now !== void 0 ? "selected" : "disable"} title=${activationLabel} aria-label=${activationLabel}
            aria-pressed=${section.activate_now !== void 0}
            @click=${() => {
      this.error = "";
      this.popup = { kind: "activation-config", choice: String(section.activate_now ?? "prompt") };
    }}>${t5("manualShort")}${duration}</button>
          ${this.settingsButton(section)}
        </div>
      </div><div class="edit-bottom"><button class="category-button" aria-label=${this.t("assign")} @click=${() => {
      this.popup = { kind: "category", choice: section.category ? `category:${section.category}` : "none", name: "" };
    }}>${section.category ? t5("categoryName", { name: section.category }) : t5("category")}</button><div class="tools"><button class="trash-button section-trash" aria-label=${this.t("removeSchedule")} title=${this.t("deleteSchedule")} @click=${async () => {
      if (await this.ask(() => this.t("confirmSchedule"))) {
        this.draft.deleted = true;
        this.changed();
      }
    }}>${this.trashIcon()}</button><button ?disabled=${this.busy} @click=${() => this.discard()}>${this.t("cancel")}</button><button class="save" ?disabled=${this.busy || !!draftError(draft, this.caps)} @click=${this.save}>${this.t("save")}</button></div></div></div>` : A}
      </div>
      <div class="timeline-region" data-preview-scope=${section.id}>
        ${!editing ? b2`<div class="view-days" role="list" aria-label=${this.t("scheduleDays")}>${days.map((label, day) => {
      const owner = section.sub_schedules.find((schedule) => schedule.days.includes(day));
      if (!owner) return b2`<span class="view-day unscheduled" role="listitem" aria-label=${t5("noDay", { day: label })}>${label}</span>`;
      if (owner === sub) return b2`<span role="listitem"><button class=${`view-day active ${bandDisabled(owner) ? "disabled-day" : ""}`} aria-label=${t5("currentDay", { day: label }) + (bandDisabled(owner) ? t5("disabledSuffix") : "")} @click=${() => this.previewDay(section, day)}>${label}</button></span>`;
      const previewed = owner === preview;
      return b2`<span role="listitem"><button class=${`view-day inactive ${previewed ? "previewed" : ""} ${bandDisabled(owner) ? "disabled-day" : ""}`} aria-label=${t5("previewDay", { day: label }) + (bandDisabled(owner) ? t5("disabledSuffix") : "")} aria-pressed=${previewed} @click=${() => this.previewDay(section, day)}>${label}</button></span>`;
    })}<span class="preview-selection" role="listitem" data-preview-chooser=${section.id}><span class="preview-size" aria-hidden="true">${section.sub_schedules.map((schedule, index) => b2`<span>${this.subLabel(schedule, index)}</span>`)}</span>${displayedSubNumber ? b2`<button class=${`view-sub-number ${preview ? "preview" : "current"} ${this.subName(displayedSub) ? "named" : ""}`} aria-label=${t5(preview ? "chooseOther" : "chooseCurrent", { name: displayedSubLabel })} aria-expanded=${this.popup?.kind === "preview-subs" && this.popup.sectionId === section.id} title=${t5("choosePreview")} @click=${() => this.openPreviewChooser(section)}>${displayedSubLabel}</button>` : A}${this.popup?.kind === "preview-subs" && this.popup.sectionId === section.id ? this.previewChoices(section, displayedSub) : A}</span></div>` : A}
        ${!editing && !viewStatus && displayedSub?.disabled_until && bandDisabled(displayedSub) ? b2`<p class="sub-disabled-until">${t5("disabledUntil", { date: awayUntilLabel(displayedSub.disabled_until, this.saved.timezone, this.i18n.locale) })}</p>` : A}
        ${draft?.deleted ? b2`<p class="empty">${this.t("deleting")}</p>` : b2`
          ${editing ? b2`<div class="days">${days.map((day, d3) => {
      const owner = section.sub_schedules.findIndex((s5) => s5.days.includes(d3));
      const blocked = owner !== -1 && owner !== selected, locked = sub.bands.some((b3) => b3.one_off_run);
      return b2`<button class=${sub.days.includes(d3) ? `selected ${bandDisabled(sub) ? "disabled-day" : ""}` : ""} ?disabled=${blocked || locked} title=${locked ? this.t("readOnly") : blocked ? t5("assigned", { n: owner + 1 }) : day} aria-pressed=${sub.days.includes(d3)} @click=${() => {
        sub.days = sub.days.includes(d3) ? sub.days.filter((v3) => v3 !== d3) : [...sub.days, d3];
        this.changed();
      }}>${day}</button>`;
    })}
            <select class="sub-selector" aria-label=${this.t("chooseSub")} .value=${String(selected)} @change=${(e5) => {
      this.draft.selected = Number(e5.target.value);
      this.changed();
    }}>${section.sub_schedules.map((schedule, index) => b2`<option value=${String(index)} ?selected=${index === selected} title=${schedule.days.map((day) => days[day]).join(", ") || this.t("noDays")}>${this.subLabel(schedule, index)}</option>`)}</select>
            ${section.sub_schedules.length < 7 && !allDaysAssigned ? b2`<button class="add" aria-label=${this.t("addSub")} title=${this.t("addSub")} @click=${() => {
      section.sub_schedules.push(newSub());
      this.draft.selected = section.sub_schedules.length - 1;
      this.changed();
    }}>＋</button>` : A}
            <button class=${subDisabled ? "enable" : "disable"} aria-label=${t5(subDisabled ? "enableSub" : "disableSub")} @click=${() => {
      if (subDisabled) {
        delete sub.enabled;
        delete sub.disabled_until;
        this.changed();
      } else {
        this.popup = { kind: "sub-disable", sub, disabled: false, disableMode: sub.disabled_until ? "until" : "permanent", until: sub.disabled_until };
      }
    }}>${subDisabled ? this.t("enable") : this.t("disable")}</button>
            ${section.sub_schedules.length > 1 ? b2`<button class="remove" aria-label=${this.t("deleteSub")} title=${this.t("deleteSub")} @click=${async () => {
      if (await this.ask(() => this.t("confirmSub"))) {
        section.sub_schedules.splice(selected, 1);
        this.draft.selected = 0;
        this.changed();
      }
    }}>${this.trashIcon()}</button>` : A}
          </div><label class="sub-name">${this.t("subOptional")}<input aria-label=${this.t("subName")} placeholder=${t5("subNumber", { n: selected + 1 })} .value=${l3(typeof sub.name === "string" ? sub.name : "")} @input=${(e5) => {
      sub.name = e5.target.value;
      this.changed();
    }}></label>${away ? b2`<p>${this.t("awayPaused")}</p>` : !enabled ? b2`<p>${this.t("scheduleDisabled")}</p>` : A}` : A}
          ${viewStatus ? b2`<p class=${`empty ${viewStatus === "disabled" ? "disabled-empty " : ""}${preview ? "peek-status" : ""}`}>${viewStatus === "disabled" ? b2`<span class="disabled-placeholder" aria-hidden="true">${this.t("disabled")}</span><span class="disabled-label">${this.t("disabled")}</span>` : t5(viewStatus)}</p>` : A}
          ${viewStatus && !preview ? A : b2`<div class=${`peek-timeline ${viewStatus ? "status-preview" : ""}`}><hsm-timeline .t=${t5} .sub=${viewStatus ? this.emptyTimeline : sub} .solarMinutes=${this.solarFor(editing ? sub : void 0)} .previewSolarMinutes=${this.saved?.solar_times?.[solarDate(this.saved.timezone, this.peek?.day)]} .previewSub=${preview} .previewDay=${preview ? days[this.peek.day] : ""} .edit=${editing} .minute=${this.clock.minute} .showCurrentTime=${false} @scroll=${this.syncTimelineScroll} @timeline-layout=${this.queueTimeLayout} @band-change=${() => this.changed()} @band-add=${(e5) => this.addBand(e5.detail)} @band-delete=${(e5) => this.removeBand(e5.detail)} @band-edit=${(e5) => this.editBand(e5.detail)}></hsm-timeline></div>`}
          ${editing ? b2`<button class="add-band" ?disabled=${sub.bands.length >= 10} @click=${() => {
      this.popup = { kind: "band", start: "12:00", end: "13:00" };
    }}>＋ ${t5("addBand")}</button>` : A}
        `}
      </div>
    </section>`;
  }
  measureEntityLists() {
    this.shadowRoot?.querySelectorAll(".entity-list.overflowing").forEach((list) => {
      const entities = Array.from(list.querySelectorAll(".entity")).slice(0, 6);
      const grid = list.querySelector(".entities");
      const top = grid.getBoundingClientRect().top;
      const height = Math.ceil(Math.max(...entities.map((entity) => entity.getBoundingClientRect().bottom)) - top);
      if (height > 0 && list.style.maxHeight !== `${height}px`) list.style.maxHeight = `${height}px`;
    });
  }
  positionDisabledLabels() {
    this.shadowRoot?.querySelectorAll(".disabled-label").forEach((label) => {
      const section = label.closest("section"), category = section?.querySelector(".category-watermark"), panel = section?.querySelector(".schedule-panel");
      const region = label.closest(".timeline-region"), status = label.parentElement;
      if (!region || !status) return;
      const regionRect = region.getBoundingClientRect(), labelHeight = label.getBoundingClientRect().height;
      if (!matchMedia("(max-width: 850px)").matches && category) {
        const rect = category.getBoundingClientRect();
        label.style.top = `${rect.top + rect.height / 2 - regionRect.top - labelHeight / 2}px`;
        status.style.height = "56px";
      }
    });
  }
  scrollEntities(event, direction) {
    const list = event.currentTarget.closest(".schedule-panel")?.querySelector(".entity-list");
    list?.scrollBy({ top: direction * list.clientHeight, behavior: "smooth" });
  }
  toggleCategory(group2) {
    const next = new Set(this.collapsedCategories);
    if (next.has(group2.key)) next.delete(group2.key);
    else {
      next.add(group2.key);
      if (group2.sections.some((section) => section.id === this.peek?.sectionId)) {
        this.hidePeek();
        if (this.popup?.kind === "preview-subs") this.popup = void 0;
      }
    }
    this.collapsedCategories = next;
  }
  setAllCategories(groups, collapsed) {
    this.hidePeek();
    if (this.popup?.kind === "preview-subs") this.popup = void 0;
    this.collapsedCategories = collapsed ? /* @__PURE__ */ new Set([...this.collapsedCategories, ...groups.map((group2) => group2.key), ...this.saved?.model.schedules.map(categoryKey) ?? []]) : /* @__PURE__ */ new Set();
  }
  categoryView(group2) {
    const collapsed = this.collapsedCategories.has(group2.key), id = `group-${encodeURIComponent(group2.key)}`;
    return b2`<div class="category-group" data-category=${group2.key}><button class=${`category-heading ${group2.active ? "running" : ""}`} aria-label=${this.t(collapsed ? "expand" : "collapse", { name: group2.name })} aria-expanded=${!collapsed} aria-controls=${id} @click=${() => this.toggleCategory(group2)}><span class="category-activity">${group2.active ? this.i18n.count("active", group2.active) : A}</span><span class="category-title">${group2.name}</span><span class="category-arrow" aria-hidden="true"><svg class=${collapsed ? "" : "expanded"} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></span></button><div id=${id} class="category-content" role="region" aria-label=${this.t("schedules", { name: group2.name })} ?hidden=${collapsed}>${collapsed ? A : c4(group2.sections, (section) => section.id, (section) => this.section(section, this.draft?.section.id === section.id))}</div></div>`;
  }
  previewChoices(section, displayed) {
    const { days } = this.i18n;
    const current = section.sub_schedules.find((sub) => sub.days.includes(this.clock.day));
    const options = section.sub_schedules.filter((sub) => sub !== displayed);
    return b2`<div class="preview-options" role="group" aria-label=${this.t("preview")}>${options.map((sub) => b2`<button type="button" class=${sub === current ? "selected" : ""} @click=${() => {
      this.popup = void 0;
      this.previewDay(section, sub.days[0]);
    }}>${this.subLabel(sub, section.sub_schedules.indexOf(sub))}<small>${sub === current ? this.t("current") + " \xB7 " : ""}${sub.days.map((day) => days[day]).join(", ")}</small></button>`)}${!options.length ? b2`<span>${this.t("noMore")}</span>` : A}</div>`;
  }
  placePreviewOptions() {
    const menu = this.shadowRoot?.querySelector(".preview-options");
    const card = this.shadowRoot?.querySelector("ha-card");
    if (!menu || !card) return;
    const anchor = menu.parentElement.getBoundingClientRect(), bounds = card.getBoundingClientRect();
    const left = Math.max(bounds.left + 8, 0), right = Math.min(bounds.right - 8, window.innerWidth);
    menu.style.maxWidth = `${Math.max(0, Math.min(260, right - left))}px`;
    menu.style.minWidth = "0";
    const width = menu.getBoundingClientRect().width;
    menu.style.left = `${Math.max(left, Math.min(anchor.left + 4, right - width)) - anchor.left}px`;
    const below = Math.min(bounds.bottom - 8, window.innerHeight - 8) - anchor.bottom - 4;
    const above = anchor.top - Math.max(bounds.top + 8, 8) - 4;
    const up = below < 44 && above > below;
    const height = Math.max(0, Math.min(120, up ? above : below));
    menu.style.maxHeight = `${height}px`;
    menu.style.top = up ? `${-height - 4}px` : `${anchor.height + 4}px`;
  }
  entityFilters(p4, pool) {
    const { t: t5, language, locale } = this.i18n;
    const { domains, areas } = filterChoices(pool, this.hass);
    const { domain, areaId } = p4.filters;
    const names = domains.map((id) => ({ id, name: typeName(id, language) }));
    const rooms = areas.map((a3) => ({ id: a3.area_id, name: a3.name }));
    const select = (field, label, all, items) => {
      const value = p4.filters[field];
      return b2`<label><span>${label}</span><select class=${field} aria-label=${label} ?disabled=${!items.length && !value}
        @change=${(e5) => this.changeFilters(p4, { ...p4.filters, [field]: e5.target.value })}>
        <option value="" ?selected=${!value}>${all}</option>
        ${value && !items.some((item) => item.id === value) ? b2`<option disabled selected value=${value}>${t5("unavailable")}</option>` : A}
        ${items.sort((a3, b3) => a3.name.localeCompare(b3.name, locale)).map((item) => b2`<option value=${item.id} ?selected=${value === item.id}>${item.name}</option>`)}
      </select></label>`;
    };
    const allowed = new Set(rooms.map((a3) => a3.id));
    return b2`<div class="entity-filters" role="group" aria-labelledby="filter-by">
      <strong id="filter-by">${t5("filterBy")}</strong>
      ${p4.nativeArea && rooms.length && (!areaId || allowed.has(areaId)) ? b2`
        <div class="area-field"><span>${t5("area")}</span>
        <ha-area-picker aria-label=${t5("area")} .label=${areaId ? "" : t5("allAreaChoices")} .value=${l3(areaId || void 0)}
          .noAdd=${true} no-add .excludeAreas=${Object.keys(this.hass.areas ?? {}).filter((id) => !allowed.has(id))}
          @value-changed=${(e5) => {
      e5.stopPropagation();
      const id = e5.detail.value ?? "";
      if (!id || allowed.has(id)) this.changeFilters(p4, { domain, areaId: id });
      else this.requestUpdate();
    }}></ha-area-picker></div>` : select("areaId", t5("area"), t5("allAreaChoices"), rooms)}
      ${select("domain", t5("entityType"), t5("allTypeChoices"), names)}
    </div>`;
  }
  entityPicker(p4, choices) {
    const { t: t5 } = this.i18n;
    const available = choices.filter((c5) => selectable(c5, this.hass));
    const empty = b2`<p role="status">${t5(p4.filters.domain || p4.filters.areaId ? "noEntityMatches" : "noEntities")}</p>`;
    const clear = p4.selected ? b2`<button type="button" @click=${() => this.chooseEntity(p4, void 0)}>${t5("clearEntity")}</button>` : A;
    if (p4.native) {
      if (!available.length) return b2`${empty}${p4.selected ?? A}${clear}`;
      return b2`<ha-entity-picker aria-label=${t5("entity")} .value=${l3(p4.selected)} ?data-empty=${!p4.selected}
        .includeEntities=${available.map((c5) => c5.entity_id)} .allowCustomEntity=${false}
        .disabled=${this.busy || !this.saved?.editable} show-entity-id
        @value-changed=${(event) => {
        event.stopPropagation();
        this.chooseEntity(p4, event.detail.value);
      }}></ha-entity-picker>`;
    }
    const query = p4.query.trim().toLowerCase();
    const matches = choices.filter((c5) => (c5.name + " " + c5.entity_id).toLowerCase().includes(query));
    return b2`<label class="entity-search"><input aria-label=${t5("searchEntities")} placeholder=${t5("searchEntities")} .value=${p4.query}
        @input=${(e5) => {
      p4.query = e5.target.value;
      this.requestUpdate();
    }}></label>
      <div class="choices">${matches.map((c5) => b2`<button type="button" class=${p4.selected === c5.entity_id ? "selected" : ""}
        aria-pressed=${p4.selected === c5.entity_id} ?disabled=${!selectable(c5, this.hass)}
        @click=${() => this.chooseEntity(p4, c5.entity_id)}>${c5.name}<small>${c5.entity_id}${!selectable(c5, this.hass) ? " \xB7 " + t5("unavailable") : ""}</small></button>`)}</div>
      ${!available.length ? empty : A}${clear}`;
  }
  popupView() {
    const { t: t5, days } = this.i18n;
    const p4 = this.popup;
    if (!p4 || p4.kind === "preview-subs") return A;
    const pool = p4.kind === "entities" ? entityChoices(this.caps, this.draft) : [];
    const choices = p4.kind === "entities" ? pool.filter((c5) => matchesEntity(c5, this.hass, p4.filters)) : [];
    const cap = p4.kind === "temperature" || p4.kind === "state" ? this.cap(p4.key) : p4.kind === "entities" ? choices.find((c5) => c5.entity_id === p4.selected) : void 0;
    const focusHeading = p4.kind === "entities" && (p4.native || p4.loading);
    const cannotApply = p4.kind === "entities" && (!this.saved?.editable || !selectable(cap, this.hass));
    const numeric = (label, key, value, disabled = false) => b2`<label>${label} ${cap?.unit ?? ""}<input aria-label=${label} type="number" required min=${cap?.min ?? ""} max=${cap?.max ?? ""} step=${cap?.step ?? "any"} .value=${l3(String(value ?? ""))} ?disabled=${disabled} @input=${(e5) => {
      p4[key] = Number(e5.target.value);
    }}></label>`;
    const stateField = (label, value, set) => {
      if (cap?.kind === "number") return b2`<label>${label} ${cap.unit ?? ""}<input aria-label=${label} type="number" required min=${cap.min ?? ""} max=${cap.max ?? ""} step=${cap.step ?? "any"} .value=${String(value ?? "")} @input=${(e5) => set(Number(e5.target.value))}></label>`;
      let displayed = String(value ?? "");
      if (cap?.kind === "datetime") {
        displayed = displayed.replace(" ", "T");
        if (/(?:Z|[+-]\d{2}:\d{2})$/.test(displayed) && Number.isFinite(Date.parse(displayed))) {
          const parts = new Intl.DateTimeFormat("en-CA", { timeZone: this.saved?.timezone ?? "UTC", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date(displayed));
          const part = (type) => parts.find((p5) => p5.type === type)?.value ?? "";
          displayed = `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}:${part("second")}`;
        }
      }
      if (["text", "date", "time", "datetime"].includes(cap?.kind ?? "")) return b2`<label>${label}<input aria-label=${label} type=${cap?.kind === "datetime" ? "datetime-local" : cap?.kind ?? "text"} step="1" ?required=${cap?.kind !== "text" || (cap.min_length ?? 0) > 0} minlength=${cap?.min_length ?? 0} maxlength=${cap?.max_length ?? 255} pattern=${cap?.pattern ?? ".*"} .value=${displayed} @input=${(e5) => set(e5.target.value)}></label>`;
      return b2`<label>${label}<select aria-label=${label} required .value=${String(value ?? "")} @change=${(e5) => set(e5.target.value)}><option value="" disabled ?selected=${value === void 0}>${this.t("choose")}</option>${(cap?.options ?? []).map((option) => b2`<option value=${option} ?selected=${option === value}>${option ? this.i18n.state(option, cap.entity_id) : t5("blank")}</option>`)}</select></label>`;
    };
    const previewSub = this.draft?.section.sub_schedules[this.draft.selected];
    const previewDate = solarDate(this.saved?.timezone ?? "UTC", previewSub && !previewSub.days.includes(this.clock.day) ? previewSub.days[0] : void 0);
    const resolved = p4.kind === "band" && validDynamic(p4.start_dynamic) && validDynamic(p4.end_dynamic) ? resolvedBand({ id: "popup-preview", start_minute: parseTime(p4.start), end_minute: parseTime(p4.end), start_dynamic: p4.start_dynamic, end_dynamic: p4.end_dynamic }, this.solarFor(previewSub)) : void 0;
    const endMinimum = p4.kind === "band" && !p4.end_dynamic && resolved && Number.isFinite(resolved[0]) ? Math.min(1440, resolved[0] + (p4.start_dynamic ? 0 : 5)) : void 0;
    const displayedStop = resolved && Number.isFinite(resolved[1]) ? Math.max(resolved[1], endMinimum ?? 0) : void 0;
    const fixedTime = (endpoint, label) => {
      if (p4.kind !== "band") return A;
      const value = endpoint === "end" && displayedStop !== void 0 ? time(displayedStop) : p4[endpoint];
      const [hour, minute] = value.split(":").map(Number);
      const minutes = Array.from({ length: 12 }, (_2, i7) => i7 * 5);
      if (endpoint === "end" && hour === 23) minutes.push(59);
      if (!minutes.includes(minute)) minutes.push(minute);
      minutes.sort((a3, b3) => a3 - b3);
      const pad = (n4) => String(n4).padStart(2, "0");
      const change = (part, event) => {
        const chosen = Number(event.target.value);
        const h4 = part === "hour" ? chosen : hour;
        const m3 = part === "minute" ? chosen : Math.floor(minute / 5) * 5;
        const requested = parseTime(`${pad(h4)}:${pad(m3)}`);
        p4[endpoint] = time(requested);
        this.requestUpdate();
      };
      return b2`<div class="fixed-time" role="group" aria-label=${t5("time", { label })}><select aria-label=${t5("hour", { label })} .value=${l3(pad(hour))} @change=${(e5) => change("hour", e5)}>${Array.from({ length: 24 }, (_2, h4) => b2`<option value=${pad(h4)} ?selected=${h4 === hour}>${pad(h4)}</option>`)}</select><span aria-hidden="true">:</span><select aria-label=${t5("minute", { label })} .value=${l3(pad(minute))} @change=${(e5) => change("minute", e5)}>${minutes.map((m3) => b2`<option value=${pad(m3)} ?selected=${m3 === minute}>${pad(m3)}</option>`)}</select></div>`;
    };
    const activationTitle = p4.kind === "global" ? this.t("settings") : p4.kind === "schedule" ? this.t("scheduleSettings") : p4.kind === "band" ? this.t("band") : p4.kind === "activation-config" ? this.t("manual") : p4.kind === "activation-start" || p4.kind === "activation-notice" ? this.t("activateNow") : void 0;
    return b2`<div class="backdrop"><div class=${`dialog popup-${p4.kind}`} role="dialog" aria-modal="true" aria-label=${activationTitle ?? (p4.kind === "away" ? t5("awayMode") : p4.kind === "entities" ? t5("addEntity") : t5("editor"))} @keydown=${(e5) => {
      if (e5.defaultPrevented) return;
      if (e5.target instanceof HTMLElement && e5.target.matches("ha-entity-picker,ha-area-picker") && e5.key === "Tab") return;
      if (e5.key === "Escape" && !this.busy) this.popup = void 0;
      if (e5.key !== "Tab") return;
      const controls = Array.from(e5.currentTarget.querySelectorAll('h3[tabindex="0"],button:not(:disabled),input:not(:disabled),select:not(:disabled)')).filter((node) => !(node instanceof HTMLInputElement && node.type === "radio" && !node.checked));
      const index = controls.indexOf(this.shadowRoot.activeElement);
      if (index < 0 || (e5.shiftKey ? index === 0 : index === controls.length - 1)) {
        controls.at(e5.shiftKey ? -1 : 0)?.focus();
        e5.preventDefault();
      }
    }}><form @submit=${this.applyPopup}>
      <h3 tabindex=${focusHeading ? "0" : p4.kind === "global" ? "-1" : A}>${p4.kind === "entities" ? b2`<ha-icon icon="mdi:plus-circle-outline" aria-hidden="true"></ha-icon>${t5("addEntity")}` : activationTitle ?? (p4.kind === "name" ? t5("newSchedule") : p4.kind === "temperature" ? t5("temperature") : p4.kind === "state" ? t5("state") : p4.kind === "band" ? t5("band") : p4.kind === "category" ? t5("scheduleCategory") : p4.kind === "filters" ? t5("filters") : p4.kind === "away" ? t5("awayMode") : t5("subs"))}</h3>
      ${p4.kind === "global" ? this.languageField() : A}
      ${p4.kind === "schedule" || p4.kind === "global" && this.canSetPolicy ? policyFields(p4.kind, p4.settings, () => this.requestUpdate(), t5) : A}
      ${p4.kind === "activation-notice" ? b2`<p>${t5("alreadyActive")}</p>` : A}
      ${p4.kind === "activation-config" || p4.kind === "activation-start" ? b2`<label>${p4.kind === "activation-config" ? t5("duration") : t5("activateFor")}<select ?disabled=${this.busy} .value=${l3(String(p4.kind === "activation-config" ? p4.choice : p4.minutes))} @change=${(e5) => {
      const value = e5.target.value;
      if (p4.kind === "activation-config") p4.choice = value;
      else p4.minutes = Number(value);
    }}>
        ${p4.kind === "activation-config" ? b2`<option value="off" ?selected=${p4.choice === "off"}>${t5("off")}</option><option value="prompt" ?selected=${p4.choice === "prompt"}>${t5("prompt")}</option>` : A}
        ${activationDurations.map((minutes) => b2`<option value=${minutes} ?selected=${p4.kind === "activation-config" ? p4.choice === String(minutes) : p4.minutes === minutes}>${t5("minutes", { n: minutes })}</option>`)}
      </select></label>` : A}
      ${p4.kind === "away" ? b2`<p class="away-help">${this.t("awayHelp")}</p><label class=${`away-choice ${p4.mode === "now" ? "chosen" : ""}`}><input type="radio" name="away-duration" aria-label=${this.t("awayNow")} .checked=${p4.mode === "now"} @change=${() => {
      p4.mode = "now";
      this.requestUpdate();
    }}><span><strong>${this.t("now")}</strong><small>${this.t("untilOff")}</small></span></label><label class=${`away-choice ${p4.mode === "until" ? "chosen" : ""}`}><input type="radio" name="away-duration" aria-label=${this.t("awayUntil")} .checked=${p4.mode === "until"} @change=${() => {
      p4.mode = "until";
      this.requestUpdate();
    }}><span><strong>${this.t("until")}</strong><small>${this.t("autoReturn")}</small></span></label>${p4.mode === "until" ? b2`<label>${this.t("returnTime")}<input aria-label=${this.t("awayReturn")} required type="datetime-local" step="60" min=${localDateTime(this.saved.timezone, new Date(Date.now() + 6e4))} .value=${l3(p4.until)} @input=${(e5) => {
      p4.until = e5.target.value;
    }}></label><p class="away-timezone">${t5("timezone", { zone: this.saved.timezone })}</p>` : A}${this.saved.model.away ? b2`<button type="button" class="away-off" ?disabled=${this.busy} @click=${async () => {
      if (await this.away(false)) this.popup = void 0;
    }}>${this.t("turnOff")}</button>` : A}` : A}
      ${p4.kind === "name" ? b2`<label><span>${t5("name")}</span><input autofocus required aria-label=${t5("scheduleName")} .value=${p4.value} @input=${(e5) => {
      p4.value = e5.target.value;
    }}></label>` : A}
      ${p4.kind === "temperature" ? b2`${numeric(p4.target ? this.t("target") : p4.shared ? this.t("shared") : this.t("setback"), "value", p4.value)}${!p4.target ? this.sharingField(p4, "value", p4.key) : A}<p>${t5("range", { min: this.i18n.number(cap?.min), max: this.i18n.number(cap?.max), step: this.i18n.number(cap?.step) })}</p>` : A}
      ${p4.kind === "state" ? stateField(p4.start ? this.t("startState") : this.t("stopState"), p4.value, (v3) => {
      p4.value = v3;
    }) : A}
      ${p4.kind === "entities" ? p4.loading ? b2`<p role="status">${t5("loadingEntities")}</p>` : b2`${this.entityPicker(p4, choices)}${this.entityFilters(p4, pool)}
        ${p4.selected && cannotApply ? b2`<p role="status">${t5("unavailable")}</p>` : A}
        ${cap ? cap.entity_id.startsWith("climate.") ? b2`
          ${numeric(t5("target"), "target", p4.target)}${numeric(p4.shared ? t5("shared") : t5("setback"), "setback", p4.setback)}
          ${this.sharingField(p4, "setback", Object.entries(this.draft.settings).find(([, setting]) => setting.entity_id === cap.entity_id)?.[0])}` : b2`${stateField(t5("startState"), p4.start, (v3) => {
      p4.start = v3;
    })}${stateField(t5("stopState"), p4.end, (v3) => {
      p4.end = v3;
    })}` : A}` : A}
      ${p4.kind === "band" ? b2`${p4.reason ? b2`<p>${t5("shorter")}</p>` : A}${p4.band?.one_off ? b2`<p class="one-off-details"><ha-icon icon="mdi:calendar-clock" aria-hidden="true"></ha-icon><strong>${this.t("once")}</strong></p>` : A}<fieldset><div class="band-times">${["start", "end"].map((endpoint) => {
      const label = endpoint === "start" ? this.t("start") : this.t("stop"), field = `${endpoint}_dynamic`, dynamic = p4[field];
      const minute = endpoint === "start" ? resolved?.[0] : displayedStop;
      const predicted = predictedMinute(dynamic, this.solarFor(previewSub));
      const prediction = predicted === void 0 ? this.t("unavailable") : `${time((predicted % 1440 + 1440) % 1440)} *${predicted < 0 ? " " + t5("before") : predicted >= 1440 ? " " + t5("after") : ""}`;
      const requested = dynamic ? predicted : parseTime(p4[endpoint]);
      const changed = (p4.start_dynamic || p4.end_dynamic) && requested !== void 0 && minute !== void 0 && Number.isFinite(minute) && minute !== requested;
      const matchesStart = endpoint === "end" && changed && resolved && Math.max(0, Math.min(1440, requested)) < resolved[0];
      return b2`<div class="band-endpoint">
          <label>${label}${dynamic ? b2`<select aria-label=${t5("solarLabel", { label })} .value=${dynamic.event} @change=${(e5) => {
        dynamic.event = e5.target.value;
        this.requestUpdate();
      }}>${solarEvents.map((event) => b2`<option value=${event} ?selected=${dynamic.event === event}>${t5(event)}</option>`)}</select>` : fixedTime(endpoint, label)}</label>
          <label class="filter-check"><input type="checkbox" aria-label=${t5("solarLabel", { label })} .checked=${!!dynamic} @change=${(e5) => {
        p4[field] = e5.target.checked ? { event: endpoint === "start" ? "sunrise" : "sunset", offset: 0 } : void 0;
        this.requestUpdate();
      }}>${this.t("solar")}</label>
          ${dynamic ? b2`<label>${this.t("offset")}<input aria-label=${t5("offsetLabel", { label })} type="number" required min="-300" max="300" step="1" .value=${String(dynamic.offset)} @input=${(e5) => {
        dynamic.offset = Number(e5.target.value);
        this.requestUpdate();
      }}></label><output class="endpoint-preview" aria-label=${t5("resolved", { label })} aria-live="polite">${prediction}</output>` : A}
          ${changed ? b2`<output class="endpoint-clamp" aria-label=${t5("bandTimeLabel", { label })} aria-live="polite">${t5("bandTime", { time: time(minute) })}${dynamic ? " *" : ""}</output>${matchesStart ? b2`<small class="endpoint-clamp">${this.t("matches")}</small>` : A}` : A}
        </div>`;
    })}</div>${p4.start_dynamic || p4.end_dynamic ? b2`<p class="band-preview-date">${t5("timesFor", { date: this.i18n.date(previewDate) })}</p>` : A}<p class="band-help">${this.t("bandHelp")}</p>
      ${!(p4.band?.one_off || p4.one_off) ? b2`<label>${this.t("bandStatus")}<select aria-label=${this.t("bandStatus")} .value=${p4.disabled ? "disabled" : "enabled"} @change=${(e5) => {
      p4.disabled = e5.target.value === "disabled";
      this.requestUpdate();
    }}><option value="enabled">${this.t("enabled")}</option><option value="disabled">${this.t("disabled")}</option></select></label>
      ${p4.disabled ? b2`<label>${this.t("disableFor")}<select aria-label=${this.t("disableFor")} .value=${p4.disableMode ?? "permanent"} @change=${(e5) => {
      p4.disableMode = e5.target.value;
      this.requestUpdate();
    }}><option value="permanent">${this.t("permanent")}</option><option value="until">${this.t("until")}</option></select></label>
      ${p4.disableMode === "until" ? b2`<label>${this.t("reenable")}<input aria-label=${this.t("reenable")} type="datetime-local" .value=${p4.until ? p4.until.includes("+") || p4.until.endsWith("Z") ? localDateTime(this.saved.timezone, new Date(p4.until)) : p4.until : ""} min=${localDateTime(this.saved.timezone)} @input=${(e5) => {
      p4.until = e5.target.value;
    }}></label>` : A}` : A}
      <p>${this.t("bandStatusHelp")}</p>` : A}</fieldset>
      ${policyFields("band", p4.settings ??= {}, () => this.requestUpdate(), t5)}
      ${recurrence(!!(p4.band?.one_off || p4.one_off), !!p4.band, (once) => {
      p4.one_off = once;
      if (once) p4.disabled = false;
      this.requestUpdate();
    }, t5)}` : A}
      ${p4.kind === "sub-disable" ? b2`<label>${t5("subStatus")}<select aria-label=${t5("subStatus")} .value=${!p4.disabled ? "enabled" : p4.disableMode} @change=${(e5) => {
      const value = e5.target.value;
      p4.disabled = value !== "enabled";
      p4.disableMode = value === "until" ? "until" : "permanent";
      this.requestUpdate();
    }}><option value="enabled">${t5("enabled")}</option><option value="permanent">${t5("permanently")}</option><option value="until">${t5("timedDisable")}</option></select></label>${p4.disabled && p4.disableMode === "until" ? b2`<label>${t5("reenable")}<input aria-label=${t5("reenable")} required type="datetime-local" .value=${p4.until ? p4.until.includes("+") || p4.until.endsWith("Z") ? localDateTime(this.saved.timezone, new Date(p4.until)) : p4.until : ""} min=${localDateTime(this.saved.timezone)} @input=${(e5) => {
      p4.until = e5.target.value;
    }}></label><p>${t5("timezone", { zone: this.saved.timezone })}</p>` : A}<p>${t5("subHelp")}</p>` : A}
      ${p4.kind === "subs" ? b2`<div class="choices">${this.draft.section.sub_schedules.map((sub, i7) => b2`<button type="button" class=${i7 === this.draft.selected ? "selected" : ""} @click=${() => {
      this.draft.selected = i7;
      this.changed();
      this.popup = void 0;
    }}>${this.subLabel(sub, i7)}: ${sub.days.map((d3) => days[d3]).join(", ") || this.t("noDays")}</button>`)}</div>` : A}
      ${p4.kind === "category" ? b2`<label>${this.t("category")}<select aria-label=${this.t("category")} .value=${p4.choice} @change=${(e5) => {
      this.popup = { ...p4, choice: e5.target.value };
    }}><option value="none" ?selected=${p4.choice === "none"}>${this.t("unassigned")}</option>${categories([...this.saved.model.schedules, this.draft.section]).map((name) => b2`<option value=${`category:${name}`} ?selected=${p4.choice === `category:${name}`}>${name}</option>`)}<option value="new" ?selected=${p4.choice === "new"}>${this.t("createCategory")}</option></select></label>${p4.choice === "new" ? b2`<label>${this.t("newCategory")}<input aria-label=${this.t("newCategory")} required .value=${p4.name} @input=${(e5) => {
      p4.name = e5.target.value;
    }}></label>` : A}` : A}
      ${p4.kind === "filters" ? this.filterFields(p4) : A}
      ${p4.kind === "away" && this.awayAction ? b2`<p role="status" class="away-progress">${this.awayAction === "on" ? this.t("settingAway") : this.t("resuming")}</p>` : A}${this.error ? b2`<p role="alert" class="error">${this.error()}</p>` : A}<div class="popup-actions"><div class="tools">${p4.kind === "activation-notice" || p4.kind === "global" && !this.canSetPolicy ? A : b2`<button type="button" ?disabled=${this.busy} @click=${() => {
      this.popup = void 0;
      this.error = "";
    }}>${this.t("cancel")}</button>`}<button class="save" type="submit" ?disabled=${this.busy || cannotApply}>${p4.kind === "name" || p4.kind === "entities" ? t5("add") : p4.kind === "global" ? this.canSetPolicy ? this.t("save") : this.t("done") : p4.kind === "activation-notice" ? this.t("ok") : p4.kind === "activation-start" ? this.t("activate") : p4.kind === "subs" ? this.t("done") : p4.kind === "away" ? this.saved.model.away ? this.t("updateAway") : this.t("enableAway") : this.t("apply")}</button></div>${p4.kind === "band" && p4.band ? b2`<button type="button" class="trash-button popup-trash" aria-label=${this.t("deleteBand")} title=${this.t("deleteBand")} @click=${async () => {
      if (await this.removeBand(p4.band)) this.popup = void 0;
    }}>${this.trashIcon()}</button>` : A}</div>
    </form></div></div>`;
  }
  filterFields(p4) {
    const options = filterOptions(this.saved.model.schedules, this.saved.locations, this.t);
    return ["categories", "areas", "floors", "activity"].map((key) => {
      const title = this.t(key);
      const values = options[key], selected = p4.filters[key] ?? values.map((value) => value.value);
      const change = (option, checked) => {
        p4.filters[key] = checked ? [...selected, option.value] : selected.filter((value) => value !== option.value);
        this.requestUpdate();
      };
      return b2`<fieldset class="filter-options" data-filter=${key}><legend>${title}</legend><label class="filter-check"><input type="checkbox" aria-label=${this.t({ categories: "allCategories", areas: "allAreas", floors: "allFloors", activity: "allActivity" }[key])} .checked=${selected.length === values.length} .indeterminate=${selected.length > 0 && selected.length < values.length} @change=${(e5) => {
        p4.filters[key] = e5.target.checked ? values.map((value) => value.value) : [];
        this.requestUpdate();
      }}>${this.t("selectAll")}</label>${values.map((option) => b2`<label class="filter-check"><input type="checkbox" aria-label=${option.label} .checked=${selected.includes(option.value)} @change=${(e5) => change(option, e5.target.checked)}>${option.label}</label>`)}</fieldset>`;
    });
  }
  updated(changes) {
    if (changes.has("i18n")) {
      this.previewLayout();
      this.queueTimeLayout();
    }
    if (changes.has("saved")) this.armActivationCountdown();
    if (changes.has("draft")) this.shadowRoot?.querySelectorAll("hsm-timeline").forEach((t5) => t5.requestUpdate());
    if (changes.has("popup")) {
      if (this.popup) {
        if (!changes.get("popup")) {
          const trigger = this.popup.kind === "global" ? ".settings-cog" : this.popup.kind === "schedule" ? ".schedule-settings" : this.popup.kind === "entities" ? ".edit-actions .add" : void 0;
          this.popupTrigger = trigger ? this.shadowRoot?.querySelector(trigger) ?? void 0 : this.shadowRoot?.activeElement;
        }
        this.previewLayout();
        if (this.popup.kind === "global") this.shadowRoot?.querySelector(".popup-global h3")?.focus({ preventScroll: true });
        else if (this.popup.kind === "entities") {
          const previous = changes.get("popup");
          if (!previous) this.shadowRoot?.querySelector(".popup-entities h3")?.focus({ preventScroll: true });
          else if (previous.kind === "entities" && previous.loading && !this.popup.native && !this.shadowRoot?.activeElement?.matches("button"))
            this.shadowRoot?.querySelector(".popup-entities input,.popup-entities select:enabled,.popup-entities button:enabled")?.focus({ preventScroll: true });
        } else this.shadowRoot?.querySelector('.dialog input:not([type="radio"]),.dialog input[type="radio"]:checked,.dialog select,.dialog button')?.focus();
      } else {
        this.popupTrigger?.focus({ preventScroll: true });
        this.popupTrigger = void 0;
      }
    }
    if (changes.has("confirmation") && this.confirmation) this.shadowRoot?.querySelector(".confirm button")?.focus();
    if (this.popup?.kind === "preview-subs") this.placePreviewOptions();
    if (this.peek) {
      const section = this.saved?.model.schedules.find((schedule) => schedule.id === this.peek.sectionId);
      const target = section?.sub_schedules.find((schedule) => schedule.id === this.peek.subId);
      if (!target?.days.includes(this.peek.day) || target.days.includes(this.clock.day) || !this.shadowRoot?.querySelector(`[data-preview-scope="${this.peek.sectionId}"]`)) this.hidePeek();
    }
    if (changes.has("saved") || changes.has("draft") || changes.has("clock") || changes.has("filters") || changes.has("collapsedCategories") || changes.has("peek") || changes.has("popup")) this.queueTimeLayout();
  }
  render() {
    const { t: t5, locale, weekdays } = this.i18n;
    if (!this.saved) return b2`<ha-card lang=${locale}><p>${this.t("loading")}</p>${this.connectionMessage ? b2`<p role="status">${this.connectionMessage()}</p>` : A}${this.error ? b2`<p role="alert">${this.error()}</p>` : A}</ha-card>`;
    const title = viewTitle(this);
    const options = filterOptions(this.saved.model.schedules, this.saved.locations, t5);
    const filters = normalizeFilters(this.filters, options), filtered = isFiltered(filters);
    const displayed = this.saved.model.schedules.map((section) => this.draft?.section.id === section.id ? this.draft.section : section);
    if (this.draft?.isNew) displayed.push(this.draft.section);
    const sections = visibleSchedules(displayed, filters, this.saved.locations, this.saved.active_schedules, this.draft?.section.id);
    const ordered = categoryGroups(displayed, this.saved.active_schedules, this.draft ? { id: this.draft.section.id, position: this.draft.display_position ?? 0 } : void 0, t5);
    const visibleIds = new Set(sections.map((section) => section.id));
    const groups = ordered.map((group2) => {
      const shown = group2.sections.filter((section) => visibleIds.has(section.id));
      return { ...group2, sections: shown, active: shown.filter((section) => this.saved.active_schedules?.[section.id]).length };
    }).filter((group2) => group2.sections.length);
    const showAll = groups.every((group2) => this.collapsedCategories.has(group2.key));
    const returnLabel = this.saved.model.away_until ? awayUntilLabel(this.saved.model.away_until, this.saved.timezone, locale) : "";
    return b2`<ha-card lang=${locale}><header><div class="header-heading">${title ? b2`<h2>${title}</h2>` : A}<div class="day-box">${weekdays[this.clock.day]}</div></div><span class="header-space" aria-hidden="true"></span><div class="category-controls"><button aria-label=${t5(showAll ? "showCategories" : "hideCategories")} ?disabled=${!groups.length} @click=${() => this.setAllCategories(groups, !showAll)}>${showAll ? this.t("showAll") : this.t("hideAll")}</button></div><div class=${`filter-controls ${filtered ? "filtered" : ""}`}>${filtered ? b2`<button class="remove clear-filter" aria-label=${this.t("clear")} @click=${() => {
      this.filters = allFilters();
    }}>✕</button>` : A}<button class=${filtered ? "selected" : ""} aria-label=${this.t("filters")} aria-pressed=${filtered} @click=${() => {
      this.popup = { kind: "filters", filters: Object.fromEntries(Object.entries(options).map(([key, values]) => [key, [...filters[key] ?? values.map((value) => value.value)]])) };
    }}>☷ ${this.t("filter")}</button></div><button ?disabled=${!this.saved.editable || this.busy} @click=${async () => {
      if (await this.discard()) this.popup = { kind: "name", value: "" };
    }}>＋ ${this.t("schedule")}</button>
      <div class="away-control"><button class=${this.saved.model.away ? "selected" : "away"} aria-pressed=${this.saved.model.away} ?disabled=${!this.saved.editable || this.busy} title=${this.saved.model.away ? returnLabel ? t5("awayUntilDate", { date: returnLabel }) : this.t("awayIndefinite") : this.t("setAway")} @click=${this.openAway}>${this.t("away")}</button>
        ${this.settingsButton()}
        ${returnLabel ? b2`<span class="away-return">${t5("untilDate", { date: returnLabel })}</span>` : A}</div></header>
      ${this.connectionMessage ? b2`<p role="status">${this.connectionMessage()}</p>` : A}
      ${this.cardUpdateNotice()}
      ${this.saved.editable ? Object.entries(this.saved.replacements ?? {}).map(([key, replacement]) => b2`<p class="error" role="alert">${this.saved.model.entity_settings[key].entity_id}: ${t5("replacement")} <button ?disabled=${this.busy || !!this.draft} @click=${() => this.rebind(key, replacement)}>${t5("rebind")}</button></p>`) : A}
      ${this.error && !this.popup ? b2`<p class="error" role="alert">${this.error()}</p>` : A}
      ${this.saved.storage_error ? b2`<p class="error" role="alert">${t5("storage", { error: t5("unconfirmed") })}</p>` : A}
      ${this.saved.applying ? b2`<p class="device-progress" role="status">${this.t("updating")}</p>` : A}
      ${this.draft && this.draft.revision !== this.saved.model.revision ? b2`<p class="error" role="alert">${this.t("stale")}</p>` : A}
      ${groups.map((group2) => this.categoryView(group2))}
      ${!this.saved.model.schedules.length && !this.draft ? b2`<p class="empty">${this.t("empty")}</p>` : A}
      ${this.saved.model.schedules.length && !sections.length && !this.draft ? b2`<p class="empty">${this.t("noMatch")}</p>` : A}
      ${this.sharedTime ? b2`<div class="shared-time" role="img" aria-label=${t5("currentTime", { time: time(this.clock.minute) })} style=${`left:${this.sharedTime.left}px;top:${this.sharedTime.top}px;height:${this.sharedTime.height}px`}><span class="shared-time-label">${time(this.clock.minute)}</span><span class="shared-time-line"></span></div>` : A}
      ${this.draft && draftError(this.draft, this.caps, t5) ? b2`<p class="hint validation" role="status">${draftError(this.draft, this.caps, t5)}</p>` : A}
      ${Object.values(this.saved.status).map((s5) => b2`<p class="error" role="status">${s5.entity_id}: ${this.i18n.feedback(s5.message)}</p>`)}
      ${this.popupView()}
      ${this.confirmation ? b2`<div class="backdrop"><div class="dialog confirm" role="alertdialog" aria-modal="true" aria-label=${this.t("confirm")} @keydown=${(e5) => {
      if (e5.key === "Escape") {
        this.confirmation?.resolve(false);
        this.confirmation = void 0;
      }
      if (e5.key === "Tab") {
        const controls = this.shadowRoot.querySelectorAll(".confirm button");
        const at = Array.from(controls).indexOf(this.shadowRoot.activeElement);
        controls[(at + 1) % 2]?.focus();
        e5.preventDefault();
      }
    }}><p>${this.confirmation.message()}</p><div class="tools"><button @click=${() => {
      this.confirmation?.resolve(false);
      this.confirmation = void 0;
    }}>${this.t("no")}</button><button class="remove" @click=${() => {
      this.confirmation?.resolve(true);
      this.confirmation = void 0;
    }}>${this.t("yes")}</button></div></div></div>` : A}
    </ha-card>`;
  }
  static {
    this.styles = i`
    .popup-entities :is(ha-entity-picker,ha-area-picker){display:block;width:100%;min-width:0;overflow-wrap:normal}
    /* HA's picker renders the placeholder in a nested combo-box headline. */
    .popup-entities ha-entity-picker[data-empty]{--ha-font-size-m:17px}
    .entity-filters ha-area-picker{--ha-font-size-m:16px}
    .popup-entities .entity-search input::placeholder{font-size:17px}
    .entity-filters{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;margin:16px 0;color:var(--secondary-text-color,#60666b)}
    .popup-entities h3{display:flex;align-items:center;gap:8px}
    .popup-entities h3 ha-icon{--mdc-icon-size:20px;flex:none;color:var(--primary-color,#286dcc);pointer-events:none}
    .entity-filters strong{font-size:16px;margin-bottom:-4px}
    .entity-filters :is(label,.area-field)>span,.popup-name label>span{font-weight:700}
    .popup-name label>span{display:block;margin-bottom:8px}
    /* WebKit propagates a long option's intrinsic width past the select. */
    .dialog .entity-filters label{position:relative;overflow:clip;overflow-clip-margin:4px}
    .dialog .entity-filters label,.area-field,.dialog .entity-search{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin:0;line-height:1.3}
    .dialog .entity-filters select,.dialog .entity-search input{height:52px;font-size:16px;padding:10px 16px;background:var(--input-fill-color,var(--secondary-background-color,#eee));color:var(--primary-text-color,#222);border:0;border-bottom:1px solid var(--secondary-text-color,#777);border-radius:4px 4px 0 0;text-overflow:ellipsis}
    .dialog .entity-filters select{appearance:none;padding-inline-end:44px;font-weight:var(--ha-font-weight-normal,400)}
    .dialog .entity-filters select.domain{background:transparent}
    .entity-filters select:focus-visible{outline:2px solid var(--primary-color,#286dcc);outline-offset:-2px}
    .entity-filters select:has(option[value=""]:checked){color:var(--secondary-text-color,#60666b)}
    .entity-filters label::after{content:'';position:absolute;inset-inline-end:20px;bottom:24px;border:4px solid transparent;border-bottom:0;border-top-color:currentColor;pointer-events:none}
    .popup-entities .choices{max-height:min(180px,24dvh);margin-top:6px}
    .popup-entities .choices button{overflow-wrap:anywhere}
    :is(.popup-name,.popup-entities) .popup-actions .tools{flex-wrap:wrap}
    .dialog .language{font-weight:600;margin-bottom:4px}.language select{margin-top:5px;font-weight:400}
    #language-help{font-size:13px;color:var(--secondary-text-color,#666);margin-bottom:12px}
    ha-card:not([lang="en-GB"]) .entity button{max-width:42%;min-width:0;overflow-wrap:anywhere}
    ha-card:not([lang="en-GB"]) .entity span{min-width:20%;overflow-wrap:anywhere}
    .dialog{overflow-wrap:anywhere}.dialog select,.band-endpoint,.header-heading,.header-heading h2{min-width:0;max-width:100%}
    .entity button{overflow-wrap:anywhere}
    @media(max-width:480px){ha-card:not([lang="en-GB"]) .band-times{grid-template-columns:1fr;gap:0}ha-card:not([lang="en-GB"]) .band-endpoint>label>select{max-width:100%}}
    .editor-order-controls{position:absolute;top:6px;right:8px;z-index:3;display:flex;gap:4px}.editor-order-controls button{min-width:36px;min-height:36px;padding:4px 7px;font-size:20px;line-height:1}.editing .timeline-region>.days{padding-right:86px;box-sizing:border-box}.setback-sharing .filter-check{margin-bottom:0}.setback-sharing small{font-size:11px;margin:2px 0 0}
    header .away-control{grid-template-columns:auto auto;column-gap:6px;justify-content:end}.away-return{grid-column:1/-1}
    header .settings-cog,.edit-actions .schedule-settings{display:grid;place-items:center;flex:none;box-sizing:border-box;width:36px;padding:4px;border-radius:5px;--mdc-icon-size:22px}
    header .settings-cog,.edit-footer .edit-actions button{min-height:36px}
    @media(max-width:850px){header .settings-cog,.edit-footer .edit-actions button{min-height:40px}}
    .dialog:is(.popup-global,.popup-schedule,.popup-band){max-width:660px;max-height:calc(100dvh - 24px);overscroll-behavior:contain;box-shadow:0 4px 14px #0003;border:1px solid var(--divider-color,#aaa);font-size:16px;line-height:1.25}
    .backdrop:has(.popup-global){background:transparent}.dialog.popup-global{position:absolute;width:calc(100% - 16px)}
    .backdrop .dialog.popup-band{max-width:840px}.popup-band .fixed-time,.band-endpoint>label>select,.band-endpoint input[type=number]{max-width:175px}
    .dialog .policy{margin:12px 0}.policy legend{font-size:17px;font-weight:bold;padding:0;width:100%}
    .policy+.policy legend{border-top:1px solid var(--divider-color,#aaa);padding-top:12px}
    .dialog .policy label{display:flex;align-items:flex-start;gap:10px;border:1px solid transparent;border-radius:5px;margin:4px 0;padding:7px 9px;cursor:pointer}
    .dialog .policy:disabled label{cursor:default}.dialog .policy label.chosen{border-color:color-mix(in srgb,var(--green) 32%,transparent);background:color-mix(in srgb,var(--green) 11%,transparent)}
    .policy small{font-size:14px;color:var(--secondary-text-color,#666);margin-top:2px}
    .dialog .policy input{flex:none;width:19px;height:19px;margin:1px 0 0;padding:0;accent-color:var(--green)}
    .policy~.popup-actions{justify-content:flex-end;flex-direction:row-reverse}.policy~.popup-actions .tools{margin-left:auto}.policy~.popup-actions .popup-trash{margin:0}
    .policy~.popup-actions .save{background:color-mix(in srgb,var(--green) 14%,transparent)}
    fieldset{border:0;padding:0;margin:0;min-width:0}.one-off-details{display:flex;align-items:center;gap:6px;font-size:14px}.one-off-details ha-icon{color:#e53935}
    :host{--orange:#ff861f;--blue:var(--info-color,#009edc);--green:var(--success-color,#23ad4b);--red:var(--error-color,#b71936);--timeline-min-width:600px;display:block;color:var(--primary-text-color,#222);font-family:var(--paper-font-body1_-_font-family,Arial,sans-serif)}
    ha-card{display:block;position:relative;background:var(--ha-card-background,var(--card-background-color,#fff));border-radius:0;overflow:clip;padding-bottom:0}
    header{background:var(--app-header-background-color,var(--primary-color,#03a9f4));color:var(--primary-text-color,#222);display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:14px 12px 6px}.header-heading{display:flex;align-items:center;gap:12px;flex-wrap:wrap}h2{font-size:22px;font-weight:500;margin:0}.header-space{flex:1}header button{font-size:12px;min-height:36px;padding:5px 9px;border-radius:5px}h3{margin-top:0}
    button,input{font:inherit}button{cursor:pointer;border:1px solid var(--divider-color,#666);border-radius:7px;min-height:44px;padding:6px 12px;background:var(--secondary-background-color,#eee);color:var(--primary-text-color,#222)}button:disabled{cursor:default;opacity:.6}button:focus-visible,input:focus-visible{outline:3px solid var(--primary-color,#009edc);outline-offset:2px}
    .selected,.add,.enable{background:var(--green);color:white}.away,.disable,.days button:not(.selected){background:var(--disabled-text-color,#777);color:white}.remove{background:var(--red);color:white}.save{border:2px solid var(--green)}
    .card-update{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:8px 12px;background:var(--secondary-background-color,#eee);border-bottom:1px solid var(--divider-color,#666)}.card-update p{margin:0;font-size:14px}
    .days button.enable{background:var(--green);color:white}
    .days .disabled-day,.view-days .view-day.disabled-day{background:#000;color:#fff;position:relative}.disabled-day::after{content:'×';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#ff3030;font-size:38px;font-weight:300;line-height:1;pointer-events:none}
    .sub-disabled-until{font-size:12px;color:var(--secondary-text-color,#666);margin:4px 0 8px}
    .day-box{border:2px solid var(--primary-text-color,#111);border-radius:6px;font-size:20px;font-weight:500;text-align:center;box-sizing:border-box;min-width:112px;margin:0;padding:2px 10px}
    header{position:sticky;top:var(--header-height,0px);z-index:5}
    section{position:relative;display:grid;grid-template-columns:354px minmax(0,1fr);gap:0;border-bottom:2px solid var(--primary-text-color,#111);padding:0;align-items:stretch}section::after{content:'';position:absolute;left:0;right:0;bottom:-2px;height:2px;background:var(--primary-text-color,#111);z-index:2;pointer-events:none}
    .schedule-panel{position:relative;z-index:2;min-width:0;padding:6px 8px;background:var(--schedule-panel-background,color-mix(in srgb,var(--app-header-background-color,var(--primary-color,#03a9f4)) 55%,var(--card-background-color,#fff)));border:1px solid var(--primary-text-color,#111);border-bottom:0;box-sizing:border-box;display:flex;flex-direction:column}
    .category-watermark{position:absolute;z-index:0;top:42px;right:12px;max-width:45%;font-size:44px;font-weight:700;line-height:1.1;color:var(--secondary-text-color,#999);opacity:.25;pointer-events:none;overflow-wrap:anywhere;text-align:right}.timeline-region{position:relative;z-index:2}
    .section-meta .tools .activate-now{width:32px;flex:none;padding:0;display:inline-grid;place-items:center;text-align:center}.activate-now ha-icon{--mdc-icon-size:18px;display:block;width:18px;height:18px;line-height:0}.section-meta .tools .activate-now.running{background:#27773b;color:#ffe34f;font-size:10px;letter-spacing:-.25px;line-height:1;white-space:nowrap;font-variant-numeric:tabular-nums}
    .section-meta{display:flex;gap:6px;align-items:center;flex-wrap:nowrap;min-height:36px;margin-bottom:6px}.name{background:transparent;border:0;border-radius:0;color:var(--primary-text-color,#222);font-size:22px;font-weight:500;text-align:left;min-width:0;flex:1;overflow-wrap:anywhere;padding:2px 3px}.name:disabled{opacity:1}.section-meta .tools{margin-left:auto;flex-wrap:nowrap}.section-meta .tools button{font-size:12px;padding:5px 8px;min-height:36px}.section-meta .tools .burger{font-size:21px;line-height:1;padding:5px 8px}
    .entities{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.entity{display:flex;align-items:stretch;margin:0;gap:0;min-width:0}.entity span{flex:1;min-width:0;overflow-wrap:anywhere;border:2px solid var(--primary-text-color,#222);padding:5px 3px;text-align:center;font-size:12px;line-height:1.2;background:var(--ha-card-background,var(--card-background-color,#fff))}.entity button{font-size:11px;padding:4px 3px;min-width:34px;min-height:34px}.entity .setback,.entity .target{max-width:60px;overflow-wrap:anywhere}.entity .setback{background:var(--blue);color:#071820;border-radius:0 6px 6px 0;border:0}.entity .target{background:var(--orange);color:#221000;border-radius:6px 0 0 6px;border:0}.entity button:disabled{opacity:1}.entity .remove{border-radius:5px;min-width:28px;margin-left:3px;padding:3px}small{font-size:10px;display:block}.entity .target small,.entity .setback small{font-size:9px;display:inline}
    .editing .entities{grid-template-columns:repeat(2,minmax(0,1fr))}.editing .entity span{font-size:11px}.editing .entity button{min-width:28px;min-height:34px;padding:4px 2px}.editing .entity .trash-button{min-width:24px;padding:2px;margin-left:1px}.trash-icon{display:block;width:20px;height:20px;flex-shrink:0}.trash-button{background:transparent;color:var(--secondary-text-color,#666);border:0;border-radius:5px;display:grid;place-items:center;cursor:pointer}.trash-button:hover{color:var(--error-color,#b71936);background:color-mix(in srgb,var(--error-color,#b71936) 10%,transparent)}.section-trash{min-width:36px;padding:6px}.section-trash .trash-icon{width:24px;height:24px}.entity-trash .trash-icon{width:15px;height:15px}
    .edit-footer{margin-top:auto;padding-top:32px;container-type:inline-size}
    .edit-actions,.activation-actions,.edit-bottom{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
    .edit-actions{margin-bottom:10px}
    .edit-actions button{font-size:11px;padding:5px;max-width:100%;overflow-wrap:anywhere}
    .activation-actions{flex-wrap:nowrap;max-width:100%;gap:inherit}
    .edit-bottom .tools{margin-left:auto;gap:4px}
    .edit-bottom button{font-size:11px;min-height:32px;padding:5px 7px}
    .edit-bottom .category-button{max-width:100%;overflow-wrap:anywhere}
    @container (max-width:310px){.edit-actions{gap:4px}.edit-actions button:not(.schedule-settings){padding-inline:2px;font-size:10px}}
    .view-days{display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin:0 0 4px}.view-day{display:inline-block;border-radius:5px;padding:4px 6px;font-size:11px;font-weight:600;line-height:1.2}.view-day.active{background:color-mix(in srgb,var(--green) 28%,var(--card-background-color,#fff));color:var(--primary-text-color,#222)}.view-day.inactive{background:var(--disabled-text-color,#777);color:white}
    .view-sub-number{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:26px;height:26px;min-height:26px;padding:0;border:0;margin-left:4px;border-radius:50%;font-size:11px;font-weight:600;line-height:1.2;color:var(--primary-text-color,#222);background:color-mix(in srgb,var(--green) 28%,var(--card-background-color,#fff))}.view-sub-number.preview{background:var(--disabled-text-color,#777);color:white}
    .view-sub-number.named{width:auto;height:auto;min-height:26px;max-width:100%;box-sizing:border-box;border-radius:6px;padding:5px 8px;flex-shrink:1;overflow-wrap:anywhere}
    .view-day{border:2px solid transparent;box-sizing:border-box}.view-day.inactive,.view-day.active{min-height:0;min-width:0;cursor:pointer}.view-day.unscheduled{background:#fff;color:#000;border-color:#000;cursor:default}.view-day.previewed{border-color:var(--blue);box-shadow:0 0 0 1px var(--blue)}.peek-timeline{position:relative}.timeline-region{position:relative}.peek-timeline.status-preview{position:absolute;left:8px;right:8px;bottom:0}.empty.peek-status{color:#ddd;pointer-events:none}
    .shared-time{position:absolute;width:0;pointer-events:none}.shared-time-label{position:absolute;z-index:3;left:0;top:0;transform:translateX(-50%);box-sizing:border-box;width:64px;height:30px;display:grid;place-items:center;border:2px solid var(--orange);border-radius:8px;background:var(--ha-card-background,var(--card-background-color,#fff));color:var(--orange);font-size:16px;font-weight:700}.shared-time-line{position:absolute;z-index:1;top:30px;bottom:0;left:-1.75px;width:3.5px;background:var(--orange)}.clear-filter{min-width:36px;padding:5px 8px}
    .filter-controls{display:inline-flex;gap:0;flex-shrink:0;align-items:stretch}.filter-controls.filtered .clear-filter{border-radius:5px 0 0 5px}.filter-controls.filtered button:last-child{border-radius:0 5px 5px 0}
    .category-controls button,.filter-controls button:not(.selected):not(.remove){background:transparent;border-color:color-mix(in srgb,currentColor 35%,transparent)}.away-control{margin-inline-start:8px;display:grid;justify-items:end;gap:2px}.away-return{font-size:11px;max-width:220px;text-align:right;overflow-wrap:anywhere}
    header button.away{background:color-mix(in srgb,var(--disabled-text-color,#777) 40%,var(--card-background-color,#fff));color:var(--primary-text-color,#222)}
    .category-controls{display:flex;gap:4px}.category-heading{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;min-height:48px;border-radius:0;border:0;border-top:1px solid var(--divider-color,#777);border-bottom:1px solid var(--divider-color,#777);padding:8px 12px;background:var(--secondary-background-color,#eee);position:relative;z-index:3}.category-heading.running{background:color-mix(in srgb,var(--green) 12%,var(--card-background-color,#fff))}.category-activity{text-align:left;font-size:13px;font-weight:500;flex-shrink:0}.category-title{margin-left:auto;text-align:right;font-size:18px;font-weight:700;overflow-wrap:anywhere;min-width:0}.category-arrow{flex:0 0 24px;width:24px;height:24px;display:flex;align-items:center;justify-content:center}.category-arrow svg{display:block;width:24px;height:24px;transform-origin:center}.category-arrow svg.expanded{transform:rotate(180deg)}.category-content[hidden]{display:none}
    .entity-list{min-height:0}.entity-list.overflowing{max-height:180px;overflow-y:auto;overflow-x:hidden;scrollbar-gutter:stable;overscroll-behavior-y:contain;touch-action:pan-y;-webkit-overflow-scrolling:touch}.entity-list:focus-visible{outline:2px solid var(--blue);outline-offset:2px}.entity-scroll-controls{display:flex;gap:4px;align-items:center;justify-content:flex-end;margin-bottom:4px}.entity-scroll-controls span{margin-right:auto;font-size:11px}.entity-scroll-controls button{min-height:28px;min-width:32px;padding:2px 6px;font-size:18px;line-height:1}
    .timeline-region{min-width:0;padding:8px 8px 0}.empty{font-size:25px;font-weight:bold;text-align:center;color:var(--secondary-text-color,#777);padding:25px}.tools,.days{display:flex;gap:6px;flex-wrap:wrap}.days button{padding:6px 9px}.hint{font-size:12px;color:var(--secondary-text-color,#666);line-height:1.5;margin:10px 14px}.error{margin:12px;color:var(--error-color,#b71936);overflow-wrap:anywhere}.validation{font-size:14px}
    .add-band{margin-bottom:8px}.sub-selector{font:inherit;min-height:44px;min-width:64px;max-width:220px;padding:6px 8px;border:1px solid var(--divider-color,#777);border-radius:7px;background:var(--secondary-background-color,#eee);color:var(--primary-text-color,#222)}
    .sub-name{display:block;font-size:12px;margin:8px 0;max-width:300px}.sub-name input{display:block;box-sizing:border-box;width:100%;margin-top:4px;padding:8px;border:1px solid var(--divider-color,#777);border-radius:6px;background:var(--secondary-background-color,#eee);color:var(--primary-text-color,#222)}
    .backdrop{position:fixed;inset:0;z-index:1000;background:#0007;display:flex;align-items:center;justify-content:center;padding:12px}.dialog{background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);border-radius:12px;padding:16px;box-sizing:border-box;max-width:320px;width:100%;max-height:85dvh;overflow:auto}.dialog.popup-temperature,.dialog.popup-state,.dialog.popup-subs{max-width:280px}.dialog.popup-entities{max-width:380px}.dialog label{display:block;margin:10px 0}.dialog input,.dialog select{font:inherit;display:block;box-sizing:border-box;width:100%;padding:10px;background:var(--secondary-background-color,#eee);color:inherit;border:1px solid var(--divider-color,#777);border-radius:6px}.choices{display:flex;flex-direction:column;gap:6px;max-height:240px;overflow:auto}.choices button{text-align:left}.dialog p{font-size:14px;line-height:1.5}.band-times{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.dialog .band-help{margin:8px 0 20px}.popup-actions{display:flex;gap:8px;align-items:center;justify-content:space-between}.popup-trash{min-width:44px;min-height:44px;color:var(--error-color,#b71936);margin-left:auto;padding:8px}
    .filter-options{border:1px solid var(--divider-color,#777);border-radius:7px;max-height:260px;overflow:auto;padding:8px 12px}.dialog .filter-check{display:flex;align-items:center;gap:10px;min-height:36px;margin:4px 0;cursor:pointer}.dialog .filter-check input{display:inline-block;width:18px;height:18px;flex:0 0 18px;margin:0;padding:0;accent-color:var(--primary-color,#03a9f4)}
    .dialog .away-choice{display:flex;align-items:center;gap:10px;padding:10px;border:1px solid var(--divider-color,#777);border-radius:7px;cursor:pointer}.dialog .away-choice.chosen{border-color:var(--green);background:color-mix(in srgb,var(--green) 10%,var(--card-background-color,#fff))}.dialog .away-choice input{width:18px;height:18px;flex-shrink:0;margin:0;accent-color:var(--green)}.away-choice small{font-size:12px;margin-top:3px}.dialog .away-help{font-size:13px;line-height:1.4}.dialog .away-timezone{font-size:12px;color:var(--secondary-text-color,#777)}.away-off{margin:6px 0;background:var(--secondary-background-color,#eee)}
    .away-progress,.device-progress{font-size:13px;color:var(--secondary-text-color,#777)}.device-progress{margin:6px 12px}
    .disabled-placeholder{visibility:hidden}.disabled-label{position:absolute;top:42px;left:0;right:0;text-align:center;color:#aaa}.empty.disabled-empty{margin:0;padding:0;height:56px}
    .disabled-schedule .view-day.active,.disabled-schedule .view-day.inactive,.disabled-schedule .view-sub-number{background:#aaa;color:#333}
    .disabled-schedule .entity .target,.disabled-schedule .entity .setback{background:#aaa;color:#333}.disabled-schedule .entity>span{background:#eee;color:#666;border-color:#aaa}
    .endpoint-preview{display:block;font-size:18px;font-weight:600;font-variant-numeric:tabular-nums}.endpoint-clamp{display:block;font-size:12px;color:var(--secondary-text-color,#777);margin-top:4px}.dialog .band-preview-date{margin:8px 0;font-size:12px;color:var(--secondary-text-color,#777)}
    .fixed-time{display:flex;align-items:center;gap:3px}.dialog .fixed-time select{min-width:0;flex:1;padding:10px 3px;font-variant-numeric:tabular-nums}
    section.preview-open{z-index:4}.preview-selection{position:relative;display:grid;align-self:flex-start;min-width:0;max-width:100%}.preview-selection>.view-sub-number{grid-area:1/1;justify-self:start}.preview-size{grid-area:1/1;display:grid;visibility:hidden;pointer-events:none;min-width:26px;min-height:26px;box-sizing:border-box;max-width:100%;margin-left:4px;padding:5px 8px;font-size:11px;font-weight:600;line-height:1.2}.preview-size>span{grid-area:1/1;min-width:0;overflow-wrap:anywhere}.preview-options{position:absolute;z-index:5;top:calc(100% + 4px);left:4px;display:flex;flex-direction:column;gap:4px;margin:0;padding:5px;border:1px solid var(--divider-color,#777);border-radius:6px;background:var(--ha-card-background,var(--card-background-color,#fff));width:max-content;max-width:260px;max-height:120px;overflow:auto;box-sizing:border-box;box-shadow:0 3px 10px #0003}.preview-options button{text-align:left;font-size:11px;padding:6px 8px;overflow-wrap:anywhere;flex-shrink:0}.preview-options>span{font-size:11px;padding:6px}
     @media(max-width:850px){:host{--timeline-min-width:900px}section{grid-template-columns:1fr}.schedule-panel{border-bottom:1px solid var(--primary-text-color,#111)}.timeline-region{padding:8px;grid-column:1}.category-watermark{top:auto;bottom:116px;max-width:55%}.disabled-schedule .category-watermark{bottom:12px;max-width:40%}.disabled-label{top:52px;left:12px;right:50%;text-align:left}.empty.disabled-empty{height:68px}.header-heading{flex-basis:100%}header .header-space{display:none}.entity span{font-size:13px}.entity button{min-height:40px}.section-meta .tools button,header button{min-height:40px}.editing .entity button{min-height:44px}.editing .section-meta{padding-right:86px}.editing .timeline-region>.days{padding-right:0}}
    @media(max-width:420px){header{padding:10px 8px 6px}.entities{gap:4px}.entity button{min-width:30px;padding:4px 2px}.entity .remove{min-width:28px}.name{font-size:20px}.days{gap:4px}.days button{padding:6px 8px}}
  `;
  }
};
if (!customElements.get("scheduling-manager-card")) customElements.define("scheduling-manager-card", SchedulingManagerCard);
window.customCards = window.customCards ?? [];
if (!window.customCards.some((card) => card.type === "scheduling-manager-card")) window.customCards.push({
  type: "scheduling-manager-card",
  name: "Visual Scheduler",
  get description() {
    const hass = document.querySelector("home-assistant")?.hass;
    return new Localizer(resolveLanguage(readPreference(hass?.user?.id), hass?.language)).t("description");
  }
});
export {
  SchedulingManagerCard
};
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
lit-html/lit-html.js:
lit-element/lit-element.js:
lit-html/directive.js:
lit-html/directives/repeat.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/directive-helpers.js:
lit-html/directives/live.js:
  (**
   * @license
   * Copyright 2020 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
