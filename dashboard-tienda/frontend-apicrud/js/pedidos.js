// ============================================================
// pedidos.js — Dashboard administrativo
// CRUD completo de pedidos: listado (listado-pedidos.html)
//                          y formulario (crear-pedido.html)
// Este módulo conecta con los pedidos enviados desde checkout.html
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  const tablaBody = document.getElementById('tabla-pedidos');
  const formulario = document.getElementById('formulario-pedido');
  const inputBusqueda = document.querySelector('input[placeholder="Buscar Pedido"]');

  if (tablaBody) {
    cargarPedidos(tablaBody, inputBusqueda);
  }
  if (formulario) {
    inicializarFormularioPedido(formulario);
  }
});

let todosLosPedidos = [];
let productosEnPedido = []; // Carrito local en crear-pedido.html

// ── LISTADO ────────────────────────────────────────────────────

async function cargarPedidos(tablaBody, inputBusqueda) {
  tablaBody.innerHTML = '<tr><td colspan="7" class="text-center py-3">Cargando pedidos...</td></tr>';
  try {
    todosLosPedidos = await peticion('/pedidos');
    renderizarTablaPedidos(tablaBody, todosLosPedidos);

    if (inputBusqueda) {
      inputBusqueda.addEventListener('input', () => {
        const termino = inputBusqueda.value.toLowerCase().trim();
        const filtrados = todosLosPedidos.filter(p =>
          String(p.id).includes(termino) ||
          (p.nombre || '').toLowerCase().includes(termino) ||
          (p.apellido || '').toLowerCase().includes(termino) ||
          (p.email || '').toLowerCase().includes(termino) ||
          (p.estado || '').toLowerCase().includes(termino) ||
          (p.metodo_pago || '').toLowerCase().includes(termino)
        );
        renderizarTablaPedidos(tablaBody, filtrados);
      });
    }
  } catch (error) {
    tablaBody.innerHTML = `
      <tr><td colspan="7" class="text-center text-danger py-3">
        <i class="fas fa-exclamation-triangle"></i> ${error.message}
      </td></tr>`;
  }
}

function claseBadgeEstado(estado) {
  const clases = {
    pendiente: 'warning',
    procesando: 'info',
    completado: 'success',
    cancelado: 'danger',
  };
  return clases[estado] || 'secondary';
}

function renderizarTablaPedidos(tablaBody, pedidos) {
  if (pedidos.length === 0) {
    tablaBody.innerHTML = '<tr><td colspan="7" class="text-center py-3">No hay pedidos registrados.</td></tr>';
    return;
  }

  tablaBody.innerHTML = pedidos.map(p => {
    const fechaFormateada = p.created_at
      ? new Date(p.created_at).toLocaleDateString('es-CO', {
          year: 'numeric', month: '2-digit', day: '2-digit',
        })
      : 'Sin fecha';

    // El total no está en la respuesta del listado (calculado en detalles)
    // Mostramos aumento y descuento como referencia, o un enlace a detalle
    const totalDisplay = (p.aumento != null)
      ? `<small class="text-muted">+$${parseFloat(p.aumento).toFixed(2)}</small>`
      : '-';

    return `
      <tr>
        <td><strong>#${p.id}</strong></td>
        <td>${esc(p.nombre)} ${esc(p.apellido)}</td>
        <td>${esc(p.email)}</td>
        <td>${fechaFormateada}</td>
        <td>${totalDisplay}</td>
        <td>
          <span class="badge badge-${claseBadgeEstado(p.estado)}" style="font-size:11px;">
            ${p.estado || 'pendiente'}
          </span>
        </td>
        <td>
          <select class="form-control form-control-sm select-estado d-inline-block"
                  data-id="${p.id}" style="width:130px;" title="Cambiar estado">
            <option value="pendiente"  ${p.estado === 'pendiente'  ? 'selected' : ''}>Pendiente</option>
            <option value="procesando" ${p.estado === 'procesando' ? 'selected' : ''}>Procesando</option>
            <option value="completado" ${p.estado === 'completado' ? 'selected' : ''}>Completado</option>
            <option value="cancelado"  ${p.estado === 'cancelado'  ? 'selected' : ''}>Cancelado</option>
          </select>
          <button class="btn btn-danger btn-sm btn-eliminar-pedido mt-1" data-id="${p.id}" title="Eliminar">
            <i class="fas fa-trash"></i>
          </button>
        </td>
      </tr>`;
  }).join('');

  // ── Evento: cambio de estado ──
  tablaBody.querySelectorAll('.select-estado').forEach(select => {
    select.addEventListener('change', () =>
      cambiarEstadoPedido(parseInt(select.dataset.id, 10), select.value, tablaBody)
    );
  });

  // ── Evento: eliminar pedido ──
  tablaBody.querySelectorAll('.btn-eliminar-pedido').forEach(btn => {
    btn.addEventListener('click', () =>
      eliminarPedido(parseInt(btn.dataset.id, 10), tablaBody)
    );
  });
}

