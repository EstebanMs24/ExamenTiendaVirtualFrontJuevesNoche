// ============================================================
// usuarios.js — Dashboard administrativo
// CRUD completo de usuarios: listado (listado-usuarios.html)
//                           y formulario (crear-usuario.html)
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  const tablaBody = document.getElementById('tabla-usuarios');
  const formulario = document.getElementById('formulario-usuario');
  const inputBusqueda = document.querySelector('input[placeholder="Buscar Usuario"]');

  if (tablaBody) {
    cargarUsuarios(tablaBody, inputBusqueda);
  }
  if (formulario) {
    configurarFormularioUsuario(formulario);
  }
});

let todosLosUsuarios = [];

// ── LISTADO ────────────────────────────────────────────────────

async function cargarUsuarios(tablaBody, inputBusqueda) {
  tablaBody.innerHTML = '<tr><td colspan="5" class="text-center py-3">Cargando usuarios...</td></tr>';
  try {
    todosLosUsuarios = await peticion('/usuarios');
    renderizarTablaUsuarios(tablaBody, todosLosUsuarios);

    if (inputBusqueda) {
      inputBusqueda.addEventListener('input', () => {
        const termino = inputBusqueda.value.toLowerCase().trim();
        const filtrados = todosLosUsuarios.filter(u =>
          u.usuario.toLowerCase().includes(termino) ||
          u.rol.toLowerCase().includes(termino)
        );
        renderizarTablaUsuarios(tablaBody, filtrados);
      });
    }
  } catch (error) {
    tablaBody.innerHTML = `
      <tr><td colspan="5" class="text-center text-danger py-3">
        <i class="fas fa-exclamation-triangle"></i> ${error.message}
      </td></tr>`;
  }
}

function colorRol(rol) {
  const colores = {
    administrador: 'danger',
    vendedor: 'primary',
    cajero: 'success',
  };
  return colores[rol] || 'secondary';
}

function renderizarTablaUsuarios(tablaBody, usuarios) {
  if (usuarios.length === 0) {
    tablaBody.innerHTML = '<tr><td colspan="5" class="text-center py-3">No hay usuarios registrados.</td></tr>';
    return;
  }

  tablaBody.innerHTML = usuarios.map(u => {
    const fecha = u.created_at
      ? new Date(u.created_at).toLocaleDateString('es-CO', {
          year: 'numeric', month: '2-digit', day: '2-digit',
        })
      : 'Sin fecha';

    return `
      <tr data-id="${u.id}">
        <td>${u.id}</td>
        <td><strong>${esc(u.usuario)}</strong></td>
        <td>
          <span class="badge badge-${colorRol(u.rol)}" style="font-size:11px;">
            ${esc(u.rol)}
          </span>
        </td>
        <td>${fecha}</td>
        <td>
          <button class="btn btn-warning btn-sm btn-editar-usr mr-1" data-id="${u.id}">
            <i class="fas fa-edit"></i> Editar
          </button>
          <button class="btn btn-danger btn-sm btn-eliminar-usr" data-id="${u.id}">
            <i class="fas fa-trash"></i> Eliminar
          </button>
        </td>
      </tr>`;
  }).join('');

  tablaBody.querySelectorAll('.btn-eliminar-usr').forEach(btn => {
    btn.addEventListener('click', () =>
      eliminarUsuario(parseInt(btn.dataset.id, 10), tablaBody)
    );
  });

  tablaBody.querySelectorAll('.btn-editar-usr').forEach(btn => {
    btn.addEventListener('click', () => {
      const usuario = todosLosUsuarios.find(u => u.id === parseInt(btn.dataset.id, 10));
      if (usuario) abrirModalEditarUsuario(usuario, tablaBody);
    });
  });
}

async function eliminarUsuario(id, tablaBody) {
  if (!confirm('¿Estás seguro de que quieres eliminar este usuario?')) return;
  try {
    await peticion(`/usuarios/${id}`, { method: 'DELETE' });
    mostrarAlerta('Usuario eliminado correctamente.');
    cargarUsuarios(tablaBody, document.querySelector('input[placeholder="Buscar Usuario"]'));
  } catch (error) {
    mostrarAlerta(error.message, 'danger');
  }
}

