# Notaría 81 · Sistema de Prevención PLA/FT (UAFE) — v5

Esta app funciona entera en GitHub Pages, sin servidor ni mensualidades. Opcionalmente puedes agregar una "nube" gratuita en Cloudflare para sincronizar varios equipos.

---

## 1. Qué contiene este paquete

```
index.html                         La app completa
manifest.webmanifest, sw.js        Para instalarla como app y abrirla sin internet
iconos/                            Íconos de la app
vendor/xlsx.full.min.js            Librería de Excel (la Action la sube a la versión 0.20.3)
listas/                            (vacía al inicio) Aquí la Action publica OFAC y ONU cada día
.github/workflows/actualizar-listas.yml   Tarea automática diaria de GitHub
.nojekyll                          Evita que GitHub procese los archivos
worker/worker.js, wrangler.toml    (Opcional) Nube cifrada en Cloudflare
LEEME.md                           Esta guía
```

## 2. Dónde se guardan los datos

| Qué | Dónde | ¿Cifrado? |
|---|---|---|
| Trámites, clientes, DD, ROS, RESU, NO ROS, capacitaciones, bitácora | Navegador → IndexedDB `notaria81_pla` → `kv/bdc` | Sí, AES-256 con tu clave |
| Fotos, PDF, capturas de los portales | IndexedDB → `archivos` | Sí |
| Listas OFAC y ONU | IndexedDB → `listas` (copia de `listas/` del repositorio) | No (son públicas) |
| Respaldo descargado | Archivo `.n81` | Sí, con la clave del equipo cuando se hizo |
| Nube (opcional) | Tu Cloudflare KV | Sí, el servidor solo recibe el `.n81` |
| Código de la app | Tu repositorio de GitHub (público) | No contiene ningún dato de clientes |

**La clave no se guarda en ningún lado.** Si la olvidas, nadie puede abrir los datos, ni los respaldos. Escríbela y guárdala en un sobre cerrado en la caja fuerte de la notaría.

**Nunca subas a GitHub un respaldo, un índice del CJ ni capturas.** El repositorio es público.

---

## 3. Publicar en GitHub (una sola vez, unos 15 minutos)

> Recomendación: usa una cuenta de GitHub **solo para esta app** (por ejemplo `notaria81-pla`). Todas las páginas de una misma cuenta comparten el almacenamiento del navegador.

### 3.1 Subir los archivos
1. Entra a tu repositorio (o crea uno nuevo, **público**, con cualquier nombre, por ejemplo `pla`).
2. **Add file → Upload files** → arrastra: `index.html`, `manifest.webmanifest`, `sw.js`, `LEEME.md`, `.nojekyll` y las carpetas `iconos`, `vendor` y `worker`. Pulsa **Commit changes**.
   - Si tu repositorio ya tenía la versión anterior, reemplaza `index.html`. Los datos de esa versión **se migran solos** la primera vez que abras la nueva en el mismo navegador y quedan cifrados.
3. La Action (las carpetas que empiezan con punto a veces no se ven al arrastrar):
   **Add file → Create new file** → en el nombre escribe exactamente
   `.github/workflows/actualizar-listas.yml` → pega el contenido del archivo → **Commit changes**.

### 3.2 Permitir que la Action guarde las listas
**Settings → Actions → General → Workflow permissions →** marca **Read and write permissions** → **Save**.

### 3.3 Ejecutarla la primera vez
**Actions →** "Actualizar listas OFAC y ONU" **→ Run workflow**. En 1 o 2 minutos debe quedar en verde, y verás la carpeta `listas/` con `sdn.csv`, `alt.csv`, `onu.xml` y `meta.json`. Desde ahí se ejecuta sola todos los días a las 06:23 (hora de Ecuador).
- Si GitHub la pausa por 60 días sin actividad, entra a **Actions** y pulsa **Enable workflow**.

### 3.4 Activar la página
**Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save.**
Tu app queda en `https://TU-USUARIO.github.io/TU-REPOSITORIO/`.

