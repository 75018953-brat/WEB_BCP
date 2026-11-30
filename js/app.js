// =============================================
// CONFIGURACIÓN GLOBAL DE SUPABASE
// =============================================
const SUPABASE_URL = 'https://qprlctybnsdivacitaly.supabase.co';
const SUPABASE_KEY = 'sb_publishable_wV5PE-pPmrTQH0QkI7IjAw_MsJ_eSUB';

const db = (window.supabase && SUPABASE_KEY !== 'PEGA_AQUI_TU_ANON_PUBLIC_KEY_DE_SUPABASE' && SUPABASE_KEY.trim() !== '')
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;

// Evento principal: se ejecuta cuando la página carga completamente
document.addEventListener('DOMContentLoaded', () => {
  if (!db) {
    const aviso = document.createElement('div');
    aviso.textContent = 'Error de conexión: Verifica que hayas pegado tu SUPABASE_KEY y cargado el script de Supabase en el HTML.';
    aviso.style.cssText = 'background:#dc2626;color:#fff;padding:12px;text-align:center;font-weight:bold;position:relative;z-index:9999;';
    document.body.prepend(aviso);
    return;
  }

  initLoginModule();
  initSolicitudModule();
  initCuentaModule();
  initPreappModule();
  initTarjetaModule();
  initThemeButton();
  initPerfilUsuarioModule();
});

