// ============================================================
// thankyou.js — Tienda pública
// Muestra la confirmación del pedido guardado en localStorage
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  mostrarConfirmacionPedido();
});

function mostrarConfirmacionPedido() {
  const numeroPedido = localStorage.getItem('ultimoPedido');
  const infoRaw = localStorage.getItem('infoCheckout');
  const info = infoRaw ? JSON.parse(infoRaw) : null;

  // Mostrar número de pedido formateado
  const elNumero = document.getElementById('numero-pedido-final');
  if (elNumero) {
    elNumero.textContent = numeroPedido
      ? `#PED-${String(numeroPedido).padStart(6, '0')}`
      : '#PED-000000';
  }

  // Mostrar tiempo estimado según método de pago
  const elTiempo = document.getElementById('tiempo-entrega');
  if (elTiempo) {
    const metodoPago = info?.metodoPago;
    elTiempo.textContent = metodoPago === 'contra-entrega'
      ? '30-45 minutos'
      : '45-60 minutos';
  }

  // Mostrar email si está disponible
  if (info?.email) {
    const parrafo = document.createElement('p');
    parrafo.style.cssText = 'color:#666;font-size:14px;margin-top:10px;';
    parrafo.textContent = `Confirmación enviada a: ${info.email}`;
    elNumero?.parentElement?.appendChild(parrafo);
  }

  // Limpiar datos temporales del localStorage después de mostrarlos
  localStorage.removeItem('ultimoPedido');
  localStorage.removeItem('infoCheckout');
}