async function cambiarEstadoPedido(id, nuevoEstado, tablaBody) {
  try {
    await peticion(`/pedidos/${id}/estado`, {
      method: 'PATCH',
      body: JSON.stringify({ estado: nuevoEstado }),
    });
    mostrarAlerta(`Estado del pedido #${id} actualizado a: ${nuevoEstado}`);
    // Recargar solo si queremos refrescar los badges
    cargarPedidos(tablaBody, document.querySelector('input[placeholder="Buscar Pedido"]'));
  } catch (error) {
    mostrarAlerta(error.message, 'danger');
  }
}

async function eliminarPedido(id, tablaBody) {
  if (!confirm(`¿Estás seguro de que quieres eliminar el pedido #${id}?`)) return;
  try {
    await peticion(`/pedidos/${id}`, { method: 'DELETE' });
    mostrarAlerta('Pedido eliminado correctamente.');
    cargarPedidos(tablaBody, document.querySelector('input[placeholder="Buscar Pedido"]'));
  } catch (error) {
    mostrarAlerta(error.message, 'danger');
  }
}

// ── CREAR PEDIDO ───────────────────────────────────────────────

async function inicializarFormularioPedido(formulario) {
  // 1. Cargar clientes en el select
  await cargarClientesEnSelect();

  // 2. Insertar selector dinámico de productos antes de la tabla
  await agregarSelectorProductos();

  // 3. Recalcular total cuando cambian descuento/aumento
  ['descuento', 'aumento'].forEach(id => {
    const input = document.getElementById(id);
    if (input) input.addEventListener('input', recalcularTotalPedido);
  });

  // 4. Evento submit
  formulario.addEventListener('submit', async (e) => {
    e.preventDefault();

    const idCliente = document.getElementById('id_cliente').value;
    const metodoPago = document.getElementById('metodo_pago').value;
    const descuento = parseFloat(document.getElementById('descuento').value) || 0;
    const aumento = parseFloat(document.getElementById('aumento').value) || 0;

    if (!idCliente || idCliente === 'Seleccionar Cliente') {
      mostrarAlerta('Debes seleccionar un cliente.', 'danger');
      return;
    }
    if (!metodoPago || metodoPago === 'Seleccionar Método de Pago') {
      mostrarAlerta('Debes seleccionar un método de pago.', 'danger');
      return;
    }
    if (productosEnPedido.length === 0) {
      mostrarAlerta('Debes agregar al menos un producto al pedido.', 'danger');
      return;
    }

    const body = {
      id_cliente: parseInt(idCliente, 10),
      metodo_pago: metodoPago,
      descuento,
      aumento,
      productos: productosEnPedido.map(p => ({
        id_producto: p.id,
        precio: p.precio,
        cantidad: p.cantidad,
      })),
    };

    try {
      const respuesta = await peticion('/pedidos', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      mostrarAlerta(`Pedido #${respuesta.id} creado correctamente. Redirigiendo...`);
      productosEnPedido = [];
      formulario.reset();
      setTimeout(() => { window.location.href = 'listado-pedidos.html'; }, 1500);
    } catch (error) {
      mostrarAlerta(error.message, 'danger');
    }
  });
}

async function cargarClientesEnSelect() {
  const select = document.getElementById('id_cliente');
  if (!select) return;
  try {
    const clientes = await peticion('/clientes');
    // Limpiar y repoblar el select
    select.innerHTML = '<option value="">-- Seleccionar Cliente --</option>';
    clientes.forEach(c => {
      const option = document.createElement('option');
      option.value = c.id_cliente;
      option.textContent = `${c.nombre} ${c.apellido} — ${c.email}`;
      select.appendChild(option);
    });
  } catch (error) {
    mostrarAlerta('Error al cargar clientes: ' + error.message, 'danger');
  }
}

async function agregarSelectorProductos() {
  const tablaCarrito = document.getElementById('tabla-carrito');
  if (!tablaCarrito) return;

  // Agregar id al tbody de la tabla del pedido
  let tbody = tablaCarrito.querySelector('tbody');
  if (tbody && !tbody.id) tbody.id = 'items-pedido';

  // Crear widget de selección de producto
  const widget = document.createElement('div');
  widget.className = 'card mb-3';
  widget.innerHTML = `
    <div class="card-body">
      <h6 class="card-title">Agregar Producto al Pedido</h6>
      <div class="form-row">
        <div class="col-md-6 mb-2">
          <select id="select-producto-pedido" class="form-control">
            <option value="">Cargando productos...</option>
          </select>
        </div>
        <div class="col-md-2 mb-2">
          <input type="number" id="cantidad-producto-pedido" class="form-control"
                 value="1" min="1" placeholder="Cantidad">
        </div>
        <div class="col-md-2 mb-2">
          <button type="button" id="btn-agregar-producto-pedido" class="btn btn-success btn-block">
            <i class="fas fa-plus"></i> Agregar
          </button>
        </div>
      </div>
    </div>`;

  tablaCarrito.parentNode.insertBefore(widget, tablaCarrito);

  // Cargar productos en el select
  try {
    const productos = await peticion('/productos');
    const selectProducto = document.getElementById('select-producto-pedido');
    selectProducto.innerHTML = '<option value="">-- Seleccionar Producto --</option>';
    productos.forEach(p => {
      const option = document.createElement('option');
      option.value = JSON.stringify({ id: p.id, nombre: p.nombre, precio: parseFloat(p.precio) });
      option.textContent = `${p.nombre} — $${parseFloat(p.precio).toFixed(2)} (stock: ${p.stock})`;
      selectProducto.appendChild(option);
    });
  } catch (error) {
    mostrarAlerta('Error al cargar productos: ' + error.message, 'danger');
  }

  // Evento botón agregar
  document.getElementById('btn-agregar-producto-pedido').addEventListener('click', () => {
    const selectProducto = document.getElementById('select-producto-pedido');
    const cantidadInput = document.getElementById('cantidad-producto-pedido');

    if (!selectProducto.value) {
      mostrarAlerta('Selecciona un producto.', 'warning');
      return;
    }

    const producto = JSON.parse(selectProducto.value);
    const cantidad = parseInt(cantidadInput.value, 10);

    if (isNaN(cantidad) || cantidad < 1) {
      mostrarAlerta('La cantidad debe ser mayor a 0.', 'warning');
      return;
    }

    const existente = productosEnPedido.findIndex(p => p.id === producto.id);
    if (existente !== -1) {
      productosEnPedido[existente].cantidad += cantidad;
    } else {
      productosEnPedido.push({ ...producto, cantidad });
    }

    renderizarItemsPedido();
    recalcularTotalPedido();
    cantidadInput.value = 1;
    selectProducto.value = '';
  });
}

function renderizarItemsPedido() {
  const tbody = document.getElementById('items-pedido');
  if (!tbody) return;

  if (productosEnPedido.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Sin productos</td></tr>';
    return;
  }

  tbody.innerHTML = productosEnPedido.map((p, i) => `
    <tr>
      <td>${esc(p.nombre)}</td>
      <td>$${p.precio.toFixed(2)}</td>
      <td>${p.cantidad}</td>
      <td>$${(p.precio * p.cantidad).toFixed(2)}</td>
      <td>
        <button type="button" class="btn btn-danger btn-sm btn-quitar-item" data-index="${i}">
          <i class="fas fa-times"></i>
        </button>
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('.btn-quitar-item').forEach(btn => {
    btn.addEventListener('click', () => {
      productosEnPedido.splice(parseInt(btn.dataset.index, 10), 1);
      renderizarItemsPedido();
      recalcularTotalPedido();
    });
  });
}

function recalcularTotalPedido() {
  const subtotal = productosEnPedido.reduce((sum, p) => sum + p.precio * p.cantidad, 0);
  const descuento = parseFloat(document.getElementById('descuento')?.value) || 0;
  const aumento = parseFloat(document.getElementById('aumento')?.value) || 0;
  const total = subtotal - descuento + aumento;
  const elTotal = document.getElementById('total-pedido');
  if (elTotal) elTotal.textContent = `$${Math.max(0, total).toFixed(2)}`;
}

// ── Utilidad ───────────────────────────────────────────────────
function esc(valor) {
  if (!valor) return '-';
  const div = document.createElement('div');
  div.textContent = String(valor);
  return div.innerHTML;
}
