
// =============================================
// CONFIGURACIÓN GLOBAL DE SUPABASE
// =============================================
const SUPABASE_URL = 'https://qprlctybnsdivacitaly.supabase.co';
const SUPABASE_KEY = 'sb_publishable_wV5PE-pPmrTQH0QkI7IjAw_MsJ_eSUB';

const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Evento principal: se ejecuta cuando la página carga completamente
document.addEventListener('DOMContentLoaded', () => {
  initLoginModule();
  initSolicitudModule();
  initCuentaModule();
  initPreappModule();
  initTarjetaModule();
});

// =============================================
// 1. MÓDULO: LOGIN (login-form -> TB_Usuario)
// =============================================
// Referencias a los elementos del DOM// Referencias a los elementos del DOM (Búsqueda adaptada a login-form y banca-form)
const formulario = document.getElementById('login-form') || document.getElementById('preapp-form') || document.querySelector('form');
const tabla = document.getElementById('tabla');
const btnCancelar = document.getElementById('btnCancelar');
const campoId = document.getElementById('id');

// Campos Persona
const campoDocumento = document.getElementById('documento') || document.getElementById('doc-num');
const campoClavePersona = document.getElementById('clavePersona');

// Campos Empresa
const campoRuc = document.getElementById('ruc');
const campoUsuarioEmpresa = document.getElementById('usuarioEmpresa');
const campoClaveEmpresa = document.getElementById('claveEmpresa');

// Paneles / Pestañas
const panePersona = document.getElementById('pane-persona');
const paneEmpresa = document.getElementById('pane-empresa');
const btnTabPersona = document.getElementById('tab-persona');
const btnTabEmpresa = document.getElementById('tab-empresa');

let usuarios = [];
let tipoCuentaActual = 'Persona'; // Estado por defecto

// 1. Cambiar entre pestañas Persona y Empresa (Ajustando 'required' dinámicamente)
function seleccionarTab(tipo) {
  tipoCuentaActual = tipo;
  
  if (tipo === 'Persona') {
    if (panePersona) panePersona.style.display = 'block';
    if (paneEmpresa) paneEmpresa.style.display = 'none';
    if (btnTabPersona) btnTabPersona.classList.add('active');
    if (btnTabEmpresa) btnTabEmpresa.classList.remove('active');

    // Manejo de validaciones HTML5 para que no bloquee el envío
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

    // Manejo de validaciones HTML5
    if (campoDocumento) campoDocumento.required = false;
    if (campoClavePersona) campoClavePersona.required = false;
    if (campoRuc) campoRuc.required = true;
    if (campoUsuarioEmpresa) campoUsuarioEmpresa.required = true;
    if (campoClaveEmpresa) campoClaveEmpresa.required = true;
  }
}

// Escuchadores de eventos para las pestañas
if (btnTabPersona) btnTabPersona.addEventListener('click', () => seleccionarTab('Persona'));
if (btnTabEmpresa) btnTabEmpresa.addEventListener('click', () => seleccionarTab('Empresa'));

// Exponer función globalmente si usas onclick="switchFormTab('persona')" en HTML
window.switchFormTab = function(tipo) {
  seleccionarTab(tipo === 'persona' ? 'Persona' : 'Empresa');
};

