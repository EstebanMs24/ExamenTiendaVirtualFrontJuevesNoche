// ============================================================
// productos.js — Dashboard administrativo
// CRUD completo de productos: listado (listado-pro.html)
//                             y formulario (crear-pro.html)
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  const tablaBody = document.getElementById('tabla-productos');
  const formulario = document.getElementById('formulario-producto');
  const inputBusqueda = document.querySelector('input[placeholder="Buscar Producto"]');

  if (tablaBody) {
    cargarProductos(tablaBody, inputBusqueda);
  }
  if (formulario) {
    configurarFormularioProducto(formulario);
  }
});

let todosLosProductos = [];

// ── LISTADO ────────────────────────────────────────────────────

async function cargarProductos(tablaBody, inputBusqueda) {
  tablaBody.innerHTML = '<tr><td colspan="7" class="text-center py-3">Cargando productos...</td></tr>';
  try {
    todosLosProductos = await peticion('/productos');
    renderizarTablaProductos(tablaBody, todosLosProductos);

    if (inputBusqueda) {
      inputBusqueda.addEventListener('input', () => {
        const termino = inputBusqueda.value.toLowerCase().trim();
        const filtrados = todosLosProductos.filter(p =>
          p.nombre.toLowerCase().includes(termino) ||
          (p.descripcion || '').toLowerCase().includes(termino)
        );
        renderizarTablaProductos(tablaBody, filtrados);
      });
    }
  } catch (error) {
    tablaBody.innerHTML = `
      <tr><td colspan="7" class="text-center text-danger py-3">
        <i class="fas fa-exclamation-triangle"></i> ${error.message}
      </td></tr>`;
  }
}

function renderizarTablaProductos(tablaBody, productos) {
  if (productos.length === 0) {
    tablaBody.innerHTML = '<tr><td colspan="7" class="text-center py-3">No hay productos registrados.</td></tr>';
    return;
  }

  tablaBody.innerHTML = productos.map(p => `
    <tr data-id="${p.id}">
      <td>${p.id}</td>
      <td><strong>${escDash(p.nombre)}</strong></td>
      <td>${escDash(p.descripcion)}</td>
      <td>$${parseFloat(p.precio).toFixed(2)}</td>
      <td>
        <span class="badge badge-${p.stock > 0 ? 'success' : 'danger'}">
          ${p.stock}
        </span>
      </td>
      <td>
        ${p.imagen
          ? `<img src="${escDash(p.imagen)}" style="width:50px;height:50px;object-fit:cover;border-radius:4px;" alt="${escDash(p.nombre)}">`
          : '<span class="text-muted">Sin imagen</span>'}
      </td>
      <td>
        <button class="btn btn-warning btn-sm btn-editar-pro mr-1" data-id="${p.id}">
          <i class="fas fa-edit"></i> Editar
        </button>
        <button class="btn btn-danger btn-sm btn-eliminar-pro" data-id="${p.id}">
          <i class="fas fa-trash"></i> Eliminar
        </button>
      </td>
    </tr>
  `).join('');

  tablaBody.querySelectorAll('.btn-eliminar-pro').forEach(btn => {
    btn.addEventListener('click', () =>
      eliminarProducto(parseInt(btn.dataset.id, 10), tablaBody)
    );
  });

  tablaBody.querySelectorAll('.btn-editar-pro').forEach(btn => {
    btn.addEventListener('click', () => {
      const producto = todosLosProductos.find(p => p.id === parseInt(btn.dataset.id, 10));
      if (producto) abrirModalEditarProducto(producto, tablaBody);
    });
  });
}

async function eliminarProducto(id, tablaBody) {
  if (!confirm('¿Estás seguro de que quieres eliminar este producto?')) return;
  try {
    await peticion(`/productos/${id}`, { method: 'DELETE' });
    mostrarAlerta('Producto eliminado correctamente.');
    cargarProductos(tablaBody, document.querySelector('input[placeholder="Buscar Producto"]'));
  } catch (error) {
    mostrarAlerta(error.message, 'danger');
  }
}

