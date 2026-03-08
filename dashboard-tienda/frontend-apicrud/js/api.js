// ============================================================
// api.js — Dashboard administrativo
// URL base y wrapper fetch con manejo de errores centralizado
// ============================================================

const URL_API = 'http://localhost:3000/api';

/**
 * Realiza una petición HTTP a la API con manejo de errores.
 * @param {string} endpoint - Ruta relativa (ej: '/pedidos')
 * @param {object} opciones  - Opciones de fetch (method, body, etc.)
 * @returns {Promise<any>} Datos JSON de la respuesta
 */
async function peticion(endpoint, opciones = {}) {
  try {
    const respuesta = await fetch(`${URL_API}${endpoint}`, {
      headers: { 'Content-Type': 'application/json' },
      ...opciones,
    });

    if (!respuesta.ok) {
      let mensajeError = `Error del servidor (${respuesta.status})`;
      try {
        const errorJson = await respuesta.json();
        mensajeError = errorJson.message || mensajeError;
      } catch (_) { /* respuesta no era JSON */ }

      if (respuesta.status === 404) {
        throw new Error(`Recurso no encontrado: ${mensajeError}`);
      }
      if (respuesta.status >= 500) {
        throw new Error(`Error interno del servidor: ${mensajeError}`);
      }
      throw new Error(mensajeError);
    }

    const texto = await respuesta.text();
    return texto ? JSON.parse(texto) : {};

  } catch (error) {
    if (error.name === 'TypeError') {
      throw new Error(
        'No se pudo conectar al servidor. ¿Está corriendo el backend en http://localhost:3000?'
      );
    }
    throw error;
  }
}

// ── Alerta flotante reutilizable ──────────────────────────────

/**
 * Muestra una alerta flotante en la esquina superior derecha.
 * @param {string} mensaje
 * @param {'success'|'danger'|'warning'|'info'} tipo
 */
function mostrarAlerta(mensaje, tipo = 'success') {
  const contenedor = document.getElementById('mensaje-alerta') || crearContenedorAlerta();
  contenedor.className = `alert alert-${tipo}`;
  contenedor.textContent = mensaje;
  contenedor.style.display = 'block';
  clearTimeout(contenedor._timeout);
  contenedor._timeout = setTimeout(() => {
    contenedor.style.display = 'none';
  }, 4000);
}

function crearContenedorAlerta() {
  const div = document.createElement('div');
  div.id = 'mensaje-alerta';
  div.style.cssText = [
    'position:fixed',
    'top:20px',
    'right:20px',
    'z-index:9999',
    'min-width:320px',
    'font-size:14px',
    'display:none',
  ].join(';');
  document.body.appendChild(div);
  return div;
}
