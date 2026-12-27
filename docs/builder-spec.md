# Especificación del Constructor 3D

Describe el producto completo. El orden de implementación lo marcan las fases del agente `stage-builder`.

## Experiencia
- Barra inferior desplegable con pestañas, iconos y miniaturas isométricas.
- Búsqueda y categorías: Aforo y Cámara Negra, Estructuras y Rigging, Tarimas y Accesos, Arquitectura y Decorado, Atrezzo.
- Previsualización "fantasma" sobre el suelo o los puntos de anclaje.
- Auto-snap: tarimas borde con borde, patas y bambalinas a varas o trusses, muros por sus extremos formando esquinas limpias.
- Cuentagotas: copia un elemento con sus dimensiones y materiales.
- Estiramiento de muros, telones y tarimas mediante tiradores, con cotas en metros.

## A. Cámara negra y rigging
- **Patas:** telones laterales estrechos, lisos o fruncidos; ancho y caída configurables.
- **Bambalinas:** telones horizontales cortos para aforar varas y focos.
- **Telón de boca:** apertura americana, italiana o guillotina, con animación.
- **Telón de fondo:** negro.
- **Ciclorama:** blanco o gris neutro, plano o con esquinas curvas, para baños de luz.
- **Varas y trusses:** altura ajustable; soportan aforo e iluminación.
- **Concha acústica:** paneles reflectores modulares.
- **Foso y corbata:** extensión frontal del escenario.

## B. Tarimas y accesos
- **Practicables:** 2 × 1 m o 1 × 1 m; alturas de 0.20, 0.40, 0.60 y 1.00 m; apilables; faldón opcional; patas visibles o cerradas.
- **Escaleras de acceso:** pasamanos opcional y peldaños calculados según la altura.
- **Rampas:** pendiente ajustable.
- **Escenario giratorio:** plataforma circular motorizable.

## C. Arquitectura y decorado
- **Muros:** trazado continuo punto a punto; grosor, altura y acabado (yeso, ladrillo, hormigón, madera, panel).
- **Puertas:** practicables, dobles, correderas o marcos vacíos.
- **Ventanas:** con cristal translúcido o hueco abierto.
- **Arcos y columnas:** cilíndricas, cuadradas o clásicas.
- **Balcones y entreplantas:** con barandillas.
- **Escaleras escenográficas:** rectas, en L o imperiales.
- **Paneles translúcidos:** frost, policarbonato y gasa.

## D. Atrezzo de referencia
- Maniquí de 1.75 m.
- Batería, teclados, pie de micro y cuñas de monitor.
- Mesa, silla, sofá y podio.

## Materiales
Valores de partida, a ajustar visualmente con la iluminación del proyecto.

| Material | roughness | metalness | Color / comportamiento |
|---|---|---|---|
| Terciopelo o molton negro | 0.95 | 0.0 | `#0A0A0C`, sin brillos |
| Ciclorama y pared mate | 0.85 | 0.0 | `#E8E8EC`, refleja bien el color |
| Truss y patas metálicas | 0.3 | 0.8 | Metal |
| Gasa y frost | Por ajustar | 0.0 | Gasa: opaca con luz frontal, transparente con luz trasera. Frost: difunde la luz |