// =============================================
// 1. MÓDULO: LOGIN (login-form -> TB_Usuario)
// =============================================
function initLoginModule() {
  const formulario = document.getElementById('login-form');
  if (!formulario) return;

  const tabla = document.getElementById('tabla');
  const btnCancelar = document.getElementById('btnCancelar');
  const campoId = document.getElementById('id');

  const campoDocumento = document.getElementById('documento') || document.getElementById('doc-num');
  const campoClavePersona = document.getElementById('clavePersona');
  const campoRuc = document.getElementById('ruc');
  const campoUsuarioEmpresa = document.getElementById('usuarioEmpresa');
  const campoClaveEmpresa = document.getElementById('claveEmpresa');

  const panePersona = document.getElementById('pane-persona');
  const paneEmpresa = document.getElementById('pane-empresa');
  const btnTabPersona = document.getElementById('tab-persona');
  const btnTabEmpresa = document.getElementById('tab-empresa');

  let usuarios = [];
  let tipoCuentaActual = 'Persona';

  function seleccionarTab(tipo) {
    tipoCuentaActual = tipo;
    if (tipo === 'Persona') {
      if (panePersona) panePersona.style.display = 'block';
      if (paneEmpresa) paneEmpresa.style.display = 'none';
      if (btnTabPersona) btnTabPersona.classList.add('active');
      if (btnTabEmpresa) btnTabEmpresa.classList.remove('active');

      if (campoDocumento) campoDocumento.required = true;
      if (campoClavePersona) campoClavePersona.required = true;
      if (campoRuc) campoRuc.required = false;
      if (campoUsuarioEmpresa) campoUsuarioEmpresa.required = false;
      if (campoClaveEmpresa) campoClaveEmpresa.required = false;
    } else {
      if (panePersona) panePersona.style.display = 'none';
      if (paneEmpresa) paneEmpresa.style.display = 'block';
      if (btnTabEmpresa) btnTabEmpresa.classList.add('active');
      if (btnTabPersona) btnTabPersona.classList.remove('active');

      if (campoDocumento) campoDocumento.required = false;
      if (campoClavePersona) campoClavePersona.required = false;
      if (campoRuc) campoRuc.required = true;
      if (campoUsuarioEmpresa) campoUsuarioEmpresa.required = true;
      if (campoClaveEmpresa) campoClaveEmpresa.required = true;
    }
  }

  if (btnTabPersona) btnTabPersona.addEventListener('click', () => seleccionarTab('Persona'));
  if (btnTabEmpresa) btnTabEmpresa.addEventListener('click', () => seleccionarTab('Empresa'));

  window.switchFormTab = function(tipo) {
    seleccionarTab(tipo === 'persona' ? 'Persona' : 'Empresa');
  };

  async function listar() {
    if (!tabla) return;
    const { data, error } = await db.from('TB_Usuario').select('*').order('id', { ascending: false });

    if (error) return alert('Error al leer usuarios: ' + error.message);

    if (!data || data.length === 0) {
      tabla.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:10px;">No hay usuarios registrados</td></tr>';
      return;
    }

    usuarios = data;
    tabla.innerHTML = '';
    data.forEach(usr => {
      tabla.innerHTML += `
        <tr>
          <td>${usr.tipo_cuenta || 'Persona'}</td>
          <td>${usr.documento || '-'}</td>
          <td>${usr.ruc || '-'}</td>
          <td>${usr.usuario || '-'}</td>
          <td>
            <button type="button" onclick="editarUsuario(${usr.id})">Editar</button>
            <button type="button" onclick="eliminarUsuario(${usr.id})">Eliminar</button>
          </td>
        </tr>`;
    });
  }

  formulario.addEventListener('submit', async (e) => {
    e.preventDefault();

    const esPersona = tipoCuentaActual === 'Persona';

    const usuarioPayload = {
      tipo_cuenta: tipoCuentaActual,
      documento: esPersona && campoDocumento ? campoDocumento.value.trim() : null,
      ruc: !esPersona && campoRuc ? campoRuc.value.trim() : null,
      usuario: !esPersona && campoUsuarioEmpresa ? campoUsuarioEmpresa.value.trim() : null,
      clave: esPersona
        ? (campoClavePersona ? campoClavePersona.value.trim() : null)
        : (campoClaveEmpresa ? campoClaveEmpresa.value.trim() : null)
    };

    const idVal = campoId ? campoId.value : '';
    const res = idVal !== ''
      ? await db.from('TB_Usuario').update(usuarioPayload).eq('id', idVal).select()
      : await db.from('TB_Usuario').insert([usuarioPayload]).select();

    if (res.error) return alert('Error al guardar: ' + res.error.message);

    localStorage.setItem('usuarioDocumento', usuarioPayload.documento || usuarioPayload.ruc || '');
    window.location.href = 'cuentadeusuario.html';
  });

  window.editarUsuario = function(id) {
    const usr = usuarios.find(u => u.id === id);
    if (!usr) return;

    if (campoId) campoId.value = usr.id;
    seleccionarTab(usr.tipo_cuenta || 'Persona');

    if (usr.tipo_cuenta === 'Persona') {
      if (campoDocumento) campoDocumento.value = usr.documento || '';
      if (campoClavePersona) campoClavePersona.value = usr.clave || '';
    } else {
      if (campoRuc) campoRuc.value = usr.ruc || '';
      if (campoUsuarioEmpresa) campoUsuarioEmpresa.value = usr.usuario || '';
      if (campoClaveEmpresa) campoClaveEmpresa.value = usr.clave || '';
    }
    if (btnCancelar) btnCancelar.classList.remove('oculto');
  };

  window.eliminarUsuario = async function(id) {
    if (!confirm('¿Seguro que deseas eliminar este usuario?')) return;
    const { error } = await db.from('TB_Usuario').delete().eq('id', id);
    if (error) return alert('Error al eliminar: ' + error.message);
    listar();
  };

  function limpiar() {
    formulario.reset();
    if (campoId) campoId.value = '';
    if (btnCancelar) btnCancelar.classList.add('oculto');
    seleccionarTab('Persona');
  }

  if (btnCancelar) btnCancelar.addEventListener('click', limpiar);
  listar();
}

