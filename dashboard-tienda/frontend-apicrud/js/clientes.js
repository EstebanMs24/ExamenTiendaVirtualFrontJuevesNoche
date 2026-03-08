// ============================================================
// clientes.js — Dashboard administrativo
// CRUD completo de clientes: listado (listado-clientes.html)
//                           y formulario (crear-cliente.html)
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  const tablaBody = document.getElementById('tabla-clientes');
  const formulario = document.getElementById('formulario-cliente');
  const inputBusqueda = document.querySelector('input[placeholder="Buscar Cliente"]');

  if (tablaBody) {
    cargarClientes(tablaBody, inputBusqueda);
  }
  if (formulario) {
    configurarFormularioCliente(formulario);
  }
});

let todosLosClientes = [];

// ── LISTADO ────────────────────────────────────────────────────

async function cargarClientes(tablaBody, inputBusqueda) {
  tablaBody.innerHTML = '<tr><td colspan="7" class="text-center py-3">Cargando clientes...</td></tr>';
  try {
    todosLosClientes = await peticion('/clientes');
    renderizarTablaClientes(tablaBody, todosLosClientes);

    if (inputBusqueda) {
      inputBusqueda.addEventListener('input', () => {
        const termino = inputBusqueda.value.toLowerCase().trim();
        const filtrados = todosLosClientes.filter(c =>
          c.nombre.toLowerCase().includes(termino) ||
          c.apellido.toLowerCase().includes(termino) ||
          c.email.toLowerCase().includes(termino) ||
          (c.celular || '').includes(termino)
        );
        renderizarTablaClientes(tablaBody, filtrados);
      });
    }
  } catch (error) {
    tablaBody.innerHTML = `
      <tr><td colspan="7" class="text-center text-danger py-3">
        <i class="fas fa-exclamation-triangle"></i> ${error.message}
      </td></tr>`;
  }
}

function renderizarTablaClientes(tablaBody, clientes) {
  if (clientes.length === 0) {
    tablaBody.innerHTML = '<tr><td colspan="7" class="text-center py-3">No hay clientes registrados.</td></tr>';
    return;
  }

  tablaBody.innerHTML = clientes.map(c => `
    <tr data-id="${c.id_cliente}">
      <td>${c.id_cliente}</td>
      <td>${esc(c.nombre)}</td>
      <td>${esc(c.apellido)}</td>
      <td>${esc(c.email)}</td>
      <td>${esc(c.celular)}</td>
      <td>${c.direccion ? esc(c.direccion) : '<span class="text-muted">-</span>'}</td>
      <td>
        <button class="btn btn-warning btn-sm btn-editar-cliente mr-1" data-id="${c.id_cliente}">
          <i class="fas fa-edit"></i> Editar
        </button>
        <button class="btn btn-danger btn-sm btn-eliminar-cliente" data-id="${c.id_cliente}">
          <i class="fas fa-trash"></i> Eliminar
        </button>
      </td>
    </tr>
  `).join('');

  tablaBody.querySelectorAll('.btn-eliminar-cliente').forEach(btn => {
    btn.addEventListener('click', () =>
      eliminarCliente(parseInt(btn.dataset.id, 10), tablaBody)
    );
  });

  tablaBody.querySelectorAll('.btn-editar-cliente').forEach(btn => {
    btn.addEventListener('click', () => {
      const cliente = todosLosClientes.find(c => c.id_cliente === parseInt(btn.dataset.id, 10));
      if (cliente) abrirModalEditarCliente(cliente, tablaBody);
    });
  });
}

async function eliminarCliente(id, tablaBody) {
  if (!confirm('¿Estás seguro de que quieres eliminar este cliente?')) return;
  try {
    await peticion(`/clientes/${id}`, { method: 'DELETE' });
    mostrarAlerta('Cliente eliminado correctamente.');
    cargarClientes(tablaBody, document.querySelector('input[placeholder="Buscar Cliente"]'));
  } catch (error) {
    mostrarAlerta(error.message, 'danger');
  }
}

