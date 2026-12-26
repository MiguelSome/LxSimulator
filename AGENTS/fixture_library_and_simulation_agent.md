# Agente: Biblioteca de luminarias y simulación de fixtures

## Objetivo

Implementar en la aplicación una **biblioteca extensible de luminarias de espectáculo** y un sistema de simulación que reproduzca de forma coherente cómo se comporta cada tipo de foco.

La biblioteca no debe ser una lista estática de nombres. Cada luminaria debe tener un perfil estructurado que describa:

- Su tipo óptico y su uso habitual.
- Sus modos de funcionamiento y modos DMX.
- Los atributos que controla (intensidad, color, Pan/Tilt, zoom, foco, iris, gobos, shutter, píxeles, etc.).
- La relación entre los atributos y los canales/valores DMX.
- Las capacidades reales del modelo.
- Cómo debe representarse y comportarse en la simulación.

**No inventar especificaciones DMX de modelos concretos.** Cuando no haya documentación fiable o un archivo GDTF válido, marcar el perfil como incompleto/no verificado y permitir usar un perfil genérico claramente identificado.

---

## 1. Alcance funcional

Crear estos módulos, integrados con la arquitectura existente:

1. **Fixture Library**: catálogo de fabricantes, modelos, familias y perfiles.
2. **Fixture Editor**: consulta y edición de perfiles, modos y atributos.
3. **Fixture Instance**: instancia concreta de un modelo añadida a un show o venue.
4. **DMX Patch**: universo, dirección inicial, modo DMX y asignación de canales.
5. **Fixture Simulator**: motor que convierte los valores de control/DMX en un resultado visual.
6. **GDTF Importer**: importar perfiles GDTF cuando sea posible.
7. **Profile Validation**: detectar perfiles incompletos, solapamientos, rangos inválidos y modos incompatibles.

Mantener separadas la definición del modelo (perfil) y cada unidad física colocada en un escenario.

---

## 2. Catálogo inicial de luminarias

Usar esta lista como **catálogo inicial de modelos a investigar e incorporar**, no como afirmación de que todos los modelos tengan un perfil DMX ya disponible. Añadir fabricante, modelo exacto, familia, categoría, estado de verificación y fuentes.

### 2.1 Moving heads Beam

- Claypaky Sharpy
- Claypaky Xtylos
- Robe MegaPointe (híbrido; incluir también en Hybrid)
- Martin MAC Viper Beam, si se dispone de perfil/documentación exactos
- Ayrton Diablo (clasificar según la versión concreta; no asumir que es Beam puro)

### 2.2 Moving heads Spot / Profile

- Robe BMFL Spot
- Martin MAC Viper Profile
- Martin MAC Quantum Profile
- Chauvet Professional Maverick Force (especificar el modelo/variante exactos)
- High End Systems SolaSpot (especificar variante)
- Claypaky Mythos 2 (híbrido; incluir también en Hybrid)
- ETC Source Four LED Series 3 (perfil estático, no moving head)

### 2.3 Moving heads Wash

- Robe Robin LEDWash (especificar modelo exacto)
- Robe Spiider
- Robe LEDBeam 150 (clasificar según su comportamiento y variante)
- Martin MAC Aura / Aura XB (especificar variante)
- Chauvet Professional Rogue R2X Wash
- Ayrton MagicPanel (pixel/matrix; también en Pixel)

### 2.4 Híbridos

- Robe Pointe
- Robe MegaPointe
- Claypaky Mythos 2
- Martin MAC Axiom (especificar variante)
- Ayrton Perseo (especificar variante)
- Elation Proteus Hybrid (especificar variante)

### 2.5 LED PAR y wash estáticos

- ETC ColorSource PAR
- ETC ColorSource Spot
- ETC fos/4 (especificar modelo)
- Chauvet COLORado (la familia requiere seleccionar modelo exacto)
- Elation SixPar (especificar variante)
- ADJ Encore (especificar modelo)
- Martin RUSH PAR (especificar modelo)

