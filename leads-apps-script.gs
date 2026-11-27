// MOTURI — Leads y eventos de la web → Google Sheet (CRM liviano) + aviso por email
//
// Cómo instalarlo (10 minutos, una sola vez):
//   1. Creá una Google Sheet nueva y llamala "Moturi — Leads".
//   2. Extensiones → Apps Script → borrá lo que haya y pegá este archivo completo → Guardar.
//   3. Implementar → Nueva implementación → Tipo: Aplicación web → Ejecutar como: Yo → Acceso: Cualquier persona → Implementar.
//      La primera vez te pide autorizar el script (es tu propia cuenta): Aceptar.
//   4. Copiá la URL que termina en /exec y pegala en CONFIG.leadsUrl dentro de empresas/index.html (y personas/index.html cuando exista).
//   5. Probá: completá el formulario de la web. Tiene que aparecer una fila en la hoja "Leads" y llegar un email.
//
// Qué hace:
//   • Hoja "Leads": una fila por persona (si el mismo email vuelve a enviar algo, se ACTUALIZA la fila, no se duplica).
//     La columna "Segmento" dice si vino de la web de empresas o de la de personas.
//     Columna "Etapa" con desplegable: Nuevo → Contactado → Diagnóstico agendado → Propuesta enviada → Cliente / Perdido.
//   • Hoja "Eventos": qué hace la gente en la página (vio el video, terminó el autodiagnóstico, usó la calculadora, abrió la guía…), anónimo.
//   • Email de aviso por cada lead nuevo o actualizado, con "responder" apuntando al email del lead.
//   • Protección básica: campo trampa para bots, validación de email y tope de envíos por hora.

const NOTIFY_EMAIL = ''; // ← PONER el email que recibe los avisos (podés poner varios separados por coma). Vacío = sin aviso.
const TZ = 'America/Argentina/Buenos_Aires';
const MAX_PER_HOUR = 60; // tope de envíos por hora (leads + eventos) para que nadie llene la planilla de basura

const LEADS_HEADERS = ['Fecha', 'Última actividad', 'Etapa', 'Segmento', 'Nombre', 'Email', 'Empresa', 'Teléfono', 'Tamaño del equipo', 'Interés', 'Contexto', 'Autodiagnóstico', 'Origen', 'Cantidad de envíos', 'UTM source', 'UTM medium', 'UTM campaign', 'Referido desde', 'Página', 'Notas'];
const EVENTS_HEADERS = ['Fecha', 'Evento', 'Segmento', 'Página', 'Sesión', 'Detalle', 'UTM source', 'UTM medium', 'UTM campaign', 'Referido desde'];
const ETAPAS = ['Nuevo', 'Contactado', 'Diagnóstico agendado', 'Diagnóstico hecho', 'Propuesta enviada', 'Cliente', 'Perdido'];

