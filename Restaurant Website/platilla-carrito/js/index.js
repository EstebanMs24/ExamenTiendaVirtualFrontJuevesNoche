// ============================================================
// index.js — Tienda pública
// Lógica de la página principal: agregar productos al carrito
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  actualizarContadorNavbar();
  registrarBotonesProducto();
  configurarLinkCarrito();
});

/** Actualiza el número visible en el ícono del carrito (.contar-pro). */
function actualizarContadorNavbar() {
  const contador = document.querySelector('.contar-pro');
  if (!contador) return;
  const carrito = obtenerCarrito();
  contador.textContent = contarItems(carrito);
}

/** Hace que el ícono del carrito en la navbar redirija a cart.html. */
function configurarLinkCarrito() {
  const iconoCarrito = document.querySelector('.carrito');
  if (!iconoCarrito) return;
  iconoCarrito.style.cursor = 'pointer';
  iconoCarrito.addEventListener('click', () => {
    window.location.href = './cart.html';
  });
}

/** Registra el evento click en todos los botones .btn-product. */
function registrarBotonesProducto() {
  // Los productos están en .card.producto con data-id, data-price, data-name, data-image
  // El botón de compra es .btn-product (span dentro del card)
  document.querySelectorAll('.btn-product').forEach(boton => {
    boton.addEventListener('click', (evento) => {
      const tarjeta = evento.target.closest('.producto');
      if (!tarjeta) return;

      const producto = {
        id: parseInt(tarjeta.dataset.id, 10),
        nombre: tarjeta.dataset.name,
        precio: parseFloat(tarjeta.dataset.price),
        imagen: tarjeta.dataset.image,
      };

      agregarAlCarrito(producto);
      actualizarContadorNavbar();
      mostrarFeedback(tarjeta, producto.nombre);
    });
  });

  // También manejar los productos de pizza/otros que tienen <span> sin clase btn-product
  document.querySelectorAll('.producto span').forEach(span => {
    if (!span.classList.contains('btn-product')) {
      span.style.cursor = 'pointer';
      span.addEventListener('click', (evento) => {
        const tarjeta = evento.target.closest('.producto');
        if (!tarjeta) return;

        const producto = {
          id: parseInt(tarjeta.dataset.id, 10),
          nombre: tarjeta.dataset.name,
          precio: parseFloat(tarjeta.dataset.price),
          imagen: tarjeta.dataset.image,
        };

        agregarAlCarrito(producto);
        actualizarContadorNavbar();
        mostrarFeedback(tarjeta, producto.nombre);
      });
    }
  });
}

/**
 * Muestra un mensaje temporal de confirmación sobre la tarjeta del producto.
 * @param {HTMLElement} tarjeta - El elemento .card.producto
 * @param {string} nombreProducto
 */
function mostrarFeedback(tarjeta, nombreProducto) {
  // Eliminar feedback anterior si existe
  const feedbackExistente = tarjeta.querySelector('.feedback-carrito');
  if (feedbackExistente) feedbackExistente.remove();

  const mensaje = document.createElement('div');
  mensaje.className = 'feedback-carrito';
  mensaje.textContent = '¡Agregado!';
  mensaje.style.cssText = [
    'position:absolute',
    'top:8px',
    'left:50%',
    'transform:translateX(-50%)',
    'background:#ffc800',
    'color:#000',
    'padding:4px 14px',
    'border-radius:20px',
    'font-size:12px',
    'font-weight:bold',
    'z-index:99',
    'pointer-events:none',
    'white-space:nowrap',
    'box-shadow:0 2px 8px rgba(0,0,0,0.15)',
  ].join(';');

  tarjeta.style.position = 'relative';
  tarjeta.appendChild(mensaje);
  setTimeout(() => mensaje.remove(), 1800);
}
