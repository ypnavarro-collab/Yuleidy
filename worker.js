/**
 * Notaría 81 · Nube opcional (Cloudflare Worker + KV)
 *
 * Guarda el RESPALDO CIFRADO que genera la app (tipo N81_RESPALDO_CIFRADO_V5).
 * El cifrado ocurre en el navegador con la clave del oficial: este servidor
 * nunca ve los datos en claro y rechaza cualquier archivo que no venga cifrado.
 *
 * Variables (Settings → Variables and Secrets):
 *   TOKEN   (Secret)  token largo y aleatorio; el mismo que pones en la app
 *   ORIGEN  (Text)    origen de tu app, ej.: https://tu-usuario.github.io
 * Enlace KV (Settings → Bindings → KV namespace):
 *   N81     espacio KV donde se guardan los respaldos
 *
 * Rutas (todas con cabecera Authorization: Bearer TOKEN):
 *   GET  /salud               prueba de conexión
 *   GET  /respaldo/meta       datos del último respaldo
 *   GET  /respaldo/historial  últimos 5 respaldos
 *   GET  /respaldo[?id=...]   descarga el último (o uno del historial)
 *   PUT  /respaldo            sube un respaldo cifrado
 *   GET  /interpol?...        consulta notificaciones rojas públicas (opcional)
 */
const PARTE = 20 * 1024 * 1024;   // KV admite hasta 25 MiB por valor
const MAX = 95 * 1024 * 1024;     // límite de cuerpo del plan gratuito: 100 MB
const HISTORIAL = 5;

async function iguales(a, b) {
  const e = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest('SHA-256', e.encode(a)), crypto.subtle.digest('SHA-256', e.encode(b))]);
  const u = new Uint8Array(x), v = new Uint8Array(y); let d = 0;
  for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i];
  return d === 0;
}

export default {
  async fetch(req, env) {
    const permitidos = String(env.ORIGEN || '').split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);
    const origen = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': permitidos.includes(origen) ? origen : (permitidos[0] || 'null'),
      'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-N81-Actualizado, X-N81-Dispositivo, X-N81-Version',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin',
    };
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors } });

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (origen && permitidos.length && !permitidos.includes(origen)) return json({ error: 'Origen no permitido: ' + origen }, 403);
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    if (!env.TOKEN || env.TOKEN.length < 24) return json({ error: 'Configura el secreto TOKEN (mínimo 24 caracteres) en el Worker.' }, 500);
    if (!(await iguales(token, env.TOKEN))) return json({ error: 'Token incorrecto' }, 401);

    const url = new URL(req.url), ruta = url.pathname.replace(/\/+$/, '') || '/';

    if (ruta === '/salud') return json({ ok: true, kv: !!env.N81, hora: new Date().toISOString() });

    if (ruta === '/interpol' && req.method === 'GET') {
      const r = await fetch('https://ws-public.interpol.int/notices/v1/red?' + url.searchParams, { headers: { 'Accept': 'application/json', 'User-Agent': 'Mozilla/5.0' } });
      return new Response(await r.text(), { status: r.status, headers: { 'Content-Type': 'application/json', ...cors } });
    }

    if (!env.N81) return json({ error: 'Falta vincular el espacio KV con el nombre N81.' }, 500);
    const meta = await env.N81.get('meta', 'json');

    if (ruta === '/respaldo/meta') return meta ? json({ ...meta, historial: undefined }) : json({ error: 'Sin respaldos' }, 404);
    if (ruta === '/respaldo/historial') return json({ historial: meta?.historial || [] });

    if (ruta === '/respaldo' && req.method === 'GET') {
      if (!meta) return json({ error: 'Sin respaldos' }, 404);
      const id = url.searchParams.get('id') || meta.id;
      const ent = (meta.historial || []).find((h) => h.id === id);
      if (!ent) return json({ error: 'Respaldo no encontrado' }, 404);
      const partes = [];
      for (let i = 0; i < ent.partes; i++) {
        const p = await env.N81.get(`p:${id}:${i}`);
        if (p == null) return json({ error: 'Respaldo incompleto en la nube' }, 500);
        partes.push(p);
      }
      return new Response(partes.join(''), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors } });
    }

    if (ruta === '/respaldo' && req.method === 'PUT') {
      const txt = await req.text();
      if (txt.length > MAX) return json({ error: 'Respaldo demasiado grande para el plan gratuito (máx. 95 MB).' }, 413);
      if (!txt.startsWith('{"tipo":"N81_RESPALDO_CIFRADO_V5"')) return json({ error: 'Solo se aceptan respaldos cifrados de la app.' }, 400);
      const id = Date.now().toString(36);
      const n = Math.ceil(txt.length / PARTE);
      for (let i = 0; i < n; i++) await env.N81.put(`p:${id}:${i}`, txt.slice(i * PARTE, (i + 1) * PARTE));
      const ent = {
        id, partes: n, bytes: txt.length, subido: new Date().toISOString(),
        actualizado: req.headers.get('X-N81-Actualizado') || '',
        dispositivo: req.headers.get('X-N81-Dispositivo') || '',
        version: req.headers.get('X-N81-Version') || '',
      };
      const hist = [ent, ...(meta?.historial || [])];
      for (const viejo of hist.slice(HISTORIAL)) for (let i = 0; i < viejo.partes; i++) await env.N81.delete(`p:${viejo.id}:${i}`);
      await env.N81.put('meta', JSON.stringify({ ...ent, historial: hist.slice(0, HISTORIAL) }));
      return json(ent);
    }

    return json({ error: 'Ruta no encontrada' }, 404);
  },
};