// =============================================
// 2. MÓDULO: SOLICITUD DE INFORMACIÓN (formulario -> TB_Solicitud)
// =============================================
function initSolicitudModule() {
  const formulario = document.getElementById('formulario');
  if (!formulario) return;

  const tabla = document.getElementById('tabla');
  const titulo = document.getElementById('titulo');
  const btnCancelar = document.getElementById('btnCancelar');
  const mensajeOk = document.getElementById('cobro-ok');

  const campoId = document.getElementById('id');
  const campoRuc = document.getElementById('ruc');
  const campoRazonSocial = document.getElementById('razonSocial');
  const campoSolucion = document.getElementById('solucion');

  let solicitudes = [];

  async function listar() {
    if (!tabla) return;
    const { data, error } = await db.from('TB_Solicitud').select('*').order('id', { ascending: false });
    if (error) return alert('Error al leer: ' + error.message);
    if (!data || data.length === 0) {
      tabla.innerHTML = '<tr><td colspan="4">No hay solicitudes registradas</td></tr>';
      return;
    }
    solicitudes = data;
    tabla.innerHTML = '';
    data.forEach(sol => {
      tabla.innerHTML += `
        <tr>
          <td>${sol.ruc}</td>
          <td>${sol.razon_social}</td>
          <td>${sol.solucion}</td>
          <td>
            <button type="button" onclick="editarSolicitud(${sol.id})">Editar</button>
            <button type="button" onclick="eliminarSolicitud(${sol.id})">Eliminar</button>
          </td>
        </tr>`;
    });
  }

  formulario.addEventListener('submit', async (e) => {
    e.preventDefault();
    const solicitud = {
      ruc: campoRuc.value.trim(),
      razon_social: campoRazonSocial.value.trim(),
      solucion: campoSolucion.value
    };

    const idVal = campoId ? campoId.value : '';
    const res = idVal === ''
      ? await db.from('TB_Solicitud').insert([solicitud])
      : await db.from('TB_Solicitud').update(solicitud).eq('id', idVal);

    if (res.error) return alert('Error al guardar: ' + res.error.message);
    alert('¡Solicitud guardada con éxito!');
    if (mensajeOk) mensajeOk.classList.add('show');
    limpiar();
    listar();
  });

  window.editarSolicitud = function(id) {
    const sol = solicitudes.find(s => s.id === id);
    if (!sol) return;
    if (campoId) campoId.value = sol.id;
    campoRuc.value = sol.ruc;
    campoRazonSocial.value = sol.razon_social;
    campoSolucion.value = sol.solucion;
    if (titulo) titulo.textContent = 'Editando solicitud';
    if (btnCancelar) btnCancelar.classList.remove('oculto');
    if (mensajeOk) mensajeOk.classList.remove('show');
  };

  window.eliminarSolicitud = async function(id) {
    if (!confirm('¿Seguro que deseas eliminar esta solicitud?')) return;
    const { error } = await db.from('TB_Solicitud').delete().eq('id', id);
    if (error) return alert('Error al eliminar: ' + error.message);
    listar();
  };

  function limpiar() {
    formulario.reset();
    if (campoId) campoId.value = '';
    if (titulo) titulo.textContent = 'Quiero más información';
    if (btnCancelar) btnCancelar.classList.add('oculto');
  }

  if (btnCancelar) btnCancelar.addEventListener('click', () => { limpiar(); if (mensajeOk) mensajeOk.classList.remove('show'); });
  listar();
}

// =============================================
// 3. MÓDULO: APERTURA DE CUENTA (cuenta-form -> TB_Cuenta)
// =============================================
function initCuentaModule() {
  const formulario = document.getElementById('cuenta-form');
  if (!formulario) return;

  const tabla = document.getElementById('tabla');
  const titulo = document.getElementById('titulo');
  const btnCancelar = document.getElementById('btnCancelar');
  const resultado = document.getElementById('cuenta-result');

  const campoId = document.getElementById('id');
  const campoNombre = document.getElementById('nombreCompleto');
  const campoDni = document.getElementById('dni');
  const campoCelular = document.getElementById('celular');
  const campoCorreo = document.getElementById('correo');
  const campoTipoCuenta = document.getElementById('tipoCuenta');

  let cuentas = [];

  async function listar() {
    if (!tabla) return;
    const { data, error } = await db.from('TB_Cuenta').select('*').order('id', { ascending: false });
    if (error) return alert('Error al leer: ' + error.message);
    if (!data || data.length === 0) {
      tabla.innerHTML = '<tr><td colspan="6">No hay cuentas registradas</td></tr>';
      return;
    }
    cuentas = data;
    tabla.innerHTML = '';
    data.forEach(cta => {
      tabla.innerHTML += `
        <tr>
          <td>${cta.nombre_completo}</td>
          <td>${cta.dni}</td>
          <td>${cta.celular}</td>
          <td>${cta.correo}</td>
          <td>${cta.tipo_cuenta}</td>
          <td>
            <button type="button" onclick="editarCuenta(${cta.id})">Editar</button>
            <button type="button" onclick="eliminarCuenta(${cta.id})">Eliminar</button>
          </td>
        </tr>`;
    });
  }

  formulario.addEventListener('submit', async (e) => {
    e.preventDefault();
    const registro = {
      nombre_completo: campoNombre.value.trim(),
      dni: campoDni.value.trim(),
      celular: campoCelular.value.trim(),
      correo: campoCorreo.value.trim(),
      tipo_cuenta: campoTipoCuenta.value
    };

    const idVal = campoId ? campoId.value : '';
    const res = idVal === ''
      ? await db.from('TB_Cuenta').insert([registro])
      : await db.from('TB_Cuenta').update(registro).eq('id', idVal);

    if (res.error) return alert('Error al guardar: ' + res.error.message);

    const msg = idVal === '' ? '¡Cuenta registrada con éxito!' : '¡Cuenta actualizada con éxito!';
    alert(msg);
    if (resultado) {
      resultado.textContent = msg;
      resultado.classList.add('show');
    }
    limpiar();
    listar();
  });

  window.editarCuenta = function(id) {
    const cta = cuentas.find(c => c.id === id);
    if (!cta) return;
    if (campoId) campoId.value = cta.id;
    campoNombre.value = cta.nombre_completo;
    campoDni.value = cta.dni;
    campoCelular.value = cta.celular;
    campoCorreo.value = cta.correo;
    campoTipoCuenta.value = cta.tipo_cuenta;
    if (titulo) titulo.textContent = 'Editando registro de cuenta';
    if (btnCancelar) btnCancelar.classList.remove('oculto');
    if (resultado) resultado.classList.remove('show');
  };

  window.eliminarCuenta = async function(id) {
    if (!confirm('¿Seguro que deseas eliminar este registro?')) return;
    const { error } = await db.from('TB_Cuenta').delete().eq('id', id);
    if (error) return alert('Error al eliminar: ' + error.message);
    listar();
  };

  function limpiar() {
    formulario.reset();
    if (campoId) campoId.value = '';
    if (titulo) titulo.textContent = 'Apertura de Cuenta';
    if (btnCancelar) btnCancelar.classList.add('oculto');
  }

  if (btnCancelar) btnCancelar.addEventListener('click', () => { limpiar(); if (resultado) resultado.classList.remove('show'); });
  listar();
}

