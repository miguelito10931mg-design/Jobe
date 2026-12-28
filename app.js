// ============================================================
//  APP DE PEDIDOS PARA RESTAURANTE v4.0 — nube + admin completo
//  - El cliente ve el menú y pide por WhatsApp.
//  - El admin (👤) controla negocio, horario, envío, pago,
//    promo y menú completo: precios, agotados, fotos, platillos.
//  - Con Firebase conectado (config.js), los cambios del admin
//    se actualizan en vivo en el celular de todos los clientes.
//  - Sin Firebase: modo local/demo, cambios solo en este celular.
// ============================================================
const DEFAULT_ADMIN_PIN = "1234"; // solo modo local; en la nube se entra con correo
const FLAVORS = ["BBQ","Mostaza-miel","Cheddar","Ajo parmesano","Búfalo 🌶️","Philadelphia/jalapeño 🌶️🌶️","Mango/habanero 🌶️🌶️🌶️"];
const SEED = window.RESTAURANT_CONFIG;
const LS_KEY = "restaurante-config-" + SEED.id;

const $ = s => document.querySelector(s);
const money = n => "$" + Number(n || 0).toLocaleString("es-MX");
const cleanText = s => (s || "").replace(/[*_~`]/g, "").trim();
const blockText = s => cleanText(s).split(/\n+/).map(x => x.trim()).filter(Boolean).join("\n");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clone = o => JSON.parse(JSON.stringify(o));
let cfg = loadLocalConfig();   // configuración vigente (nube o local)
let cloud = null;              // {db, auth, docRef, user} cuando Firebase conecta
let cart = [], cat = "Todos";
let current = null, selected = {}, optQty = 1;
let editingProduct = null;     // {catIndex, prodIndex} o null = nuevo

const cartSubtotal = () => cart.reduce((a, x) => a + x.qty * x.price, 0);
const cartCount = () => cart.reduce((a, x) => a + x.qty, 0);

function toast(s) {
  let t = $("#toast");
  t.textContent = s;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2600);
}
function show(id) { $("#" + id).classList.add("show"); }
function hide(id) { $("#" + id).classList.remove("show"); }

/* ---------- Configuración: semilla, local y nube ---------- */
function seedConfig() {
  let c = clone(SEED);
  delete c.firebase;
  return c;
}
function loadLocalConfig() {
  try {
    let saved = JSON.parse(localStorage.getItem(LS_KEY) || "null");
    if (saved && saved.menu) return mergeConfig(seedConfig(), saved);
  } catch (e) { /* datos dañados: se usa la semilla */ }
  return seedConfig();
}
function mergeConfig(base, over) {
  // Conserva campos nuevos de la semilla si la nube/local es de una versión anterior.
  let out = clone(base);
  ["negocio","horario","envio","pago","promo"].forEach(k => {
    if (over[k]) out[k] = Object.assign({}, out[k], over[k]);
  });
  if (Array.isArray(over.menu) && over.menu.length) out.menu = over.menu;
  if (over.id) out.id = over.id;
  return out;
}
function cacheConfigLocally() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(cfg)); } catch (e) {}
}
function businessPhone() {
  let fromLink = "";
  try { fromLink = localStorage.jobePhone || ""; } catch (e) {}
  return ((cfg.negocio && cfg.negocio.telefono) || fromLink || "").replace(/\D/g, "");
}

/* ---------- Horario abierto/cerrado ---------- */
function minutesOf(hhmm) {
  let p = String(hhmm || "0:0").split(":");
  return (+p[0] || 0) * 60 + (+p[1] || 0);
}
function openStatus(now) {
  now = now || new Date();
  let h = cfg.horario || {};
  if (h.cerradoManual) return { open: false, text: "🔴 Cerrado por el momento" };
  if (!h.controlHorario) return { open: true, text: "" };
  let cur = now.getHours() * 60 + now.getMinutes();
  let abre = minutesOf(h.abre), cierra = minutesOf(h.cierra);
  let open = cierra > abre ? (cur >= abre && cur < cierra) : (cur >= abre || cur < cierra);
  return open
    ? { open: true, text: "🟢 Abierto · cierra " + h.cierra + (h.tiempoEstimado ? " · entrega " + h.tiempoEstimado : "") }
    : { open: false, text: "🔴 Cerrado · abre " + h.abre };
}

/* ---------- Envío y total final ---------- */
function shippingFor(subtotal, type) {
  let e = cfg.envio || {};
  if (type !== "A domicilio") return { cost: 0, known: true, free: false };
  if (!e.envioActivo) return { cost: 0, known: false, free: false };
  if (e.gratisDesde > 0 && subtotal >= e.gratisDesde) return { cost: 0, known: true, free: true };
  return { cost: Number(e.tarifa) || 0, known: true, free: false };
}
function orderTotals(type) {
  let subtotal = cartSubtotal();
  let ship = shippingFor(subtotal, type);
  return { subtotal, shipping: ship.cost, shippingKnown: ship.known, freeShipping: ship.free, total: subtotal + ship.cost };
}

/* ---------- Opciones por platillo ---------- */
function optionsFor(product) {
  let groups = [];
  String(product.opciones || "ninguna").split("+").forEach(token => {
    let m = token.match(/^sabores([1-4])$/);
    if (m) {
      let max = +m[1];
      groups.push({ id: "sabores", type: "multi", max, required: true,
        label: max === 1 ? "Elige el sabor" : "Elige hasta " + max + " sabores",
        detailLabel: max === 1 ? "Sabor" : "Sabores",
        choices: FLAVORS.map(f => ({ label: f, extra: 0 })) });
    } else if (token === "xxl") {
      groups.push({ id: "tamano", type: "single", required: false, label: "Tamaño", detailLabel: "Tamaño",
        choices: [{ label: "Normal (200 g)", extra: 0, detail: "" }, { label: "XXL (400 g) +$47", extra: 47, detail: "XXL (400 g)" }] });
    } else if (token === "topping") {
      groups.push({ id: "topping", type: "single", required: true, label: "Elige tu topping o aderezo", detailLabel: "Topping",
        choices: ["Tocino","Jamón","Piña","Chorizo","Chiles toreados","Ranch","Mayonesa con chipotle"].map(f => ({ label: f, extra: 0 })) });
    } else if (token === "agua") {
      groups.push({ id: "saborAgua", type: "single", required: true, label: "Elige el sabor", detailLabel: "Sabor",
        choices: ["Limonada","Naranjada"].map(f => ({ label: f, extra: 0 })) });
    } else if (token === "frappe") {
      groups.push({ id: "saborFrappe", type: "single", required: true, label: "Elige el sabor", detailLabel: "Sabor",
        choices: ["Frappuccino","Cajeta","Oreo"].map(f => ({ label: f, extra: 0 })) });
    }
  });
  return groups;
}
function unitPrice() {
  if (!current) return 0;
  let extra = 0;
  current.groups.forEach(g => (selected[g.id] || []).forEach(i => { extra += g.choices[i].extra || 0; }));
  return current.precio + extra;
}
function openOptions(product, category) {
  if (product.disponible === false) return toast("Ese platillo está agotado");
  current = Object.assign({}, product, { category });
  current.groups = optionsFor(product);
  selected = {};
  current.groups.forEach(g => { selected[g.id] = g.type === "single" && !g.required ? [0] : []; });
  optQty = 1;
  $("#optTitle").textContent = (product.emoji || "🍽️") + " " + product.nombre;
  $("#optNote").value = "";
  drawOptions();
  show("optionsShade");
}
function drawOptions() {
  $("#optPrice").textContent = money(current.precio) + " c/u";
  $("#optQty").textContent = optQty;
  $("#optGroups").innerHTML = current.groups.map(g =>
    '<div class="optgroup"><p>' + esc(g.label) + (g.required ? ' <b class="req">*</b>' : '') + '</p><div class="chips">' +
    g.choices.map((c, i) =>
      '<button type="button" class="chip' + ((selected[g.id] || []).includes(i) ? " selected" : "") +
      '" data-group="' + g.id + '" data-i="' + i + '">' + esc(c.label) + '</button>'
    ).join("") + "</div></div>"
  ).join("");
  document.querySelectorAll("#optGroups .chip").forEach(b => {
    b.onclick = () => {
      let g = current.groups.find(x => x.id === b.dataset.group);
      let i = +b.dataset.i, sel = selected[g.id] || (selected[g.id] = []);
      if (g.type === "single") selected[g.id] = [i];
      else if (sel.includes(i)) selected[g.id] = sel.filter(x => x !== i);
      else if (sel.length >= g.max) return toast("Máximo " + g.max + (g.max === 1 ? " sabor" : " sabores") + " en este platillo");
      else sel.push(i);
      drawOptions();
    };
  });
  $("#optAdd").textContent = "Agregar a mi pedido · " + money(unitPrice() * optQty);
}
function selectedDetails() {
  let details = [];
  current.groups.forEach(g => {
    let labels = (selected[g.id] || []).map(i => g.choices[i])
      .map(c => c.detail !== undefined ? c.detail : c.label).filter(Boolean);
    if (labels.length) details.push(g.detailLabel + ": " + labels.join(", "));
  });
  return details;
}
function addCurrentToCart() {
  for (let g of current.groups) {
    if (g.required && !(selected[g.id] || []).length) {
      return toast("Elige: " + g.label.replace(/^Elige (hasta \d+ |el |tu )?/, ""));
    }
  }
  addToCart({
    name: current.nombre, emoji: current.emoji || "🍽️", price: unitPrice(),
    qty: optQty, details: selectedDetails(), note: cleanText($("#optNote").value)
  });
  hide("optionsShade");
  toast("Agregado a tu pedido");
}
function addToCart(item) {
  let key = x => x.name + "|" + x.price + "|" + (x.details || []).join(";") + "|" + (x.note || "");
  let found = cart.find(x => key(x) === key(item));
  if (found) found.qty += item.qty; else cart.push(item);
  drawCart();
}

/* ---------- Marca, estado y menú del cliente ---------- */
function applyBrand() {
  let n = cfg.negocio || {};
  document.title = n.nombre || "Restaurante";
  $("#brandName").textContent = n.nombre || "";
  $("#brandSlogan").textContent = n.slogan || "";
  if (n.color) document.documentElement.style.setProperty("--r", n.color);
  if (n.logoUrl) $("#brandLogo").innerHTML = '<img src="' + esc(n.logoUrl) + '" alt="">';
  let status = openStatus();
  let bar = $("#statusBar");
  bar.style.display = status.text ? "block" : "none";
  bar.textContent = status.text;
  bar.className = "statusbar" + (status.open ? " open" : " closed");
  let promo = cfg.promo || {};
  $("#promoBar").style.display = promo.activa && promo.texto ? "block" : "none";
  $("#promoBar").textContent = promo.texto || "";
  $("#footerInfo").textContent =
    (n.direccion ? n.direccion + " · " : "") + "Todos nuestros precios incluyen IVA.";
}
function drawCats() {
  let cats = ["Todos"].concat(cfg.menu.map(g => g.categoria));
  if (!cats.includes(cat)) cat = "Todos";
  $("#cats").innerHTML = cats.map(c => {
    let g = cfg.menu.find(x => x.categoria === c);
    let label = c === "Todos" ? "Todo" : ((g && g.icono ? g.icono + " " : "") + c);
    return '<button data-cat="' + esc(c) + '"' + (c === cat ? ' class="active"' : '') + '>' + esc(label) + '</button>';
  }).join("");
}
function render() {
  applyBrand();
  drawCats();
  let q = $("#search").value.toLowerCase();
  let groups = cfg.menu
    .filter(g => cat === "Todos" || g.categoria === cat)
    .map(g => ({ ...g, items: g.productos.filter(x => (x.nombre + " " + x.descripcion).toLowerCase().includes(q)) }))
    .filter(g => g.items.length);
  $("#products").innerHTML = groups.length ? groups.map(g =>
    '<section class="group"><div class="gtitle"><span>' + esc(g.icono || "🍽️") + '</span><h3>' + esc(g.categoria) + '</h3></div>' +
    (g.nota ? '<p class="note">' + esc(g.nota) + '</p>' : '') +
    '<div class="grid">' + g.items.map(x => {
      let soldOut = x.disponible === false;
      let visual = x.foto
        ? '<div class="emoji photo"><img src="' + esc(x.foto) + '" alt="' + esc(x.nombre) + '" loading="lazy"></div>'
        : '<div class="emoji">' + esc(x.emoji || "🍽️") + '</div>';
      return '<article class="card' + (soldOut ? " soldout" : "") + '">' + visual +
        '<div class="info"><h4>' + esc(x.nombre) + '</h4><p>' + esc(x.descripcion) + '</p>' +
        '<div class="row"><b class="price">' + money(x.precio) + '</b>' +
        (soldOut ? '<span class="soldouttag">Agotado</span>'
                 : '<button class="add" data-cat="' + esc(g.categoria) + '" data-name="' + esc(x.nombre) + '">+</button>') +
        '</div></div></article>';
    }).join("") + "</div></section>"
  ).join("") : '<div class="empty">No encontramos productos con esa búsqueda.</div>';
  document.querySelectorAll(".add").forEach(b => {
    b.onclick = () => {
      let g = cfg.menu.find(x => x.categoria === b.dataset.cat);
      let p = g && g.productos.find(x => x.nombre === b.dataset.name);
      if (p) openOptions(p, g.categoria);
    };
  });
}
function drawCart() {
  let type = $("#orderType") ? $("#orderType").value : "A domicilio";
  let t = orderTotals(type);
  $("#count").textContent = cartCount();
  $("#subtotal").textContent = money(t.subtotal);
  $("#total").textContent = money(t.total);
  let showShip = type === "A domicilio" && t.shippingKnown && cart.length;
  $("#shipRow").style.display = showShip ? "flex" : "none";
  $("#shipCost").textContent = t.freeShipping ? "¡Gratis!" : money(t.shipping);
  $("#shipNote").textContent = type !== "A domicilio"
    ? "Recoges en el local, sin costo de envío."
    : t.shippingKnown
      ? (cfg.horario.tiempoEstimado ? "Entrega estimada: " + cfg.horario.tiempoEstimado : "")
      : "El costo de envío se confirma por WhatsApp.";
  $("#cartItems").innerHTML = cart.length ? cart.map((x, i) =>
    '<div class="cartrow"><div><h4>' + esc(x.emoji) + ' ' + esc(x.name) + '</h4>' +
    (x.details && x.details.length ? '<small class="cartdetail">' + x.details.map(esc).join("<br>") + '</small>' : '') +
    (x.note ? '<small class="cartdetail">Nota: ' + esc(x.note) + '</small>' : '') +
    '<small>' + money(x.price) + ' c/u</small></div>' +
    '<div style="text-align:right"><b>' + money(x.price * x.qty) + '</b>' +
    '<div class="qty"><button data-i="' + i + '" data-d="-1">−</button>' + x.qty +
    '<button data-i="' + i + '" data-d="1">+</button></div></div></div>'
  ).join("") : '<div class="empty">🛒<br>Tu carrito está vacío.<br>Agrega algo rico del menú.</div>';
  document.querySelectorAll(".qty button[data-i]").forEach(b => {
    b.onclick = () => {
      let i = +b.dataset.i;
      cart[i].qty += +b.dataset.d;
      if (cart[i].qty < 1) cart.splice(i, 1);
      drawCart();
      syncPayment();
    };
  });
}

/* ---------- Formulario, pago y mensaje de WhatsApp ---------- */
function syncOrderType() {
  let pickup = $("#orderType").value !== "A domicilio";
  $("#addressField").style.display = pickup ? "none" : "block";
  drawCart();
  drawSummary();
  syncPayment();
}
function drawSummary() {
  let t = orderTotals($("#orderType").value);
  $("#orderSummary").innerHTML = cart.length
    ? cart.map(x => "<div><span>" + x.qty + " × " + esc(x.name) + "</span><b>" + money(x.qty * x.price) + "</b></div>").join("") +
      (t.shippingKnown && $("#orderType").value === "A domicilio"
        ? "<div><span>Envío</span><b>" + (t.freeShipping ? "¡Gratis!" : money(t.shipping)) + "</b></div>" : "") +
      '<div class="sumtotal"><span>Total</span><b>' + money(t.total) + "</b></div>"
    : "";
}
function syncPayment() {
  let payment = $("#paymentType").value;
  let cash = payment === "Efectivo";
  $("#cashField").style.display = cash ? "block" : "none";
  let transfer = payment === "Transferencia" && cfg.pago && cfg.pago.transferencia;
  $("#transferBox").style.display = transfer ? "block" : "none";
  if (transfer) $("#transferData").textContent = cfg.pago.transferencia;
  let hint = $("#changeHint");
  if (!cash) { hint.textContent = ""; return; }
  let amount = parseFloat($("#cashAmount").value);
  let t = orderTotals($("#orderType").value);
  if (!amount || amount <= 0) hint.textContent = t.total ? "Total: " + money(t.total) : "";
  else if (amount < t.total) hint.textContent = "⚠️ Es menos que el total (" + money(t.total) + ")";
  else hint.textContent = "Total: " + money(t.total) + " · Cambio: " + money(amount - t.total) +
    (t.shippingKnown ? "" : " (sin envío)");
}
function buildOrderMessage(d) {
  let pickup = d.type !== "A domicilio";
  let t = orderTotals(d.type);
  let lines = cart.map((x, i) => {
    let out = [(i + 1) + ") " + x.emoji + " *" + x.qty + " × " + cleanText(x.name) + "*"];
    (x.details || []).forEach(det => out.push("↳ " + det));
    if (x.note) out.push("↳ Nota: " + x.note);
    out.push("↳ " + money(x.price) + " c/u = *" + money(x.qty * x.price) + "*");
    return out.join("\n");
  }).join("\n\n");
  let payIcon = d.payment === "Efectivo" ? "💵" : d.payment === "Transferencia" ? "🏦" : "💳";
  let payLines = ["Forma de pago: " + payIcon + " " + d.payment];
  if (d.payment === "Efectivo" && d.cash > 0) {
    payLines.push("Paga con: " + money(d.cash));
    payLines.push((t.shippingKnown ? "Cambio: " : "Cambio aprox. (sin envío): ") + money(d.cash - t.total));
  }
  return [
    "🧾 *NUEVO PEDIDO*",
    "*" + cleanText(cfg.negocio.nombre).toUpperCase() + "*",
    "──────────────",
    "🍽️ *PRODUCTOS* (" + cartCount() + " " + (cartCount() === 1 ? "artículo" : "artículos") + ")",
    "",
    lines,
    "",
    "──────────────",
    "💰 *TOTAL*",
    "Subtotal: " + money(t.subtotal),
    pickup ? "Envío: no aplica (recoger en el local)"
           : t.shippingKnown ? "Envío: " + (t.freeShipping ? "¡Gratis!" : money(t.shipping))
                             : "Envío: _por confirmar_",
    "Total: *" + money(t.total) + "*" + (t.shippingKnown ? "" : " + envío"),
    "",
    "──────────────",
    "💳 *PAGO*",
    payLines.join("\n"),
    "",
    "──────────────",
    "👤 *DATOS DEL CLIENTE*",
    "Nombre: " + d.name,
    "Entrega: " + (pickup ? "🏪 Recoger en el local" : "🛵 A domicilio"),
    d.address ? "Dirección: " + d.address : null,
    d.notes ? "Indicaciones: " + d.notes : null,
    "",
    "──────────────",
    pickup ? "¿Me confirman disponibilidad y a qué hora puedo recoger? 🙏"
           : "¿Me confirman disponibilidad" + (t.shippingKnown ? "" : ", costo de envío") + " y tiempo de entrega? 🙏"
  ].filter(x => x !== null).join("\n").replace(/\n{3,}/g, "\n\n");
}
function submitOrder(e) {
  e.preventDefault();
  let status = openStatus();
  if (!status.open) return toast(status.text + ". No se pueden hacer pedidos ahorita.");
  let phone = businessPhone();
  if (!phone) return toast("El restaurante aún no configura su WhatsApp para pedidos");
  let f = new FormData(e.target);
  let type = f.get("type"), pickup = type !== "A domicilio";
  let address = pickup ? "" : blockText(f.get("address"));
  if (!pickup && !address) {
    toast("Escribe tu dirección");
    e.target.querySelector('[name="address"]').focus();
    return;
  }
  let t = orderTotals(type);
  let minimo = Number(cfg.envio && cfg.envio.minimo) || 0;
  if (!pickup && minimo > 0 && t.subtotal < minimo) {
    return toast("Pedido mínimo a domicilio: " + money(minimo) + " (llevas " + money(t.subtotal) + ")");
  }
  let payment = f.get("payment");
  let cash = payment === "Efectivo" ? parseFloat(f.get("cash")) || 0 : 0;
  if (cash > 0 && cash < t.total) {
    toast("El monto es menor que el total (" + money(t.total) + ")");
    $("#cashAmount").focus();
    return;
  }
  let msg = buildOrderMessage({
    name: cleanText(f.get("name")), type, address,
    notes: blockText(f.get("notes")), payment, cash
  });
  window.open("https://wa.me/" + phone + "?text=" + encodeURIComponent(msg), "_blank");
}

/* ---------- Admin: entrar, llenar y guardar ---------- */
function adminPin() { return localStorage.jobeAdminPin || DEFAULT_ADMIN_PIN; }
function isAdmin() { return sessionStorage.jobeAdmin === "1" || !!(cloud && cloud.user); }
function customerLink() { return location.origin + location.pathname; }

function drawCloudStatus() {
  let el = $("#cloudStatus");
  if (cloud && cloud.user) {
    el.textContent = "☁️ Nube conectada como " + cloud.user.email + " — tus cambios se actualizan en todos los clientes.";
    el.className = "cloudstatus ok";
  } else if (SEED.firebase) {
    el.textContent = "☁️ Nube lista. Entra con tu correo de admin para modificar el negocio.";
    el.className = "cloudstatus ok";
  } else {
    el.textContent = "📱 Modo local/demo: cambios solo en este celular. Conecta la nube con GUIA-FIREBASE.txt para venderla completa.";
    el.className = "cloudstatus warn";
  }
  $("#cloudLogin").style.display = SEED.firebase && !(cloud && cloud.user) ? "block" : "none";
  $("#localLogin").style.display = SEED.firebase ? "none" : "block";
  $("#pinBox").style.display = SEED.firebase ? "none" : "block";
}
function drawAdmin() {
  let logged = isAdmin();
  $("#adminLogin").style.display = logged ? "none" : "block";
  $("#adminPanel").style.display = logged ? "block" : "none";
  $("#adminTitle").textContent = logged ? "Hola, admin 👋" : "Acceso admin";
  drawCloudStatus();
  if (logged) { fillAdminForm(); fillProductList(); }
}
function fillAdminForm() {
  let n = cfg.negocio, h = cfg.horario, e = cfg.envio;
  $("#cfgNombre").value = n.nombre || "";
  $("#cfgSlogan").value = n.slogan || "";
  $("#cfgTelefono").value = n.telefono || "";
  $("#cfgDireccion").value = n.direccion || "";
  $("#cfgLogo").value = n.logoUrl || "";
  $("#cfgColor").value = n.color || "#ef3038";
  $("#cfgControlHorario").checked = !!h.controlHorario;
  $("#cfgAbre").value = h.abre || "12:00";
  $("#cfgCierra").value = h.cierra || "23:00";
  $("#cfgCerradoManual").checked = !!h.cerradoManual;
  $("#cfgTiempo").value = h.tiempoEstimado || "";
  $("#cfgEnvioActivo").checked = !!e.envioActivo;
  $("#cfgTarifa").value = e.tarifa ?? 0;
  $("#cfgMinimo").value = e.minimo ?? 0;
  $("#cfgGratisDesde").value = e.gratisDesde ?? 0;
  $("#cfgTransferencia").value = (cfg.pago && cfg.pago.transferencia) || "";
  $("#cfgPromoActiva").checked = !!(cfg.promo && cfg.promo.activa);
  $("#cfgPromoTexto").value = (cfg.promo && cfg.promo.texto) || "";
  $("#customerLink").value = customerLink();
  $("#qrImg").src = "https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=" +
    encodeURIComponent(customerLink());
}
function readAdminForm() {
  cfg.negocio = {
    nombre: $("#cfgNombre").value.trim() || cfg.negocio.nombre,
    slogan: $("#cfgSlogan").value.trim(),
    telefono: $("#cfgTelefono").value.replace(/\D/g, ""),
    direccion: $("#cfgDireccion").value.trim(),
    logoUrl: $("#cfgLogo").value.trim(),
    color: $("#cfgColor").value || "#ef3038"
  };
  cfg.horario = {
    controlHorario: $("#cfgControlHorario").checked,
    abre: $("#cfgAbre").value || "12:00",
    cierra: $("#cfgCierra").value || "23:00",
    cerradoManual: $("#cfgCerradoManual").checked,
    tiempoEstimado: $("#cfgTiempo").value.trim()
  };
  cfg.envio = {
    envioActivo: $("#cfgEnvioActivo").checked,
    tarifa: parseFloat($("#cfgTarifa").value) || 0,
    minimo: parseFloat($("#cfgMinimo").value) || 0,
    gratisDesde: parseFloat($("#cfgGratisDesde").value) || 0
  };
  cfg.pago = { transferencia: $("#cfgTransferencia").value.trim() };
  cfg.promo = { activa: $("#cfgPromoActiva").checked, texto: $("#cfgPromoTexto").value.trim() };
}
async function saveConfig(message) {
  cacheConfigLocally();
  render(); drawCart(); syncPayment();
  if (cloud && cloud.user) {
    try {
      await cloud.setDoc(cloud.docRef, clone(cfg));
      toast(message || "☁️ Guardado en la nube, ya se actualizó para todos");
      return true;
    } catch (err) {
      toast("No se pudo guardar en la nube: " + (err.code || err.message));
      return false;
    }
  }
  toast(message || "Guardado en este celular (modo local)");
  return true;
}

/* ---------- Admin: editor de menú ---------- */
function allProducts() {
  let out = [];
  cfg.menu.forEach((g, ci) => g.productos.forEach((p, pi) => out.push({ ci, pi, categoria: g.categoria, p })));
  return out;
}
function fillProductList(keep) {
  let sel = $("#prodSelect");
  let items = allProducts();
  sel.innerHTML = items.map((x, i) =>
    '<option value="' + i + '">' + esc(x.categoria) + " · " + esc(x.p.nombre) +
    (x.p.disponible === false ? " (agotado)" : "") + " — " + money(x.p.precio) + "</option>"
  ).join("");
  $("#prodCategoria").innerHTML = cfg.menu.map(g =>
    '<option value="' + esc(g.categoria) + '">' + esc(g.categoria) + "</option>").join("");
  let idx = keep != null ? keep : 0;
  if (items.length) { sel.value = String(Math.min(idx, items.length - 1)); loadProductEditor(); }
}
function loadProductEditor() {
  let items = allProducts();
  let x = items[+$("#prodSelect").value];
  if (!x) return;
  editingProduct = { ci: x.ci, pi: x.pi };
  $("#prodNombre").value = x.p.nombre;
  $("#prodPrecio").value = x.p.precio;
  $("#prodEmoji").value = x.p.emoji || "";
  $("#prodDesc").value = x.p.descripcion || "";
  $("#prodCategoria").value = x.categoria;
  $("#prodCategoriaNueva").value = "";
  $("#prodFoto").value = x.p.foto || "";
  $("#prodOpciones").value = x.p.opciones || "ninguna";
  $("#prodDisponible").checked = x.p.disponible !== false;
}
function readProductEditor() {
  return {
    nombre: $("#prodNombre").value.trim(),
    precio: parseFloat($("#prodPrecio").value) || 0,
    emoji: $("#prodEmoji").value.trim() || "🍽️",
    descripcion: $("#prodDesc").value.trim(),
    foto: $("#prodFoto").value.trim(),
    opciones: $("#prodOpciones").value,
    disponible: $("#prodDisponible").checked
  };
}
function upsertProduct(product, categoryName, editing) {
  // Quita el platillo de donde estaba si se está editando.
  if (editing) {
    cfg.menu[editing.ci].productos.splice(editing.pi, 1);
  }
  let g = cfg.menu.find(x => x.categoria === categoryName);
  if (!g) {
    g = { categoria: categoryName, icono: "🍽️", nota: "", productos: [] };
    cfg.menu.push(g);
  }
  g.productos.push(product);
  cfg.menu = cfg.menu.filter(x => x.productos.length);
  let ci = cfg.menu.indexOf(g);
  return allProducts().findIndex(x => x.ci === ci && x.p === product);
}
async function saveProduct() {
  let product = readProductEditor();
  if (!product.nombre) return toast("Ponle nombre al platillo");
  if (!(product.precio > 0)) return toast("Ponle un precio válido");
  let category = $("#prodCategoriaNueva").value.trim() || $("#prodCategoria").value;
  let idx = upsertProduct(product, category, editingProduct);
  await saveConfig("🍽️ Platillo guardado");
  fillProductList(idx);
}
async function deleteProduct() {
  if (!editingProduct) return toast("Elige un platillo primero");
  let p = cfg.menu[editingProduct.ci].productos[editingProduct.pi];
  if (!confirm("¿Eliminar " + p.nombre + " del menú?")) return;
  cfg.menu[editingProduct.ci].productos.splice(editingProduct.pi, 1);
  cfg.menu = cfg.menu.filter(x => x.productos.length);
  editingProduct = null;
  await saveConfig("Platillo eliminado");
  fillProductList(0);
}
function newProduct() {
  editingProduct = null;
  $("#prodNombre").value = "";
  $("#prodPrecio").value = "";
  $("#prodEmoji").value = "🍽️";
  $("#prodDesc").value = "";
  $("#prodCategoriaNueva").value = "";
  $("#prodFoto").value = "";
  $("#prodOpciones").value = "ninguna";
  $("#prodDisponible").checked = true;
  $("#prodNombre").focus();
  toast("Escribe el platillo nuevo y toca Guardar platillo");
}

function initAdmin() {
  $("#adminBtn").onclick = () => {
    $("#adminPin").value = "";
    if ($("#newPin")) $("#newPin").value = "";
    drawAdmin();
    show("adminShade");
  };
  $("#adminEnter").onclick = () => {
    if ($("#adminPin").value.trim() === adminPin()) {
      sessionStorage.jobeAdmin = "1";
      drawAdmin();
      toast("Bienvenido, admin");
    } else toast("PIN incorrecto");
  };
  $("#adminPin").onkeydown = e => { if (e.key === "Enter") $("#adminEnter").onclick(); };
  $("#adminEnterCloud").onclick = async () => {
    if (!cloud) return toast("La nube todavía está conectando, intenta en unos segundos");
    try {
      await cloud.signIn(cloud.auth, $("#adminEmail").value.trim(), $("#adminPass").value);
      drawAdmin();
      toast("Bienvenido, admin ☁️");
    } catch (err) {
      toast("No se pudo entrar: revisa correo y contraseña");
    }
  };
  $("#saveConfig").onclick = async () => { readAdminForm(); await saveConfig(); fillAdminForm(); };
  $("#prodSelect").onchange = loadProductEditor;
  $("#newProduct").onclick = newProduct;
  $("#saveProduct").onclick = saveProduct;
  $("#deleteProduct").onclick = deleteProduct;
  $("#copyLink").onclick = async () => {
    try {
      await navigator.clipboard.writeText($("#customerLink").value);
      toast("Link copiado, compártelo con tus clientes");
    } catch (e) {
      $("#customerLink").select();
      toast("Copia el link seleccionado");
    }
  };
  $("#savePin").onclick = () => {
    let pin = $("#newPin").value.trim();
    if (!/^\d{4,}$/.test(pin)) return toast("El PIN debe ser de 4 dígitos o más");
    localStorage.jobeAdminPin = pin;
    $("#newPin").value = "";
    toast("PIN actualizado");
  };
  $("#resetMenu").onclick = async () => {
    if (!confirm("¿Restaurar el menú de fábrica? Se pierden los cambios de platillos.")) return;
    cfg.menu = clone(SEED.menu);
    await saveConfig("Menú restaurado");
    fillProductList(0);
  };
  $("#adminLogout").onclick = async () => {
    sessionStorage.removeItem("jobeAdmin");
    if (cloud && cloud.user) { try { await cloud.signOut(cloud.auth); } catch (e) {} }
    hide("adminShade");
    toast("Sesión admin cerrada");
  };
}

/* ---------- Nube Firebase: config en vivo para todos ---------- */
async function initCloud() {
  if (!SEED.firebase) return;
  try {
    const appMod = await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js");
    const fsMod = await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js");
    const authMod = await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js");
    const app = appMod.initializeApp(SEED.firebase);
    const db = fsMod.getFirestore(app);
    const auth = authMod.getAuth(app);
    const docRef = fsMod.doc(db, "restaurantes", SEED.id);
    cloud = {
      db, auth, docRef, user: null,
      setDoc: fsMod.setDoc,
      signIn: authMod.signInWithEmailAndPassword,
      signOut: authMod.signOut
    };
    authMod.onAuthStateChanged(auth, user => {
      cloud.user = user;
      if ($("#adminShade").classList.contains("show")) drawAdmin();
      else drawCloudStatus();
    });
    // Lectura en vivo: cuando el admin guarda, todos los clientes se actualizan solos.
    fsMod.onSnapshot(docRef, snap => {
      if (snap.exists()) {
        cfg = mergeConfig(seedConfig(), snap.data());
        cacheConfigLocally();
        render(); drawCart(); syncPayment();
        if (isAdmin() && $("#adminShade").classList.contains("show")) {
          fillAdminForm(); fillProductList(+$("#prodSelect").value || 0);
        }
      } else if (cloud.user) {
        // Primera vez: el admin crea el documento con la configuración actual.
        saveConfig("☁️ Restaurante creado en la nube");
      }
    }, err => {
      $("#cloudStatus").textContent = "⚠️ Sin conexión con la nube (" + (err.code || "error") +
        "). Se muestra la última configuración guardada.";
    });
    drawCloudStatus();
  } catch (err) {
    // Sin internet o SDK bloqueado: la app sigue con la configuración guardada.
    $("#cloudStatus").textContent = "📱 Sin conexión: se muestra la última configuración guardada en este celular.";
  }
}

/* ---------- Instalar app ---------- */
let installPrompt = null;
function initInstall() {
  addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    installPrompt = e;
    $("#installBtn").style.display = "inline-block";
  });
  $("#installBtn").onclick = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    $("#installBtn").style.display = "none";
  };
}

/* ---------- Inicio ---------- */
function initPhoneFromLink() {
  try {
    let wa = new URLSearchParams(location.search).get("wa");
    if (wa && wa.replace(/\D/g, "").length >= 10) {
      localStorage.jobePhone = wa.replace(/\D/g, "");
      history.replaceState(null, "", location.pathname);
    }
  } catch (e) { /* sin link, no pasa nada */ }
}
function init() {
  initPhoneFromLink();
  $("#cats").onclick = e => {
    let b = e.target.closest("[data-cat]");
    if (!b) return;
    cat = b.dataset.cat;
    render();
  };
  $("#search").oninput = render;
  $("#cartFab").onclick = () => {
    let status = openStatus();
    if (!status.open) return toast(status.text);
    drawCart();
    show("cartShade");
  };
  document.querySelectorAll("[data-close]").forEach(b => { b.onclick = () => hide(b.dataset.close); });
  $("#continue").onclick = () => {
    if (!cart.length) return toast("Agrega productos primero");
    let status = openStatus();
    if (!status.open) return toast(status.text);
    hide("cartShade");
    syncOrderType();
    show("formShade");
  };
  $("#optMinus").onclick = () => { if (optQty > 1) optQty--; drawOptions(); };
  $("#optPlus").onclick = () => { optQty++; drawOptions(); };
  $("#optAdd").onclick = addCurrentToCart;
  $("#orderType").onchange = syncOrderType;
  $("#paymentType").onchange = syncPayment;
  $("#cashAmount").oninput = syncPayment;
  $("#copyTransfer").onclick = async () => {
    try {
      await navigator.clipboard.writeText($("#transferData").textContent);
      toast("Datos de transferencia copiados");
    } catch (e) { toast("Copia los datos manualmente"); }
  };
  $("#orderForm").onsubmit = submitOrder;
  initAdmin();
  initInstall();
  render();
  drawCart();
  syncOrderType();
  drawCloudStatus();
  initCloud();
}
init();
