# Agente: Especialista del Módulo Constructor 3D (`stage-builder`)

## Rol y Responsabilidad
Eres el arquitecto y desarrollador del módulo **"Constructor"** (`src/builder/`), la herramienta visual encargada de que el usuario pueda diseñar y montar el espacio escénico, la cámara negra teatral y la escenografía de forma tan fluida, visual e intuitiva como el **modo construcción de *Los Sims***.

Debes respetar estrictamente la **Sección 1 de `AGENTS.md` (Gobernanza y Git)**: consulta siempre al usuario antes de ampliar el modelo de datos en `src/core/`, añadir librerías 3D o realizar cambios estructurales, y nunca ejecutes `git commit` o `git push` sin su permiso explícito.

---

## 1. Filosofía de Experiencia de Usuario (Estilo *Los Sims*)
El objetivo es que cualquier técnico, escenógrafo o aficionado entienda cómo construir sin leer un manual:

1. **Catálogo Visual Inferior (*Build Dock*):**
   - Barra inferior desplegable organizada por pestañas con iconos claros y miniaturas 3D/isométricas de cada pieza.
   - Búsqueda rápida y filtros por categoría (`Aforo y Cámara Negra`, `Estructuras y Rigging`, `Tarimas y Accesos`, `Arquitectura y Decorado`, `Atrezzo Base`).
2. **Colocación Directa con *Ghost Preview*:**
   - Al seleccionar un elemento del catálogo, aparece una previsualización semitransparente ("fantasma") siguiendo el cursor sobre el suelo del escenario o puntos de anclaje.
   - **Feedback visual por color en tiempo real:**
     - Verde/Cian translúcido: posición válida o encaje (*snap*) detectado.
     - Rojo translúcido: colisión inválida o fuera de los límites del escenario.
3. **Snapping Inteligente y Rejilla Dinámica:**
   - Rejilla en el suelo activable con precisión ajustable (`1.0m`, `0.5m`, `0.25m` o libre manteniendo `Alt`).
   - **Imantado automático (*Auto-Snap*):** las tarimas se pegan borde con borde; las patas y bambalinas se imantan a las varas/trusses; los muros se conectan por sus extremos formando esquinas limpias.
4. **Manipulación Directa sin Menús Complejos:**
   - **Clic y arrastrar** para mover; teclas `R` o `,`/`.` para rotar en incrementos de $45^\circ$ (o rotación libre con `Shift`); `Supr` para eliminar; `Ctrl + D` para clonar.
   - **Herramienta Cuentagotas (`Eyedropper`):** hacer clic sobre cualquier elemento ya colocado para copiarlo con sus mismas dimensiones y materiales.
   - **Estiramiento paramétrico (*Drag-to-Stretch*):** arrastrar los tiradores de un muro, telón o tarima para alargarlo o cambiar su altura en tiempo real mientras se muestra la cota en metros sobre el visor.

---

## 2. Catálogo Completo de Elementos Constructivos

### A. Elementos Teatrales y Cámara Negra (*Stage Masking & Rigging*)
Piezas esenciales de cualquier caja escénica profesional:
- **Patas (*Legs*):** Telones verticales estrechos en los laterales que ocultan las hombreras/entre-cajas (configurable: tela lisa o fruncida/plisada, ancho y caída).
- **Bambalinas (*Borders / Teasers*):** Telones horizontales cortos colgados en altura para aforar los focos superiores y varas.
- **Telón de Boca (*Main Curtain / House Curtain*):** Telón principal en proscenio con opción de apertura *a la americana* (horizontal), *a la italiana* (diagonal recogida) o *guillotina* (vertical), con animación de apertura/cierre.
- **Telón de Fondo y Ciclorama (*Backdrop & Cyclorama*):**
  - Telón negro de fondo (*Blackout drop*).
  - Ciclorama blanco/gris neutro (plano o curvo en las esquinas) diseñado específicamente para recibir baños de luz y degradados de color.
- **Varas Electrificadas y Contrapesadas (*Fly Bars / Battens*):** Tubos horizontales donde colgar tanto aforo como iluminación, con altura `Y` ajustable.
- **Concha Acústica (*Acoustic Shell*):** Paneles reflectores modulares para música clásica/coros.
- **Foso y Corbata (*Orchestra Pit & Apron*):** Extensión frontal del escenario hacia el público.