// =============================================
// 4. MÓDULO: PREEVALUACIÓN (preapp-form -> TB_Preevaluacion)
// =============================================
function initPreappModule() {
  const formulario = document.getElementById('preapp-form');
  if (!formulario) return;

  const tabla = document.getElementById('tabla');
  const titulo = document.getElementById('titulo');
  const btnCancelar = document.getElementById('btnCancelar');
  const resultado = document.getElementById('preapp-result');

  const campoId = document.getElementById('id');
  const campoDocType = document.getElementById('doc-type');
  const campoDocNum = document.getElementById('doc-num');

  let preevaluaciones = [];

  if (campoDocType) {
    campoDocType.addEventListener('change', () => {
      const tipo = campoDocType.value;
      if (tipo === 'RUC') campoDocNum.maxLength = 11;
      else if (tipo === 'DNI') campoDocNum.maxLength = 8;
      else campoDocNum.maxLength = 12;
    });
  }

  async function listar() {
    if (!tabla) return;
    const { data, error } = await db.from('TB_Preevaluacion').select('*').order('id', { ascending: false });
    if (error) return alert('Error al leer: ' + error.message);
    if (!data || data.length === 0) {
      tabla.innerHTML = '<tr><td colspan="3">No hay preevaluaciones registradas</td></tr>';
      return;
    }
    preevaluaciones = data;
    tabla.innerHTML = '';
    data.forEach(item => {
      tabla.innerHTML += `
        <tr>
          <td>${item.tipo_documento}</td>
          <td>${item.numero_documento}</td>
          <td>
            <button type="button" onclick="editarPreapp(${item.id})">Editar</button>
            <button type="button" onclick="eliminarPreapp(${item.id})">Eliminar</button>
          </td>
        </tr>`;
    });
  }

  formulario.addEventListener('submit', async (e) => {
    e.preventDefault();
    const registro = {
      tipo_documento: campoDocType.value,
      numero_documento: campoDocNum.value.trim()
    };

    const idVal = campoId ? campoId.value : '';
    const res = idVal === ''
      ? await db.from('TB_Preevaluacion').insert([registro])
      : await db.from('TB_Preevaluacion').update(registro).eq('id', idVal);

    if (res.error) return alert('Error al guardar: ' + res.error.message);

    const msg = idVal === '' ? '¡Consulta registrada correctamente!' : '¡Consulta actualizada correctamente!';
    alert(msg);
    if (resultado) {
      resultado.textContent = msg;
      resultado.classList.add('show');
    }
    limpiar();
    listar();
  });

  window.editarPreapp = function(id) {
    const item = preevaluaciones.find(p => p.id === id);
    if (!item) return;
    if (campoId) campoId.value = item.id;
    campoDocType.value = item.tipo_documento;
    campoDocNum.value = item.numero_documento;
    if (titulo) titulo.textContent = 'Editando consulta';
    if (btnCancelar) btnCancelar.classList.remove('oculto');
    if (resultado) resultado.classList.remove('show');
  };

  window.eliminarPreapp = async function(id) {
    if (!confirm('¿Seguro que deseas eliminar este registro?')) return;
    const { error } = await db.from('TB_Preevaluacion').delete().eq('id', id);
    if (error) return alert('Error al eliminar: ' + error.message);
    listar();
  };

  function limpiar() {
    formulario.reset();
    if (campoId) campoId.value = '';
    if (titulo) titulo.textContent = 'Consulta de Preevaluación';
    if (btnCancelar) btnCancelar.classList.add('oculto');
  }

  if (btnCancelar) btnCancelar.addEventListener('click', () => { limpiar(); if (resultado) resultado.classList.remove('show'); });
  listar();
}

