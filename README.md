# LxSimulator

Simulador 3D interactivo de iluminación escénica en tiempo real. Permite construir un escenario, colgar luminarias (*rigging*), configurar su óptica y programar espectáculos mediante *cues*, efectos y control estilo consola DMX.

El proyecto se rige por [`AGENTS.md`](AGENTS.md) y las definiciones de agente en [`AGENTS/`](AGENTS/).

---

## Stack tecnológico

| Capa | Tecnología |
| :--- | :--- |
| Lenguaje | TypeScript (modo estricto) |
| Motor 3D | Three.js (WebGL2, `ACESFilmicToneMapping`) |
| UI | React + Tailwind CSS (modo oscuro técnico) |
| Estado | Zustand (desacoplado del bucle 3D) |
| Build / Test | Vite + Vitest |

---

## Arranque rápido

```bash
npm install
npm run dev        # servidor de desarrollo (Vite)
npm run build      # typecheck + build de producción
npm run typecheck  # comprobación estricta de tipos
npm test           # suite de pruebas y benchmark de estrés
```

Requisitos: Node.js 20+ y navegador con WebGL2.

---

## Estructura del repositorio

```text
AGENTS.md                     Gobernanza, stack y enrutamiento de agentes
AGENTS/                       Definiciones de los 6 agentes especializados
src/
├── core/                     types.ts (ShowFile), serialization.ts, store.ts
├── engine3d/                 caja escénica, trusses, cámaras, atmósfera, gizmo
│   ├── coordinates.ts        conversión del modelo de datos ↔ mundo 3D
│   ├── stageBuilder.ts       escenario y truss procedural con InstancedMesh
│   ├── cameraRig.ts          OrbitControls y presets de cámara
│   ├── LxViewport.ts         renderer, bucle RAF, niebla, TransformControls
│   └── Viewport3D.tsx        puente React → bucle imperativo
├── fixtures/                 cinemática, catálogo y shaders de haz volumétrico
│   ├── beamShader.ts         ShaderMaterial aditivo (Fresnel, haze, suelo)
│   ├── fixtureGeometry.ts    jerarquía Clamp → Yoke → Head → Lens
│   └── FixtureManager.ts     ciclo de vida, inercia de motor y .dispose()
├── sequencer/                reloj, cues, FX, programador y buffer DMX
│   ├── dmx.ts                conversión 8/16-bit y Uint8Array(512)/universo
│   ├── fxEngine.ts           sine / cosine / triangle / pwm
│   ├── sequencer.ts          transiciones fade/delay/curve y snapshot
│   └── SequencerBridge.tsx   enlace estado ↔ motor 3D ↔ DMX
├── ui/                       consola oscura, paneles colapsables y controles
│   ├── ConsoleUI.tsx         toolbar, layout, import/export JSON
│   ├── components/           Fader, Encoder, ColorPicker
│   └── panels/               BuildPanel, ShowPanel, ProgrammerPanel, CueList
└── tests/                    pruebas unitarias, GPU y benchmark de 64 focos
```

**Regla de aislamiento:** los componentes de `src/ui/` solo leen el estado *objetivo* de Zustand. La interpolación a 60 FPS (motor paso a paso, fades, FX) ocurre dentro de `src/sequencer/` y `src/fixtures/`, sin provocar re-renders de React.

---

## Sistema de coordenadas

Definido por `AGENTS/arquitecto_del_proyecto.md`:

- **Eje X:** ancho del escenario (`-` izquierda / `+` derecha desde el público).
- **Eje Y:** altura desde el suelo del escenario (`0` = suelo).
- **Eje Z:** profundidad (`-` fondo / `+` proscenio o público).
- **Unidades:** metros para posiciones y grados para ángulos en `ShowFile`; la conversión a radianes ocurre únicamente en `src/engine3d/` y `src/fixtures/`.

---

## Formato de archivo `ShowFile`

JSON serializable e independiente de Three.js, validado por `parseShowFile()` (ver [`src/core/types.ts`](src/core/types.ts)):

```json
{
  "version": "1.0.0",
  "stage": {
    "width": 14,
    "depth": 10,
    "height": 8,
    "trusses": [
      { "id": "truss-front", "position": [0, 6.5, 4], "length": 12, "rotation": [0, 0, 0], "profile": "triangle" }
    ]
  },
  "fixtureDefinitions": {
    "beam-230": {
      "type": "moving-head-beam",
      "minBeamAngle": 2, "maxBeamAngle": 8,
      "panRange": 540, "tiltRange": 270,
      "hasColorWheel": true, "hasDimmer": true,
      "hasZoom": true, "hasStrobe": true
    }
  },
  "patch": [
    {
      "id": "fix-01", "definitionId": "beam-230", "trussId": "truss-front",
      "offsetX": -4.0, "offsetY": 0, "offsetZ": 0,
      "universe": 1, "dmxAddress": 1, "mount": "down", "label": "Beam 01"
    }
  ],
  "cues": [
    {
      "id": "cue-1", "name": "Apertura", "number": 1,
      "fadeTime": 2, "delay": 0, "curve": "s-curve",
      "states": { "fix-01": { "dimmer": 0.9, "color": "#00D5FF", "pan": -18, "tilt": 28, "zoom": 4, "strobe": 0 } }
    }
  ],
  "fx": [],
  "atmosphere": { "hazeDensity": 0.35, "ambientIntensity": 0.22 }
}
```