### 2.6 Barras, tubos y matrices LED

- GLP impression X4 Bar (especificar variante)
- Ayrton MagicBlade (especificar variante)
- Chauvet COLORado Batten (especificar variante)
- Robe Tetra (especificar variante)
- Astera Titan Tube
- Astera Helios Tube
- ACME Pixel Line (especificar variante)

### 2.7 Strobe y Blinder

- GLP JDC1
- Chauvet Color STRIKE M
- Martin Atomic 3000 LED
- Elation Protron 3K
- Portman P2 EVO
- Chauvet Strike Array (especificar variante)

### 2.8 Teatro y seguimiento

- ETC Source Four (halógeno; puede ser dispositivo no-DMX o controlado mediante dimmer externo)
- ETC Source Four LED Series 3
- ETC ColorSource Spot
- Robert Juliat Lancelot
- Robert Juliat Roxie
- Robert Juliat Arthur
- Robe DL7S

Los followspots manuales deben poder aparecer en el plano/simulación como fuentes de luz, pero no se debe asumir que todos tienen control DMX. Distinguir control manual, remoto y DMX.

### 2.9 Efectos atmosféricos y dispositivos especiales

- Look Solutions Viper NT
- Look Solutions Unique
- MDG ATMe

Representarlos como dispositivos de efectos, no como luminarias convencionales. Sus parámetros (por ejemplo, salida, ventilador, calentamiento) no deben tratarse como atributos de color o Pan/Tilt.

---

## 3. Clasificación óptica: qué significa cada tipo y cómo simularlo

La categoría comercial del fabricante y el comportamiento óptico real deben ser campos distintos. Un mismo aparato puede ser híbrido o tener varios modos de personalidad.

### Beam

**Comportamiento:** haz estrecho, concentrado y muy visible en atmósfera con humo/hazer. Normalmente produce un cono definido y un spot pequeño.

**Simulación:**
- Cono estrecho y bordes relativamente definidos.
- Diámetro del haz controlado por apertura/zoom si existe.
- Intensidad y color afectan al haz.
- Gobos/prismas, si existen, modifican el patrón o multiplican el haz.
- Pan/Tilt orientan el cono.
- La visibilidad volumétrica depende de una opción global de atmósfera/haze; no dibujar humo por defecto.

### Spot / Profile

**Comportamiento:** haz proyectado y controlable, adecuado para recortar, enfocar y proyectar gobos. Puede incluir cuchillas de framing, iris, zoom y foco.

**Simulación:**
- Cono o volumen de luz con borde más definido que un wash.
- Zoom cambia el ángulo de apertura.
- Focus afecta a la nitidez del borde/patrón.
- Iris modifica el diámetro.
- Gobo selecciona una textura/proyección; rotación de gobo gira el patrón.
- Framing shutters/blades recortan el haz cuando el perfil del aparato los define.
- No simular cuchillas si el modelo no las tiene.

### Wash

**Comportamiento:** luz amplia, suave y uniforme, para bañar superficies o artistas.

**Simulación:**
- Haz ancho con transición suave de bordes.
- Zoom modifica el ángulo y diámetro.
- Color se aplica al campo iluminado.
- No mostrar gobos/framing salvo que el modelo tenga esas funciones.
- Las lentes o zonas de emisión pueden representarse de forma simplificada, sin inventar prestaciones.

### Hybrid

**Comportamiento:** aparato con más de una personalidad óptica (por ejemplo Beam, Spot y/o Wash), según su diseño y/o modo DMX.

**Simulación:**
- El comportamiento depende del modelo y del modo/función seleccionada.
- No asumir que todos los híbridos ofrecen las mismas tres funciones.
- Si el aparato ofrece zoom continuo, representarlo de forma continua; si usa posiciones o mecanismos discretos, respetar el perfil.
- Mantener gobos, prismas, iris, frost y foco solo cuando estén documentados.

### PAR / Fresnel / Cyc / Softlight