// =============================================
// 5. MÓDULO: TARJETAS (tarjeta-form -> TB_Tarjeta)
// =============================================
function initTarjetaModule() {
  const formulario = document.getElementById('tarjeta-form');
  if (!formulario) return;

  const tabla = document.getElementById('tabla');
  const titulo = document.getElementById('titulo');
  const btnCancelar = document.getElementById('btnCancelar');
  const resultado = document.getElementById('tarjeta-result');

  const campoId = document.getElementById('id');
  const campoTipoTarjeta = document.getElementById('tipoTarjeta');
  const campoDni = document.getElementById('dni');
  const campoIngresos = document.getElementById('ingresos');
  const campoCelular = document.getElementById('celular');

  let tarjetas = [];

  async function listar() {
    if (!tabla) return;
    const { data, error } = await db.from('TB_Tarjeta').select('*').order('id', { ascending: false });
    if (error) return alert('Error al leer: ' + error.message);
    if (!data || data.length === 0) {
      tabla.innerHTML = '<tr><td colspan="5">No hay solicitudes registradas</td></tr>';
      return;
    }
    tarjetas = data;
    tabla.innerHTML = '';
    data.forEach(item => {
      tabla.innerHTML += `
        <tr>
          <td>${item.tipo_tarjeta}</td>
          <td>${item.dni}</td>
          <td>S/ ${parseFloat(item.ingresos).toFixed(2)}</td>
          <td>${item.celular}</td>
          <td>
            <button type="button" onclick="editarTarjeta(${item.id})">Editar</button>
            <button type="button" onclick="eliminarTarjeta(${item.id})">Eliminar</button>
          </td>
        </tr>`;
    });
  }

  formulario.addEventListener('submit', async (e) => {
    e.preventDefault();
    const registro = {
      tipo_tarjeta: campoTipoTarjeta.value,
      dni: campoDni.value.trim(),
      ingresos: parseFloat(campoIngresos.value),
      celular: campoCelular.value.trim()
    };

    const idVal = campoId ? campoId.value : '';
    const res = idVal === ''
      ? await db.from('TB_Tarjeta').insert([registro])
      : await db.from('TB_Tarjeta').update(registro).eq('id', idVal);

    if (res.error) return alert('Error al guardar: ' + res.error.message);

    const msg = idVal === '' ? '¡Solicitud enviada correctamente!' : '¡Solicitud actualizada correctamente!';
    alert(msg);
    if (resultado) {
      resultado.textContent = msg;
      resultado.classList.add('show');
    }
    limpiar();
    listar();
  });

  window.editarTarjeta = function(id) {
    const item = tarjetas.find(t => t.id === id);
    if (!item) return;
    if (campoId) campoId.value = item.id;
    campoTipoTarjeta.value = item.tipo_tarjeta;
    campoDni.value = item.dni;
    campoIngresos.value = item.ingresos;
    campoCelular.value = item.celular;
    if (titulo) titulo.textContent = 'Editando solicitud de tarjeta';
    if (btnCancelar) btnCancelar.classList.remove('oculto');
    if (resultado) resultado.classList.remove('show');
  };

  window.eliminarTarjeta = async function(id) {
    if (!confirm('¿Seguro que deseas eliminar esta solicitud?')) return;
    const { error } = await db.from('TB_Tarjeta').delete().eq('id', id);
    if (error) return alert('Error al eliminar: ' + error.message);
    listar();
  };

  function limpiar() {
    formulario.reset();
    if (campoId) campoId.value = '';
    if (titulo) titulo.textContent = 'Solicitud de Tarjeta';
    if (btnCancelar) btnCancelar.classList.add('oculto');
  }

  if (btnCancelar) btnCancelar.addEventListener('click', () => { limpiar(); if (resultado) resultado.classList.remove('show'); });
  listar();
}

