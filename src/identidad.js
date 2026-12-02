"use strict";
/* ===================== IDENTIDAD VISUAL (menú principal y pantallas antes de jugar) =====================
   Sistema de diseño: azul noche de fondo, naranja de marca, azul y rojo de equipo, oro para lo destacado; letra de palo muy gruesa en mayúsculas con
   espaciado, cifras tabulares y el motivo inclinado de las barras del juego. Logotipo: hexágono con los tres puntos de dominio (A · B · C).
   KID.logo(), KID.crest(nombre, color, estilo), KID.nav(raíz) (cruceta + ✕ en cualquier pantalla de menú). Menú principal: sustituye a la pantalla
   de prueba; no arranca nada hasta elegir una opción (ni al tocar el fondo, ni a los 6 s). */
(function () {
  const css = document.createElement('style'); css.textContent = `
:root{--k-bg:#070a10;--k-bg2:#0b111c;--k-panel:#101826;--k-panel2:#162135;--k-line:#24314b;--k-ink:#eef3fb;--k-mute:#8e9ab0;--k-acc:#ff9440;--k-acc2:#ffb36b;--k-gold:#ffd24a;--k-blue:#4aa3ff;--k-red:#ff5a48;--k-ok:#6dff9a;--k-bad:#ff6a4a;
  --k-font:"Inter","SF Pro Display",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.k-bgfx,#start.k-bgfx{background:radial-gradient(1200px 500px at 0% -10%,#ff94401f,transparent 60%),radial-gradient(900px 500px at 110% 110%,#4aa3ff1c,transparent 60%),
  repeating-linear-gradient(0deg,#ffffff06 0 1px,transparent 1px 44px),repeating-linear-gradient(90deg,#ffffff06 0 1px,transparent 1px 44px),linear-gradient(160deg,var(--k-bg2),var(--k-bg))}
#start.k-menu .k-word,.k-word{font:900 clamp(30px,6.2vw,64px)/.9 var(--k-font);letter-spacing:.04em;text-transform:uppercase;color:var(--k-ink);margin:0;font-style:italic}
.k-kick{font:800 clamp(10px,1.4vw,13px)/1 var(--k-font);letter-spacing:.34em;text-transform:uppercase;color:var(--k-acc)}
.k-tag{display:inline-block;font:800 11px/1 var(--k-font);letter-spacing:.14em;text-transform:uppercase;padding:5px 10px 5px 8px;color:#111;background:var(--k-acc);transform:skewX(-12deg)}
.k-tag>span{display:inline-block;transform:skewX(12deg)}
.k-btn{position:relative;display:flex;align-items:center;gap:12px;width:100%;text-align:left;font:800 clamp(13px,1.9vw,17px)/1.1 var(--k-font);letter-spacing:.08em;text-transform:uppercase;color:var(--k-ink);
  background:linear-gradient(90deg,var(--k-panel2),var(--k-panel));border:1px solid var(--k-line);border-left:4px solid var(--k-line);padding:11px 16px;margin:0 0 7px;cursor:pointer;transform:skewX(-8deg);transition:transform .12s,border-color .12s,background .12s}
.k-btn>*{transform:skewX(8deg)}.k-btn small{display:block;font:600 clamp(10px,1.3vw,12px)/1.3 var(--k-font);letter-spacing:.02em;text-transform:none;color:var(--k-mute);margin-top:3px}
.k-btn:hover,.k-btn:focus{outline:none;border-color:var(--k-acc);border-left-color:var(--k-acc);background:linear-gradient(90deg,#2a1d12,var(--k-panel2));transform:skewX(-8deg) translateX(6px)}
.k-btn.k-main{border-left-color:var(--k-acc);background:linear-gradient(90deg,#ff944026,var(--k-panel2))}.k-btn .k-ix{font:900 12px var(--k-font);color:var(--k-acc);min-width:20px}
.k-btn .k-go{margin-left:auto;font:900 14px var(--k-font);color:var(--k-acc);opacity:0}.k-btn:focus .k-go,.k-btn:hover .k-go{opacity:1}
.k-hint{font:700 11px var(--k-font);letter-spacing:.06em;color:var(--k-mute);text-transform:uppercase}.k-hint b{display:inline-block;min-width:18px;padding:1px 5px;margin:0 3px 0 10px;border-radius:4px;background:var(--k-panel2);border:1px solid var(--k-line);color:var(--k-ink);text-align:center}
#start.k-menu{cursor:default;align-items:stretch;justify-content:stretch;z-index:60}
#start.k-menu div{background:none;border:0;border-radius:0;padding:0;max-width:none;text-align:inherit}#start.k-menu.k-pre{cursor:pointer}
#start.k-menu>.k-wrap{background:none;border:0;border-radius:0;padding:calc(16px + env(safe-area-inset-top)) calc(22px + env(safe-area-inset-right)) calc(12px + env(safe-area-inset-bottom)) calc(22px + env(safe-area-inset-left));max-width:none;width:100%;
  display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);grid-template-rows:1fr auto;gap:10px 34px;text-align:left;box-sizing:border-box;color:var(--k-ink);font-family:var(--k-font)}
#start.k-menu .k-brand{align-self:center;display:flex;flex-direction:column;gap:12px}#start.k-menu .k-row{display:flex;align-items:center;gap:16px}
.k-logo{width:clamp(56px,9vw,96px);height:auto;filter:drop-shadow(0 6px 18px #ff944055)}
#start.k-menu nav{align-self:center;display:flex;flex-direction:column;min-width:0}
#start.k-menu .k-foot{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;border-top:1px solid var(--k-line);padding-top:8px}
#start.k-menu .k-club{display:flex;align-items:center;gap:10px;background:#0b111cc0;border:1px solid var(--k-line);padding:8px 12px;max-width:360px}#start.k-menu .k-mut{color:var(--k-mute);font:600 12px var(--k-font)}
#start.k-menu .k-club b{font:900 15px var(--k-font);letter-spacing:.04em;text-transform:uppercase}
#start.k-menu .k-lead{opacity:1;color:var(--k-mute);font:600 clamp(12px,1.5vw,14px)/1.45 var(--k-font);max-width:440px;margin:0}
@media (max-height:520px){#start.k-menu>.k-wrap{gap:6px 22px}.k-btn{padding:7px 12px;margin-bottom:5px}.k-btn small{display:none}#start.k-menu .k-lead{display:none}#start.k-menu .k-brand{gap:8px!important}}
@media (max-width:640px) and (orientation:portrait){#start.k-menu>.k-wrap{grid-template-columns:1fr}}`;
  document.head.appendChild(css);
  const logo = (size) => '<svg class="k-logo" viewBox="0 0 64 64" width="' + (size || 64) + '" aria-hidden="true"><path d="M32 3 57 17v30L32 61 7 47V17z" fill="#0b111c" stroke="#ff9440" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M17 41 32 21 47 41" fill="none" stroke="#eef3fb" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="17" cy="41" r="5.2" fill="#4aa3ff"/><circle cx="32" cy="21" r="5.2" fill="#ffd24a"/><circle cx="47" cy="41" r="5.2" fill="#ff5a48"/></svg>';
  /* escudo de club: forma de blasón con el color del club, un motivo según su estilo y sus iniciales */
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
  const PAL = ['#4aa3ff', '#ff5a48', '#ffd24a', '#6dff9a', '#c08aff', '#ff9440', '#3fd0c9', '#ff6a8a', '#9aa8bf', '#e0b35a'];
  function crest(name, color, style, size) {
    const c = color || PAL[hash(name) % PAL.length], ini = name.split(/\s+/).filter(w => w.length > 2 || /^[A-ZÁÉÍÓÚ]/.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase() || name[0];
    const motif = style === 'agresivo' ? '<path d="M8 22 32 40 56 22v8L32 48 8 30z" fill="#00000040"/>' : style === 'defensivo' ? '<rect x="8" y="27" width="48" height="10" fill="#00000040"/>' :
      style === 'flanqueo' ? '<path d="M8 14 56 50v8L8 22z" fill="#00000040"/>' : style === 'tú' ? '<path d="M32 9 36 18h9l-7 6 3 9-9-6-9 6 3-9-7-6h9z" fill="#ffffff55"/>' : '<circle cx="32" cy="32" r="13" fill="#00000030"/>';
    return '<svg viewBox="0 0 64 72" width="' + (size || 40) + '" style="flex:none;filter:drop-shadow(0 3px 8px #0008)"><path d="M32 3 59 11v24c0 17-12 29-27 34C17 64 5 52 5 35V11z" fill="' + c + '" stroke="#0b111c" stroke-width="3"/>' + motif +
      '<path d="M32 3 59 11v24c0 17-12 29-27 34C17 64 5 52 5 35V11z" fill="none" stroke="#ffffff33" stroke-width="1.5"/><text x="32" y="45" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="900" font-size="20" fill="#0b111c" letter-spacing="1">' + ini + '</text></svg>';
  }
  /* navegación con el mando en cualquier pantalla de menú: cruceta = mover el foco al botón más cercano en esa dirección; ✕ = pulsar */
  function nav(root, onBack) {
    let prev = [], alive = true;
    const loop = () => { if (!alive) return; requestAnimationFrame(loop); if (!root.isConnected || getComputedStyle(root).display === 'none') return;
      const g = typeof getPad === 'function' ? getPad() : null, down = g ? Array.from(g.buttons, b => b.pressed) : [], edge = i => down[i] && !prev[i]; prev = down;
      const dir = edge(12) ? [0, -1] : edge(13) ? [0, 1] : edge(14) ? [-1, 0] : edge(15) ? [1, 0] : null, B = [...root.querySelectorAll('button')].filter(b => b.offsetParent);
      if (dir) { const a = document.activeElement && B.includes(document.activeElement) ? document.activeElement.getBoundingClientRect() : null; if (!a) { if (B[0]) B[0].focus(); return; }
        const cx = (a.left + a.right) / 2, cy = (a.top + a.bottom) / 2; let best = null, bd = 1e9;
        for (const b of B) { const r = b.getBoundingClientRect(), x = (r.left + r.right) / 2 - cx, y = (r.top + r.bottom) / 2 - cy, along = x * dir[0] + y * dir[1]; if (along <= 2) continue; const d = along + Math.abs(x * dir[1] + y * dir[0]) * 2.5; if (d < bd) { bd = d; best = b; } }
        if (best) { best.focus(); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } }
      if (edge(0) && document.activeElement && root.contains(document.activeElement)) document.activeElement.click();
      if (edge(1) && onBack) onBack(); };
    requestAnimationFrame(loop); return () => { alive = false; };
  }
  window.KID = { logo, crest, nav, PAL };
  /* ---------- menú principal ---------- */
  const MENU = window.KMENU = { on: false };
  function buildMenu() {
    const st = document.getElementById('start'); if (!st) return; MENU.on = true; st.classList.add('k-menu', 'k-bgfx');
    let club = null; try { club = JSON.parse(localStorage.getItem('kk_liga_v1') || 'null'); } catch (e) { }
    const DV = ['Bronce', 'Plata', 'Oro', 'Élite'];
    const clubCard = club && club.club ? '<div class="k-club">' + crest(club.club.name, club.club.color && club.club.color !== '#e8eef8' ? club.club.color : '#ff9440', 'tú', 34) + '<div><b>' + club.club.name.replace(/</g, '') + '</b><div class="k-mut">Temporada ' + club.season + ' · ' + (DV[club.div] || '') + ' · jornada ' + Math.min((club.round || 0) + 1, 14) + '/14</div></div></div>' : '';
    st.innerHTML = '<div class="k-wrap"><div class="k-brand"><div class="k-row">' + logo(84) + '<div><div class="k-kick">Liga oficial</div><h1 class="k-word">Dominio</h1></div></div>' +
      '<span class="k-tag" style="align-self:flex-start"><span>5 contra 5 · temporada · divisiones</span></span><p class="k-lead">Forma tu club, alinea a tus bots y conquista los puntos A, B y C. Cada partido cuenta: experiencia, fichajes, ascensos.</p>' + clubCard + '</div>' +
      '<nav aria-label="Menú principal">' +
      '<button class="k-btn k-main" id="goLiga"><span class="k-ix">01</span><span>Liga 5 vs 5<small>Modo oficial · tu club, la temporada y las divisiones</small></span><span class="k-go">▶</span></button>' +
      '<button class="k-btn" id="goQuick"><span class="k-ix">02</span><span>Partida rápida<small>Dominio 5 contra 5 en el mapa de la liga, sin club</small></span><span class="k-go">▶</span></button>' +
      '<button class="k-btn" id="goCampaign"><span class="k-ix">03</span><span>Campaña<small>Cuatro facciones · el distrito entero</small></span><span class="k-go">▶</span></button>' +
      '<button class="k-btn" id="goMatch"><span class="k-ix">04</span><span>Enfrentamiento 6 vs 6<small>Duelo por equipos en la arena</small></span><span class="k-go">▶</span></button>' +
      '<button class="k-btn" id="go"><span class="k-ix">05</span><span>Polígono de tiro<small>Prueba las armas y los controles</small></span><span class="k-go">▶</span></button></nav>' +
      '<div class="k-foot"><span class="k-hint">Mando:<b>↑↓</b>elegir<b>✕</b>aceptar · Teclado y ratón · Táctil</span><span class="k-hint" style="opacity:.6">versión de desarrollo</span></div></div>';
    const q = document.getElementById('goQuick'); for (const ev of ['click']) q.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); location.href = location.pathname + '?mapa=7'; });
    MENU.stop = nav(st); setTimeout(() => { const b = document.getElementById('goLiga'); if (b) b.focus(); }, 0);
  }
  /* sólo la portada (sin modo elegido en la dirección) es menú: los enlaces directos (?mapa=…, ?liga=1, #partida) siguen arrancando como antes */
  if (!/[?&](mapa|liga)=|partida/.test(location.search + location.hash)) buildMenu();
})();
