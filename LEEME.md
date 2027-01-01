# Cenit

Tu panel personal: tareas, calendario, metas, hábitos, plan del año, finanzas, trabajos, notas y archivos. Funciona en computadora y celular.

## Usarlo en esta computadora

Haz doble clic en `Iniciar Cenit.bat` y se abre http://localhost:4200. Deja abierta la ventana negra mientras lo uses.

Tus datos quedan en `C:\Users\TU_USUARIO\cenit-datos`, fuera de esta carpeta. Cada día que haces cambios se guarda una copia; se conservan las últimas 14.

## Conectar el registro con Google

1. En https://console.cloud.google.com crea un proyecto. En **Google Auth Platform** pon el nombre de la app y tu correo.
2. En **Clientes**, crea un cliente de tipo **Aplicación web**.
3. En **Orígenes autorizados de JavaScript** agrega `http://localhost`, `http://localhost:4200` y la dirección de tu web, por ejemplo `https://cenit.tudominio.com`.
4. Copia el **ID de cliente** (termina en `.apps.googleusercontent.com`). El secreto no hace falta.
5. En **Público**, pasa la app a producción para que entre cualquier cuenta de Google. No cuentes con el modo de prueba para cerrar Cenit: según Google, esa lista no se aplica a las webs que solo usan el botón de entrar. Para limitar quién entra, usa `CORREOS_PERMITIDOS`.

El ID del proyecto Cenit ya está puesto en `Iniciar Cenit.bat`. Si creas otro cliente, cámbialo ahí, después de `GOOGLE_CLIENT_ID=`.

La cuenta de esta computadora y tu cuenta de Google son distintas. Para pasar lo que ya anotaste: **Ajustes > Descargar copia**, entra con Google y usa **Restaurar copia**. Los archivos subidos no van en la copia.

## Publicarlo en Hostinger

1. En hPanel crea un sitio de tipo **Node.js** y sube `cenit-hostinger.zip`.
2. Archivo de inicio: `server.js`. Versión de Node: 20 o superior. No hay nada que compilar.
3. Agrega estas variables de entorno:

| Variable | Para qué |
|---|---|
| `GOOGLE_CLIENT_ID` | El ID del paso anterior. Obligatoria |
| `CORREOS_PERMITIDOS` | Opcional. Correos que pueden entrar, separados por coma. Vacía: entra cualquiera con Google |
| `CONTACTO` | Correo que se muestra en `/privacidad`. Ponlo antes de abrir Cenit a otras personas |
| `ESPACIO_GB` | Opcional. Espacio máximo para todas las cuentas juntas. Si no la pones, 10 GB |
| `MUDADO_A` | Opcional. Si Cenit cambió de dirección, ponla aquí en la instalación vieja: redirige a la nueva y deja de aceptar cambios |
| `DATA_DIR` | Opcional. Carpeta de los datos. Si no la pones, usa `cenit-datos` en tu carpeta personal, fuera de la app, para que actualizar no la borre |

La página de privacidad está en `/privacidad` (`paginas/privacidad.html`). Si cambias qué datos guarda Cenit, actualízala.

Para volver a cerrar Cenit, pon los correos que pueden entrar en `CORREOS_PERMITIDOS`. Quien ya tenga la sesión abierta sigue dentro hasta que venza, 30 días como máximo.

Usa siempre `https`. Descarga de vez en cuando la carpeta de datos completa: ahí están también los archivos.

## Límites que conviene saber

- Los avisos a la hora de cada tarea solo suenan con Cenit abierto.
- No se conecta con bancos: los movimientos los anotas tú o los registras desde un pago fijo.
- Cambiar la moneda cambia el símbolo, no convierte los montos.
- 25 MB por archivo y 500 MB por persona. Al llegar a `ESPACIO_GB` no se aceptan más archivos ni cuentas nuevas.
- Quien administra el servidor puede leer los datos guardados; no van cifrados.

## Cambiarlo

- `public/css/tema.css`: colores, letras y curvas.
- `public/js/areas.js`: áreas de vida, su color y su figura.
- `public/js/fichas.js`: formularios y categorías.
- `npm run componentes`: trae la última versión de tus componentes de `../componentes`.
- `npm test`: comprueba las cuentas de dinero, metas, hábitos y fechas.