// =============================================
// 6. BOTÓN DE CAMBIO DE TEMA
// =============================================
function initThemeButton() {
  const btn = document.querySelector('#myButton');
  if (!btn) return;

  btn.addEventListener('click', () => {
    if (btn.textContent === 'Oscurecer') {
      document.body.classList.remove('theme-blue');
      document.body.classList.add('theme-dark');
      btn.textContent = 'Azul';
    } else if (btn.textContent === 'Azul') {
      document.body.classList.remove('theme-dark');
      document.body.classList.add('theme-blue');
      btn.textContent = 'Aclarar';
    } else {
      document.body.classList.remove('theme-dark', 'theme-blue');
      btn.textContent = 'Oscurecer';
    }
  });
}

// =============================================
// 7. MÓDULO: PERFIL DE USUARIO (cuentadeusuario.html)
// =============================================
async function initPerfilUsuarioModule() {
  if (!window.location.pathname.toLowerCase().includes('cuentadeusuario')) return;

  // Traer todas las cuentas reales guardadas en TB_Cuenta de Supabase
  const { data: listaCuentas, error } = await db
    .from('TB_Cuenta')
    .select('*')
    .order('id', { ascending: false });

  if (error || !listaCuentas || listaCuentas.length === 0) return;

  const docGuardado = localStorage.getItem('usuarioDocumento') || localStorage.getItem('usuarioDoc');

  // Buscar el usuario que inició sesión; si entró directo a la página, muestra el último registrado
  const clienteActivo = listaCuentas.find(c => String(c.dni).trim() === String(docGuardado).trim()) || listaCuentas[0];

  const elSaludo = document.getElementById('saludoCliente');
  const elDoc = document.getElementById('docCliente');
  const elCorreo = document.getElementById('correoCliente');
  const elTipoCuenta = document.getElementById('tipoCuentaCliente');
  const elCelular = document.getElementById('celularCliente');

  if (elSaludo) elSaludo.textContent = `Hola, ${clienteActivo.nombre_completo}`;
  if (elDoc) elDoc.textContent = clienteActivo.dni;
  if (elCorreo) elCorreo.textContent = clienteActivo.correo;
  if (elTipoCuenta) elTipoCuenta.textContent = clienteActivo.tipo_cuenta;
  if (elCelular) elCelular.textContent = clienteActivo.celular;

  // Reemplazo automático en el DOM por si quedó algún dato fijo antiguo
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
  let nodo;
  while ((nodo = walker.nextNode())) {
    if (nodo.nodeValue.includes('Carlos Mendoza')) {
      nodo.nodeValue = nodo.nodeValue.replace('Carlos Mendoza', clienteActivo.nombre_completo);
    }
    if (nodo.nodeValue.includes('45892310')) {
      nodo.nodeValue = nodo.nodeValue.replace('45892310', clienteActivo.dni);
    }
    if (nodo.nodeValue.includes('carlos.mendoza@correo.com')) {
      nodo.nodeValue = nodo.nodeValue.replace('carlos.mendoza@correo.com', clienteActivo.correo);
    }
  }
}

 
// =============================================
// 6. BOTÓN DE CAMBIO DE TEMA
// =============================================
function initThemeButton() {
  const btn = document.querySelector('#myButton');
  if (!btn) return;

  btn.addEventListener('click', () => {
    if (btn.textContent === 'Oscurecer') {
      document.body.classList.remove('theme-blue');
      document.body.classList.add('theme-dark');
      btn.textContent = 'Azul';
    } else if (btn.textContent === 'Azul') {
      document.body.classList.remove('theme-dark');
      document.body.classList.add('theme-blue');
      btn.textContent = 'Aclarar';
    } else {
      document.body.classList.remove('theme-dark', 'theme-blue');
      btn.textContent = 'Oscurecer';
    }
  });
}