function abrirModalEditarUsuario(usuario, tablaBody) {
  let modal = document.getElementById('modal-editar-usr');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-editar-usr';
    modal.innerHTML = `
      <div style="position:fixed;top:0;left:0;width:100%;height:100%;
                  background:rgba(0,0,0,0.5);z-index:1050;
                  display:flex;align-items:center;justify-content:center;">
        <div style="background:#fff;padding:30px;border-radius:8px;
                    width:450px;max-width:95%;">
          <h5 class="mb-3">Editar Usuario</h5>
          <form id="form-editar-usr">
            <input type="hidden" id="edit-id-usr">
            <div class="form-group mb-2">
              <label>Rol *</label>
              <select id="edit-rol-usr" class="form-control" required>
                <option value="administrador">Administrador</option>
                <option value="vendedor">Vendedor</option>
                <option value="cajero">Cajero</option>
              </select>
            </div>
            <div class="form-group mb-2">
              <label>Nombre de Usuario *</label>
              <input type="text" id="edit-usuario-usr" class="form-control" required>
            </div>
            <div class="form-group mb-3">
              <label>Nueva Contraseña <small class="text-muted">(dejar vacío para no cambiar)</small></label>
              <input type="password" id="edit-contrasena-usr" class="form-control"
                     placeholder="Mínimo 6 caracteres">
            </div>
            <button type="submit" class="btn btn-primary mr-2">Guardar cambios</button>
            <button type="button" id="btn-cerrar-modal-usr" class="btn btn-secondary">Cancelar</button>
          </form>
        </div>
      </div>`;
    document.body.appendChild(modal);
  }

  document.getElementById('edit-id-usr').value = usuario.id;
  document.getElementById('edit-rol-usr').value = usuario.rol;
  document.getElementById('edit-usuario-usr').value = usuario.usuario;
  document.getElementById('edit-contrasena-usr').value = '';
  modal.style.display = 'flex';

  document.getElementById('btn-cerrar-modal-usr').onclick = () => {
    modal.style.display = 'none';
  };

  document.getElementById('form-editar-usr').onsubmit = async (e) => {
    e.preventDefault();
    const nuevaContrasena = document.getElementById('edit-contrasena-usr').value.trim();
    if (nuevaContrasena && nuevaContrasena.length < 6) {
      mostrarAlerta('La contraseña debe tener al menos 6 caracteres.', 'danger');
      return;
    }
    const id = document.getElementById('edit-id-usr').value;
    const datos = {
      rol: document.getElementById('edit-rol-usr').value,
      usuario: document.getElementById('edit-usuario-usr').value.trim(),
    };
    if (nuevaContrasena) datos.contrasena = nuevaContrasena;

    try {
      await peticion(`/usuarios/${id}`, { method: 'PUT', body: JSON.stringify(datos) });
      mostrarAlerta('Usuario actualizado correctamente.');
      modal.style.display = 'none';
      cargarUsuarios(tablaBody, document.querySelector('input[placeholder="Buscar Usuario"]'));
    } catch (error) {
      mostrarAlerta(error.message, 'danger');
    }
  };
}

// ── CREAR USUARIO ──────────────────────────────────────────────

function configurarFormularioUsuario(formulario) {
  formulario.addEventListener('submit', async (e) => {
    e.preventDefault();

    const usuarioNombre = document.getElementById('usuario').value.trim();
    const rol = document.getElementById('rol').value;
    const contrasena = document.getElementById('contrasena').value;
    const confirmar = document.getElementById('confirmar_contrasena').value;

    // Validaciones
    if (!usuarioNombre) {
      mostrarAlerta('El nombre de usuario es obligatorio.', 'danger');
      return;
    }
    if (!rol || rol === 'Seleccionar Rol') {
      mostrarAlerta('Debes seleccionar un rol.', 'danger');
      return;
    }
    if (contrasena.length < 6) {
      mostrarAlerta('La contraseña debe tener al menos 6 caracteres.', 'danger');
      return;
    }
    if (contrasena !== confirmar) {
      mostrarAlerta('Las contraseñas no coinciden.', 'danger');
      return;
    }

    try {
      await peticion('/usuarios', {
        method: 'POST',
        body: JSON.stringify({ rol, usuario: usuarioNombre, contrasena }),
      });
      mostrarAlerta('Usuario creado correctamente. Redirigiendo...');
      formulario.reset();
      setTimeout(() => { window.location.href = 'listado-usuarios.html'; }, 1500);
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
