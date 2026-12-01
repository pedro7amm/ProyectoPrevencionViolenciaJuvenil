// Formularios con validación de la API.
const f = (key, label, type = 'text', extra = {}) => ({ key, label, type, ...extra });
const ref = (key, label, source, group) => f(key, label, 'ref', { source, group });
const txt = (key, label, max) => f(key, label, 'text', { max });
const dt = (key, label) => f(key, label, 'datetime-local');
const bool = (key, label) => f(key, label, 'bool');
const uf = [
    txt('cedula_Usuario', 'Cédula ficticia', 20),
    txt('nombre_Usuario', 'Nombre', 20),
    txt('apellido1_Usuario', 'Primer apellido', 20),
    txt('apellido2_Usuario', 'Segundo apellido', 20),
    f('fecha_Nacimiento_Usuario', 'Nacimiento', 'date'),
    dt('fecha_Registro_Usuario', 'Registro'),
    ref('idGenero', 'Género', 'catalogos', 'Genero'),
    ref('idComunidad', 'Comunidad', 'comunidades'),
    ref('idTipoUsuario', 'Tipo de usuario', 'catalogos', 'Tipo de usuario'),
    bool('activo', 'Activo')
];
// Define los campos y relaciones de los formularios según los modelos C#.
const forms = {
    comunidades: ['idComunidad', [txt('nombre_Comunidad', 'Nombre', 45), txt('descripcion_Comunidad', 'Descripción', 45), ref('idDireccion', 'Dirección existente', 'direcciones')]],
    actividades: [
        'idActividad',
        [
            txt('nombre_Actividad', 'Nombre', 45),
            txt('descripcion_Actividad', 'Descripción', 120),
            dt('fecha_Inicio_Actividad', 'Inicio'),
            dt('fecha_Fin_Actividad', 'Fin'),
            f('cupo_Maximo_Actividad', 'Cupo', 'number'),
            ref('idComunidad', 'Comunidad', 'comunidades'),
            ref('idEstadoActividad', 'Estado', 'catalogos', 'Estado de actividad'),
            ref('idDireccion', 'Dirección existente', 'direcciones')
        ]
    ],
    usuarios: ['idUsuario', uf],
    participantes: ['idUsuario', uf],
    participaciones: ['idParticipacion', [dt('fecha_Inscripcion', 'Inscripción'), ref('idUsuario', 'Estudiante', 'usuarios', 'estudiante'), ref('idActividad', 'Actividad', 'actividades'), bool('asistio', 'Asistió')]],
    seguimiento: [
        'idSeguimiento',
        [
            txt('asunto_Seguimiento', 'Asunto', 45),
            txt('descripcion_Seguimiento', 'Descripción', 255),
            dt('fecha_Seguimiento', 'Fecha'),
            ref('idEncargado', 'Encargado', 'usuarios', 'encargado'),
            ref('idEstudiante', 'Estudiante', 'usuarios', 'estudiante')
        ]
    ],
    alertas: [
        'idAlerta',
        [
            txt('asunto_Alerta', 'Asunto', 45),
            txt('descripcion_Alerta', 'Descripción', 120),
            dt('fecha_Alerta', 'Fecha'),
            ref('idEstudiante', 'Estudiante', 'usuarios', 'estudiante'),
            ref('idEncargadoCreacion', 'Encargado', 'usuarios', 'encargado'),
            ref('idTipoAlerta', 'Tipo', 'catalogos', 'Tipo de alerta'),
            ref('idEstadoAlerta', 'Estado', 'catalogos', 'Estado de alerta')
        ]
    ],
    centros: ['idCentroEducativo', [txt('nombre_CentroEducativo', 'Nombre', 90), dt('fecha_Registro_CentroEducativo', 'Registro'), ref('idDireccion', 'Dirección existente', 'direcciones'), bool('activo', 'Activo')]],
    matriculas: ['idUsuarioCentroEducativo', [ref('idUsuario', 'Estudiante', 'usuarios', 'estudiante'), ref('idCentroEducativo', 'Centro educativo', 'centros'), bool('estudianteActivo', 'Estudiante activo')]]
};
Object.assign(forms, {
    provincias: ['idProvincia', [txt('descripcion_Provincia', 'Provincia', 45), bool('activo', 'Activo')]],
    cantones: ['idCanton', [txt('descripcion_Canton', 'Cantón', 45), ref('idProvincia', 'Provincia', 'provincias'), bool('activo', 'Activo')]],
    distritos: ['idDistrito', [txt('descripcion_Distrito', 'Distrito', 45), txt('codigo_Postal', 'Código postal', 12), ref('idCanton', 'Cantón', 'cantones'), bool('activo', 'Activo')]],
    direcciones: ['idDireccion', [txt('otras_Sennas', 'Otras señas', 100), ref('idDistrito', 'Distrito', 'distritos'), ref('idTipoDireccion', 'Tipo de dirección', 'catalogos', 'Tipo de direccion'), bool('activo', 'Activo')]],
    tipos: ['idTipoCatalogo', [txt('nombre_Catalogo', 'Nombre', 45), bool('activo', 'Activo')]],
    catalogos: ['idCatalogo', [txt('descripcion_Catalogo', 'Descripción', 45), ref('idTipoCatalogo', 'Tipo de catálogo', 'tipos'), bool('activo', 'Activo')]]
});
const stateKeys = {
    provincias: 'activo',
    cantones: 'activo',
    distritos: 'activo',
    direcciones: 'activo',
    tipos: 'activo',
    catalogos: 'activo',
    usuarios: 'activo',
    participantes: 'activo',
    centros: 'activo',
    matriculas: 'estudianteActivo'
};
function accionesFila(r) {
    return `<td>${canEditRow(page, r) ? `<button class="secondary" data-edit="${esc(r.id)}">Editar</button>` : ''}${page === 'alertas' && user.rol === 'Administrador' ? `<button class="secondary" data-assign="${esc(r.id)}">Asignar autoridad</button>` : ''}${stateKeys[page] && canWrite(page, 'toggle') ? `<button class="secondary" data-toggle="${esc(r.id)}">${r.estado === 'Activo' ? 'Desactivar' : 'Activar'}</button>` : ''}</td>`;
}
function bindWrites(k, el) {
    el.querySelectorAll('[data-assign]').forEach(b => b.onclick = () => asignarAutoridad(Number(b.dataset.assign)));
    el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => abrirEditor(k, Number(b.dataset.edit)));
    el.querySelectorAll('[data-toggle]').forEach(b => b.onclick = async () => {
        const raw = cache[k]?.find(r => r[forms[k][0]] === Number(b.dataset.toggle));
        if (!raw || !canWrite(k, 'toggle'))
            return;
        const action = raw[stateKeys[k]] ? 'DesActivar' : 'Activar';
        if (!confirm(`${action} este registro ficticio en SQL Server?`))
            return;
        b.disabled = true;
        try {
            await escribirRegistro(schemas[k].source, action, null, raw[forms[k][0]]);
            if (page === k && user)
                modulePage(k);
        }
        catch (e) {
            alert('No se pudo confirmar el cambio. Actualizá antes de reintentar. ' + e.message);
            b.disabled = false;
        }
    });
}
const norm = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Construye opciones de catálogo y relaciones, conservando valores ya asignados.
function optionsFor(field, lists, k, current) {
    let rows = lists[field.source] || [];
    const source = field.source;
    let key, label;
    if (source === 'actividades' && k === 'participaciones')
        rows = rows.filter(r => r.idActividad === current || (['planificada', 'en curso'].includes(norm(r.estadoActividad?.descripcion_Catalogo)) && new Date(r.fecha_Fin_Actividad) >= new Date()));
    if (source === 'catalogos') {
        key = 'idCatalogo';
        label = r => r.descripcion_Catalogo;
        const types = lists.tipos.filter(t => norm(t.nombre_Catalogo) === norm(field.group) && (t.activo !== false || rows.some(r => r.idCatalogo === current && r.idTipoCatalogo === t.idTipoCatalogo))).map(t => t.idTipoCatalogo);
        rows = rows.filter(r => types.includes(r.idTipoCatalogo));
        if (k === 'participantes' && field.key === 'idTipoUsuario')
            rows = rows.filter(r => norm(r.descripcion_Catalogo) === 'estudiante');
    }
    else if (source === 'usuarios') {
        key = 'idUsuario';
        label = r => nombre(r, r.idUsuario);
        const student = r => norm(r.tipoUsuario?.descripcion_Catalogo) === 'estudiante';
        if (field.group)
            rows = rows.filter(r => field.group === 'estudiante' ? student(r) : !student(r));
    }
    else {
        const keys = {
            comunidades: ['idComunidad', 'nombre_Comunidad'],
            actividades: ['idActividad', 'nombre_Actividad'],
            direcciones: ['idDireccion', 'otras_Sennas'],
            centros: ['idCentroEducativo', 'nombre_CentroEducativo'],
            provincias: ['idProvincia', 'descripcion_Provincia'],
            cantones: ['idCanton', 'descripcion_Canton'],
            distritos: ['idDistrito', 'descripcion_Distrito'],
            tipos: ['idTipoCatalogo', 'nombre_Catalogo']
        };
        key = keys[source][0];
        label = r => r[keys[source][1]];
    }
    return rows.filter(r => r.activo !== false || r[key] === current).map(r => ({ id: r[key], label: `${label(r)} (ID ${r[key]})` }));
}
// Carga referencias, valida campos y envía el registro al servicio correspondiente.
async function abrirEditor(k, id) {
    if (!canWrite(k, id ? 'edit' : 'add'))
        return;
    const modal = document.querySelector('#modal'), editor = document.querySelector('#editor');
    const [idKey, fields] = forms[k];
    const raw = id == null ? {} : cache[k]?.find(r => r[idKey] === id);
    if (!raw)
        return;
    editor.dataset.addressBusy = '0';
    editor.dataset.saving = '0';
    modal.oncancel = e => {
        if (editor.dataset.addressBusy === '1' || editor.dataset.saving === '1')
            e.preventDefault();
    };
    editor.innerHTML = '<p>Cargando opciones…</p><button type="button" id="closeEditor">Cancelar</button>';
    editor.querySelector('#closeEditor').onclick = () => modal.close();
    modal.showModal();
    try {
        const sources = [...new Set(fields.filter(x => x.type === 'ref').map(x => x.source))];
        if (sources.includes('catalogos'))
            sources.push('tipos');
        if (sources.includes('direcciones'))
            sources.push('provincias', 'cantones', 'distritos', 'catalogos', 'tipos');
        const lists = Object.fromEntries(await Promise.all([...new Set(sources)].map(async (s) => [s, await obtenerRegistros(s)])));
        if (!modal.open)
            return;
        const locked = await scopeForm(k, lists, raw, id);
        if (!modal.open)
            return;
        const localNow = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        editor.innerHTML = `<h2>${id ? 'Editar' : 'Nuevo registro'} · ${esc(schemas[k].title)}</h2><p class="muted">Solo datos ficticios. Los cambios se guardan en SQL Server.</p>${fields.map(x => {
            const v = locked[x.key] ?? raw[x.key] ?? (x.type === 'datetime-local' ? localNow : x.type === 'bool' ? x.key !== 'asistio' : '');
            if (Object.hasOwn(locked, x.key))
                return `<label>${esc(x.label)}<span class="muted">${esc(displayManaged(x, v, lists, k))}</span></label>`;
            if (serverManaged(k, x.key, id)) {
                return `<label>${esc(x.label)}<span class="muted">${esc(id ? displayManaged(x, v, lists, k) : x.type === 'bool' ? (v ? 'Sí' : 'No') : 'Asignado automáticamente por el servidor')}</span></label>`;
            }
            let input;
            if (x.type === 'ref') {
                const opts = optionsFor(x, lists, k, v);
                input = `<select required name="${x.key}"><option value="">Seleccionar</option>${opts.map(o => `<option value="${o.id}" ${Number(v) === o.id ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
            }
            else if (x.type === 'bool')
                input = `<select name="${x.key}"><option value="true" ${v === true ? 'selected' : ''}>Sí</option><option value="false" ${v === false ? 'selected' : ''}>No</option></select>`;
            else
                input = `<input required name="${x.key}" type="${x.type}" value="${esc(x.type === 'datetime-local' ? String(v).slice(0, 16) : v)}" ${x.max ? 'maxlength="' + x.max + '"' : ''} ${x.type === 'number' ? 'min="1" step="1"' : ''}>`;
            return `<label>${esc(x.label)}${input}</label>`;
        }).join('')}<p class="error" role="alert" id="writeError"></p><div class="actions"><button type="button" class="secondary" id="closeEditor">Cancelar</button><button type="submit">Guardar</button></div>`;
        if (user.rol === 'Administrador' && fields.some(x => x.key === 'idDireccion'))
            attachAddressEditor(editor, lists);
        editor.querySelector('#closeEditor').onclick = () => modal.close();
        editor.onsubmit = async (e) => {
            e.preventDefault();
            if (!canWrite(k, id ? 'edit' : 'add'))
                return;
            const data = new FormData(editor), payload = { [idKey]: id ?? 0 };
            for (const x of fields) {
                const v = Object.hasOwn(locked, x.key) ? locked[x.key] : serverManaged(k, x.key, id) ? (raw[x.key] ?? (x.type === 'datetime-local' ? localNow : x.type === 'bool' ? x.key !== 'asistio' : '')) : data.get(x.key);
                payload[x.key] = ['number', 'ref'].includes(x.type) ? Number(v) : x.type === 'bool' ? (v === true || v === 'true') : x.type === 'datetime-local' ? String(v).slice(0, 16) + ':00' : String(v).trim();
            }
            const error = editor.querySelector('#writeError');
            if (k === 'actividades' && payload.fecha_Fin_Actividad <= payload.fecha_Inicio_Actividad) {
                error.textContent = 'La fecha final debe ser posterior al inicio.';
                return;
            }
            if (k === 'participaciones' && !id && cache[k]?.some(r => r.idUsuario === payload.idUsuario && r.idActividad === payload.idActividad)) {
                error.textContent = 'El estudiante ya está inscrito en esta actividad.';
                return;
            }
            if (k === 'matriculas' && cache[k]?.some(r => r.idUsuario === payload.idUsuario && r.idCentroEducativo === payload.idCentroEducativo && r.idUsuarioCentroEducativo !== id)) {
                error.textContent = 'Ya existe una vinculación con ese centro educativo.';
                return;
            }
            if ((k === 'usuarios' || k === 'participantes') && payload.fecha_Nacimiento_Usuario > localNow.slice(0, 10)) {
                error.textContent = 'La fecha de nacimiento no puede ser futura.';
                return;
            }
            if (fields.some(x => x.type === 'text' && !payload[x.key])) {
                error.textContent = 'Completá los campos de texto.';
                return;
            }
            if (editor.dataset.addressBusy === '1') {
                error.textContent = 'Terminá de guardar la dirección primero.';
                return;
            }
            if (!confirm('¿Guardar este registro ficticio en SQL Server?'))
                return;
            const btn = editor.querySelector('[type=submit]');
            btn.disabled = true;
            editor.dataset.saving = '1';
            editor.querySelector('#closeEditor').disabled = true;
            try {
                await escribirRegistro(schemas[k].source, id ? 'Editar' : 'Agregar', payload);
                modal.close();
                if (page === k && user)
                    modulePage(k);
            }
            catch (err) {
                error.textContent = 'No se pudo confirmar el guardado. Antes de reintentar, actualizá la lista. ' + err.message;
                btn.disabled = false;
                if (editor.querySelector('#closeEditor'))
                    editor.querySelector('#closeEditor').disabled = false;
            }
            finally {
                editor.dataset.saving = '0';
            }
        };
    }
    catch (e) {
        if (modal.open) {
            editor.innerHTML = `<p class="error">${esc(e.message)}</p><button type="button" id="closeEditor">Cerrar</button>`;
            editor.querySelector('#closeEditor').onclick = () => modal.close();
        }
    }
}
// Alta de dirección dentro del formulario. El POST no devuelve el ID.
// Registra direcciones por separado y actualiza las opciones del formulario.
function attachAddressEditor(editor, lists) {
    const target = editor.elements.idDireccion;
    const section = document.createElement('fieldset');
    section.className = 'address-editor';
    section.innerHTML = `<legend>Dirección nueva</legend><button type="button" class="secondary" id="showAddress">+ Registrar otra dirección</button><div id="addressFields" hidden><label>Provincia<select id="addrProvince"></select></label><label>Cantón<select id="addrCanton"></select></label><label>Distrito<select id="addrDistrict"></select></label><label>Tipo de dirección<select id="addrType"></select></label><label>Otras señas<textarea id="addrText" maxlength="100" rows="2"></textarea></label><button type="button" id="saveAddress">Guardar dirección</button></div><p id="addrStatus" role="status"></p>`;
    target.closest('label').after(section);
    const q = id => section.querySelector('#' + id), province = q('addrProvince'), canton = q('addrCanton'), district = q('addrDistrict'), type = q('addrType'), text = q('addrText'), status = q('addrStatus'), save = q('saveAddress'), toggle = q('showAddress'), area = q('addressFields');
    const fill = (el, opts) => {
        el.innerHTML = '<option value="">Seleccionar</option>' + opts.map(o => `<option value="${o.id}">${esc(o.label)}</option>`).join('');
    };
    const choices = (source, key, label, filter = () => true) => lists[source].filter(r => r.activo && filter(r)).map(r => ({ id: r[key], label: r[label] }));
    fill(province, choices('provincias', 'idProvincia', 'descripcion_Provincia'));
    fill(type, optionsFor(ref('idTipoDireccion', 'Tipo', 'catalogos', 'Tipo de direccion'), lists, 'direcciones', null));
    function updateDistrict() {
        fill(district, choices('distritos', 'idDistrito', 'descripcion_Distrito', r => r.idCanton === Number(canton.value)));
        district.disabled = !canton.value;
    }
    function updateCanton() {
        fill(canton, choices('cantones', 'idCanton', 'descripcion_Canton', r => r.idProvincia === Number(province.value)));
        canton.disabled = !province.value;
        updateDistrict();
    }
    province.onchange = updateCanton;
    canton.onchange = updateDistrict;
    updateCanton();
    toggle.onclick = () => { area.hidden = !area.hidden; };
    save.onclick = async () => {
        if (!(canWrite('comunidades', 'edit') || canWrite('centros', 'edit') || canWrite('actividades', 'add')) || editor.dataset.addressBusy === '1')
            return;
        const payload = { idDireccion: 0, otras_Sennas: text.value.trim(), activo: true, idTipoDireccion: Number(type.value), idDistrito: Number(district.value) };
        if (!province.value || !canton.value || !payload.idDistrito || !payload.idTipoDireccion || !payload.otras_Sennas) {
            status.textContent = 'Completá todos los datos de la dirección. Si falta una ubicación, registrala en Mantenimiento.';
            return;
        }
        if (!confirm('¿Guardar esta dirección ficticia en SQL Server?'))
            return;
        editor.dataset.addressBusy = '1';
        save.disabled = true;
        const submit = editor.querySelector('[type=submit]'), cancel = editor.querySelector('#closeEditor');
        submit.disabled = true;
        cancel.disabled = true;
        try {
            await escribirRegistro('direcciones', 'Agregar', payload);
            status.textContent = 'Dirección guardada. Actualizando opciones…';
            try {
                lists.direcciones = await obtenerRegistros('direcciones');
                const opts = optionsFor(ref('idDireccion', 'Dirección', 'direcciones'), lists, '', null);
                fill(target, opts);
                target.value = '';
                area.hidden = true;
                text.value = '';
                status.textContent = 'Dirección guardada. Seleccionala en la lista por sus señas e ID antes de guardar el registro.';
            }
            catch (e) {
                status.textContent = 'Dirección guardada, pero no se pudo actualizar la lista. Cerrá y reabrí el formulario. No vuelvas a crearla.';
            }
        }
        catch (e) {
            status.textContent = 'No se pudo confirmar el alta. Consultá Direcciones en Mantenimiento antes de reintentar. ' + e.message;
        }
        finally {
            editor.dataset.addressBusy = '0';
            save.disabled = false;
            submit.disabled = false;
            cancel.disabled = false;
        }
    };
}
// Campos que la lógica de negocio asigna o conserva, no son editables.
function serverManaged(k, key, id) {
    if (key === 'activo' || key === 'estudianteActivo')
        return true;
    if (['fecha_Registro_Usuario', 'fecha_Registro_CentroEducativo', 'fecha_Alerta', 'fecha_Seguimiento', 'fecha_Inscripcion'].includes(key))
        return true;
    if (k === 'participaciones')
        return id ? ['idUsuario', 'idActividad'].includes(key) : key === 'asistio';
    return false;
}
function displayManaged(x, v, lists, k) {
    if (x.type === 'bool')
        return v ? 'Sí' : 'No';
    if (x.type === 'ref')
        return optionsFor(x, lists, k, v).find(o => o.id === Number(v))?.label ?? `ID ${v}`;
    return String(v).replace('T', ' ').slice(0, 19);
}
// Asigna o retira una autoridad de un caso mediante el servicio administrativo.
async function asignarAutoridad(id) {
    if (user?.rol !== 'Administrador')
        return;
    const modal = document.querySelector('#modal'), form = document.querySelector('#editor');
    try {
        const cuentas = await apiFetch('cuentas');
        const actual = cache.alertas?.find(a => a.idAlerta === id)?.idCuentaAutoridad;
        form.innerHTML = `<h2>Asignar autoridad · Alerta ${esc(id)}</h2><p>Solo la autoridad asignada podrá consultar los detalles y el nombre de la persona vinculada.</p><label>Autoridad<select name="autoridad"><option value="">Sin asignación</option>${cuentas.filter(c => c.rol === 'Autoridad' && c.activo).map(c => `<option value="${esc(c.idCuenta)}" ${c.idCuenta === actual ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></label><p id="assignError" class="error"></p><div class="actions"><button type="button" class="secondary" id="cancelAssign">Cancelar</button><button>Guardar</button></div>`;
        form.querySelector('#cancelAssign').onclick = () => modal.close();
        form.onsubmit = async (e) => {
            e.preventDefault();
            const btn = form.querySelector('[type=submit]') || form.querySelector('button:last-child');
            btn.disabled = true;
            try {
                await apiFetch('asignaciones-alertas/' + id, { method: 'PUT', body: { idCuentaAutoridad: Number(form.elements.autoridad.value) || null } });
                modal.close();
                modulePage('alertas');
            }
            catch (err) {
                form.querySelector('#assignError').textContent = err.message;
                btn.disabled = false;
            }
        };
        modal.showModal();
    }
    catch (e) {
        alert(e.message);
    }
}