- **PAR:** campo de luz generalmente amplio o medio, con forma y ángulo dependientes de óptica/modelo; no asumir zoom motorizado.
- **Fresnel:** campo suave, normalmente con centro más intenso y caída gradual; zoom/beam angle si existe.
- **Cyc:** baño amplio y uniforme de una superficie vertical; simular distribución sobre el ciclorama, no un cono puntual.
- **Softlight:** campo difuso y amplio para iluminación uniforme.

### Pixel bar / Matrix / Tube

**Comportamiento:** varios emisores o segmentos que pueden controlarse individualmente o por grupos.

**Simulación:**
- Representar la geometría real: segmentos, píxeles, filas/columnas o zonas.
- Respetar el número de píxeles/segmentos y el orden de direccionamiento del perfil.
- Soportar control por píxel, por grupo y/o global según el modo DMX.
- No reducir una matriz a un único color si el modo permite control individual.
- Efectos de chase y animación deben usar la distribución real de píxeles.

### Strobe / Blinder

- **Strobe:** destellos con frecuencia/duración/intensidad según el perfil; la simulación debe animar el parpadeo sin bloquear la interfaz.
- **Blinder:** fuente frontal intensa, normalmente amplia; simular emisión y dirección/área de cobertura.
- Un híbrido strobe/wash debe exponer ambas funciones cuando el aparato las soporte.

### Followspot

- Fuente de haz controlada manualmente o remotamente, normalmente dirigida a un objetivo/artista.
- Permitir posición/dirección manual en la simulación.
- Si no hay Pan/Tilt DMX, no crear canales ficticios.
- Distinguir intensidad, iris, color y shutter según el modelo real.

### Atmospheric effects

- Hazer/fogger: afectan a la visibilidad de los haces en la escena mediante un parámetro de densidad atmosférica.
- Simular el efecto visual de la atmósfera como capa global o volumen ambiental, no como un haz de luz.
- Los parámetros DMX reales del dispositivo se documentan aparte.

---

## 4. Modelo de datos recomendado

Adaptar nombres y tipos a las convenciones del proyecto. Como mínimo, definir entidades equivalentes a:

### Manufacturer

- `id`
- `name`
- `website`
- `supportUrl`

### FixtureModel

- `id`
- `manufacturerId`
- `modelName`
- `revision` o `variant`
- `fixtureCategory` (beam, spot, wash, hybrid, par, pixel, strobe, blinder, followspot, effect, etc.)
- `opticalBehavior` (beam, spot, wash, profile, flood, cyc, pixel, strobe, followspot, atmospheric, mixed)
- `description`
- `physicalDimensions` y `weight` si se conocen
- `sourceReferences[]`
- `verificationStatus` (`verified`, `partially_verified`, `generic`, `unverified`)

### FixtureMode

Cada modelo puede tener varios modos DMX.

- `id`
- `fixtureModelId`
- `modeName`
- `dmxFootprint`
- `channelDefinitions[]`
- `pixelMapping` cuando corresponda
- `modeNotes`

No mezclar modos DMX distintos del mismo aparato. El patch debe seleccionar exactamente uno.

### ChannelDefinition

- `offset` (slot relativo dentro del fixture, empezando según la convención interna documentada)
- `name`
- `attribute` normalizado (intensity, pan, panFine, tilt, tiltFine, red, green, blue, white, amber, uv, cyan, magenta, yellow, zoom, focus, iris, shutter, strobe, gobo, goboRotation, prism, prismRotation, frost, blade, control, macro, pixel…)
- `coarseFine` / resolución
- `defaultValue`
- `functions[]` con rangos DMX y descripciones
- `physicalUnit` y rango físico cuando aplique
- `invertible` si procede
- `virtual` no debe usarse para inventar canales DMX

### FixtureInstance

- `id`
- `fixtureModelId`
- `fixtureModeId`
- `showFixtureId` (identidad lógica estable)
- `universe`
- `startAddress`
- `position3D` (x, y, z)
- `rotation`
- `focusTarget` opcional
- `fixtureUnitNumber`
- `patchStatus`

