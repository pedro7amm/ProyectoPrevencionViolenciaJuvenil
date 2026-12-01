// Interfaz de perfiles. Las consultas ya vienen limitadas por el servidor.
const profileConfig = {
    'Comunidad': {
        title: 'Panel de mi comunidad',
        scope: '',
        modules: { comunidades: 'Mi comunidad', actividades: 'Mis actividades', participantes: 'Participantes', participaciones: 'Asistencia', seguimiento: 'Seguimiento' },
        description: 'Organización de actividades y acompañamiento comunitario.'
    },
    'Centro educativo': {
        title: 'Panel de mi centro educativo',
        scope: '',
        modules: {
            centros: 'Mi institución',
            participantes: 'Estudiantes',
            matriculas: 'Vinculación educativa',
            actividades: 'Actividades disponibles',
            participaciones: 'Participaciones',
            seguimiento: 'Seguimiento'
        },
        description: 'Consulta de estudiantes vinculados y acompañamiento educativo.'
    },
    'Autoridad': {
        title: 'Panel de prevención',
        scope: 'Resumen general',
        modules: { alertas: 'Resumen de alertas', casos: 'Casos asignados', personas: 'Personas vinculadas', comunidades: 'Comunidades', actividades: 'Actividades' },
        description: 'Coordinación preventiva: resumen general y detalles de casos asignados.'
    }
};
const authorityAlertFields = { estado: 'Estado', cantidad: 'Cantidad' };
function profileFields(k, role = user?.rol) {
    return role === 'Autoridad' && k === 'alertas' ? authorityAlertFields : schemas[k].fields;
}
function profileTitle(k, role = user?.rol) { return profileConfig[role]?.modules[k] ?? schemas[k].title; }
// Usa el ámbito institucional aplicado por el servidor para mostrar los registros.
async function scopedRows(k, role) {
    const config = profileConfig[role];
    if (!config || !(k in config.modules))
        throw new Error('Módulo no disponible en este perfil');
    const s = schemas[k], raw = await obtenerRegistros(s.source);
    cache[k] = raw;
    if (role === 'Autoridad' && k === 'alertas')
        return raw;
    return (s.select ? raw.filter(s.select) : raw).map(s.map);
}
// Carga los indicadores correspondientes a la institución o autoridad.
async function profileDashboard() {
    const role = user.rol, config = profileConfig[role], token = ++generation;
    const keys = Object.keys(config.modules);
    content().innerHTML = `<h1>${esc(config.title)}</h1><p class="muted">${esc(config.description)}</p><section class="profile-context"><strong>${esc(config.scope)}</strong><span>Acceso institucional · Datos ficticios</span></section><div class="toolbar"><button id="refresh" class="secondary">Actualizar</button></div><div class="cards">${keys.map(k => `<div class="card"><small>${esc(profileTitle(k))}</small><strong id="stat-${k}">…</strong><button class="secondary" data-jump="${k}">Consultar →</button></div>`).join('')}</div><div id="dashresults"></div>`;
    document.querySelector('#refresh').onclick = profileDashboard;
    document.querySelectorAll('[data-jump]').forEach(b => b.onclick = () => go(b.dataset.jump));
    await Promise.all(keys.map(async (k) => {
        try {
            const rows = await scopedRows(k, role);
            if (token !== generation)
                return;
            document.querySelector('#stat-' + k).textContent = role === 'Autoridad' && k === 'alertas' ? rows.reduce((n, r) => n + r.cantidad, 0) : rows.length;
            if (k === 'actividades' || k === 'alertas' || k === 'casos') {
                const section = document.createElement('section');
                section.className = 'panel';
                section.innerHTML = `<h2>${esc(profileTitle(k))}</h2>` + table(rows.slice(0, 5), profileFields(k, role));
                document.querySelector('#dashresults').append(section);
            }
        }
        catch (e) {
            if (token !== generation)
                return;
            document.querySelector('#stat-' + k).textContent = '—';
            const p = document.createElement('p');
            p.className = 'error';
            p.textContent = profileTitle(k) + ': ' + mensaje(e);
            document.querySelector('#dashresults').append(p);
        }
    }));
}
// El backend aplica y valida los permisos; aquí se reflejan en los formularios.
const profilePermissions = {
    'Comunidad': { comunidades: ['edit'], actividades: ['add', 'edit'], participantes: ['add', 'edit'], participaciones: ['add', 'edit'], seguimiento: ['add', 'edit'] },
    'Centro educativo': {
        centros: ['edit'],
        actividades: ['add', 'edit'],
        participantes: ['add', 'edit'],
        matriculas: ['toggle'],
        participaciones: ['add', 'edit'],
        seguimiento: ['add', 'edit']
    },
    'Autoridad': {}
};
function canWrite(k, action) {
    return user?.rol === 'Administrador' || (k === 'seguimiento' && !user?.idEncargado ? false : !!profilePermissions[user?.rol]?.[k]?.includes(action));
}
// Fija los campos que el usuario no puede cambiar por su ámbito institucional.
async function scopeForm(k, lists, raw, id) {
    if (user.rol === 'Administrador')
        return {};
    const role = user.rol, own = user.scopeId, locked = {};
    if (role === 'Centro educativo' && k === 'participantes' && id)
        locked.idComunidad = raw.idComunidad;
    if (role === 'Comunidad') {
        if (forms[k][1].some(f => f.key === 'idComunidad'))
            locked.idComunidad = own;
    }
    if ((role === 'Comunidad' || role === 'Centro educativo') && k === 'participantes') {
        const type = lists.tipos.find(t => norm(t.nombre_Catalogo) === 'tipo de usuario');
        const student = lists.catalogos.find(c => c.idTipoCatalogo === type?.idTipoCatalogo && norm(c.descripcion_Catalogo) === 'estudiante' && c.activo);
        if (!student)
            throw new Error('No se encontró el catálogo Estudiante.');
        locked.idTipoUsuario = student.idCatalogo;
    }
    if ((k === 'comunidades' || k === 'centros') && id)
        locked.idDireccion = raw.idDireccion;
    if (k === 'seguimiento') {
        if (!user.idEncargado)
            throw new Error('La cuenta no tiene un encargado asignado.');
        locked.idEncargado = user.idEncargado;
        if (id)
            locked.idEstudiante = raw.idEstudiante;
    }
    return locked;
}
// Refleja en la interfaz las restricciones de edición de actividades.
function canEditRow(k, r) {
    if (!canWrite(k, 'edit'))
        return false;
    if (k === 'actividades' && user.rol !== 'Administrador') {
        const raw = cache[k]?.find(x => x.idActividad === r.id);
        return user.rol === 'Centro educativo' ? raw?.idCentroOrganizador === user.scopeId : raw?.idCentroOrganizador == null;
    }
    return true;
}