// 2. Listar usuarios desde Supabase
async function listar() {
  if (!tabla) return;
  
  const client = window.db || window.supabase;
  if (!client) return console.error('Cliente de Supabase no encontrado');

  const { data, error } = await client
    .from('TB_Usuario')
    .select('*')
    .order('id', { ascending: false });

 if (res.error) {
      return alert('Error al guardar: ' + res.error.message);
    }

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

// 3. Guardar / Actualizar Usuario en Supabase
if (formulario) {
  formulario.addEventListener('submit', async (e) => {
    e.preventDefault();
    const client = window.db || window.supabase;
    if (!client) return alert('Error: Cliente de Supabase no inicializado');

    const esPersona = tipoCuentaActual === 'Persona';

    // Construcción del payload enviando valores explícitos (o null para campos no usados)
    const usuarioPayload = {
      tipo_cuenta: tipoCuentaActual,
      documento: esPersona && campoDocumento ? campoDocumento.value.trim() : null,
      ruc: !esPersona && campoRuc ? campoRuc.value.trim() : null,
      usuario: !esPersona && campoUsuarioEmpresa ? campoUsuarioEmpresa.value.trim() : null,
      clave: esPersona 
        ? (campoClavePersona ? campoClavePersona.value.trim() : null) 
        : (campoClaveEmpresa ? campoClaveEmpresa.value.trim() : null)
    };

    let res;
    if (campoId && campoId.value !== '') {
      res = await client
        .from('TB_Usuario')
        .update(usuarioPayload)
        .eq('id', campoId.value)
        .select();
    } else {
      res = await client
        .from('TB_Usuario')
        .insert([usuarioPayload])
        .select();
    }

   if (res.error) {
      return alert('Error al guardar: ' + res.error.message);
    }
    
    alert('¡Guardado exitosamente en Supabase!');
    limpiar();
    listar();
  });
}

// 4. Cargar usuario en el formulario para editar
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

// 5. Eliminar usuario
window.eliminarUsuario = async function(id) {
  if (!confirm('¿Seguro que deseas eliminar este usuario?')) return;
  const client = window.db || window.supabase;
  if (!client) return;
  
  const { error } = await client.from('TB_Usuario').delete().eq('id', id);
  if (error) return alert('Error al eliminar: ' + error.message);
  
  listar();
};

// 6. Limpiar formulario
function limpiar() {
  if (formulario) formulario.reset();
  if (campoId) campoId.value = '';
  if (btnCancelar) btnCancelar.classList.add('oculto');
  seleccionarTab('Persona');
}

if (btnCancelar) btnCancelar.addEventListener('click', limpiar);

// Inicializar lista al cargar el DOM
document.addEventListener('DOMContentLoaded', () => {
  listar();
});

  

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
    if (data.length === 0) {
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
            <button onclick="editarSolicitud(${sol.id})">Editar</button>
            <button onclick="eliminarSolicitud(${sol.id})">Eliminar</button>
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

    let res = campoId.value === '' 
      ? await db.from('TB_Solicitud').insert(solicitud)
      : await db.from('TB_Solicitud').update(solicitud).eq('id', campoId.value);

    if (res.error) return alert('Error al guardar: ' + res.error.message);
    if (mensajeOk) mensajeOk.classList.add('show');
    limpiar();
    listar();
  });

  window.editarSolicitud = function(id) {
    const sol = solicitudes.find(s => s.id === id);
    campoId.value = sol.id;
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
    campoId.value = '';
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
    if (data.length === 0) {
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
            <button onclick="editarCuenta(${cta.id})">Editar</button>
            <button onclick="eliminarCuenta(${cta.id})">Eliminar</button>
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

    let res = campoId.value === '' 
      ? await db.from('TB_Cuenta').insert(registro)
      : await db.from('TB_Cuenta').update(registro).eq('id', campoId.value);

    if (res.error) return alert('Error al guardar: ' + res.error.message);
    if (resultado) {
      resultado.textContent = campoId.value === '' ? '¡Cuenta registrada con éxito!' : '¡Cuenta actualizada con éxito!';
      resultado.classList.add('show');
    }
    limpiar();
    listar();
  });

  window.editarCuenta = function(id) {
    const cta = cuentas.find(c => c.id === id);
    campoId.value = cta.id;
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
    campoId.value = '';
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
    if (data.length === 0) {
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
            <button onclick="editarPreapp(${item.id})">Editar</button>
            <button onclick="eliminarPreapp(${item.id})">Eliminar</button>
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

    let res = campoId.value === '' 
      ? await db.from('TB_Preevaluacion').insert(registro)
      : await db.from('TB_Preevaluacion').update(registro).eq('id', campoId.value);

    if (res.error) return alert('Error al guardar: ' + res.error.message);
    if (resultado) {
      resultado.textContent = campoId.value === '' ? '¡Consulta registrada correctamente!' : '¡Consulta actualizada correctamente!';
      resultado.classList.add('show');
    }
    limpiar();
    listar();
  });

  window.editarPreapp = function(id) {
    const item = preevaluaciones.find(p => p.id === id);
    campoId.value = item.id;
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
    campoId.value = '';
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
    if (data.length === 0) {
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
            <button onclick="editarTarjeta(${item.id})">Editar</button>
            <button onclick="eliminarTarjeta(${item.id})">Eliminar</button>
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

    let res = campoId.value === '' 
      ? await db.from('TB_Tarjeta').insert(registro)
      : await db.from('TB_Tarjeta').update(registro).eq('id', campoId.value);

    if (res.error) return alert('Error al guardar: ' + res.error.message);
    if (resultado) {
      resultado.textContent = campoId.value === '' ? '¡Solicitud enviada correctamente!' : '¡Solicitud actualizada correctamente!';
      resultado.classList.add('show');
    }
    limpiar();
    listar();
  });

  window.editarTarjeta = function(id) {
    const item = tarjetas.find(t => t.id === id);
    campoId.value = item.id;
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
    campoId.value = '';
    if (titulo) titulo.textContent = 'Solicitud de Tarjeta';
    if (btnCancelar) btnCancelar.classList.add('oculto');
  }

  if (btnCancelar) btnCancelar.addEventListener('click', () => { limpiar(); if (resultado) resultado.classList.remove('show'); });
  listar();
}