function abrirModalEditarCliente(cliente, tablaBody) {
  let modal = document.getElementById('modal-editar-cliente');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-editar-cliente';
    modal.innerHTML = `
      <div style="position:fixed;top:0;left:0;width:100%;height:100%;
                  background:rgba(0,0,0,0.5);z-index:1050;
                  display:flex;align-items:center;justify-content:center;">
        <div style="background:#fff;padding:30px;border-radius:8px;
                    width:520px;max-width:95%;max-height:90vh;overflow-y:auto;">
          <h5 class="mb-3">Editar Cliente</h5>
          <form id="form-editar-cliente">
            <input type="hidden" id="edit-id-cliente">
            <div class="form-group mb-2">
              <label>Nombre *</label>
              <input type="text" id="edit-nombre-cli" class="form-control" required>
            </div>
            <div class="form-group mb-2">
              <label>Apellido *</label>
              <input type="text" id="edit-apellido-cli" class="form-control" required>
            </div>
            <div class="form-group mb-2">
              <label>Email *</label>
              <input type="email" id="edit-email-cli" class="form-control" required>
            </div>
            <div class="form-group mb-2">
              <label>Celular *</label>
              <input type="text" id="edit-celular-cli" class="form-control" required>
            </div>
            <div class="form-group mb-2">
              <label>Dirección *</label>
              <input type="text" id="edit-direccion-cli" class="form-control" required>
            </div>
            <div class="form-group mb-3">
              <label>Dirección 2</label>
              <input type="text" id="edit-direccion2-cli" class="form-control">
            </div>
            <button type="submit" class="btn btn-primary mr-2">Guardar cambios</button>
            <button type="button" id="btn-cerrar-modal-cli" class="btn btn-secondary">Cancelar</button>
          </form>
        </div>
      </div>`;
    document.body.appendChild(modal);
  }

  document.getElementById('edit-id-cliente').value = cliente.id_cliente;
  document.getElementById('edit-nombre-cli').value = cliente.nombre;
  document.getElementById('edit-apellido-cli').value = cliente.apellido;
  document.getElementById('edit-email-cli').value = cliente.email;
  document.getElementById('edit-celular-cli').value = cliente.celular;
  document.getElementById('edit-direccion-cli').value = cliente.direccion || '';
  document.getElementById('edit-direccion2-cli').value = cliente.direccion2 || '';
  modal.style.display = 'flex';

  document.getElementById('btn-cerrar-modal-cli').onclick = () => {
    modal.style.display = 'none';
  };

  document.getElementById('form-editar-cliente').onsubmit = async (e) => {
    e.preventDefault();
    const email = document.getElementById('edit-email-cli').value.trim();
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!regexEmail.test(email)) {
      mostrarAlerta('El email no tiene un formato válido.', 'danger');
      return;
    }
    const id = document.getElementById('edit-id-cliente').value;
    const datos = {
      nombre: document.getElementById('edit-nombre-cli').value.trim(),
      apellido: document.getElementById('edit-apellido-cli').value.trim(),
      email,
      celular: document.getElementById('edit-celular-cli').value.trim(),
      direccion: document.getElementById('edit-direccion-cli').value.trim(),
      direccion2: document.getElementById('edit-direccion2-cli').value.trim(),
    };
    try {
      await peticion(`/clientes/${id}`, { method: 'PUT', body: JSON.stringify(datos) });
      mostrarAlerta('Cliente actualizado correctamente.');
      modal.style.display = 'none';
      cargarClientes(tablaBody, document.querySelector('input[placeholder="Buscar Cliente"]'));
    } catch (error) {
      mostrarAlerta(error.message, 'danger');
    }
  };
}

// ── CREAR CLIENTE ──────────────────────────────────────────────

function configurarFormularioCliente(formulario) {
  formulario.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('email-cli').value.trim();
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!regexEmail.test(email)) {
      mostrarAlerta('El email ingresado no tiene un formato válido.', 'danger');
      return;
    }

    const datos = {
      nombre: document.getElementById('nombre-cli').value.trim(),
      apellido: document.getElementById('apellido-cli').value.trim(),
      email,
      celular: document.getElementById('celular-cli').value.trim(),
      direccion: document.getElementById('direccion-cli').value.trim(),
      direccion2: document.getElementById('direccion2-cli')?.value.trim() || '',
      descripcion: document.getElementById('descripcion-cli')?.value.trim() || '',
    };

    try {
      await peticion('/clientes', { method: 'POST', body: JSON.stringify(datos) });
      mostrarAlerta('Cliente creado correctamente. Redirigiendo...');
      formulario.reset();
      setTimeout(() => { window.location.href = 'listado-clientes.html'; }, 1500);
    } catch (error) {
      mostrarAlerta(error.message, 'danger');
    }
  });
}

// ── Utilidad ───────────────────────────────────────────────────
function esc(valor) {
  if (!valor) return '-';
  const div = document.createElement('div');
  div.textContent = String(valor);
  return div.innerHTML;
}