### 3.5 Primer ingreso
1. Ábrela en **Chrome o Edge** (en el computador principal de la notaría).
2. Crea tu clave (mínimo 8 caracteres).
3. **Configuración** → completa el nombre del notario(a), el oficial de cumplimiento y el **código de registro UAFE** → **Guardar configuración**.
4. Instálala como app: en Chrome, el ícono ⊕ de la barra de direcciones → **Instalar**. En el iPhone: Safari → Compartir → **Agregar a inicio**. **En el iPhone esto es obligatorio**: si no la instalas, Safari borra los datos después de 7 días sin uso.

---

## 4. Nube opcional en Cloudflare (gratis): para usar PC + celular y tener copia externa

El Worker solo guarda el respaldo **cifrado** (rechaza cualquier otra cosa). Guarda los 5 últimos.

1. Crea una cuenta en **dash.cloudflare.com** (gratis, no pide tarjeta para esto).
2. **Storage & Databases → KV → Create** → nombre `n81` → **Create**.
3. **Compute (Workers) → Workers & Pages → Create → Create Worker (Start with Hello World)** → nombre `n81-nube` → **Deploy**.
4. **Edit code** → borra todo y pega el contenido de `worker/worker.js` → **Deploy**.
5. En el Worker → **Settings → Bindings → Add → KV namespace** → *Variable name* `N81` → elige `n81` → **Deploy/Save**.
6. **Settings → Variables and Secrets → Add**:
   - `ORIGEN` (tipo Text) = `https://TU-USUARIO.github.io` (sin la ruta del repositorio, sin `/` al final).
   - `TOKEN` (tipo **Secret**) = una cadena larga aleatoria. Para generarla, abre la consola del navegador (F12) y escribe `crypto.randomUUID()+crypto.randomUUID()`. Cópiala.
7. Copia la URL del Worker (`https://n81-nube.TU-CUENTA.workers.dev`).
8. En la app: **Configuración → Sincronización en la nube** → pega la URL y el TOKEN → **Probar conexión** → **Subir ahora**.

**Segundo equipo (celular u otra PC):** abre la app → crea una clave (usa **la misma** para no confundirte) → Configuración → pega la URL y el TOKEN → **Descargar de la nube y reemplazar** → te pedirá la clave del equipo que subió los datos.

Reglas para no perder cambios:
- Trabaja en **un equipo a la vez**. La app sube los cambios cada 5 minutos y al bloquearse.
- Al abrir otro equipo, si hay datos más nuevos en la nube, la página de Inicio te avisa con un botón para descargarlos.
- El plan gratuito de KV permite unas 1 000 escrituras al día. Alcanza de sobra para una notaría.

**INTERPOL vía Worker (opcional):** INTERPOL suele bloquear consultas hechas desde una página web. Marca "Consultar INTERPOL a través del Worker" para intentarlo por Cloudflare. Si INTERPOL también bloquea a Cloudflare, la fuente queda como "Pendiente manual" y la registras a mano.

---

## 5. Consultas en portales del gobierno (consulta asistida)

Ninguna página web puede consultar estos portales de forma automática: tienen captcha y no permiten lecturas desde otros sitios. Saltarse un captcha no es técnica ni legalmente correcto. La app hace todo lo demás:

1. En la ficha de la persona pulsa **Abrir portal**. La cédula o el RUC quedan copiados.
2. Pega, resuelve el captcha y consulta.
3. Toma una captura de pantalla del resultado. En el celular sirve una foto de la pantalla.
4. En la app pulsa **Registrar resultado** → *Sin registros / Con registros / Dudoso*, escribe el detalle y adjunta la captura.
5. Queda guardado (cifrado) con fecha, hora y usuario, se recalcula el riesgo y la captura sale como anexo en el **Informe PDF**.

