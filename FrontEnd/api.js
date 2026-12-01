const API_URL = 'https://localhost:7217/api';
const servicios = {
    comunidades: 'Comunidades',
    actividades: 'Actividades',
    usuarios: 'Usuarios',
    participaciones: 'Participaciones',
    seguimiento: 'Seguimientos',
    alertas: 'Alertas',
    centros: 'CentrosEducativos',
    matriculas: 'UsuariosCentrosEducativos',
    direcciones: 'Direcciones',
    catalogos: 'Catalogos',
    tipos: 'TiposCatalogo',
    provincias: 'Provincias',
    cantones: 'Cantones',
    distritos: 'Distritos'
};
// El token solo vive en memoria: no se guarda en localStorage ni en el codigo fuente.
let sessionToken = null;
// Centraliza las peticiones HTTP, el token y los errores de la API.
async function apiFetch(path, { method = 'GET', body, anon = false } = {}) {
    const requestToken = sessionToken;
    const headers = { Accept: 'application/json' };
    if (!anon) {
        if (!sessionToken)
            throw new Error('Iniciá sesión primero.');
        headers.Authorization = 'Bearer ' + sessionToken;
    }
    if (body !== undefined)
        headers['Content-Type'] = 'application/json';
    const respuesta = await fetch(`${API_URL}/${path}`, { method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}), cache: 'no-store', signal: AbortSignal.timeout(15000) });
    if (!anon && requestToken !== sessionToken)
        throw new Error('La sesión cambió.');
    if (!respuesta.ok) {
        if (respuesta.status === 401 && !anon) {
            cerrarSesionLocal();
            throw new Error('La sesión venció o fue revocada.');
        }
        if (respuesta.status === 403)
            throw new Error('No tenés permiso para esta operación.');
        if (respuesta.status === 429)
            throw new Error('Demasiados intentos. Probá en un minuto.');
        let error;
        try {
            error = await respuesta.json();
        }
        catch { }
        const validation = error?.errors ? Object.values(error.errors).flat().join(' ') : '';
        throw new Error(error?.mensaje || validation || (respuesta.status === 401 ? 'Credenciales incorrectas.' : `HTTP ${respuesta.status}`));
    }
    const raw = await respuesta.text();
    if (!anon && requestToken !== sessionToken)
        throw new Error('La sesión cambió.');
    return raw ? JSON.parse(raw) : null;
}
// Selecciona el servicio administrativo o el servicio limitado al perfil.
async function obtenerRegistros(modulo) {
    const path = modulo === 'automaticas' ? 'alertas-automaticas' : user.rol === 'Administrador' ? `Servicio${servicios[modulo]}/Obtener` : `perfil/${modulo}`;
    const datos = await apiFetch(path);
    if (!Array.isArray(datos))
        throw new Error('Respuesta inesperada de la API');
    return datos.filter(Boolean);
}
// Envía altas y modificaciones con el contrato de cada controlador.
async function escribirRegistro(modulo, accion, datos, id) {
    const path = (user.rol === 'Administrador' ? `Servicio${servicios[modulo]}` : `perfil/${modulo}`) + `/${accion}${id == null ? '' : '?id=' + encodeURIComponent(id)}`;
    return apiFetch(path, { method: accion === 'Agregar' ? 'POST' : 'PUT', body: datos ?? undefined });
}
