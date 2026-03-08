// ============================================================
// api.js — Tienda pública
// URL base y wrapper fetch con manejo de errores centralizado
// ============================================================

const URL_API = 'http://localhost:3000/api';

/**
 * Realiza una petición HTTP a la API.
 * @param {string} endpoint - Ruta relativa (ej: '/pedidos')
 * @param {object} opciones - Opciones de fetch (method, body, etc.)
 * @returns {Promise<any>} Datos JSON de la respuesta
 */
async function peticion(endpoint, opciones = {}) {
  try {
    const respuesta = await fetch(`${URL_API}${endpoint}`, {
      headers: { 'Content-Type': 'application/json' },
      ...opciones,
    });

    // El servidor respondió, pero con código de error HTTP
    if (!respuesta.ok) {
      let mensajeError = `Error del servidor (${respuesta.status})`;
      try {
        const errorJson = await respuesta.json();
        mensajeError = errorJson.message || mensajeError;
      } catch (_) { /* respuesta no era JSON */ }

      if (respuesta.status === 404) {
        throw new Error(`Recurso no encontrado (404): ${mensajeError}`);
      }
      if (respuesta.status >= 500) {
        throw new Error(`Error interno del servidor (500): ${mensajeError}`);
      }
      throw new Error(mensajeError);
    }

    // Parsear respuesta JSON
    const texto = await respuesta.text();
    return texto ? JSON.parse(texto) : {};

  } catch (error) {
    // Error de red: backend apagado o sin conexión
    if (error.name === 'TypeError' && error.message.toLowerCase().includes('fetch')) {
      throw new Error(
        'No se pudo conectar al servidor. Verifica que el backend esté corriendo en http://localhost:3000'
      );
    }
    throw error;
  }
}
