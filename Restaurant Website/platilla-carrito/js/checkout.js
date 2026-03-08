// ============================================================
// checkout.js — Tienda pública
// Muestra resumen, valida formulario y envía pedido al backend
// ============================================================

const COSTO_DOMICILIO_CHECKOUT = 5.00;
const UMBRAL_ENVIO_GRATIS_CHECKOUT = 30.00;

document.addEventListener('DOMContentLoaded', () => {
  verificarCarritoNoVacio();
  cargarResumenCheckout();
  configurarFormularioCheckout();
});

/** Si el carrito está vacío redirige al inicio. */
function verificarCarritoNoVacio() {
  const carrito = obtenerCarrito();
  if (carrito.length === 0) {
    window.location.href = './index.html';
  }
}

/** Pinta el resumen de productos y calcula el total inicial. */
function cargarResumenCheckout() {
  const carrito = obtenerCarrito();
  const contenedor = document.getElementById('detalle-productos-checkout');
  const elTotal = document.getElementById('total-checkout');
  if (!contenedor || !elTotal) return;

  const subtotal = calcularSubtotal(carrito);
  const domicilio = subtotal >= UMBRAL_ENVIO_GRATIS_CHECKOUT ? 0 : COSTO_DOMICILIO_CHECKOUT;

  let html = '';
  carrito.forEach(item => {
    const subtotalItem = item.precio * item.cantidad;
    html += `
      <div class="d-flex justify-content-between align-items-center mb-16">
        <p class="lead color-black">${escapeHtml(item.nombre)} × ${item.cantidad}</p>
        <p class="lead">$${subtotalItem.toFixed(2)}</p>
      </div>`;
  });

  // Línea de domicilio
  html += `
    <div class="d-flex justify-content-between align-items-center mb-16">
      <p class="lead color-black text-muted">Domicilio</p>
      <p class="lead">${domicilio === 0 ? 'Gratis' : '$' + domicilio.toFixed(2)}</p>
    </div>`;

  contenedor.innerHTML = html;

  // Calcular total con método de pago actual
  recalcularTotal(subtotal, domicilio);

  // Recalcular al cambiar método de pago
  document.querySelectorAll('input[name="metodo-pago"]').forEach(radio => {
    radio.addEventListener('change', () => recalcularTotal(subtotal, domicilio));
  });
}

/**
 * Recalcula y muestra el total según el método de pago seleccionado.
 * Contra entrega agrega un 5% al subtotal.
 */
function recalcularTotal(subtotal, domicilio) {
  const metodoPago = obtenerMetodoPago();
  const aumento = metodoPago === 'contra-entrega' ? subtotal * 0.05 : 0;
  const total = subtotal + domicilio + aumento;
  const elTotal = document.getElementById('total-checkout');
  if (elTotal) elTotal.textContent = `$${total.toFixed(2)}`;
  return { subtotal, domicilio, aumento, total };
}

/** Retorna el valor del radio button de método de pago seleccionado. */
function obtenerMetodoPago() {
  const seleccionado = document.querySelector('input[name="metodo-pago"]:checked');
  return seleccionado ? seleccionado.value : 'contra-entrega';
}

/**
 * Valida los campos del formulario.
 * @throws {Error} Si algún campo no es válido
 */
function validarCamposCheckout() {
  const camposRequeridos = [
    { id: 'nombres-checkout', etiqueta: 'Nombres' },
    { id: 'apellidos-checkout', etiqueta: 'Apellidos' },
    { id: 'email-checkout', etiqueta: 'Email' },
    { id: 'celular-checkout', etiqueta: 'Celular' },
    { id: 'direccion-checkout', etiqueta: 'Dirección' },
  ];

  for (const campo of camposRequeridos) {
    const valor = document.getElementById(campo.id)?.value.trim();
    if (!valor) {
      throw new Error(`El campo "${campo.etiqueta}" es obligatorio.`);
    }
  }

  const email = document.getElementById('email-checkout').value.trim();
  const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!regexEmail.test(email)) {
    throw new Error('El email ingresado no tiene un formato válido.');
  }

  if (obtenerCarrito().length === 0) {
    throw new Error('El carrito está vacío. Agrega productos antes de continuar.');
  }
}

