// Interfaz del sistema; autenticación y alcance validados por la API.
const app = document.querySelector('#app');
// La marca se comparte entre el acceso y la cabecera de todos los perfiles.
function logoInstitucional(clase) {
    return `<div class="brand-slot ${clase}"><img src="assets/img/WorldSolutionsIMG.png" alt="World Solutions CR"><span hidden>World Solutions CR</span></div>`;
}
// Si aún no se ha copiado el archivo, mostramos el nombre sin romper la interfaz.
app.addEventListener('error', event => {
    const img = event.target;
    if (img instanceof HTMLImageElement && img.closest('.brand-slot')) {
        img.hidden = true;
        img.nextElementSibling.hidden = false;
    }
}, true);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fecha = v => v ? String(v).slice(0, 10) : '—';
const nombre = (u, id) => u ? [u.nombre_Usuario, u.apellido1_Usuario, u.apellido2_Usuario].filter(Boolean).join(' ') : `ID ${id ?? '—'}`;
const comunidad = (c, id) => c?.nombre_Comunidad ?? `ID ${id ?? '—'}`;
const catalogo = (c, id) => c?.descripcion_Catalogo ?? `ID ${id ?? '—'}`;
const direccion = (d, id) => d?.otras_Sennas ?? `ID ${id ?? '—'}`;
const activo = v => v === true ? 'Activo' : v === false ? 'Inactivo' : '—';
// Adapta las entidades JSON a las columnas visibles de cada módulo.
const schemas = {
    comunidades: {
        title: 'Comunidades',
        source: 'comunidades',
        fields: { id: 'ID', nombre: 'Nombre', descripcion: 'Descripción', direccion: 'Dirección' },
        map: c => ({ id: c.idComunidad, nombre: c.nombre_Comunidad, descripcion: c.descripcion_Comunidad, direccion: direccion(c.direccion, c.idDireccion) })
    },
    actividades: {
        title: 'Actividades comunitarias',
        source: 'actividades',
        fields: {
            id: 'ID',
            nombre: 'Actividad',
            comunidad: 'Comunidad',
            fecha: 'Inicio',
            fin: 'Fin',
            cupo: 'Cupo',
            direccion: 'Dirección',
            descripcion: 'Descripción',
            estado: 'Estado'
        },
        map: a => ({
            id: a.idActividad,
            nombre: a.nombre_Actividad,
            comunidad: comunidad(a.comunidad, a.idComunidad),
            fecha: fecha(a.fecha_Inicio_Actividad),
            fin: fecha(a.fecha_Fin_Actividad),
            cupo: a.cupo_Maximo_Actividad,
            direccion: direccion(a.direccion, a.idDireccion),
            descripcion: a.descripcion_Actividad,
            estado: catalogo(a.estadoActividad, a.idEstadoActividad)
        })
    },
    participantes: {
        title: 'Participantes',
        source: 'usuarios',
        fields: { id: 'ID', nombre: 'Nombre', comunidad: 'Comunidad', tipo: 'Tipo de usuario', estado: 'Estado' },
        select: u => u.tipoUsuario?.descripcion_Catalogo?.toLowerCase() === 'estudiante',
        map: u => ({
            id: u.idUsuario,
            nombre: nombre(u, u.idUsuario),
            comunidad: comunidad(u.comunidad, u.idComunidad),
            tipo: catalogo(u.tipoUsuario, u.idTipoUsuario),
            estado: activo(u.activo)
        })
    },
    participaciones: {
        title: 'Participaciones',
        source: 'participaciones',
        fields: { id: 'ID', participante: 'Participante', actividad: 'Actividad', fecha: 'Inscripción', asistencia: 'Asistencia' },
        map: p => ({
            id: p.idParticipacion,
            participante: nombre(p.usuario, p.idUsuario),
            actividad: p.actividad?.nombre_Actividad ?? `ID ${p.idActividad}`,
            fecha: fecha(p.fecha_Inscripcion),
            asistencia: p.asistio === true ? 'Asistió' : p.asistio === false ? (p.actividad?.fecha_Inicio_Actividad && new Date(p.actividad.fecha_Inicio_Actividad) > new Date() ? 'Pendiente' : 'No asistió') : '—'
        })
    },
    seguimiento: {
        title: 'Seguimiento individual',
        source: 'seguimiento',
        fields: { id: 'ID', estudiante: 'Estudiante', encargado: 'Encargado', asunto: 'Asunto', fecha: 'Fecha', descripcion: 'Descripción' },
        map: s => ({
            id: s.idSeguimiento,
            estudiante: nombre(s.estudiante, s.idEstudiante),
            encargado: nombre(s.encargado, s.idEncargado),
            asunto: s.asunto_Seguimiento,
            fecha: fecha(s.fecha_Seguimiento),
            descripcion: s.descripcion_Seguimiento
        })
    },
    alertas: {
        title: 'Alertas tempranas',
        source: 'alertas',
        fields: {
            id: 'ID',
            asunto: 'Asunto',
            estudiante: 'Estudiante',
            encargado: 'Encargado',
            descripcion: 'Descripción',
            fecha: 'Fecha',
            tipo: 'Tipo',
            estado: 'Estado',
            asignacion: 'Autoridad (ID)'
        },
        map: a => ({
            id: a.idAlerta,
            asunto: a.asunto_Alerta,
            estudiante: nombre(a.estudiante, a.idEstudiante),
            encargado: nombre(a.encargadoCreacion, a.idEncargadoCreacion),
            descripcion: a.descripcion_Alerta,
            fecha: fecha(a.fecha_Alerta),
            tipo: catalogo(a.tipoAlerta, a.idTipoAlerta),
            estado: catalogo(a.estadoAlerta, a.idEstadoAlerta),
            asignacion: a.idCuentaAutoridad ?? 'Sin asignar'
        })
    },
    centros: {
        title: 'Centros educativos',
        source: 'centros',
        fields: { id: 'ID', nombre: 'Centro educativo', fecha: 'Registro', direccion: 'Dirección', estado: 'Estado' },
        map: c => ({
            id: c.idCentroEducativo,
            nombre: c.nombre_CentroEducativo,
            fecha: fecha(c.fecha_Registro_CentroEducativo),
            direccion: direccion(c.direccion, c.idDireccion),
            estado: activo(c.activo)
        })
    },
    matriculas: {
        title: 'Vinculación educativa',
        source: 'matriculas',
        fields: { id: 'ID', estudiante: 'Estudiante', centro: 'Centro educativo', estado: 'Estado' },
        map: m => ({
            id: m.idUsuarioCentroEducativo,
            estudiante: nombre(m.usuario, m.idUsuario),
            centro: m.centroEducativo?.nombre_CentroEducativo ?? `ID ${m.idCentroEducativo}`,
            estado: activo(m.estudianteActivo)
        })
    },
    usuarios: {
        title: 'Usuarios',
        source: 'usuarios',
        fields: { id: 'ID', nombre: 'Nombre', comunidad: 'Comunidad', tipo: 'Tipo de usuario', estado: 'Estado' },
        map: u => ({
            id: u.idUsuario,
            nombre: nombre(u, u.idUsuario),
            comunidad: comunidad(u.comunidad, u.idComunidad),
            tipo: catalogo(u.tipoUsuario, u.idTipoUsuario),
            estado: activo(u.activo)
        })
    }
};
// Mantenimiento de datos de referencia.
Object.assign(schemas, {
    provincias: {
        title: 'Provincias',
        source: 'provincias',
        fields: { id: 'ID', nombre: 'Provincia', estado: 'Estado' },
        map: r => ({ id: r.idProvincia, nombre: r.descripcion_Provincia, estado: activo(r.activo) })
    },
    cantones: {
        title: 'Cantones',
        source: 'cantones',
        fields: { id: 'ID', nombre: 'Cantón', provincia: 'Provincia', estado: 'Estado' },
        map: r => ({ id: r.idCanton, nombre: r.descripcion_Canton, provincia: r.provincia?.descripcion_Provincia ?? `ID ${r.idProvincia}`, estado: activo(r.activo) })
    },
    distritos: {
        title: 'Distritos',
        source: 'distritos',
        fields: { id: 'ID', nombre: 'Distrito', canton: 'Cantón', postal: 'Código postal', estado: 'Estado' },
        map: r => ({
            id: r.idDistrito,
            nombre: r.descripcion_Distrito,
            canton: r.canton?.descripcion_Canton ?? `ID ${r.idCanton}`,
            postal: r.codigo_Postal,
            estado: activo(r.activo)
        })
    },
    direcciones: {
        title: 'Direcciones',
        source: 'direcciones',
        fields: { id: 'ID', nombre: 'Otras señas', distrito: 'Distrito', tipo: 'Tipo', estado: 'Estado' },
        map: r => ({
            id: r.idDireccion,
            nombre: r.otras_Sennas,
            distrito: r.distrito?.descripcion_Distrito ?? `ID ${r.idDistrito}`,
            tipo: catalogo(r.tipoDireccion, r.idTipoDireccion),
            estado: activo(r.activo)
        })
    },
    tipos: {
        title: 'Tipos de catálogo',
        source: 'tipos',
        fields: { id: 'ID', nombre: 'Tipo', estado: 'Estado' },
        map: r => ({ id: r.idTipoCatalogo, nombre: r.nombre_Catalogo, estado: activo(r.activo) })
    },
    catalogos: {
        title: 'Catálogos',
        source: 'catalogos',
        fields: { id: 'ID', nombre: 'Descripción', tipo: 'Tipo de catálogo', estado: 'Estado' },
        map: r => ({ id: r.idCatalogo, nombre: r.descripcion_Catalogo, tipo: r.tipoCatalogo?.nombre_Catalogo ?? `ID ${r.idTipoCatalogo}`, estado: activo(r.activo) })
    }
});
const maintenance = ['direcciones', 'provincias', 'cantones', 'distritos', 'tipos', 'catalogos'];
// Menús según el rol devuelto por la API.
schemas.casos = {
    title: 'Casos asignados',
    source: 'casos',
    fields: {
        id: 'ID',
        asunto: 'Asunto',
        estudiante: 'Estudiante',
        comunidad: 'Comunidad',
        descripcion: 'Descripción',
        fecha: 'Fecha',
        tipo: 'Tipo',
        estado: 'Estado'
    },
    map: a => ({
        id: a.idAlerta,
        asunto: a.asunto_Alerta,
        estudiante: nombre(a.estudiante),
        comunidad: comunidad(a.comunidad),
        descripcion: a.descripcion_Alerta,
        fecha: fecha(a.fecha_Alerta),
        tipo: catalogo(a.tipoAlerta),
        estado: catalogo(a.estadoAlerta)
    })
};
schemas.personas = {
    title: 'Personas vinculadas',
    source: 'personas',
    fields: { id: 'ID', nombre: 'Nombre', comunidad: 'Comunidad' },
    map: u => ({ id: u.idUsuario, nombre: nombre(u, u.idUsuario), comunidad: comunidad(u.comunidad) })
};
schemas.automaticas = {
    title: 'Alertas automáticas',
    source: 'automaticas',
    fields: { id: 'ID', actividad: 'Actividad', comunidad: 'Comunidad', regla: 'Regla', descripcion: 'Descripción', fecha: 'Detectada (UTC)', estado: 'Estado' },
    map: a => ({
        id: a.idAlertaAutomatica,
        actividad: a.actividad,
        comunidad: a.comunidad,
        regla: ({ NO_APTA: 'Actividad no apta', CUPO_EXCEDIDO: 'Cupo excedido', ESTADO_PENDIENTE: 'Estado pendiente' })[a.regla] ?? a.regla,
        descripcion: a.descripcion,
        fecha: String(a.detectadaUtc ?? '').slice(0, 16).replace('T', ' '),
        estado: a.activa ? 'Activa' : 'Condición resuelta'
    })
};
const access = {
    'Administrador': Object.keys(schemas).filter(k => !['casos', 'personas'].includes(k)),
    'Comunidad': ['comunidades', 'actividades', 'participantes', 'participaciones', 'seguimiento'],
    'Centro educativo': ['centros', 'participantes', 'matriculas', 'actividades', 'participaciones', 'seguimiento'],
    'Autoridad': ['alertas', 'casos', 'personas', 'comunidades', 'actividades']
};
let user = null, page = 'inicio', generation = 0, cache = {};
const content = () => document.querySelector('#content');
// Construye las tablas escapando los valores procedentes del servidor.
function table(rows, fields, actions = false) {
    return `<div class="tablewrap"><table><thead><tr>${Object.values(fields).map(v => `<th>${esc(v)}</th>`).join('')}${actions ? '<th>Acciones</th>' : ''}</tr></thead><tbody>${rows.length ? rows.map(r => `<tr>${Object.keys(fields).map(k => `<td>${esc(r[k] ?? '—')}</td>`).join('')}${actions ? accionesFila(r) : ''}</tr>`).join('') : `<tr><td colspan="${Object.keys(fields).length + (actions ? 1 : 0)}">No se encontraron registros.</td></tr>`}</tbody></table></div>`;
}
// Consulta y conserva los registros originales para los formularios de edición.
async function cargar(k) {
    if (user?.rol !== 'Administrador')
        return scopedRows(k, user.rol);
    const s = schemas[k];
    const raw = await obtenerRegistros(s.source);
    cache[k] = raw;
    return (s.select ? raw.filter(s.select) : raw).map(s.map);
}
function go(p) { page = p; render(); }
// Genera la navegación y selecciona la vista correspondiente a la sesión.
function render() {
    if (!user)
        return login();
    const menu = [
        ['inicio', 'Panel de control'],
        ...access[user.rol].filter(k => !maintenance.includes(k)).map(k => [k, profileTitle(k)]),
        ...(user.rol === 'Administrador' ? [['mantenimiento', 'Mantenimiento'], ['cuentas', 'Cuentas de acceso']] : []),
        ['reportes', 'Reportes']
    ];
    app.innerHTML = `<aside><div class="masthead">${logoInstitucional("header-logo")}<div class="account"><span>${esc(user.nombre)}<small>${esc(user.rol)}</small></span><button class="logout" id="logout">Cerrar sesión</button></div></div><nav aria-label="Módulos">${menu.map(([k, t]) => `<button data-page="${k}" class="${(page === k || (k === 'mantenimiento' && maintenance.includes(page))) ? 'active' : ''}">${esc(t)}</button>`).join('')}</nav></aside><main><div class="content" id="content"></div></main>`;
    document.querySelectorAll('[data-page]').forEach(b => b.onclick = () => go(b.dataset.page));
    document.querySelector('#logout').onclick = async () => {
        try {
            await apiFetch('auth/logout', { method: 'POST' });
        }
        catch { }
        finally {
            cerrarSesionLocal();
        }
    };
    if (page === 'inicio')
        user.rol === 'Administrador' ? dashboard() : profileDashboard();
    else if (page === 'reportes')
        reports();
    else if (page === 'mantenimiento' && user.rol === 'Administrador')
        maintenancePage();
    else if (page === 'cuentas' && user.rol === 'Administrador')
        accountsPage();
    else if (page === 'automaticas' && user.rol === 'Administrador')
        automaticasPage();
    else if (access[user.rol].includes(page))
        modulePage(page);
    else
        go('inicio');
}
function maintenancePage() {
    ++generation;
    content().innerHTML = `<h1>Mantenimiento</h1><p class="muted">Administrá los datos de referencia necesarios para los formularios.</p><section class="panel maintenance-grid">${maintenance.map(k => `<button class="secondary" data-maint="${k}">${esc(schemas[k].title)} →</button>`).join('')}</section>`;
    document.querySelectorAll('[data-maint]').forEach(b => b.onclick = () => go(b.dataset.maint));
}
function mensaje(e) {
    return `No se pudo consultar la API (${e.message}). Verificá el backend y volvé a intentar.`;
}
// Carga los indicadores y las tablas recientes del administrador.
async function dashboard() {
    const token = ++generation;
    const allowed = access[user.rol];
    const stats = [['comunidades', 'Comunidades'], ['actividades', 'Actividades'], ['participantes', 'Participantes'], ['alertas', 'Alertas abiertas'], ['automaticas', 'Alertas automáticas']].filter(([k]) => allowed.includes(k));
    content().innerHTML = `<h1>Panel de control</h1><p class="muted">Datos de SQL Server · Usar solo datos ficticios</p><div class="toolbar"><button id="refresh" class="secondary">Actualizar</button></div><div class="cards">${stats.map(([k, t]) => `<div class="card"><small>${t}</small><strong id="stat-${k}">…</strong><button class="secondary" data-jump="${k}">Consultar →</button></div>`).join('')}</div><div id="dashresults"></div>`;
    document.querySelector('#refresh').onclick = dashboard;
    document.querySelectorAll('[data-jump]').forEach(b => b.onclick = () => go(b.dataset.jump));
    await Promise.all(stats.map(async ([k, t]) => {
        try {
            const rows = await cargar(k);
            if (token !== generation)
                return;
            const filtered = k === 'alertas' ? rows.filter(r => ['nueva', 'en seguimiento'].includes(r.estado.toLowerCase())) : k === 'automaticas' ? rows.filter(r => r.estado === 'Activa') : rows;
            document.querySelector('#stat-' + k).textContent = filtered.length;
            if (k === 'actividades' || k === 'alertas') {
                const section = document.createElement('section');
                section.className = 'panel';
                section.innerHTML = `<h2>${k === 'actividades' ? 'Actividades recientes' : 'Alertas abiertas'}</h2>` + table([...filtered].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))).slice(0, 5), schemas[k].fields);
                document.querySelector('#dashresults').append(section);
            }
        }
        catch (e) {
            if (token !== generation)
                return;
            document.querySelector('#stat-' + k).textContent = '—';
            const p = document.createElement('p');
            p.className = 'error';
            p.textContent = t + ': ' + mensaje(e);
            document.querySelector('#dashresults').append(p);
        }
    }));
}
// Gestiona la consulta, los filtros y las acciones de un módulo.
function modulePage(k) {
    const token = ++generation, s = { ...schemas[k], title: profileTitle(k), fields: profileFields(k) };
    content().innerHTML = `${maintenance.includes(k) ? '<button class="secondary" id="backMaint">← Mantenimiento</button>' : ''}<h1>${esc(s.title)}</h1><p class="muted">${user.rol === 'Administrador' ? 'Consulta de registros de SQL Server.' : 'Consulta institucional · ' + esc(profileConfig[user.rol].scope)}</p>${user.rol === 'Autoridad' && k === 'alertas' ? '<p class="muted">El resumen incluye todas las alertas. Consultá <button class="secondary" id="openCases">Casos asignados</button> para ver sus detalles autorizados.</p>' : ''}<p id="state" role="status">Cargando…</p><div class="toolbar"><input id="search" placeholder="Buscar registros" aria-label="Buscar registros"><select id="filter" aria-label="Filtrar"><option value="">Todos</option></select><button id="refresh" class="secondary">Actualizar</button>${canWrite(k, 'add') ? '<button id="newRecord" disabled>+ Nuevo registro</button>' : ''}</div><section class="panel" id="results"></section>`;
    document.querySelector('#refresh').onclick = () => modulePage(k);
    if (document.querySelector('#openCases'))
        document.querySelector('#openCases').onclick = () => go('casos');
    if (maintenance.includes(k))
        document.querySelector('#backMaint').onclick = () => go('mantenimiento');
    const search = document.querySelector('#search'), filter = document.querySelector('#filter'), result = document.querySelector('#results');
    cargar(k).then(rows => {
        if (token !== generation)
            return;
        document.querySelector('#state').textContent = k === 'seguimiento' && user.rol !== 'Administrador' && !user.idEncargado ? 'Asigná un encargado activo a esta cuenta desde Cuentas de acceso para registrar seguimientos.' : 'Datos de SQL Server';
        const fk = ['estado', 'asistencia', 'comunidad', 'tipo'].find(x => x in s.fields);
        filter.disabled = !fk;
        if (fk)
            filter.innerHTML += [...new Set(rows.map(r => r[fk]).filter(Boolean))].map(v => `<option>${esc(v)}</option>`).join('');
        function draw() {
            const shown = rows.filter(r => (!filter.value || r[fk] === filter.value) && Object.values(r).join(' ').toLowerCase().includes(search.value.toLowerCase()));
            result.innerHTML = `<h2>${user.rol === 'Autoridad' && k === 'alertas' ? shown.reduce((n, r) => n + r.cantidad, 0) + ' alertas en ' + shown.length + ' estados' : shown.length + ' registros'}</h2>` + table(shown, s.fields, canWrite(k, 'edit') || canWrite(k, 'toggle'));
            if (canWrite(k, 'edit') || canWrite(k, 'toggle'))
                bindWrites(k, result);
        }
        search.oninput = draw;
        filter.onchange = draw;
        draw();
        const add = document.querySelector('#newRecord');
        if (add) {
            add.disabled = false;
            add.onclick = () => abrirEditor(k);
        }
    }).catch(e => {
        if (token !== generation)
            return;
        document.querySelector('#state').textContent = mensaje(e);
        result.textContent = 'Sin datos disponibles.';
    });
}
// Exporta los registros filtrados en CSV y neutraliza fórmulas de hojas de cálculo.
function exportar(rows, fields, k) {
    const csv = v => '"' + String(v ?? '').replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""') + '"';
    const blob = new Blob(['\ufeff' + [Object.values(fields).map(csv).join(','), ...rows.map(r => Object.keys(fields).map(f => csv(r[f])).join(','))].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url;
    a.download = k + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
// Calcula los reportes sobre los registros autorizados por la API.
function reports() {
    const allowed = access[user.rol];
    content().innerHTML = `<h1>Reportes</h1><p class="muted">Reportes calculados en el frontend a partir de las consultas reales.</p><div class="toolbar"><select id="reportType" aria-label="Módulo">${allowed.map(k => `<option value="${k}">${esc(profileTitle(k))}</option>`).join('')}</select><input id="reportSearch" placeholder="Filtrar registros" aria-label="Filtrar registros"><button id="reload" class="secondary">Actualizar</button><button id="export" disabled>Exportar CSV</button></div><section class="panel" id="reportResult"></section>`;
    const type = document.querySelector('#reportType'), search = document.querySelector('#reportSearch'), result = document.querySelector('#reportResult'), exp = document.querySelector('#export');
    async function load() {
        const token = ++generation, k = type.value, s = { ...schemas[k], fields: profileFields(k) };
        exp.disabled = true;
        exp.onclick = null;
        search.oninput = null;
        result.textContent = 'Cargando…';
        try {
            const rows = await cargar(k);
            if (token !== generation)
                return;
            function draw() {
                const shown = rows.filter(r => Object.values(r).join(' ').toLowerCase().includes(search.value.toLowerCase()));
                const counts = new Map();
                shown.forEach(r => {
                    const group = r.estado ?? r.asistencia ?? r.comunidad ?? 'Total';
                    counts.set(group, (counts.get(group) || 0) + (user.rol === 'Autoridad' && k === 'alertas' ? r.cantidad : 1));
                });
                result.innerHTML = `<h2>${user.rol === 'Autoridad' && k === 'alertas' ? shown.reduce((n, r) => n + r.cantidad, 0) + ' alertas en ' + shown.length + ' estados' : shown.length + ' registros'}</h2>` + [...counts].map(([n, c]) => `<div class="reportline"><span>${esc(n)}</span><div class="bar"><span style="width:${100 * c / Math.max(1, [...counts.values()].reduce((a, b) => a + b, 0))}%"></span></div><strong>${c}</strong></div>`).join('') + table(shown, s.fields);
                exp.disabled = false;
                exp.onclick = () => exportar(shown, s.fields, k);
            }
            search.oninput = draw;
            draw();
        }
        catch (e) {
            if (token === generation)
                result.textContent = mensaje(e);
        }
    }
    type.onchange = load;
    document.querySelector('#reload').onclick = load;
    load();
}
// Limpia la sesión, los datos en memoria y los formularios abiertos.
function cerrarSesionLocal() {
    generation++;
    user = null;
    sessionToken = null;
    cache = {};
    page = 'inicio';
    const modal = document.querySelector('#modal');
    if (modal.open)
        modal.close();
    document.querySelector('#editor').innerHTML = '';
    login();
}
// Autentica las credenciales y utiliza el perfil devuelto por el servidor.
function login() {
    app.innerHTML = `<div class="login"><div class="login-intro"><h1>Prevención desde la comunidad.</h1><p>Registro de actividades, acompañamiento y coordinación institucional.</p><div class="login-rule"></div></div><section class="panel">${logoInstitucional("login-logo")}<h1>Iniciar sesión</h1><p class="muted">Sistema de prevención de violencia juvenil</p><form id="login"><label>Correo<input name="correo" type="email" autocomplete="username" placeholder="Correo electrónico" required maxlength="254"></label><label>Contraseña<input name="password" type="password" autocomplete="current-password" placeholder="Contraseña" required maxlength="128"></label><button>Ingresar</button><p id="err" class="error" role="alert"></p></form></section></div>`;
    document.querySelector('#login').onsubmit = async (e) => {
        e.preventDefault();
        const form = e.target, data = new FormData(form), btn = form.querySelector('button'), err = form.querySelector('#err');
        btn.disabled = true;
        err.textContent = '';
        try {
            const result = await apiFetch('auth/login', { method: 'POST', anon: true, body: { correo: String(data.get('correo')).trim(), password: data.get('password') } });
            if (!result?.token || !result.usuario || !access[result.usuario.rol])
                throw new Error('Respuesta de inicio de sesión inválida.');
            sessionToken = result.token;
            user = result.usuario;
            cache = {};
            page = 'inicio';
            if (profileConfig[user.rol])
                profileConfig[user.rol].scope = user.scope || 'Resumen general';
            render();
        }
        catch (error) {
            err.textContent = error.message;
            form.elements.password.value = '';
            btn.disabled = false;
        }
    };
}
login();
// Consulta las alertas de actividad y permite solicitar una revisión inmediata.
async function automaticasPage() {
    const token = ++generation;
    content().innerHTML = `<h1>Alertas automáticas</h1><p class="muted">Revisión de actividades cada minuto mientras el backend esté activo. No son evaluaciones de personas.</p><div class="toolbar"><input id="autoSearch" placeholder="Buscar actividad o comunidad" aria-label="Buscar alertas"><select id="autoFilter" aria-label="Estado"><option value="">Todos</option><option>Activa</option><option>Condición resuelta</option></select><button class="secondary" id="autoRefresh">Actualizar</button><button id="autoRun">Revisar ahora</button></div><p id="autoStatus" role="status">Cargando…</p><section class="panel" id="autoResults"></section>`;
    const status = document.querySelector('#autoStatus'), result = document.querySelector('#autoResults'), search = document.querySelector('#autoSearch'), filter = document.querySelector('#autoFilter'), run = document.querySelector('#autoRun');
    document.querySelector('#autoRefresh').onclick = automaticasPage;
    run.onclick = async () => {
        run.disabled = true;
        status.textContent = 'Revisando…';
        try {
            await apiFetch('alertas-automaticas/revisar', { method: 'POST' });
            if (token === generation)
                automaticasPage();
        }
        catch (e) {
            if (token === generation) {
                status.textContent = mensaje(e);
                run.disabled = false;
            }
        }
    };
    try {
        const rows = await cargar('automaticas');
        if (token !== generation)
            return;
        status.textContent = rows.filter(r => r.estado === 'Activa').length + ' alertas activas. Actualizá para consultar los resultados más recientes.';
        const draw = () => {
            const shown = rows.filter(r => (!filter.value || r.estado === filter.value) && Object.values(r).join(' ').toLowerCase().includes(search.value.toLowerCase()));
            result.innerHTML = '<h2>' + shown.length + ' registros</h2>' + table(shown, schemas.automaticas.fields);
        };
        search.oninput = draw;
        filter.onchange = draw;
        draw();
    }
    catch (e) {
        if (token === generation)
            status.textContent = mensaje(e);
    }
}
