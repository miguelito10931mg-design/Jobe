// JOBE RESTAURANTE v3
// Mejoras: 1) sabores/extras por platillo  2) engrane en el perfil del admin (PIN)
//          3) forma de pago y cambio
// El número fijo del negocio puede ir aquí (con código de país, solo números).
// Si se deja vacío, se usa el que el admin guarde en su perfil / el del link para clientes.
const DEFAULT_PHONE = "";
const DEFAULT_ADMIN_PIN = "1234"; // el admin lo puede cambiar en su perfil

const FLAVORS = ["BBQ","Mostaza-miel","Cheddar","Ajo parmesano","Búfalo 🌶️","Philadelphia/jalapeño 🌶️🌶️","Mango/habanero 🌶️🌶️🌶️"];

// Cuántos sabores puede elegir cada platillo de alitas/boneless
const FLAVOR_COUNT = {
  "Alitas · 12 piezas": 3,
  "Alitas · 6 piezas": 2,
  "Alita por pieza": 1,
  "Boneless · 1 kilogramo": 4,
  "Boneless · 600 gramos": 3,
  "Boneless · 250 gramos": 2,
  "Mega-dogo boneless": 1,
  "Boneless burger": 1,
  "El Berli": 1
};

const menu = [
["Dogos","🌭",[["Mega-dogo tradicional",150,"El tradicional de la casa con toda la base y el sazón clásico.","🌭"],["Mega-dogo hawaiano",175,"Con trozos de piña y jamón: dulce y salado.","🌭"],["Mega-dogo boneless",180,"Coronado con 5 boneless bañados en salsa.","🍗"],["Mega-dogo gouda de arrachera",190,"130 g de arrachera y queso gouda gratinado.","🥖"]],"Todos incluyen 130 g de papas onduladas. Base: salchicha de 20 cm, tocino, cebolla y aderezos de la casa."],
["Hamburguesas","🍔",[["Clásica",163,"La tradicional y jugosa de la casa.","🍔"],["Pollo crispy",185,"Pechuga de pollo crujiente fileteada al momento con salsa BBQ.","🍗"],["Boneless burger",185,"Coronada con 5 boneless bañados en salsa.","🍔"],["La hawaiana",185,"Con trozos de piña y jamón.","🍍"],["La Jobe de la casa",230,"Cebolla acitronada con pimientos, tocino, salchicha para asar y queso gouda.","👑"],["Hamburrachera",220,"130 g de arrachera suave gratinada en queso gouda.","🥩"],["Hamburguesa cubana",210,"Salchicha para asar, salchicha de res y jamón.","🥓"],["La Petrona",195,"Aros de cebolla crujientes, chorizo y tocino.","🧅"]],"Las clásicas incluyen 130 g de papas y carne artesanal de 200 g. Base: lechuga, tomate, cebolla y aderezos de la casa. Haz tu hamburguesa XXL (400 g) por $47 más."],
["Alitas y boneless","🍗",[["Alitas · 12 piezas",230,"3 sabores a elegir. Incluye ranch y vegetales.","🍗"],["Alitas · 6 piezas",120,"2 sabores a elegir. Incluye ranch y vegetales.","🍗"],["Alita por pieza",18,"No incluye ranch ni vegetales.","🍗"],["Boneless · 1 kilogramo",390,"4 sabores a elegir. Incluye ranch y vegetales.","🍗"],["Boneless · 600 gramos",250,"3 sabores a elegir. Incluye ranch y vegetales.","🍗"],["Boneless · 250 gramos",120,"2 sabores a elegir. Incluye ranch y vegetales.","🍗"]],"Sabores: BBQ, mostaza-miel, cheddar, ajo parmesano, búfalo 🌶️, Philadelphia/jalapeño 🌶️🌶️ y mango/habanero 🌶️🌶️🌶️. Escribe tus sabores en las indicaciones."],
["Papas","🍟",[["Papas chicas · 200 g",65,"Papas onduladas.","🍟"],["Papas medianas · 300 g",90,"Papas onduladas.","🍟"],["Papas grandes · 500 g",140,"Papas onduladas.","🍟"]],""],
["Complementos","🧀",[["Chiles cremosos",35,"Jalapeño relleno de queso crema con tocino.","🌶️"],["Aros de cebolla",80,"7 aros de cebolla con mayonesa de chipotle.","🧅"],["Dedos de queso",97,"5 dedos rellenos de queso mozzarella.","🧀"],["Papas gouda",120,"200 g de papas con 80 g de arrachera gratinada en gouda.","🍟"],["El Berli",125,"200 g de papas, salchicha para asar, tocino, queso amarillo y 5 boneless.","🍟"],["Topping o aderezo extra",25,"Tocino, jamón, piña, chorizo, chiles toreados, ranch o mayonesa con chipotle.","🥓"]],""],
["Bebidas","🥤",[["Coca-Cola",45,"Refresco.","🥤"],["Agua de sabor natural · 500 ml",55,"Limonada o naranjada.","🍋"],["Agua de sabor mineral · 500 ml",60,"Limonada o naranjada.","🍊"],["Frappé",85,"Frappuccino, cajeta u Oreo.","🧋"]],""]];

