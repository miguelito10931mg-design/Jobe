// ============================================================
//  CONFIGURACIÓN DEL RESTAURANTE — plantilla para vender/clonar
//  Para otro cliente: copia la carpeta, cambia "id", los datos
//  del negocio y el menú de abajo, y sube los archivos.
//  Nube Firebase conectada: proyecto restaurantes-app-6a3f0.
//  Los cambios del admin se actualizan en todos los clientes.
// ============================================================
window.RESTAURANT_CONFIG = {
  id: "jobe",
  firebase: {
    apiKey: "AIzaSyBa-fpgmoa4gX22EXn0XR9U0-7OIyxDezU",
    authDomain: "restaurantes-app-6a3f0.firebaseapp.com",
    projectId: "restaurantes-app-6a3f0",
    storageBucket: "restaurantes-app-6a3f0.firebasestorage.app",
    messagingSenderId: "1044938396006",
    appId: "1:1044938396006:web:98fcd9ce1a72a2160e38a7"
  },
  negocio: {
    nombre: "JOBE RESTAURANTE",
    slogan: "CON EL SABOR CASERO QUE TANTO NOS GUSTA",
    telefono: "522298584365", // número inicial; el admin lo puede cambiar en su perfil
    direccion: "",
    logoUrl: "",
    color: "#ef3038"
  },
  horario: {
    controlHorario: false,
    abre: "12:00",
    cierra: "23:00",
    cerradoManual: false,
    tiempoEstimado: "30-45 min"
  },
  envio: {
    envioActivo: false,
    tarifa: 0,
    minimo: 0,
    gratisDesde: 0
  },
  pago: {
    transferencia: ""
  },
  promo: {
    activa: false,
    texto: ""
  },
  menu:
  [
    {
      "categoria": "Dogos",
      "icono": "🌭",
      "nota": "Todos incluyen 130 g de papas onduladas. Base: salchicha de 20 cm, tocino, cebolla y aderezos de la casa.",
      "productos": [
        {
          "nombre": "Mega-dogo tradicional",
          "precio": 150,
          "descripcion": "El tradicional de la casa con toda la base y el sazón clásico.",
          "emoji": "🌭",
          "foto": "",
          "disponible": true,
          "opciones": "ninguna"
        },
        {
          "nombre": "Mega-dogo hawaiano",
          "precio": 175,
          "descripcion": "Con trozos de piña y jamón: dulce y salado.",
          "emoji": "🌭",
          "foto": "",
          "disponible": true,
          "opciones": "ninguna"
        },
        {
          "nombre": "Mega-dogo boneless",
          "precio": 180,
          "descripcion": "Coronado con 5 boneless bañados en salsa.",
          "emoji": "🍗",
          "foto": "",
          "disponible": true,
          "opciones": "sabores1"
        },
        {
          "nombre": "Mega-dogo gouda de arrachera",
          "precio": 190,
          "descripcion": "130 g de arrachera y queso gouda gratinado.",
          "emoji": "🥖",
          "foto": "",
          "disponible": true,
          "opciones": "ninguna"
        }
      ]
    },
    {
      "categoria": "Hamburguesas",
      "icono": "🍔",
      "nota": "Las clásicas incluyen 130 g de papas y carne artesanal de 200 g. Base: lechuga, tomate, cebolla y aderezos de la casa. Haz tu hamburguesa XXL (400 g) por $47 más.",
      "productos": [
        {
          "nombre": "Clásica",
          "precio": 163,
          "descripcion": "La tradicional y jugosa de la casa.",
          "emoji": "🍔",
          "foto": "",
          "disponible": true,
          "opciones": "xxl"
        },
        {
          "nombre": "Pollo crispy",
          "precio": 185,
          "descripcion": "Pechuga de pollo crujiente fileteada al momento con salsa BBQ.",
          "emoji": "🍗",
          "foto": "",
          "disponible": true,
          "opciones": "xxl"
        },
        {
          "nombre": "Boneless burger",
          "precio": 185,
          "descripcion": "Coronada con 5 boneless bañados en salsa.",
          "emoji": "🍔",
          "foto": "",
          "disponible": true,
          "opciones": "sabores1+xxl"
        },
        {
          "nombre": "La hawaiana",
          "precio": 185,
          "descripcion": "Con trozos de piña y jamón.",
          "emoji": "🍍",
          "foto": "",
          "disponible": true,
          "opciones": "xxl"
        },
        {
          "nombre": "La Jobe de la casa",
          "precio": 230,
          "descripcion": "Cebolla acitronada con pimientos, tocino, salchicha para asar y queso gouda.",
          "emoji": "👑",
          "foto": "",
          "disponible": true,
          "opciones": "xxl"
        },
        {
          "nombre": "Hamburrachera",
          "precio": 220,
          "descripcion": "130 g de arrachera suave gratinada en queso gouda.",
          "emoji": "🥩",
          "foto": "",
          "disponible": true,
          "opciones": "xxl"
        },
        {
          "nombre": "Hamburguesa cubana",
          "precio": 210,
          "descripcion": "Salchicha para asar, salchicha de res y jamón.",
          "emoji": "🥓",
          "foto": "",
          "disponible": true,
          "opciones": "xxl"
        },
        {
          "nombre": "La Petrona",
          "precio": 195,
          "descripcion": "Aros de cebolla crujientes, chorizo y tocino.",
          "emoji": "🧅",
          "foto": "",
          "disponible": true,
          "opciones": "xxl"
        }
      ]
    },
    {
      "categoria": "Alitas y boneless",
      "icono": "🍗",
      "nota": "Sabores: BBQ, mostaza-miel, cheddar, ajo parmesano, búfalo 🌶️, Philadelphia/jalapeño 🌶️🌶️ y mango/habanero 🌶️🌶️🌶️. Escribe tus sabores en las indicaciones.",
      "productos": [
        {
          "nombre": "Alitas · 12 piezas",
          "precio": 230,
          "descripcion": "3 sabores a elegir. Incluye ranch y vegetales.",
          "emoji": "🍗",
          "foto": "",
          "disponible": true,
          "opciones": "sabores3"
        },
        {
          "nombre": "Alitas · 6 piezas",
          "precio": 120,
          "descripcion": "2 sabores a elegir. Incluye ranch y vegetales.",
          "emoji": "🍗",
          "foto": "",
          "disponible": true,
          "opciones": "sabores2"
        },
        {
          "nombre": "Alita por pieza",
          "precio": 18,
          "descripcion": "No incluye ranch ni vegetales.",
          "emoji": "🍗",
          "foto": "",
          "disponible": true,
          "opciones": "sabores1"
        },
        {
          "nombre": "Boneless · 1 kilogramo",
          "precio": 390,
          "descripcion": "4 sabores a elegir. Incluye ranch y vegetales.",
          "emoji": "🍗",
          "foto": "",
          "disponible": true,
          "opciones": "sabores4"
        },
        {
          "nombre": "Boneless · 600 gramos",
          "precio": 250,
          "descripcion": "3 sabores a elegir. Incluye ranch y vegetales.",
          "emoji": "🍗",
          "foto": "",
          "disponible": true,
          "opciones": "sabores3"
        },
        {
          "nombre": "Boneless · 250 gramos",
          "precio": 120,
          "descripcion": "2 sabores a elegir. Incluye ranch y vegetales.",
          "emoji": "🍗",
          "foto": "",
          "disponible": true,
          "opciones": "sabores2"
        }
      ]
    },
    {
      "categoria": "Papas",
      "icono": "🍟",
      "nota": "",
      "productos": [
        {
          "nombre": "Papas chicas · 200 g",
          "precio": 65,
          "descripcion": "Papas onduladas.",
          "emoji": "🍟",
          "foto": "",
          "disponible": true,
          "opciones": "ninguna"
        },
        {
          "nombre": "Papas medianas · 300 g",
          "precio": 90,
          "descripcion": "Papas onduladas.",
          "emoji": "🍟",
          "foto": "",
          "disponible": true,
          "opciones": "ninguna"
        },
        {
          "nombre": "Papas grandes · 500 g",
          "precio": 140,
          "descripcion": "Papas onduladas.",
          "emoji": "🍟",
          "foto": "",
          "disponible": true,
          "opciones": "ninguna"
        }
      ]
    },
    {
      "categoria": "Complementos",
      "icono": "🧀",
      "nota": "",
      "productos": [
        {
          "nombre": "Chiles cremosos",
          "precio": 35,
          "descripcion": "Jalapeño relleno de queso crema con tocino.",
          "emoji": "🌶️",
          "foto": "",
          "disponible": true,
          "opciones": "ninguna"
        },
        {
          "nombre": "Aros de cebolla",
          "precio": 80,
          "descripcion": "7 aros de cebolla con mayonesa de chipotle.",
          "emoji": "🧅",
          "foto": "",
          "disponible": true,
          "opciones": "ninguna"
        },
        {
          "nombre": "Dedos de queso",
          "precio": 97,
          "descripcion": "5 dedos rellenos de queso mozzarella.",
          "emoji": "🧀",
          "foto": "",
          "disponible": true,
          "opciones": "ninguna"
        },
        {
          "nombre": "Papas gouda",
          "precio": 120,
          "descripcion": "200 g de papas con 80 g de arrachera gratinada en gouda.",
          "emoji": "🍟",
          "foto": "",
          "disponible": true,
          "opciones": "ninguna"
        },
        {
          "nombre": "El Berli",
          "precio": 125,
          "descripcion": "200 g de papas, salchicha para asar, tocino, queso amarillo y 5 boneless.",
          "emoji": "🍟",
          "foto": "",
          "disponible": true,
          "opciones": "sabores1"
        },
        {
          "nombre": "Topping o aderezo extra",
          "precio": 25,
          "descripcion": "Tocino, jamón, piña, chorizo, chiles toreados, ranch o mayonesa con chipotle.",
          "emoji": "🥓",
          "foto": "",
          "disponible": true,
          "opciones": "topping"
        }
      ]
    },
    {
      "categoria": "Bebidas",
      "icono": "🥤",
      "nota": "",
      "productos": [
        {
          "nombre": "Coca-Cola",
          "precio": 45,
          "descripcion": "Refresco.",
          "emoji": "🥤",
          "foto": "",
          "disponible": true,
          "opciones": "ninguna"
        },
        {
          "nombre": "Agua de sabor natural · 500 ml",
          "precio": 55,
          "descripcion": "Limonada o naranjada.",
          "emoji": "🍋",
          "foto": "",
          "disponible": true,
          "opciones": "agua"
        },
        {
          "nombre": "Agua de sabor mineral · 500 ml",
          "precio": 60,
          "descripcion": "Limonada o naranjada.",
          "emoji": "🍊",
          "foto": "",
          "disponible": true,
          "opciones": "agua"
        },
        {
          "nombre": "Frappé",
          "precio": 85,
          "descripcion": "Frappuccino, cajeta u Oreo.",
          "emoji": "🧋",
          "foto": "",
          "disponible": true,
          "opciones": "frappe"
        }
      ]
    }
  ]
};
