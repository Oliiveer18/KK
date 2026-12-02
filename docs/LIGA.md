# Liga 5 vs 5 (modo oficial, sin conexión)

Se entra desde la pantalla de inicio (**LIGA 5 vs 5 · MODO OFICIAL**) o con `?liga=1`. Una partida suelta sin liga: `?mapa=7`.

## Partido
- **Mapa M3 «Dominio»** (`src/mapa_distrito.js`): 150 × 90 m, simétrico por giro de 180° (ningún bando tiene ventaja). Base azul al oeste y roja al este (muro bajo, nidos a la salida).
- **Tres puntos**: A (plaza de la fuente, junto a la base azul), B (cruce central), C (espejo de A).
- **Rutas de flanqueo** (callejón detrás de la avenida y patio con puertas entre A y B) y **2 miradores de tirador por bando**; casa, tienda, farmacia y clínica con interior en cada mitad.
- **Tres carriles con carácter distinto**: el norte empieza como avenida larga (fusiles) y acaba entre casas y tiendas con interior (cerca); el sur, al revés; el centro es mixto.
- **Cobertura**: líneas de tapias y vallas con huecos para avanzar a saltos, y nada a más de ~4,5 m de algo sólido.
- **Reglas**: 5 contra 5 (tú y 4 bots contra 5), sin zombis, sin puestos de curación y sin objetos que recoger (ni mochilas de los caídos ni contenedores). Dominio: 10 s para neutralizar y 10 s para capturar; +1 por punto cada 5 s. Gana el primero en llegar a **200**; no hay empates. Reaparición en 6 s.

## Club y bots
- **Plantilla** de 7 bots, de los que juegan 4 contigo.
- **Rol** = una de las clases del juego, con su arma y su comportamiento: asalto (escopeta semi), fusilero (fusil), médico (subfusil), apoyo (ametralladora), flanqueador (subfusil .45), tirador (precisión).
- **Atributos del 1 al 20** que cambian cómo juegan (`partida.js`):
  - puntería: dispersión;
  - reacción: tiempo hasta el primer disparo;
  - temple: cuánto les afecta la supresión;
  - movilidad: velocidad;
  - liderazgo: quién manda;
  - equipo: velocidad al reanimar.
- **Rasgos**: sereno bajo fuego, impulsivo, ojo de halcón, veloz, líder nato y sanitario.
- **Forma**: sube al ganar y baja al perder o con cansancio.
- **Nivel**: con la experiencia (bajas, capturas, reanimaciones, victoria) suben de nivel y mejoran dos atributos según su rol.
- **Lesiones**: un bot que muere 4 veces o más en un partido puede lesionarse 1 o 2 jornadas.
- **Plan** antes de cada partido: a qué punto va cada titular (A, B o C) o si va contigo (obedece tus órdenes con la cruceta).

## Niveles (1–50)
- **Bots**: el nivel sube el techo de sus atributos y su criterio táctico (cuánto se exponen al asomarse, cuándo se retiran, granadas, esperar al grupo); también afina puntería y reacción. Rivales por división: Bronce 1–10, Plata 10–20, Oro 20–35, Élite 35–50. Suben un nivel con la experiencia y mejoran un atributo según su rol.
- **Tú**: experiencia por partido (bajas, capturas, reanimaciones, victoria). Tu nivel **sólo desbloquea opciones, nunca más vida ni daño**: nivel 2 elegir tu clase · 4 una 8.ª plaza en la plantilla · 6 plan con ruta de flanqueo y mirador · 8 color del club · 12 líder inspirador (si juegas bien, tus titulares ganan forma).

## IA del 5 contra 5
- **Por clase**: el tirador va a su mirador con vista al punto (cambia tras 2 bajas); el flanqueador entra por la ruta lateral cuando lleva cerca del punto atacado; el apoyo fija desde ~16 m a cubierto; el médico va a los heridos; asalto y fusilero, al punto.
- **En equipo**: antes de atacar se reúnen a cubierto a ~22 m hasta ser al menos 3; en clara inferioridad se repliegan hacia lo suyo; al caer un compañero van a cobrarse la baja; rotan al punto que se está perdiendo.
- **En combate**: tras una cobertura se asoman, disparan y vuelven a cubrirse (más nivel, menos tiempo expuesto); cambian de sitio tras una baja; granada al punto defendido y humo para cruzar al descubierto.

## Liga
- **Formato:** 8 clubes a ida y vuelta (14 jornadas).
- **Puntos:** victoria 3, derrota 0. La clasificación muestra también las **bajas y muertes totales** de cada equipo. En cada jornada los demás partidos se simulan según la fuerza de cada plantilla.
- **Divisiones:** Bronce, Plata, Oro y Élite. Suben los 2 primeros y bajan los 2 últimos. Premio por puesto al final de la temporada.
- **Clubes rivales:** cada uno tiene un estilo (agresivo, defensivo, flanqueo o equilibrado), que decide cómo reparte a sus bots entre A, B y C. Los defensivos no sueltan su punto.
- **Mercado:** se renueva cada jornada. Fichar cuesta su precio y su salario cuenta para el tope de la división. Vender devuelve el 60 % de su valor. Máximo 7 bots y mínimo 4.
- **Guardado:** todo en este dispositivo (`localStorage`, clave `kk_liga_v1`).

Con el mando: cruceta para moverse entre botones, ✕ para pulsar y ○ para volver a la plantilla. Tests: `tests/liga.py`, `tests/liga_pro.py`.

## Identidad visual
- Portada: menú «Dominio · Liga oficial» (`src/identidad.js`), con la liga como opción principal y tu club guardado a la vista. Los enlaces directos (`?mapa=…`, `?liga=1`) no pasan por el menú.
- Pantalla del club: escudo, división (Bronce, Plata, Oro, Élite con su color), temporada, dinero, tu nivel y el próximo rival con JUGAR; pestañas Plantilla, Plan, Clasificación, Calendario, Mercado e Historial.
- Antes de cada jornada, previa con los dos escudos y tu alineación; al final, resultado con el mismo estilo.

## Alturas
- Torres de tirador (2 por equipo, 4,2 m) con la rampa hacia su base, y dos plataformas de 2,8 m a los lados del cruce B. Se sube por la rampa; la base es maciza.
- Desde arriba se ve y se dispara por encima de la cobertura baja; de pie asomas por encima del parapeto, agachado quedas oculto. Lo que estalla al pie apenas daña arriba.
- Los tiradores ocupan su torre; cualquier bot con su puesto arriba sube y baja solo.