/** Muestra un mensaje de error en el formulario. */
function mostrarErrorCheckout(mensaje) {
  let alerta = document.getElementById('alerta-checkout');
  if (!alerta) {
    alerta = document.createElement('div');
    alerta.id = 'alerta-checkout';
    alerta.className = 'alert alert-danger mt-2';
    const formulario = document.getElementById('form-checkout');
    formulario.insertBefore(alerta, formulario.firstChild);
  }
  alerta.textContent = mensaje;
  alerta.style.display = 'block';
  alerta.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function ocultarErrorCheckout() {
  const alerta = document.getElementById('alerta-checkout');
  if (alerta) alerta.style.display = 'none';
}

function bloquearBotonPago(bloqueado) {
  const btn = document.querySelector('#form-checkout button[type="submit"]');
  if (!btn) return;
  btn.disabled = bloqueado;
  btn.textContent = bloqueado ? 'Procesando pedido...' : 'Place Order';
}

/** Registra el evento submit del formulario y envía el pedido. */
function configurarFormularioCheckout() {
  const formulario = document.getElementById('form-checkout');
  if (!formulario) return;

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    ocultarErrorCheckout();
    bloquearBotonPago(true);

    try {
      // 1. Validar campos del formulario
      validarCamposCheckout();

      const carrito = obtenerCarrito();
      const nombres = document.getElementById('nombres-checkout').value.trim();
      const apellidos = document.getElementById('apellidos-checkout').value.trim();
      const email = document.getElementById('email-checkout').value.trim();
      const celular = document.getElementById('celular-checkout').value.trim();
      const direccion = document.getElementById('direccion-checkout').value.trim();
      const direccion2 = document.getElementById('direccion2-checkout')?.value.trim() || '';
      const notas = document.getElementById('notas-checkout')?.value.trim() || '';
      const metodoPago = obtenerMetodoPago();

      // 2. Crear cliente en el backend (o recuperar el existente si el email ya está registrado)
      const datosCliente = {
        nombre: nombres,
        apellido: apellidos,
        email,
        celular,
        direccion,
        direccion2,
        descripcion: notas,
      };

      let idCliente;
      try {
        const respuestaCliente = await peticion('/clientes', {
          method: 'POST',
          body: JSON.stringify(datosCliente),
        });
        idCliente = respuestaCliente.id;
      } catch (errCliente) {
        // Si el email ya existe (409), buscamos el cliente y usamos su id
        if (errCliente.message && errCliente.message.includes('email')) {
          const todos = await peticion('/clientes');
          const existente = todos.find(c => c.email === email);
          if (!existente) throw new Error('No se pudo recuperar el cliente con ese email.');
          idCliente = existente.id_cliente;
        } else {
          throw errCliente;
        }
      }

      // 3. Calcular montos del pedido
      const subtotal = calcularSubtotal(carrito);
      const domicilio = subtotal >= UMBRAL_ENVIO_GRATIS_CHECKOUT ? 0 : COSTO_DOMICILIO_CHECKOUT;
      const aumento = (metodoPago === 'contra-entrega' ? subtotal * 0.05 : 0) + domicilio;

      // 4. Construir array de productos para el backend
      const productos = carrito.map(item => ({
        id_producto: item.id,
        precio: item.precio,
        cantidad: item.cantidad,
      }));

      // 5. Enviar pedido al backend
      const datosPedido = {
        id_cliente: idCliente,
        metodo_pago: metodoPago,
        descuento: 0,
        aumento: parseFloat(aumento.toFixed(2)),
        productos,
      };

      const respuestaPedido = await peticion('/pedidos', {
        method: 'POST',
        body: JSON.stringify(datosPedido),
      });

      // 6. Guardar datos de confirmación y limpiar carrito
      localStorage.setItem('ultimoPedido', String(respuestaPedido.id));
      localStorage.setItem('infoCheckout', JSON.stringify({
        nombres,
        email,
        metodoPago,
        total: subtotal + aumento,
      }));

      limpiarCarrito();

      // 7. Redirigir a página de confirmación
      window.location.href = './thankyou.html';

    } catch (error) {
      mostrarErrorCheckout(error.message);
      bloquearBotonPago(false);
    }
  });
}

/** Escapa caracteres HTML para prevenir XSS. */
function escapeHtml(texto) {
  const div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
}