function abrirModalEditarProducto(producto, tablaBody) {
  let modal = document.getElementById('modal-editar-pro');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-editar-pro';
    modal.innerHTML = `
      <div style="position:fixed;top:0;left:0;width:100%;height:100%;
                  background:rgba(0,0,0,0.5);z-index:1050;
                  display:flex;align-items:center;justify-content:center;">
        <div style="background:#fff;padding:30px;border-radius:8px;
                    width:520px;max-width:95%;max-height:90vh;overflow-y:auto;">
          <h5 class="mb-3">Editar Producto</h5>
          <form id="form-editar-pro">
            <input type="hidden" id="edit-id-pro">
            <div class="form-group mb-2">
              <label>Nombre *</label>
              <input type="text" id="edit-nombre-pro" class="form-control" required>
            </div>
            <div class="form-group mb-2">
              <label>Descripción</label>
              <input type="text" id="edit-descripcion-pro" class="form-control">
            </div>
            <div class="form-group mb-2">
              <label>Precio *</label>
              <input type="number" id="edit-precio-pro" class="form-control" step="0.01" min="0" required>
            </div>
            <div class="form-group mb-2">
              <label>Stock *</label>
              <input type="number" id="edit-stock-pro" class="form-control" min="0" required>
            </div>
            <div class="form-group mb-3">
              <label>URL de Imagen</label>
              <input type="text" id="edit-imagen-pro" class="form-control" placeholder="https://...">
            </div>
            <button type="submit" class="btn btn-primary mr-2">Guardar cambios</button>
            <button type="button" id="btn-cerrar-modal-pro" class="btn btn-secondary">Cancelar</button>
          </form>
        </div>
      </div>`;
    document.body.appendChild(modal);
  }

  document.getElementById('edit-id-pro').value = producto.id;
  document.getElementById('edit-nombre-pro').value = producto.nombre;
  document.getElementById('edit-descripcion-pro').value = producto.descripcion || '';
  document.getElementById('edit-precio-pro').value = producto.precio;
  document.getElementById('edit-stock-pro').value = producto.stock;
  document.getElementById('edit-imagen-pro').value = producto.imagen || '';
  modal.style.display = 'flex';

  document.getElementById('btn-cerrar-modal-pro').onclick = () => {
    modal.style.display = 'none';
  };

  document.getElementById('form-editar-pro').onsubmit = async (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-id-pro').value;
    const datos = {
      nombre: document.getElementById('edit-nombre-pro').value.trim(),
      descripcion: document.getElementById('edit-descripcion-pro').value.trim(),
      precio: parseFloat(document.getElementById('edit-precio-pro').value),
      stock: parseInt(document.getElementById('edit-stock-pro').value, 10),
      imagen: document.getElementById('edit-imagen-pro').value.trim(),
    };
    try {
      await peticion(`/productos/${id}`, { method: 'PUT', body: JSON.stringify(datos) });
      mostrarAlerta('Producto actualizado correctamente.');
      modal.style.display = 'none';
      cargarProductos(tablaBody, document.querySelector('input[placeholder="Buscar Producto"]'));
    } catch (error) {
      mostrarAlerta(error.message, 'danger');
    }
  };
}

// ── CREAR PRODUCTO ─────────────────────────────────────────────

function configurarFormularioProducto(formulario) {
  // Live image preview
  const inputImagen = document.getElementById('imagen-pro');
  const previewImg = document.getElementById('preview-imagen-pro');
  if (inputImagen && previewImg) {
    inputImagen.addEventListener('input', () => {
      const url = inputImagen.value.trim();
      previewImg.src = url || 'https://m.media-amazon.com/images/I/61XV8PihCwL._SY250_.jpg';
    });
  }

  formulario.addEventListener('submit', async (e) => {
    e.preventDefault();

    const nombre = document.getElementById('nombre-pro')?.value.trim();
    const precio = parseFloat(document.getElementById('precio-pro')?.value);
    const stock = parseInt(document.getElementById('stock-pro')?.value, 10);
    const descripcion = document.getElementById('descripcion-pro')?.value.trim() || '';
    const imagen = document.getElementById('imagen-pro')?.value.trim() || '';

    if (!nombre) {
      mostrarAlerta('El nombre del producto es obligatorio.', 'danger');
      return;
    }
    if (isNaN(precio) || precio < 0) {
      mostrarAlerta('El precio debe ser un número positivo.', 'danger');
      return;
    }
    if (isNaN(stock) || stock < 0) {
      mostrarAlerta('El stock debe ser un número entero positivo.', 'danger');
      return;
    }

    try {
      await peticion('/productos', {
        method: 'POST',
        body: JSON.stringify({ nombre, descripcion, precio, stock, imagen }),
      });
      mostrarAlerta('Producto creado correctamente. Redirigiendo...');
      formulario.reset();
      setTimeout(() => { window.location.href = 'listado-pro.html'; }, 1500);
    } catch (error) {
      mostrarAlerta(error.message, 'danger');
    }
  });
}

// ── Utilidad ───────────────────────────────────────────────────
function escDash(valor) {
  if (!valor) return '-';
  const div = document.createElement('div');
  div.textContent = valor;
  return div.innerHTML;
}
