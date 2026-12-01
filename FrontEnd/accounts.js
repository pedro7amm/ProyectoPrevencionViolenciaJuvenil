// Administración de cuentas de acceso (independientes de los participantes).
const accountRoles = ['Administrador', 'Comunidad', 'Centro educativo', 'Autoridad'];
// Consulta las cuentas y resuelve sus instituciones para la tabla.
async function accountsPage() {
    const token = ++generation;
    content().innerHTML = `<h1>Cuentas de acceso</h1><p class="muted">Creá cuentas y asigná su rol e institución. Las contraseñas no se muestran.</p><div class="toolbar"><input id="accountSearch" placeholder="Buscar cuentas" aria-label="Buscar cuentas"><button class="secondary" id="refreshAccounts">Actualizar</button><button id="newAccount" disabled>+ Nueva cuenta</button></div><section class="panel" id="accountResults">Cargando…</section>`;
    document.querySelector('#refreshAccounts').onclick = accountsPage;
    try {
        const [rows, comunidades, centros, usuarios] = await Promise.all([apiFetch('cuentas'), obtenerRegistros('comunidades'), obtenerRegistros('centros'), obtenerRegistros('usuarios')]);
        if (token !== generation)
            return;
        const lists = { comunidades, centros, usuarios };
        const search = document.querySelector('#accountSearch'), out = document.querySelector('#accountResults');
        const org = r => r.rol === 'Comunidad' ? comunidades.find(c => c.idComunidad === r.idComunidad)?.nombre_Comunidad : r.rol === 'Centro educativo' ? centros.find(c => c.idCentroEducativo === r.idCentroEducativo)?.nombre_CentroEducativo : '—';
        function draw() {
            const shown = rows.filter(r => [r.nombre, r.correo, r.rol, org(r)].join(' ').toLowerCase().includes(search.value.toLowerCase()));
            out.innerHTML = `<h2>${shown.length} cuentas</h2><div class="tablewrap"><table><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Institución</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${shown.map(r => `<tr><td>${esc(r.nombre)}</td><td>${esc(r.correo)}</td><td>${esc(r.rol)}</td><td>${esc(org(r) ?? '—')}</td><td>${r.activo ? 'Activo' : 'Inactivo'}</td><td><button class="secondary" data-account="${esc(r.idCuenta)}">Editar</button></td></tr>`).join('') || '<tr><td colspan="6">No se encontraron cuentas.</td></tr>'}</tbody></table></div>`;
            out.querySelectorAll('[data-account]').forEach(b => b.onclick = () => accountEditor(lists, rows.find(r => r.idCuenta === Number(b.dataset.account))));
        }
        search.oninput = draw;
        draw();
        const add = document.querySelector('#newAccount');
        add.disabled = false;
        add.onclick = () => accountEditor(lists, {});
    }
    catch (e) {
        if (token === generation)
            document.querySelector('#accountResults').textContent = mensaje(e);
    }
}
// Valida la cuenta y su rol antes de guardar los datos de acceso.
function accountEditor(lists, r) {
    if (user?.rol !== 'Administrador')
        return;
    const modal = document.querySelector('#modal'), form = document.querySelector('#editor'), edit = !!r.idCuenta;
    form.dataset.saving = '0';
    form.dataset.addressBusy = '0';
    modal.oncancel = e => {
        if (form.dataset.saving === '1')
            e.preventDefault();
    };
    form.innerHTML = `<h2>${edit ? 'Editar' : 'Nueva'} cuenta de acceso</h2><label>Nombre<input name="nombre" required maxlength="120" value="${esc(r.nombre)}"></label><label>Correo<input name="correo" type="email" required maxlength="254" autocomplete="off" value="${esc(r.correo)}"></label><label>Rol<select name="rol" required>${edit ? '' : '<option value="" selected>Seleccionar rol</option>'}${accountRoles.map(role => `<option ${r.rol === role ? 'selected' : ''}>${esc(role)}</option>`).join('')}</select></label><div id="orgFields"></div><label>Estado<select name="activo"><option value="true" ${r.activo !== false ? 'selected' : ''}>Activo</option><option value="false" ${r.activo === false ? 'selected' : ''}>Inactivo</option></select></label><label>${edit ? 'Nueva contraseña (opcional)' : 'Contraseña'}<input type="password" name="password" minlength="12" maxlength="128" ${edit ? '' : 'required'} autocomplete="new-password" placeholder="Mínimo 12 caracteres"></label><p class="muted">${edit ? 'Guardar cambios revoca las sesiones anteriores de esta cuenta.' : 'El encargado es opcional; es necesario para registrar seguimientos.'}</p><p id="accountError" class="error" role="alert"></p><div class="actions"><button class="secondary" type="button" id="cancelAccount">Cancelar</button><button type="submit">Guardar</button></div>`;
    const org = form.querySelector('#orgFields'), role = form.elements.rol;
    const options = (rows, id, label, selected) => '<option value="">Seleccionar</option>' + rows.map(x => `<option value="${esc(x[id])}" ${x[id] === selected ? 'selected' : ''}>${esc(label(x))}</option>`).join('');
    function organization() {
        const com = role.value === 'Comunidad', center = role.value === 'Centro educativo';
        if (!com && !center) {
            org.innerHTML = '';
            return;
        }
        const source = com ? lists.comunidades : lists.centros.filter(x => x.activo || x.idCentroEducativo === r.idCentroEducativo), id = com ? 'idComunidad' : 'idCentroEducativo';
        org.innerHTML = `<label>${com ? 'Comunidad' : 'Centro educativo'}<select name="${id}" required>${options(source, id, x => x[com ? 'nombre_Comunidad' : 'nombre_CentroEducativo'], r[id])}</select></label><label>Encargado de seguimiento (opcional)<select name="idEncargado"></select></label>`;
        const scope = form.elements[id], actor = form.elements.idEncargado;
        function actors() {
            const staff = lists.usuarios.filter(u => u.activo && u.tipoUsuario && norm(u.tipoUsuario.descripcion_Catalogo) !== 'estudiante' && (!com || u.idComunidad === Number(scope.value)));
            actor.innerHTML = options(staff, 'idUsuario', u => nombre(u, u.idUsuario), r.idEncargado).replace('Seleccionar', 'Sin encargado');
        }
        scope.onchange = actors;
        actors();
    }
    role.onchange = organization;
    organization();
    form.querySelector('#cancelAccount').onclick = () => modal.close();
    form.onsubmit = async (e) => {
        e.preventDefault();
        const d = new FormData(form), error = form.querySelector('#accountError'), btn = form.querySelector('[type=submit]');
        const payload = {
            nombre: String(d.get('nombre')).trim(),
            correo: String(d.get('correo')).trim(),
            rol: d.get('rol'),
            activo: d.get('activo') === 'true',
            idComunidad: Number(d.get('idComunidad')) || null,
            idCentroEducativo: Number(d.get('idCentroEducativo')) || null,
            idEncargado: Number(d.get('idEncargado')) || null,
            password: d.get('password') || null
        };
        if (!payload.nombre) {
            error.textContent = 'Ingresá un nombre.';
            return;
        }
        btn.disabled = true;
        form.dataset.saving = '1';
        form.querySelector('#cancelAccount').disabled = true;
        try {
            await apiFetch(edit ? `cuentas/${r.idCuenta}` : 'cuentas', { method: edit ? 'PUT' : 'POST', body: payload });
            modal.close();
            form.innerHTML = '';
            if (edit && r.idCuenta === user?.idCuenta)
                cerrarSesionLocal();
            else if (user && page === 'cuentas')
                accountsPage();
        }
        catch (e) {
            if (modal.open) {
                error.textContent = e.message;
                btn.disabled = false;
                const cancel = form.querySelector('#cancelAccount');
                if (cancel)
                    cancel.disabled = false;
            }
        }
        finally {
            form.dataset.saving = '0';
        }
    };
    modal.showModal();
}
