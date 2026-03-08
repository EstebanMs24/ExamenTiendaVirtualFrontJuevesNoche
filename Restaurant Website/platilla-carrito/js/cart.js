// ============================================================
// cart.js — Tienda pública
// Lógica de la página del carrito: renderizado, cantidades y resumen
// ============================================================

const COSTO_DOMICILIO = 5.00;       // Costo fijo de envío
const UMBRAL_ENVIO_GRATIS = 30.00;  // Envío gratis si supera este monto
const PORCENTAJE_DESCUENTO = 0.10;  // 10% descuento si el carrito tiene más de 3 items

document.addEventListener('DOMContentLoaded', () => {
  renderizarCarrito();
});

/** Pinta toda la tabla del carrito desde localStorage. */
function renderizarCarrito() {
  const carrito = obtenerCarrito();
  const tbody = document.getElementById('carrito-items');
  if (!tbody) return;

  tbody.innerHTML = '';

  if (carrito.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" class="text-center py-5">
          <p class="mb-3">Tu carrito está vacío.</p>
          <a href="index.html" class="cus-btn primary">
            <span class="icon-wrapper">
              <i class="fa-solid fa-arrow-left"></i>
            </span>
            Ir a comprar
          </a>
        </td>
      </tr>`;
    actualizarResumen(0, 0, 0);
    return;
  }

  carrito.forEach(item => {
    const subtotalItem = item.precio * item.cantidad;
    const fila = document.createElement('tr');
    fila.dataset.id = item.id;
    fila.innerHTML = `
      <td class="product-block">
        <a href="#" class="remove-from-cart-btn" data-id="${item.id}" title="Eliminar">
          <i class="fa-solid fa-x"></i>
        </a>
        <img src="${item.imagen}" alt="${item.nombre}"
             style="width:60px;height:60px;object-fit:cover;margin:0 10px;border-radius:4px;">
        <span class="h6">${item.nombre}</span>
      </td>
      <td>
        <p class="lead color-black">$${item.precio.toFixed(2)}</p>
      </td>
      <td>
        <div class="quantity quantity-wrap d-flex align-items-center gap-2">
          <div class="decrement" data-id="${item.id}" style="cursor:pointer;" title="Restar">
            <i class="fa-solid fa-minus"></i>
          </div>
          <input type="number" name="quantity" value="${item.cantidad}" min="1" maxlength="2"
                 size="1" class="number form-control text-center"
                 style="width:55px;" data-id="${item.id}">
          <div class="increment" data-id="${item.id}" style="cursor:pointer;" title="Sumar">
            <i class="fa-solid fa-plus"></i>
          </div>
        </div>
      </td>
      <td>
        <h6>$${subtotalItem.toFixed(2)}</h6>
      </td>
    `;
    tbody.appendChild(fila);
  });

  // Calcular y mostrar resumen
  const subtotal = calcularSubtotal(carrito);
  const domicilio = subtotal >= UMBRAL_ENVIO_GRATIS ? 0 : COSTO_DOMICILIO;
  const totalItems = contarItems(carrito);
  const descuento = totalItems > 3 ? subtotal * PORCENTAJE_DESCUENTO : 0;
  actualizarResumen(subtotal, domicilio, descuento);

  // ── Evento: eliminar producto ──
  tbody.querySelectorAll('.remove-from-cart-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      eliminarDelCarrito(parseInt(btn.dataset.id, 10));
      renderizarCarrito();
    });
  });

  // ── Evento: botón + (incrementar) ──
  tbody.querySelectorAll('.increment').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id, 10);
      const item = obtenerCarrito().find(i => i.id === id);
      if (item) {
        actualizarCantidad(id, item.cantidad + 1);
        renderizarCarrito();
      }
    });
  });

  // ── Evento: botón - (decrementar) ──
  tbody.querySelectorAll('.decrement').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id, 10);
      const item = obtenerCarrito().find(i => i.id === id);
      if (item) {
        actualizarCantidad(id, item.cantidad - 1);
        renderizarCarrito();
      }
    });
  });

  // ── Evento: input numérico de cantidad ──
  tbody.querySelectorAll('input.number').forEach(input => {
    input.addEventListener('change', () => {
      const id = parseInt(input.dataset.id, 10);
      const nuevaCantidad = parseInt(input.value, 10);
      if (!isNaN(nuevaCantidad) && nuevaCantidad > 0) {
        actualizarCantidad(id, nuevaCantidad);
        renderizarCarrito();
      }
    });
  });
}

/**
 * Actualiza los valores del resumen lateral del carrito.
 * @param {number} subtotal
 * @param {number} domicilio
 * @param {number} descuento
 */
function actualizarResumen(subtotal, domicilio, descuento) {
  const total = subtotal + domicilio - descuento;

  const elSubtotal = document.getElementById('subtotal-resumen');
  const elDomicilio = document.getElementById('domicilio-resumen');
  const elDescuento = document.getElementById('descuento-resumen');
  const elTotal = document.getElementById('total-resumen');

  if (elSubtotal) elSubtotal.textContent = `$${subtotal.toFixed(2)}`;
  if (elDomicilio) elDomicilio.textContent = domicilio === 0 ? 'Gratis' : `$${domicilio.toFixed(2)}`;
  if (elDescuento) elDescuento.textContent = `-$${descuento.toFixed(2)}`;
  if (elTotal) elTotal.textContent = `$${total.toFixed(2)}`;
}
