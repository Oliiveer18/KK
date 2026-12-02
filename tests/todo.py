"""Lanzador de tests por niveles (profesional: rápido por defecto, completo solo cuando hace falta).
  python3 tests/todo.py            nivel RAPIDO: funcionales cortos (≈ 15 min), 2 en paralelo
  python3 tests/todo.py completo   además los medios (render, zombis, mapa) y los de tiempo, estos últimos en serie y solos
  python3 tests/todo.py largo      además simulaciones (no incluidas aquí: tests/partida_simulada.py y tests/calibracion.py)
  python3 tests/todo.py nombre     solo los tests cuyo nombre contenga «nombre»
Los tests sensibles al tiempo (presupuesto, explosiones_picos, rendimiento, sombra_cull…) nunca corren en paralelo con otros: darían fallos falsos por carga."""
import subprocess, sys, glob, os, time
from concurrent.futures import ThreadPoolExecutor
SERIE = {'presupuesto', 'explosiones_picos', 'rendimiento', 'streaming_pool', 'sombra_cull', 'mapa_ritmo', 'resolucion_dinamica', 'zombis_rendimiento'}
LENTOS = {'audio_mundo', 'goteo', 'clases', 'estrategia', 'ofensiva', 'inventario', 'granadas', 'mejoras', 'ingenieros', 'logistica', 'barras', 'abatido_campana'}
RAPIDO_EXCLUIR_PREFIJOS = ('zombis_', 'fusion', 'distrito_', 'calles_', 'caras_', 'aspecto', 'horizontal')
arg = sys.argv[1] if len(sys.argv) > 1 else 'rapido'; niveles = {'rapido', 'completo', 'largo'}
todos = [os.path.basename(f)[:-3] for f in sorted(glob.glob('tests/*.py')) if os.path.basename(f)[:-3] not in {'todo', 'partida_simulada', 'calibracion'}]
if arg in niveles:
    sel = [n for n in todos if arg != 'rapido' or (n not in LENTOS and not n.startswith(RAPIDO_EXCLUIR_PREFIJOS) and n not in SERIE)]
    if arg != 'rapido': sel = todos
else: sel = [n for n in todos if arg in n]
def correr(n):
    t = time.time()
    try: r = subprocess.run([sys.executable, f'tests/{n}.py'], capture_output=True, text=True, timeout=420); ok = r.returncode == 0; txt = r.stdout + r.stderr
    except subprocess.TimeoutExpired: ok = False; txt = 'FALLO TIMEOUT'
    f = [l[:150] for l in txt.splitlines() if l.startswith('FALLO ')][:2]; print(('OK   ' if ok else 'FALLA'), n, round(time.time() - t), 's', *f, flush=True); return n, ok
par = [n for n in sel if n not in SERIE]; ser = [n for n in sel if n in SERIE]
with ThreadPoolExecutor(2) as ex: res = list(ex.map(correr, par))
res += [correr(n) for n in ser]
mal = [n for n, ok in res if not ok]; print(f'\nresumen: {len(res) - len(mal)} de {len(res)} pasan', ('· fallan: ' + ', '.join(mal)) if mal else ''); sys.exit(1 if mal else 0)