// 1. Inicializa Supabase con un nombre distinto a 'supabase' para evitar el error en la línea 1


// Cambia esto si tu tabla en Supabase tiene otro nombre
const TABLA_TARJETAS = "tarjetas";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("tarjeta-form");
  const tabla = document.getElementById("tabla");
  const resultDiv = document.getElementById("tarjeta-result");
  const btnCancelar = document.getElementById("btnCancelar");
  const titulo = document.getElementById("titulo");

  // Solo ejecuta este bloque si estamos en tarjetas.html (evita errores en otras páginas)
  if (!form) return;

  // Cargar registros al abrir la página
  listarTarjetas();

  // Enviar formulario (Crear o Actualizar)
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const id = document.getElementById("id").value;
    const datos = {
      tipo_tarjeta: document.getElementById("tipoTarjeta").value,
      dni: document.getElementById("dni").value.trim(),
      ingresos: parseFloat(document.getElementById("ingresos").value),
      celular: document.getElementById("celular").value.trim(),
    };

    resultDiv.textContent = "Procesando solicitud...";

    try {
      if (id) {
        // Actualizar registro existente
        const { error } = await db.from(TABLA_TARJETAS).update(datos).eq("id", id);
        if (error) throw error;
        resultDiv.textContent = "Solicitud actualizada correctamente.";
      } else {
        // Insertar nueva solicitud
        const { error } = await db.from(TABLA_TARJETAS).insert([datos]);
        if (error) throw error;
        resultDiv.textContent = "¡Solicitud enviada con éxito!";
      }

      limpiarFormulario();
      listarTarjetas();
    } catch (err) {
      console.error("Error al guardar:", err);
      resultDiv.textContent = "Error al guardar: " + err.message;
    }
  });

  // Botón Cancelar edición
  if (btnCancelar) {
    btnCancelar.addEventListener("click", limpiarFormulario);
  }

  function limpiarFormulario() {
    form.reset();
    document.getElementById("id").value = "";
    if (titulo) titulo.textContent = "Solicitud de Tarjeta";
    if (btnCancelar) btnCancelar.classList.add("oculto");
  }

  // Listar registros en <table id="tabla">
  async function listarTarjetas() {
    if (!tabla) return;

    const { data, error } = await db
      .from(TABLA_TARJETAS)
      .select("*")
      .order("id", { ascending: false });

    if (error) {
      console.error("Error al listar:", error);
      return;
    }

    let html = `
      <thead>
        <tr>
          <th>Tarjeta</th>
          <th>DNI</th>
          <th>Ingresos (S/)</th>
          <th>Celular</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>
    `;

    data.forEach((item) => {
      html += `
        <tr>
          <td>${item.tipo_tarjeta || ""}</td>
          <td>${item.dni || ""}</td>
          <td>${item.ingresos || 0}</td>
          <td>${item.celular || ""}</td>
          <td>
            <button type="button" onclick='editarTarjeta(${JSON.stringify(item)})'>Editar</button>
            <button type="button" onclick="eliminarTarjeta(${item.id})">Eliminar</button>
          </td>
        </tr>
      `;
    });

    html += `</tbody>`;
    tabla.innerHTML = html;
  }

  // Hacer funciones accesibles para los botones de la tabla
  window.editarTarjeta = (item) => {
    document.getElementById("id").value = item.id;
    document.getElementById("tipoTarjeta").value = item.tipo_tarjeta;
    document.getElementById("dni").value = item.dni;
    document.getElementById("ingresos").value = item.ingresos;
    document.getElementById("celular").value = item.celular;

    if (titulo) titulo.textContent = "Editar Solicitud";
    if (btnCancelar) btnCancelar.classList.remove("oculto");
  };

  window.eliminarTarjeta = async (id) => {
    if (!confirm("¿Seguro que deseas eliminar esta solicitud?")) return;
    const { error } = await db.from(TABLA_TARJETAS).delete().eq("id", id);
    if (error) {
      alert("Error al eliminar: " + error.message);
      return;
    }
    listarTarjetas();
  };
});

























const btn = document.querySelector('#myButton');

btn.addEventListener('click', () => {
  if (btn.textContent === 'Oscurecer') {
    // 1. Pasa a Modo Oscuro
    document.body.classList.remove('theme-blue');
    document.body.classList.add('theme-dark');
    btn.textContent = 'Azul';
  } else if (btn.textContent === 'Azul') {
    // 2. Pasa a Modo Azul / Noche
    document.body.classList.remove('theme-dark');
    document.body.classList.add('theme-blue');
    btn.textContent = 'Aclarar';
  } else {
    // 3. Pasa a Modo Claro (por defecto)
    document.body.classList.remove('theme-dark', 'theme-blue');
    btn.textContent = 'Oscurecer';
  }
});