### SimulationProfile

- `emitterGeometry`
- `beamAngle` o rango si está documentado
- `beamShape`
- `edgeSoftness`
- `intensityModel`
- `colorMixingModel`
- `zoomBehavior`
- `focusBehavior`
- `goboAssets` o referencias a recursos
- `prismBehavior`
- `pixelGeometry`
- `strobeBehavior`
- `atmosphereInteraction`
- `supportedSimulationFeatures[]`

Los parámetros desconocidos deben ser `null`/desconocidos, no valores inventados. La simulación puede usar aproximaciones visuales explícitamente etiquetadas.

---

## 5. Motor de simulación

Implementar una tubería de procesamiento independiente de la interfaz:

1. Recibir estado de control (atributos semánticos) y/o los valores DMX recibidos.
2. Resolver el perfil y modo DMX activo.
3. Decodificar canales a atributos normalizados.
4. Convertir Pan/Tilt, zoom, color, dimmer, gobo, shutter, etc. a estado óptico.
5. Calcular geometría y orientación de la luz en el escenario.
6. Renderizar emisor, cono/campo iluminado y efectos admitidos.
7. Combinar el resultado con la geometría del escenario y la atmósfera.

La simulación debe ser determinista: con el mismo perfil, modo, patch y valores de control debe producir el mismo estado.

### Reglas importantes

- Los valores DMX van de 0 a 255 por slot; los atributos de 16 bits combinan canales coarse/fine según el perfil.
- No asumir que todos los canales son lineales. Usar las curvas/rangos del perfil.
- No asumir que todos los aparatos usan RGB. Pueden usar RGBW, RGBA, RGBAL, CMY, rueda de color u otros sistemas.
- Un canal de rueda de color no es necesariamente una mezcla RGB continua: respetar los rangos de función.
- Shutter cerrado significa que no debe emitirse luz visible, aunque el dimmer sea alto.
- Strobe debe modular la emisión según la función y el rango documentados.
- Los valores Pan/Tilt deben convertirse respetando rango, inversión y resolución del perfil.
- Las posiciones físicas y el punto de enfoque pertenecen a la instancia del fixture/venue, no al modelo global.
- Las capacidades no disponibles en el modelo deben estar deshabilitadas en la UI.
- El simulador debe permitir un modo simplificado de rendimiento y un modo de mayor calidad.

### Limitaciones físicas

La simulación visual no debe presentarse como una predicción fotométrica exacta salvo que existan datos suficientes (intensidad, distribución, óptica, distancia, superficies y calibración). Etiquetar claramente las aproximaciones.

---

## 6. GDTF y fuentes de información

Priorizar este orden:

1. Archivo GDTF oficial o validado del modelo y modo exactos.
2. Manual oficial del fabricante con tabla DMX y especificaciones.
3. Documentación técnica fiable de distribuidor/alquiler, contrastada con el fabricante.
4. Perfil genérico de la categoría, etiquetado como aproximado.

Referencias principales:

- GDTF: https://gdtf-share.com/
- Documentación GDTF: https://gdtf.eu/
- MVR: https://www.gdtf.eu/mvr/
- ETC: https://www.etcconnect.com/
- Robe: https://www.robe.cz/
- Martin: https://www.martin.com/
- Claypaky: https://www.claypaky.com/
- Ayrton: https://www.ayrton.eu/
- Chauvet Professional: https://www.chauvetprofessional.com/
- GLP: https://www.glp.de/
- Elation: https://www.elationlighting.com/
- Astera: https://astera-led.com/

Comprobar licencias y condiciones de redistribución antes de empaquetar perfiles, imágenes, gobos o recursos de terceros dentro de la aplicación. Guardar la procedencia y versión de cada perfil.

---

## 7. Interfaz de usuario

### Fixture Library

