# Liga 5 vs 5 (modo oficial, sin conexión)

Se entra desde la pantalla de inicio (**LIGA 5 vs 5 · MODO OFICIAL**) o con `?liga=1`. Una partida suelta sin liga: `?mapa=7`.

## Partido
- **Mapa M3 «Dominio»** (`src/mapa_distrito.js`): 110 × 70 m, simétrico por giro de 180° (ningún bando tiene ventaja). Base azul al oeste y roja al este (muro bajo, nidos a la salida).
- **Tres puntos**: A (plaza de la fuente, junto a la base azul), B (cruce central), C (espejo de A).
- **Tres carriles con carácter distinto**: el norte empieza como avenida larga (fusiles) y acaba entre casas y tiendas con interior (cerca); el sur, al revés; el centro es mixto.
- **Cobertura**: líneas de tapias y vallas con huecos para avanzar a saltos, y nada a más de ~4,5 m de algo sólido.
- **Reglas**: 5 contra 5 (tú y 4 bots contra 5), sin zombis. Dominio: 10 s para neutralizar y 10 s para capturar; +1 por punto cada 5 s. Gana el primero en llegar a **200**; no hay empates. Reaparición en 6 s.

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

## Liga
- **Formato:** 8 clubes a ida y vuelta (14 jornadas).
- **Puntos:** victoria 3, derrota 0. En cada jornada los demás partidos se simulan según la fuerza de cada plantilla.
- **Divisiones:** Bronce, Plata, Oro y Élite. Suben los 2 primeros y bajan los 2 últimos. Premio por puesto al final de la temporada.
- **Clubes rivales:** cada uno tiene un estilo (agresivo, defensivo, flanqueo o equilibrado), que decide cómo reparte a sus bots entre A, B y C. Los defensivos no sueltan su punto.
- **Mercado:** se renueva cada jornada. Fichar cuesta su precio y su salario cuenta para el tope de la división. Vender devuelve el 60 % de su valor. Máximo 7 bots y mínimo 4.
- **Guardado:** todo en este dispositivo (`localStorage`, clave `kk_liga_v1`).

Con el mando: cruceta para moverse entre botones, ✕ para pulsar y ○ para volver a la plantilla. Test: `tests/liga.py`.