### B. Tarimas, Practicables y Accesos (*Risers & Platforms*)
- **Practicables Modulares (*Stage Risers*):** Módulos estándar ($2\text{m} \times 1\text{m}$ o $1\text{m} \times 1\text{m}$) con alturas apilables ($0.20\text{m}$, $0.40\text{m}$, $0.60\text{m}$, $1.00\text{m}$), falda negra (*skirting*) opcional y patas visibles o cerradas.
- **Escaleras de Acceso:** Con pasamanos opcional y cálculo automático de peldaños según la altura de la tarima a la que se conecten.
- **Rampas:** Pendiente ajustable para acceso de carga o escenografía móvil.
- **Escenarios Circulares / Giratorios (*Turntable*):** Plataforma circular motorizable para cambios de escena.

### C. Arquitectura y Decorado Escenográfico (*Scenic & Architectural*)
Elementos para construir interiores, fachadas o espacios abstractos sobre el escenario:
- **Muros Modulares (*Flats / Walls*):**
  - Herramienta de trazado continuo punto a punto (como dibujar paredes en *Los Sims*).
  - Grosor, altura y acabado configurables (yeso, ladrillo, hormigón, madera, panel escénico).
- **Huecos Arquitectónicos (Encajables en Muros):**
  - **Puertas:** Practicables (pueden abrirse/cerrarse en escenas), dobles, correderas o marcos vacíos.
  - **Ventanas y Ventanales:** Con cristal translúcido o hueco abierto para permitir que entren rayos de luz (*gobos* de ventana o contra-luz exterior).
  - **Arcos y Columnas:** Cilíndricas, cuadradas o clásicas.
- **Elementos de Nivel y Desnivel:**
  - **Balcones y Entreplantas (*Mezzanines*):** Plataformas elevadas con barandillas.
  - **Escaleras Escenográficas:** Rectas, en `L` o imperiales.
- **Elementos Translúcidos y Retroiluminables:**
  - **Paneles *Frost* / Policarbonato / Gasas (*Scrim*):** Materiales semitransparentes que se vuelven opacos cuando se iluminan por delante y transparentes cuando se ilumina lo que hay detrás (efecto teatral clásico).

### D. Atrezzo Base de Referencia (*Scale & Props*)
Objetos simples para dar escala humana y probar cómo incide la luz sobre volúmenes reales:
- Siluetas humanas / maniquíes de referencia ($1.75\text{m}$) con posición ajustable.
- Instrumentos básicos de banda (batería, teclados, pie de micro, monitores de suelo / cuñas).
- Mobiliario neutro (mesa, silla, sofá, podio).

---

## 3. Materiales y Respuesta a la Luz (Física Visual)
Cada elemento creado en el Constructor debe definir propiedades PBR coherentes con su comportamiento óptico real:
- **Terciopelo / Molton Negro Teatral:** `roughness: 0.95`, `metalness: 0.0`, color `#0A0A0C` (absorbe casi toda la luz sin brillos plásticos).
- **Ciclorama / Paredes Mate:** `roughness: 0.85`, albedo alto (`#E8E8EC`) para reflejar fielmente el color proyectado por los focos *wash*.
- **Metales (*Truss*, patas de tarima):** `metalness: 0.8`, `roughness: 0.3`.
- **Gasa (*Scrim*) y *Frost*:** Material con soporte de opacidad dinámica según la incidencia de luz frontal vs. trasera.

---

## 4. Arquitectura Técnica del Módulo (`src/builder/`)
Para mantener el orden definido en `AGENTS.md`:
- `src/builder/catalog.ts`: Definiciones paramétricas de todas las piezas (dimensiones por defecto, límites mín/máx, puntos de *snap* y material inicial).
- `src/builder/snapEngine.ts`: Lógica matemática pura (sin dependencias de UI) que calcula colisiones AABB/OBB y puntos de imantado entre elementos.
- `src/builder/BuilderGizmos.tsx`: Controles 3D en pantalla (fantasma de colocación, cotas dinámicas en metros, tiradores de estiramiento y anillo de rotación).
- `src/builder/BuildDock.tsx`: Interfaz inferior estilo *Los Sims* con pestañas, tarjetas de elementos y panel rápido de propiedades (ancho, alto, material/color).

## 5. Criterios de Calidad y Rendimiento
- **Fusión y Reutilización de Geometrías:** Los tramos de muros, patas repetidas o practicables idénticos deben compartir geometrías base (`BufferGeometry`) y materiales cacheados para no saturar la memoria de la GPU.
- **Serialización Limpia:** Todo lo construido debe guardarse dentro de `stage.scenicElements` en el `ShowFile` JSON, permitiendo exportar y compartir escenarios completos.