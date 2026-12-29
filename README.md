# Portafolio de Pedro Molina

Portafolio personal de Pedro Alejandro Molina Ortiz, desarrollador full-stack: https://pedrodevpy.vercel.app

Es un sitio estático en HTML, CSS y JavaScript, sin dependencias ni paso de compilación. Vercel lo publica desde `main`.

## Verlo en local

```bash
python3 -m http.server 8000
```

Luego abre http://localhost:8000.

## Dónde está cada cosa

| Ruta | Contenido |
|---|---|
| `index.html` | La página completa, con los textos en español |
| `assets/js/i18n.js` | La traducción al inglés; cada clave corresponde a un `data-i18n` del HTML |
| `assets/js/main.js` | Tema, idioma, menú móvil y animaciones al hacer scroll |
| `assets/js/splitflap.js` | Animación split-flap de los titulares |
| `assets/css/main.css` | Estilos |
| `assets/pdf/` | Hoja de vida en español y en inglés |
| `DESIGN.md` | Guía visual |

Al cambiar un texto en `index.html`, actualiza también su clave en `i18n.js`.

## Créditos

Basado originalmente en [Escape Velocity](https://html5up.net/escape-velocity) de HTML5 UP, con licencia CCA 3.0 (ver `LICENSE.txt`). Iconos de Font Awesome.