function doPost(e) {
  try {
    const d = parse_(e);
    if (d.website) return out_({ ok: true }); // campo trampa: lo completan solo los bots; se descarta en silencio
    if (!rateOk_()) return out_({ ok: false, error: 'rate' });
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (ss.getSpreadsheetTimeZone() !== TZ) ss.setSpreadsheetTimeZone(TZ);
    if (d.type === 'event') { logEvent_(ss, d); return out_({ ok: true }); }
    return out_(saveLead_(ss, d));
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}

function doGet() { return out_({ ok: true, service: 'moturi-leads' }); }

// ---------- Leads ----------
function saveLead_(ss, d) {
  const email = String(d.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: 'email' };
  const sh = sheet_(ss, 'Leads', LEADS_HEADERS);
  const now = new Date();
  const col = name => LEADS_HEADERS.indexOf(name) + 1;
  const last = sh.getLastRow();
  let row = 0;
  if (last > 1) {
    const emails = sh.getRange(2, col('Email'), last - 1, 1).getValues();
    for (let i = 0; i < emails.length; i++) if (String(emails[i][0]).trim().toLowerCase() === email) { row = i + 2; break; }
  }
  const clean = v => String(v == null ? '' : v).trim();
  if (row) {
    // Ya existe: actualizar lo que venga con contenido, sumar origen y envíos. No pisa Etapa ni Notas.
    const set = (name, v, mode) => {
      if (!clean(v)) return;
      const r = sh.getRange(row, col(name)); const cur = clean(r.getValue());
      if (mode === 'append') r.setValue(cur ? (cur.split(' | ').includes(clean(v)) ? cur : cur + ' | ' + clean(v)) : clean(v));
      else r.setValue(clean(v));
    };
    sh.getRange(row, col('Última actividad')).setValue(now);
    set('Nombre', d.nombre); set('Empresa', d.empresa); set('Teléfono', d.telefono); set('Tamaño del equipo', d.tamano);
    set('Interés', d.interes); set('Contexto', d.contexto, 'append'); set('Autodiagnóstico', d.autodiag); set('Origen', d.source, 'append');
    set('UTM source', d.utm_source); set('UTM medium', d.utm_medium); set('UTM campaign', d.utm_campaign); set('Referido desde', d.ref); set('Página', d.page);
    const n = sh.getRange(row, col('Cantidad de envíos')); n.setValue((+n.getValue() || 1) + 1);
    // Si ya estaba "Perdido" y vuelve a escribir, lo reabrimos.
    const et = sh.getRange(row, col('Etapa')); if (clean(et.getValue()) === 'Perdido') et.setValue('Nuevo');
  } else {
    row = last + 1;
    const vals = {
      'Fecha': now, 'Última actividad': now, 'Etapa': 'Nuevo', 'Segmento': clean(d.segment) || 'empresa', 'Nombre': clean(d.nombre), 'Email': email,
      'Empresa': clean(d.empresa), 'Teléfono': clean(d.telefono), 'Tamaño del equipo': clean(d.tamano), 'Interés': clean(d.interes), 'Contexto': clean(d.contexto),
      'Autodiagnóstico': clean(d.autodiag), 'Origen': clean(d.source) || 'web', 'Cantidad de envíos': 1, 'UTM source': clean(d.utm_source), 'UTM medium': clean(d.utm_medium),
      'UTM campaign': clean(d.utm_campaign), 'Referido desde': clean(d.ref), 'Página': clean(d.page), 'Notas': '',
    };
    sh.getRange(row, col('Teléfono')).setNumberFormat('@');
    sh.getRange(row, 1, 1, LEADS_HEADERS.length).setValues([LEADS_HEADERS.map(h => vals[h])]);
  }
  sh.getRange(row, col('Fecha'), 1, 2).setNumberFormat('dd/MM/yyyy HH:mm');
  if (NOTIFY_EMAIL) notify_(ss, d, email, row, last && row <= last);
  return { ok: true, row };
}

function notify_(ss, d, email, row, updated) {
  const c = v => String(v == null ? '' : v).trim();
  const origen = { diagnostico: 'Pedido de diagnóstico (empresa)', consulta: 'Pidió la primera consulta (persona)', guia: 'Descargó la guía', autodiagnostico: 'Pidió el resultado del autodiagnóstico' }[c(d.source)] || c(d.source) || 'Web';
  const subject = (updated ? '[Moturi] Lead actualizado: ' : '[Moturi] Nuevo lead: ') + origen + ' — ' + (c(d.nombre) || email) + (c(d.empresa) ? ' (' + c(d.empresa) + ')' : '');
  const rows = [['Origen', origen], ['Nombre', c(d.nombre)], ['Email', email], ['Empresa', c(d.empresa)], ['Teléfono', c(d.telefono)], ['Tamaño del equipo', c(d.tamano)], ['Interés', c(d.interes)], ['Contexto', c(d.contexto)], ['Autodiagnóstico', c(d.autodiag)], ['Segmento', c(d.segment)], ['Campaña', [c(d.utm_source), c(d.utm_medium), c(d.utm_campaign)].filter(Boolean).join(' / ')], ['Referido desde', c(d.ref)], ['Página', c(d.page)]].filter(r => r[1]);
  const html = '<table style="font:14px/1.5 Arial,sans-serif;border-collapse:collapse">' + rows.map(r => '<tr><td style="padding:4px 12px 4px 0;color:#666;vertical-align:top">' + r[0] + '</td><td style="padding:4px 0"><b>' + esc_(r[1]) + '</b></td></tr>').join('') + '</table>' +
    '<p style="font:13px Arial,sans-serif;color:#666">Fila ' + row + ' de la planilla: <a href="' + ss.getUrl() + '">' + ss.getName() + '</a>. Para cambiar la etapa, editá la columna "Etapa".</p>';
  MailApp.sendEmail({ to: NOTIFY_EMAIL, name: 'Moturi Web', replyTo: email, subject: subject, htmlBody: html });
}

// ---------- Eventos (anónimos) ----------
function logEvent_(ss, d) {
  const sh = sheet_(ss, 'Eventos', EVENTS_HEADERS);
  const c = v => String(v == null ? '' : v).trim().slice(0, 500);
  const row = sh.getLastRow() + 1;
  sh.getRange(row, 1).setNumberFormat('dd/MM/yyyy HH:mm');
  sh.getRange(row, 1, 1, EVENTS_HEADERS.length).setValues([[new Date(), c(d.name), c(d.segment), c(d.page), c(d.sid), c(d.result || d.detail), c(d.utm_source), c(d.utm_medium), c(d.utm_campaign), c(d.ref)]]);
}

// ---------- utilidades ----------
function sheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers); sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#F5F1EA');
    if (name === 'Leads') {
      const etCol = headers.indexOf('Etapa') + 1;
      const rule = SpreadsheetApp.newDataValidation().requireValueInList(ETAPAS, true).setAllowInvalid(false).build();
      sh.getRange(2, etCol, 5000, 1).setDataValidation(rule);
      sh.getRange(1, headers.indexOf('Teléfono') + 1, 5000, 1).setNumberFormat('@');
      sh.setColumnWidths(1, 2, 130); sh.setColumnWidth(etCol, 170); sh.setColumnWidth(headers.indexOf('Contexto') + 1, 320); sh.setColumnWidth(headers.indexOf('Autodiagnóstico') + 1, 320);
    }
  }
  return sh;
}
function rateOk_() {
  const cache = CacheService.getScriptCache(); const k = 'rate_' + Math.floor(Date.now() / 3600000);
  const n = (+cache.get(k) || 0) + 1; cache.put(k, String(n), 3700);
  return n <= MAX_PER_HOUR;
}
function parse_(e) {
  if (e && e.postData && e.postData.contents) { try { return JSON.parse(e.postData.contents); } catch (_) {} }
  return (e && e.parameter) || {};
}
function esc_(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function out_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

// Ejecutá esta función una vez desde el editor (Ejecutar → setup) si querés crear las hojas y el desplegable antes del primer lead.
function setup() { const ss = SpreadsheetApp.getActiveSpreadsheet(); sheet_(ss, 'Leads', LEADS_HEADERS); sheet_(ss, 'Eventos', EVENTS_HEADERS); }