- **`fixtureDefinitions`**: catálogo (`moving-head-beam`, `moving-head-spot`, `moving-head-wash`, `led-bar-blinder`).
- **`patch`**: instancia colgada de un `trussId` (o `null` = suelo) con `offsetX/Y/Z` en metros, universo y dirección DMX 1-based, y `mount` (`down`/`up`).
- **`cues`**: estados parciales por foco con `fadeTime`, `delay` y curva `linear`/`s-curve`.
- **`fx`**: ondas aplicadas sobre `dimmer`, `pan`, `tilt`, `zoom` o `color`, con `size`, `speed` (Hz/BPM) y `phase` de desfase entre focos.

Se puede guardar y cargar desde la barra superior (`Guardar JSON` / `Cargar JSON` o `Ctrl+S`). Si el archivo es inválido se muestra el error de validación sin alterar el show actual.

---

## Uso de la consola

### Modos de trabajo

- **Construcción (*Build / Patch*):** gestionar trusses y parche, editar posiciones XYZ/DMX y arrastrar el foco seleccionado con el gizmo 3D de traslación.
- **Show (*Live / Program*):** visor maximizado, selección simétrica (`odd`, `even`, `wings`, `all`), FX Engine, atmósfera y programación de cues.

Los paneles izquierdo y derecho son colapsables desde los botones `◧` / `◨` de la barra superior.

### Atajos de teclado

| Tecla | Acción |
| :--- | :--- |
| `G` o `Espacio` | **Go** → siguiente cue |
| `L` | **Locate** → selección al 100 %, blanco, apuntando al centro |
| `C` | **Clear** → apagar cues y programador (blackout) |
| `R` | **Record Cue** → grabar el estado actual como nuevo cue |
| `B` | Alternar modo Construcción / Show |
| `1` – `4` | Vistas FOH / Planta / Lateral / Escenario |
| `Ctrl/Cmd + Z` | Undo (historial de cues y ediciones) |
| `Ctrl/Cmd + Shift + Z` | Redo |
| `Ctrl/Cmd + S` | Exportar `ShowFile` a JSON |

### Cámaras y ayudas visuales

`OrbitControls` con amortiguación y límite de polar para no atravesar el suelo. Presets de FOH, Planta (*Top*), Lateral (*Side*) y Escenario hacia público; al orbitar manualmente el preset pasa a `free`. Rejilla métrica, ejes de referencia y aros de selección activables individualmente.

---

## Óptica y rendimiento

- **Jerarquía cinemática estricta:** `Root / Clamp` → `Yoke` (Pan, eje Y local) → `Head` (Tilt, eje X local) → `Lens / Emitter`.
- **Haz volumétrico:** cono truncado con `ShaderMaterial` aditivo que calcula Fresnel para bordes suaves, atenuación inverso-cuadrado suavizada, modulación por `hazeDensity` y niebla exponencial; integrado con `ACESFilmicToneMapping`. El haz se recorta en el instante en que alcanza el suelo para no atravesarlo.
- **Proyección de suelo:** malla aditiva ligera en lugar de decenas de `SpotLight` con sombras.
- **Bajos *draw calls*:** trusses y pliegues del telón con `InstancedMesh`; cuerpo de cada luminaria con geometrías fusionadas (~6–7 draw calls por foco activo).
- **Limpieza GPU:** `disposeObject()` libera geometrías y materiales huérfanos al eliminar focos, trusses o cambiar definiciones; las geometrías compartidas se marcan con `userData.shared` y se liberan solo al destruir el gestor.

### Layout DMX (10 canales por aparato)

| Offset | Canal | Codificación |
| :---: | :--- | :--- |
| 0 | Dimmer | 8-bit (`0..255`) |
| 1–2 | Pan coarse / fine | 16-bit sobre `panRange` |
| 3–4 | Tilt coarse / fine | 16-bit sobre `tiltRange` |
| 5 | Zoom | 8-bit (`0..120°`) |
| 6–8 | Rojo / Verde / Azul | 8-bit cada uno |
| 9 | Strobe | 8-bit (`0..20 Hz`) |

`DmxBuffer` mantiene un `Uint8Array(512)` por universo, listo para envío por Art-Net/sACN sin reescribir las luminarias.

---

## QA y benchmarks

```bash
npm test
```

La suite (`src/tests/`) cubre:

1. **Benchmark de estrés:** 64 cabezas móviles con Pan/Tilt y cambios de color simultáneos, 600 frames simulados; coste CPU medio y máximo por frame < 16.6 ms, < 450 draw calls y verificación de que ningún haz atraviesa el suelo.
2. **Gestión de memoria GPU:** `.dispose()` de geometrías/materiales únicos al eliminar focos, pools y trusses, conservando las geometrías compartidas.
3. **Lógica:** round-trip exacto de grados ↔ DMX 8/16-bit, layout de canales, anclajes y snap points, ondas FX y desfases, fades con `delay`/curvas, Undo/Redo y serialización/carga de `ShowFile` (posiciones, cues, FX y atmósfera).

> Nota: la medición de FPS reales depende del GPU/navegador; el benchmark automatizado valida el coste CPU y el número de draw calls, que son los cuellos de botella controlables desde el código.

---

## Gobernanza y control de versiones

Consultar [`AGENTS.md`](AGENTS.md) para las reglas completas: ningún agente modifica la arquitectura ni publica cambios sin aprobación explícita; las operaciones `git add`, `git commit` y `git push` requieren autorización previa y los mensajes siguen *Conventional Commits*.

Historial de hitos:

1. `feat(core,engine3d): scaffold show model and 3D stage with procedural rigging`
2. `feat(fixtures): add moving-head kinematics and volumetric beam shader`
3. `feat(console,ui): add cue sequencer, FX engine, DMX buffer and dark console UI`
4. `test(qa): add 64-fixture stress benchmark, DMX/dispose tests and fixture fixes`