| Fuente | Qué buscar | Qué registrar |
|---|---|---|
| Fiscalía (SIAF, noticias del delito) | Cédula | Número de noticias y delito; si hay lavado, narcotráfico, peculado, etc. → "Con registros" |
| Función Judicial (e-SATJE) | Cédula / nombre como procesado | Número de juicio, materia, estado |
| Antecedentes penales (Ministerio del Interior) | Cédula | El certificado: "no registra" o el detalle |
| SRI (catastro RUC) | RUC / cédula | Estado del RUC (activo, suspendido, pasivo), actividad |
| Supercías | RUC o nombre de la compañía | Situación legal, socios/accionistas (beneficiario final) |
| SERCOP | RUC | Si es contratista incumplido |
| Contraloría | Nombre / cédula | Glosas, responsabilidades |
| PEP | Declaración del cliente | Sí/No, cargo, institución o relación con el PEP |
| Prensa | Abre la búsqueda en Google Noticias | Solo noticias de delitos que se puedan relacionar con la persona |

**OFAC y ONU** se revisan solas contra las listas que publica la Action. Una "posible coincidencia" por nombre **no es positiva** hasta que la compares con la fecha de nacimiento, la nacionalidad y el documento. Usa **Falso positivo** (con el sustento) o **Confirmar**.

---

## 6. Rutina de cumplimiento

**Cada trámite ≥ USD 10 000:** carga el índice → Debida diligencia → **Investigar** → completa los portales → registra la forma de pago y el origen de fondos → Informe PDF.

**Cada mes (antes del día 15):** abre **Cumplimiento UAFE**. Ahí se ve todo:
- **RESU** del mes anterior: *Reportes → RESU → Exportar Excel* → súbelo a SISLAFT → anota el comprobante → *Marcar como reportado*. Compara las columnas con la plantilla oficial vigente de SISLAFT y ajústalas si cambió.
- **NO ROS**: si ese mes no enviaste ningún ROS, regístralo en SISLAFT y anota el comprobante en *Registro NO ROS*.
- Carga los índices del Consejo de la Judicatura del mes.

**Cada vez que haya señales:** *Reportes ROS* → crea la ficha → el Oficial decide → **ENVIADO** (con el comprobante SISLAFT) o **DESCARTADO** (con el análisis). Así queda constancia de la decisión. El plazo se cuenta en días hábiles, sin fines de semana ni feriados.

**Cada año:** registra las capacitaciones y la revisión de la matriz de riesgo en *Cumplimiento*. Actualiza las jurisdicciones GAFI tras cada plenario y los feriados trasladados por decreto en *Configuración*.

**Cada semana:** descarga un respaldo `.n81` (o deja que la nube lo haga) y guárdalo fuera del equipo.

---

## 7. Normativa que debes confirmar (la app es una herramienta, no asesoría legal)

- Resolución **UAFE-DG-2026-0007** (vigente desde el 29/04/2026): ROS, NO ROS y alertas tempranas. Verifica el término del ROS (la app trae 4 días hábiles) y el plazo del NO ROS (la app trae el día 15), y ajústalos en *Configuración → Parámetros*.
- Umbral del RESU (USD 10 000) y su plazo (día 15 del mes siguiente).
- El plazo de conservación de documentos. El texto que sale en los informes se edita en Configuración.
- Feriados: la app calcula los nacionales nominales, Carnaval y Viernes Santo. Los traslados que decrete el Gobierno cada año se agregan o se quitan en Configuración.

---

## 8. Solución de problemas

| Problema | Solución |
|---|---|
| "La app ya está abierta en otra pestaña" | Cierra las otras pestañas o ventanas de la app. Es a propósito: dos pestañas se sobrescriben. |
| Listas "No cargada" | Revisa en GitHub → Actions que la última ejecución esté en verde. Plan B: botones 1 y 2 en Configuración. |
| No importa Excel | Verifica que exista `vendor/xlsx.full.min.js` en el repositorio. |
| El respaldo pide clave | Usa la clave que tenía el equipo cuando se creó ese respaldo. |
| Olvidé la clave | No hay recuperación. Si otro equipo o la nube tiene los datos, descárgalos allí. Si no, *Olvidé mi clave → Borrar este equipo* y restaura un respaldo cuya clave sí recuerdes. |
| Cambié el dominio de la página | Los datos no se mueven solos: descarga el respaldo en la dirección vieja y restáuralo en la nueva. |
| Modo incógnito | No lo uses: al cerrar la ventana se borra todo. |
