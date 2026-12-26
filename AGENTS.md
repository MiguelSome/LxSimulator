# AGENTS.md — Guía Maestra de Orquestación

Este archivo define la arquitectura global, las convenciones del repositorio y las reglas de delegación entre los agentes especializados ubicados en la carpeta `/AGENTS`.

## 1. Visión General del Proyecto
Simulador 3D interactivo de iluminación escénica en tiempo real. Permite construir un escenario, colgar luminarias (*rigging*), configurar sus propiedades ópticas y programar espectáculos mediante *cues*, efectos y control estilo consola DMX.

## 2. Gobernanza, Toma de Decisiones y Control de Versiones (OBLIGATORIO)

> **REGLA DE ORO:** Ningún agente tiene autonomía para alterar la arquitectura del proyecto ni publicar cambios en el repositorio sin aprobación explícita del usuario.

### 2.1 Consulta previa ante decisiones importantes
Antes de ejecutar cualquiera de las siguientes acciones, el agente **debe detenerse, explicar las opciones/impacto y esperar confirmación**:
* Instalar, actualizar o eliminar paquetes y dependencias (`npm install`, etc.).
* Modificar el esquema central de datos (`src/core/types.ts`) o el sistema de coordenadas 3D.
* Crear, mover o eliminar directorios raíz o archivos de configuración.
* Cambiar decisiones de diseño UI/UX o añadir funcionalidades no solicitadas en la tarea actual.
* Ante cualquier ambigüedad en los requisitos, preguntar antes de escribir código.

### 2.2 Flujo de trabajo con Git y GitHub
El proyecto se versiona de forma incremental en GitHub bajo supervisión directa del usuario:
* **Prohibición de ejecución autónoma:** Ningún agente ejecutará `git commit`, `git push`, `git reset`, `git merge` ni creará/borrará ramas por su cuenta.
* **Protocolo de cierre de tarea:** Al finalizar un hito o bloque de trabajo, el agente debe:
  1. Verificar el estado limpio del código (sin errores de compilación ni archivos temporales).
  2. Listar los archivos modificados/creados.
  3. Proponer un mensaje de commit claro siguiendo *Conventional Commits* (ej. `feat(optics): add pan/tilt yoke kinematics`).
  4. **Pedir permiso explícito** al usuario antes de ejecutar los comandos `git add`, `git commit` y `git push`.

## 3. Stack Tecnológico Oficial
- **Lenguaje:** TypeScript (modo estricto activado).
- **Motor 3D:** Three.js (con soporte WebGL2 / WebGPU).
- **Framework UI:** React + Tailwind CSS (interfaz en modo oscuro técnico).
- **Gestión de Estado:** Zustand (estado desacoplado de React y del bucle de renderizado 3D).
- **Build & Testing:** Vite + Vitest.

## 4. Estructura de Carpetas del Repositorio
Todo agente debe respetar esta distribución de archivos para evitar colisiones:

```text
/
├── AGENTS.md                  # Este archivo (reglas globales y enrutamiento)
├── AGENTS/                    # Definiciones de agentes especializados
│   ├── 00-architect.md
│   ├── 01-stage-3d.md
│   ├── 02-lighting-optics.md
│   ├── 03-console-sequencer.md
│   ├── 04-ui-designer.md
│   └── 05-qa-performance.md
└── src/
    ├── core/                  # Modelos de datos, tipos, serialización JSON (00-architect)
    ├── engine3d/              # Escenario, trusses, cámaras y atmósfera (01-stage-3d)
    ├── fixtures/              # Cinemática de focos, óptica y shaders (02-lighting-optics)
    ├── sequencer/             # Cues, FX engine, reloj y buffer DMX (03-console-sequencer)
    ├── ui/                    # Paneles, encoders, gizmos y atajos (04-ui-designer)
    └── tests/                 # Benchmarks y pruebas unitarias (05-qa-performance)
```

## 5. Tabla de Enrutamiento (Cuándo invocar a cada agente)

| Tipo de Tarea / Solicitud del Usuario | Agente Responsable | Archivos / Carpetas Permitidos |
| :--- | :--- | :--- |
| Crear/modificar el formato del archivo de show, añadir propiedades globales o estructurar módulos. | `AGENTS/00-architect.md` | `src/core/**`, `AGENTS.md` |
| Modificar el tamaño del escenario, añadir *trusses*, tarimas, cámaras o niebla ambiental. | `AGENTS/01-stage-3d.md` | `src/engine3d/**` |
| Crear nuevos tipos de focos, ajustar *Pan/Tilt*, mejorar el haz volumétrico, gobos o *strobe*. | `AGENTS/02-lighting-optics.md` | `src/fixtures/**` |
| Implementar *cues*, tiempos de *fade*, efectos de movimiento/dimmer (FX) o canales DMX/Art-Net. | `AGENTS/03-console-sequencer.md` | `src/sequencer/**` |
| Diseñar botones, *faders*, *encoders*, selectores de color, modo Construcción/Show o atajos. | `AGENTS/04-ui-designer.md` | `src/ui/**` |
| Optimizar FPS, corregir fugas de memoria WebGL, crear escenas de estrés o tests unitarios. | `AGENTS/05-qa-performance.md` | `src/tests/**` (y auditoría global) |

## 6. Protocolo de Trabajo Multi-Agente (Handoff)
1. **Regla de Contrato Primero:** Si una nueva funcionalidad requiere nuevos campos en el estado global (ej. añadir soporte para *gobos* o *prismas*), **siempre** debe intervenir primero `00-architect` para actualizar las interfaces en `src/core/` antes de que `02-lighting-optics` o `04-ui-designer` escriban código.
2. **Aislamiento de Bucle 3D:** Los componentes en `src/ui/` nunca deben suscribirse a cambios que ocurran a 60 FPS (como el movimiento continuo de un efecto *sine* en *Pan/Tilt*). La UI lee el estado objetivo y el motor 3D interpola internamente.
3. **Verificación de Cierre:** Antes de dar por terminada una *feature* compleja, ejecutar las comprobaciones definidas en `05-qa-performance.md` (compilación TypeScript sin errores, limpieza de recursos `.dispose()` y estabilidad de FPS).

## 7. Hoja de Ruta Inicial (Sprints Sugeridos)
- **Fase 1 (Esqueleto):** `00-architect` define `ShowFile` + `01-stage-3d` levanta la caja escénica y un *truss* frontal.
- **Fase 2 (Primera Luz):** `02-lighting-optics` crea la primera cabeza móvil con haz volumétrico, *Pan/Tilt* y color RGB.
- **Fase 3 (Control):** `04-ui-designer` añade los controles básicos en pantalla y `03-console-sequencer` implementa *Locate*, *Clear* y grabación de 3 *cues*.
- **Fase 4 (Escala y Pulido):** `03-console-sequencer` añade el motor de ondas (FX) + `05-qa-performance` valida la escena con 64 focos simultáneos.