Permitir:
- Buscar por fabricante, modelo, categoría y comportamiento óptico.
- Filtrar por tipo: Beam, Spot, Wash, Hybrid, PAR, Pixel, Strobe, Blinder, Theatre, Followspot y Effects.
- Ver fotografía/representación, resumen de capacidades y estado de verificación.
- Ver todos los modos DMX y su número de canales.
- Importar GDTF.
- Crear, duplicar y editar perfiles personalizados.
- Marcar favoritos y fixtures recientes.

### Añadir fixture al show

Al seleccionar un modelo:
1. Elegir modo DMX.
2. Crear una instancia lógica con ID estable.
3. Asignar universo y dirección DMX, o dejar pendiente de patch.
4. Colocar en el escenario.
5. Mostrar las funciones realmente soportadas.
6. Permitir probarlo en el simulador.

### Panel de atributos

Mostrar controles según el perfil:
- Dimmer/intensity.
- Pan/Tilt.
- Color y mezcla de color.
- Zoom/focus/iris.
- Gobo y rotación.
- Prism.
- Frost.
- Shutter/strobe.
- Framing blades.
- Píxeles/segmentos.
- Parámetros específicos del dispositivo.

No mostrar controles genéricos que el fixture no soporte.

---

## 8. Validación y pruebas

Crear pruebas automatizadas para:

- Importación y lectura de perfiles GDTF.
- Selección de modo DMX y footprint correcto.
- Cálculo de direcciones y detección de solapamientos.
- Decodificación de canales de 8 y 16 bits.
- Rangos DMX y funciones discretas.
- Inversión y límites Pan/Tilt.
- Color mixing y ruedas de color.
- Shutter cerrado/abierto y strobe.
- Zoom, iris, gobo, prism y frost.
- Mapeo de píxeles.
- Comportamiento de fixtures sin DMX.
- Guardado y carga de perfiles/instancias.
- Compatibilidad al cambiar de venue sin alterar la identidad lógica del fixture.

Incluir fixtures de prueba sintéticos para cada familia óptica, además de perfiles reales verificados cuando estén disponibles.

---

## 9. Criterios de aceptación

La tarea se considera completada cuando:

- Existe una biblioteca navegable con las categorías y modelos iniciales investigados.
- Cada modelo indica claramente si su perfil es verificado, parcial o genérico.
- Se pueden importar perfiles GDTF o crear perfiles manuales.
- Cada modelo puede ofrecer varios modos DMX.
- El usuario puede añadir una instancia a un show y asignarle patch.
- La simulación cambia de comportamiento según la categoría y las capacidades del perfil.
- Los controles no soportados no aparecen o están deshabilitados.
- Beam, Spot/Profile, Wash, PAR/Fresnel, Pixel, Strobe/Blinder, Followspot y Atmospheric Effects tienen comportamientos de simulación diferenciados.
- Cambiar el patch o el venue no modifica las cues ni la identidad lógica de los fixtures.
- Los datos incompletos se identifican y nunca se presentan como especificaciones reales.

---

## 10. Orden de implementación recomendado

### Etapa 1 — Base de datos y catálogo
Crear entidades, categorías, búsqueda y perfiles genéricos por familia.

### Etapa 2 — Perfiles DMX
Implementar modos, canales, atributos, rangos, resolución de 8/16 bits y patch.

### Etapa 3 — Importación GDTF
Importar perfiles, validar datos y conservar procedencia/versiones.

### Etapa 4 — Simulación óptica básica
Implementar emisores, orientación, haz Beam, campo Spot, Wash, PAR y dimmer/color.

### Etapa 5 — Funciones avanzadas
Gobos, iris, prismas, frost, framing, píxeles, strobe y efectos atmosféricos.

### Etapa 6 — Integración con Shows y Venues
Mantener identidad lógica, permitir remapeo de fixtures y validar sustituciones entre recintos.

**Antes de modificar el proyecto:** inspeccionar la arquitectura, tecnologías, convenciones, modelos y componentes existentes. Reutilizar lo que ya exista, proponer migraciones compatibles y no reemplazar funcionalidades actuales sin justificarlo. Entregar un resumen de archivos modificados, decisiones técnicas, limitaciones y pruebas ejecutadas.
