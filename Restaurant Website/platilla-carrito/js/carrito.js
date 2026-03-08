// ============================================================
// carrito.js — Tienda pública
// Gestión del carrito de compras con localStorage
// ============================================================

const LLAVE_CARRITO = 'carrito_tienda';

/** Obtiene el carrito desde localStorage. Retorna array vacío si no hay nada. */
function obtenerCarrito() {
  const datos = localStorage.getItem(LLAVE_CARRITO);
  return datos ? JSON.parse(datos) : [];
}

/** Guarda el carrito en localStorage. */
function guardarCarrito(carrito) {
  localStorage.setItem(LLAVE_CARRITO, JSON.stringify(carrito));
}

/**
 * Agrega un producto al carrito. Si ya existe, incrementa la cantidad en 1.
 * @param {{ id, nombre, precio, imagen }} producto
 */
function agregarAlCarrito(producto) {
  const carrito = obtenerCarrito();
  const indice = carrito.findIndex(item => item.id === producto.id);

  if (indice !== -1) {
    carrito[indice].cantidad += 1;
  } else {
    carrito.push({ ...producto, cantidad: 1 });
  }

  guardarCarrito(carrito);
  return carrito;
}

/**
 * Elimina un producto del carrito por su id.
 * @param {number} idProducto
 */
function eliminarDelCarrito(idProducto) {
  const carrito = obtenerCarrito().filter(item => item.id !== idProducto);
  guardarCarrito(carrito);
  return carrito;
}

/**
 * Actualiza la cantidad de un producto. Si la cantidad llega a 0, lo elimina.
 * @param {number} idProducto
 * @param {number} nuevaCantidad
 */
function actualizarCantidad(idProducto, nuevaCantidad) {
  if (nuevaCantidad <= 0) {
    return eliminarDelCarrito(idProducto);
  }
  const carrito = obtenerCarrito();
  const indice = carrito.findIndex(item => item.id === idProducto);
  if (indice !== -1) {
    carrito[indice].cantidad = parseInt(nuevaCantidad, 10);
    guardarCarrito(carrito);
  }
  return carrito;
}

/** Elimina todos los productos del carrito. */
function limpiarCarrito() {
  localStorage.removeItem(LLAVE_CARRITO);
}

/** Calcula la cantidad total de unidades en el carrito. */
function contarItems(carrito) {
  return carrito.reduce((total, item) => total + item.cantidad, 0);
}

/** Calcula el subtotal del carrito (sin domicilio ni descuentos). */
function calcularSubtotal(carrito) {
  return carrito.reduce((total, item) => total + item.precio * item.cantidad, 0);
}