let cart = [], cat = "Todos";
let current = null;      // producto que se está personalizando
let selected = {};       // opciones elegidas del producto actual
let optQty = 1;

const $ = s => document.querySelector(s);
const money = n => "$" + n.toLocaleString("es-MX");
const cleanText = s => (s || "").replace(/[*_~`]/g, "").trim();
const blockText = s => cleanText(s).split(/\n+/).map(x => x.trim()).filter(Boolean).join("\n");
const cartTotal = () => cart.reduce((a, x) => a + x.qty * x.price, 0);
const cartCount = () => cart.reduce((a, x) => a + x.qty, 0);

function toast(s) {
  let t = $("#toast");
  t.textContent = s;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2200);
}
function show(id) { $("#" + id).classList.add("show"); }
function hide(id) { $("#" + id).classList.remove("show"); }

/* ---------- 1) Sabores y extras por platillo ---------- */
// Devuelve los grupos de opciones que le tocan a cada producto.
function optionsFor(name, category) {
  let groups = [];
  if (FLAVOR_COUNT[name]) {
    let max = FLAVOR_COUNT[name];
    groups.push({
      id: "sabores", type: "multi", max: max, required: true,
      label: max === 1 ? "Elige el sabor" : "Elige hasta " + max + " sabores",
      detailLabel: max === 1 ? "Sabor" : "Sabores",
      choices: FLAVORS.map(f => ({ label: f, extra: 0 }))
    });
  }
  if (category === "Hamburguesas") {
    groups.push({
      id: "tamano", type: "single", required: false,
      label: "Tamaño", detailLabel: "Tamaño",
      choices: [
        { label: "Normal (200 g)", extra: 0, detail: "" },
        { label: "XXL (400 g) +$47", extra: 47, detail: "XXL (400 g)" }
      ]
    });
  }
  if (name === "Topping o aderezo extra") {
    groups.push({
      id: "topping", type: "single", required: true,
      label: "Elige tu topping o aderezo", detailLabel: "Topping",
      choices: ["Tocino","Jamón","Piña","Chorizo","Chiles toreados","Ranch","Mayonesa con chipotle"]
        .map(f => ({ label: f, extra: 0 }))
    });
  }
  if (name.startsWith("Agua de sabor")) {
    groups.push({
      id: "saborAgua", type: "single", required: true,
      label: "Elige el sabor", detailLabel: "Sabor",
      choices: ["Limonada","Naranjada"].map(f => ({ label: f, extra: 0 }))
    });
  }
  if (name === "Frappé") {
    groups.push({
      id: "saborFrappe", type: "single", required: true,
      label: "Elige el sabor", detailLabel: "Sabor",
      choices: ["Frappuccino","Cajeta","Oreo"].map(f => ({ label: f, extra: 0 }))
    });
  }
  return groups;
}

function unitPrice() {
  if (!current) return 0;
  let extra = 0;
  current.groups.forEach(g => {
    (selected[g.id] || []).forEach(i => { extra += g.choices[i].extra || 0; });
  });
  return current.price + extra;
}

function openOptions(product) {
  current = product;
  current.groups = optionsFor(product.name, product.category);
  selected = {};
  current.groups.forEach(g => { selected[g.id] = g.type === "single" && !g.required ? [0] : []; });
  optQty = 1;
  $("#optTitle").textContent = product.emoji + " " + product.name;
  $("#optNote").value = "";
  drawOptions();
  show("optionsShade");
}

function drawOptions() {
  $("#optPrice").textContent = money(current.price) + " c/u";
  $("#optQty").textContent = optQty;
  $("#optGroups").innerHTML = current.groups.map(g =>
    '<div class="optgroup"><p>' + g.label + (g.required ? ' <b class="req">*</b>' : '') + '</p><div class="chips">' +
    g.choices.map((c, i) =>
      '<button type="button" class="chip' + ((selected[g.id] || []).includes(i) ? " selected" : "") +
      '" data-group="' + g.id + '" data-i="' + i + '">' + c.label + '</button>'
    ).join("") + "</div></div>"
  ).join("");
  document.querySelectorAll("#optGroups .chip").forEach(b => {
    b.onclick = () => {
      let g = current.groups.find(x => x.id === b.dataset.group);
      let i = +b.dataset.i, sel = selected[g.id] || (selected[g.id] = []);
      if (g.type === "single") {
        selected[g.id] = [i];
      } else if (sel.includes(i)) {
        selected[g.id] = sel.filter(x => x !== i);
      } else if (sel.length >= g.max) {
        return toast("Máximo " + g.max + (g.max === 1 ? " sabor" : " sabores") + " en este platillo");
      } else {
        sel.push(i);
      }
      drawOptions();
    };
  });
  $("#optAdd").textContent = "Agregar a mi pedido · " + money(unitPrice() * optQty);
}

function selectedDetails() {
  let details = [];
  current.groups.forEach(g => {
    let picks = (selected[g.id] || []).map(i => g.choices[i]);
    let labels = picks.map(c => c.detail !== undefined ? c.detail : c.label).filter(Boolean);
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
  let item = {
    name: current.name,
    emoji: current.emoji,
    price: unitPrice(),
    qty: optQty,
    details: selectedDetails(),
    note: cleanText($("#optNote").value)
  };
  addToCart(item);
  hide("optionsShade");
  toast("Agregado a tu pedido");
}

function addToCart(item) {
  let key = x => x.name + "|" + x.price + "|" + (x.details || []).join(";") + "|" + (x.note || "");
  let found = cart.find(x => key(x) === key(item));
  if (found) found.qty += item.qty; else cart.push(item);
  drawCart();
}

/* ---------- Menú y carrito ---------- */
function render() {
  let q = $("#search").value.toLowerCase();
  let groups = menu
    .filter(g => cat === "Todos" || g[0] === cat)
    .map(g => ({ name: g[0], icon: g[1], note: g[3], items: g[2].filter(x => (x[0] + x[2]).toLowerCase().includes(q)) }))
    .filter(g => g.items.length);
  $("#products").innerHTML = groups.length ? groups.map(g =>
    '<section class="group"><div class="gtitle"><span>' + g.icon + '</span><h3>' + g.name + '</h3></div>' +
    (g.note ? '<p class="note">' + g.note + '</p>' : '') +
    '<div class="grid">' + g.items.map(x =>
      '<article class="card"><div class="emoji">' + x[3] + '</div><div class="info"><h4>' + x[0] + '</h4><p>' + x[2] + '</p>' +
      '<div class="row"><b class="price">' + money(x[1]) + '</b>' +
      '<button class="add" data-name="' + x[0] + '" data-price="' + x[1] + '" data-emoji="' + x[3] + '" data-cat="' + g.name + '">+</button>' +
      '</div></div></article>'
    ).join("") + "</div></section>"
  ).join("") : '<div class="empty">No encontramos productos con esa búsqueda.</div>';
  document.querySelectorAll(".add").forEach(b => {
    b.onclick = () => openOptions({
      name: b.dataset.name, price: +b.dataset.price,
      emoji: b.dataset.emoji, category: b.dataset.cat
    });
  });
}

function drawCart() {
  $("#count").textContent = cartCount();
  $("#total").textContent = money(cartTotal());
  $("#cartItems").innerHTML = cart.length ? cart.map((x, i) =>
    '<div class="cartrow"><div><h4>' + x.emoji + ' ' + x.name + '</h4>' +
    (x.details && x.details.length ? '<small class="cartdetail">' + x.details.join("<br>") + '</small>' : '') +
    (x.note ? '<small class="cartdetail">Nota: ' + x.note + '</small>' : '') +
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

/* ---------- Entrega y 3) forma de pago / cambio ---------- */
function syncOrderType() {
  let pickup = $("#orderType").value !== "A domicilio";
  $("#addressField").style.display = pickup ? "none" : "block";
  syncPayment();
}

function syncPayment() {
  let cash = $("#paymentType").value === "Efectivo";
  $("#cashField").style.display = cash ? "block" : "none";
  let hint = $("#changeHint");
  if (!cash) { hint.textContent = ""; return; }
  let amount = parseFloat($("#cashAmount").value);
  let total = cartTotal();
  if (!amount || amount <= 0) {
    hint.textContent = total ? "Subtotal: " + money(total) : "";
  } else if (amount < total) {
    hint.textContent = "⚠️ Es menos que el subtotal (" + money(total) + ")";
  } else {
    hint.textContent = "Subtotal: " + money(total) + " · Cambio: " + money(amount - total) +
      ($("#orderType").value === "A domicilio" ? " (sin envío)" : "");
  }
}

function buildOrderMessage(d) {
  // d: {name, type, address, notes, payment, cash}
  let pickup = d.type !== "A domicilio";
  let total = cartTotal(), items = cartCount();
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
    payLines.push((pickup ? "Cambio: " : "Cambio aprox. (sin envío): ") + money(d.cash - total));
  }

  return [
    "🧾 *NUEVO PEDIDO*",
    "*JOBE RESTAURANTE*",
    "──────────────",
    "🍽️ *PRODUCTOS* (" + items + " " + (items === 1 ? "artículo" : "artículos") + ")",
    "",
    lines,
    "",
    "──────────────",
    "💰 *TOTAL*",
    "Subtotal: *" + money(total) + "*",
    pickup ? "Envío: no aplica (recoger en el local)" : "Envío: _por confirmar_",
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
           : "¿Me confirman disponibilidad, costo de envío y tiempo de entrega? 🙏"
  ].filter(x => x !== null).join("\n").replace(/\n{3,}/g, "\n\n");
}

function businessPhone() {
  return (localStorage.jobePhone || DEFAULT_PHONE || "").replace(/\D/g, "");
}

function submitOrder(e) {
  e.preventDefault();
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
  let payment = f.get("payment");
  let cash = payment === "Efectivo" ? parseFloat(f.get("cash")) || 0 : 0;
  if (cash > 0 && cash < cartTotal()) {
    toast("El monto es menor que el subtotal (" + money(cartTotal()) + ")");
    $("#cashAmount").focus();
    return;
  }
  let msg = buildOrderMessage({
    name: cleanText(f.get("name")), type: type, address: address,
    notes: blockText(f.get("notes")), payment: payment, cash: cash
  });
  window.open("https://wa.me/" + phone + "?text=" + encodeURIComponent(msg), "_blank");
}

/* ---------- 2) Perfil del admin: aquí vive el engrane ---------- */
function adminPin() { return localStorage.jobeAdminPin || DEFAULT_ADMIN_PIN; }
function isAdmin() { return sessionStorage.jobeAdmin === "1"; }

function customerLink() {
  let phone = businessPhone();
  let base = location.origin + location.pathname;
  return phone ? base + "?wa=" + phone : base;
}

function drawAdmin() {
  let logged = isAdmin();
  $("#adminLogin").style.display = logged ? "none" : "block";
  $("#adminPanel").style.display = logged ? "block" : "none";
  $("#adminTitle").textContent = logged ? "Hola, admin 👋" : "Acceso admin";
  if (logged) {
    $("#phone").value = businessPhone();
    $("#customerLink").value = customerLink();
  }
}

function openAdmin() {
  $("#adminPin").value = "";
  $("#newPin").value = "";
  drawAdmin();
  show("adminShade");
}

function initAdmin() {
  $("#adminBtn").onclick = openAdmin;
  $("#adminEnter").onclick = () => {
    if ($("#adminPin").value.trim() === adminPin()) {
      sessionStorage.jobeAdmin = "1";
      drawAdmin();
      toast("Bienvenido, admin");
    } else {
      toast("PIN incorrecto");
    }
  };
  $("#adminPin").onkeydown = e => { if (e.key === "Enter") $("#adminEnter").onclick(); };
  $("#savePhone").onclick = () => {
    let p = $("#phone").value.replace(/\D/g, "");
    if (p.length < 10) return toast("Número no válido");
    localStorage.jobePhone = p;
    drawAdmin();
    toast("WhatsApp guardado ⚙");
  };
  $("#copyLink").onclick = async () => {
    let link = $("#customerLink").value;
    try {
      await navigator.clipboard.writeText(link);
      toast("Link copiado, compártelo con tus clientes");
    } catch (err) {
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
  $("#adminLogout").onclick = () => {
    sessionStorage.removeItem("jobeAdmin");
    hide("adminShade");
    toast("Sesión admin cerrada");
  };
}

// Si el cliente abre el link del admin (?wa=521...), su celular queda configurado solo.
function initPhoneFromLink() {
  try {
    let wa = new URLSearchParams(location.search).get("wa");
    if (wa && wa.replace(/\D/g, "").length >= 10) {
      localStorage.jobePhone = wa.replace(/\D/g, "");
      history.replaceState(null, "", location.pathname);
    }
  } catch (err) { /* sin link, no pasa nada */ }
}

/* ---------- Inicio ---------- */
function init() {
  initPhoneFromLink();
  $("#cats").onclick = e => {
    let b = e.target.closest("[data-cat]");
    if (!b) return;
    cat = b.dataset.cat;
    document.querySelectorAll("#cats button").forEach(x => x.classList.toggle("active", x === b));
    render();
  };
  $("#search").oninput = render;
  $("#cartFab").onclick = () => { drawCart(); show("cartShade"); };
  document.querySelectorAll("[data-close]").forEach(b => { b.onclick = () => hide(b.dataset.close); });
  $("#continue").onclick = () => {
    if (!cart.length) return toast("Agrega productos primero");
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
  $("#orderForm").onsubmit = submitOrder;
  initAdmin();
  render();
  drawCart();
  syncOrderType();
}
init();
