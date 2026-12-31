# Cenit

Panel personal para organizar el año: tareas, calendario, metas, hábitos, finanzas, trabajos, notas y archivos. Funciona en computadora y celular, con acceso mediante Google.

**Ábrelo aquí:** https://patch-pe.github.io/cenit/

## Dos formas de usarlo

- **En línea, desde GitHub Pages:** funciona sin servidor ni registro. Todo se guarda solo en el navegador de cada persona. No pasa de un equipo a otro, salvo con una copia desde Ajustes.
- **Con servidor propio:** añade el acceso con Google y los mismos datos en todos tus equipos. Hecho con Node.js 20 o superior, sin dependencias.

## Con servidor

```
npm run local
```

Se abre en http://localhost:4200. Para conectar Google y publicarlo, sigue la [guía](LEEME.md).

Con servidor, los datos de cada persona se guardan fuera de esta carpeta. En ningún caso forman parte del repositorio.

## Créditos de diseño

El código de los componentes está hecho desde cero, inspirado en diseños de @shaigexp (reloj solar), Sean Galt (subida con progreso), @guanmo_ai (figuras de luz), Maksym Kunytsia (calendario con espiral), Jacob ZhaZha (hoja del día), @Ethanm876 (contador de agua, números de puntos y carpeta), Himanshu Hingorani (carpeta) y @sahariarsajibux (regla de luz).
