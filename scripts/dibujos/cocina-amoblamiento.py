# Dibuja planta y vistas (muros oeste y sur) del amoblamiento de la Cocina, con las medidas de obra,
# y las escribe en ambientes/cocina.html entre <!--AMOB--> y <!--/AMOB-->.
# Uso: python scripts/dibujos/cocina-amoblamiento.py
import io, sys
S = 100  # unidades por metro
F = "font-family:inherit"
MURO = 'fill="#3a3a36"'
OUT = []

def fmt(v):
    return ('%.2f' % v).replace('.', ',')

class D:
    def __init__(s): s.p = []
    def a(s, t): s.p.append(t)
    def rect(s, x, y, w, h, fill='#eae6da', stroke='#8f8a76', sw=1, extra=''):
        s.a(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>')
    def line(s, x1, y1, x2, y2, stroke='#8f8a76', sw=1, extra=''):
        s.a(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" stroke-width="{sw}" {extra}/>')
    def text(s, x, y, t, size=8, anchor='middle', fill='#4f4d47', extra='', bold=False):
        w = ' font-weight="600"' if bold else ''
        s.a(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}"{w} {extra}>{t}</text>')
    def dimh(s, x1, x2, y, t=None, size=7, up=True):
        s.line(x1, y, x2, y, '#8a877e', 0.7)
        for x in (x1, x2): s.line(x, y - 3, x, y + 3, '#8a877e', 0.7)
        s.text((x1 + x2) / 2, y - 2.5 if up else y + 8, t or fmt(abs(x2 - x1) / S), size)
    def dimv(s, y1, y2, x, t=None, size=7, left=True):
        s.line(x, y1, x, y2, '#8a877e', 0.7)
        for y in (y1, y2): s.line(x - 3, y, x + 3, y, '#8a877e', 0.7)
        cx = x - 2.5 if left else x + 7.5
        cy = (y1 + y2) / 2
        s.text(cx, cy, t or fmt(abs(y2 - y1) / S), size, extra=f'transform="rotate(-90 {cx:.1f} {cy:.1f})"')
    def svg(s, vb, maxw, label):
        return f'<svg viewBox="{vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="{label}" style="width:100%;max-width:{maxw}px;height:auto;display:block;margin:0 auto;background:#fdfcf9;border:1px solid #e3e0d7;border-radius:6px">' + ''.join(s.p) + '</svg>'

T = 15  # muro 0,15

# ───────── PLANTA ─────────
# X = distancia a la pared oeste (crece hacia la izquierda), Y = distancia al muro sur (crece hacia abajo).
p = D()
OX, OY = 345, 60
px = lambda X: OX - X * S
py = lambda Y: OY + Y * S
# muros
p.rect(px(0), py(0) - T, T, 301 + 2 * T, '#3a3a36', 'none', 0)                 # oeste
p.rect(px(0.515), py(0) - T, 0.515 * S, T, '#3a3a36', 'none', 0)               # sur, oeste de la ventana
p.rect(px(2.78), py(0) - T, (2.78 - 1.505) * S, T, '#3a3a36', 'none', 0)       # sur, entre ventana y corrediza
p.rect(px(1.505), py(0) - T, 0.99 * S, T, '#dcecf5', '#1f7fae', 1)             # ventana
p.text(px(1.01), py(0) - T - 4, 'Ventana 1,00 corrediza', 7, fill='#1f7fae')
p.line(px(2.78), py(0) - T / 2, px(3.25), py(0) - T / 2, '#2e2e2b', 2, 'stroke-dasharray="5 3"')
p.text(px(3.02), py(0) - T - 4, 'corrediza del Comedor →', 7)
p.rect(px(2.05), py(3.01), 2.05 * S, T, '#3a3a36', 'none', 0)                  # norte
p.text(px(1.05), py(3.01) + T + 9, 'Muro norte (pasillo)', 7)
p.text(px(0) + T + 4, py(1.5), 'Muro oeste (Hab. 1)', 7, extra=f'transform="rotate(90 {px(0)+T+4:.1f} {py(1.5):.1f})"')
# mesada en L
p.a(f'<path d="M {px(0):.1f} {py(0):.1f} L {px(1.80):.1f} {py(0):.1f} L {px(1.80):.1f} {py(0.60):.1f} L {px(0.60):.1f} {py(0.60):.1f} L {px(0.60):.1f} {py(2.26):.1f} L {px(0):.1f} {py(2.26):.1f} Z" fill="#f4f2ea" stroke="#8f8a76" stroke-width="1.2"/>')
# módulos bajo mesada (líneas de frente)
for Y in (1.10, 1.70):
    p.line(px(0.60), py(Y), px(0), py(Y), '#8f8a76', 1)
for X in (0.60, 0.62, 1.42):
    p.line(px(X), py(0.60), px(X), py(0), '#bdb8a6', 0.8, 'stroke-dasharray="2 2"')
# alacena (colgada) punteada
p.a(f'<path d="M {px(0):.1f} {py(0):.1f} L {px(0.32):.1f} {py(0):.1f} L {px(0.32):.1f} {py(1.70):.1f} L {px(0.40):.1f} {py(1.70):.1f} L {px(0.40):.1f} {py(2.26):.1f} L {px(0.70):.1f} {py(2.26):.1f} L {px(0.70):.1f} {py(3.01):.1f} L {px(0):.1f} {py(3.01):.1f}" fill="none" stroke="#a9825a" stroke-width="1" stroke-dasharray="4 3"/>')
# bacha
p.rect(px(1.29), py(0.10), 0.54 * S, 0.40 * S, '#e3ecf2', '#5d7f95', 1.1, 'rx="5"')
p.a(f'<circle cx="{px(1.02):.1f}" cy="{py(0.30):.1f}" r="3" fill="none" stroke="#5d7f95"/>')
p.text(px(1.02), py(0.30) + 15, 'Bacha centrada', 6.5)
# cocina
p.rect(px(0.60), py(1.10), 0.60 * S, 0.60 * S, '#e9e9e6', '#6d6d68', 1.2)
for dx in (0.15, 0.45):
    for dy in (0.15, 0.45):
        p.a(f'<circle cx="{px(dx):.1f}" cy="{py(1.10+dy):.1f}" r="7" fill="none" stroke="#6d6d68"/>')
p.text(px(0.30), py(1.40) + 3, 'Cocina', 7.5, bold=True)
# heladera
p.rect(px(0.73), py(2.28), 0.70 * S, 0.70 * S, '#eef0f1', '#6d6d68', 1.2)
p.text(px(0.38), py(2.63) + 3, 'Heladera', 7.5, bold=True)
p.text(px(0.38), py(2.63) + 12, '≤ 0,70', 6.5)
# puerta de la heladera (bisagra del lado del muro norte, abre hacia la mesada)
p.a(f'<path d="M {px(0.73):.1f} {py(2.98):.1f} L {px(1.38):.1f} {py(2.98)-0.08*S:.1f}" stroke="#6d6d68" stroke-width="1"/>')
p.a(f'<path d="M {px(0.73):.1f} {py(2.28):.1f} A {0.70*S:.1f} {0.70*S:.1f} 0 0 0 {px(1.38):.1f} {py(2.98)-0.08*S:.1f}" fill="none" stroke="#b0ab99" stroke-width="0.8" stroke-dasharray="3 2"/>')
# barra
p.rect(px(2.40), py(0), 0.60 * S, 1.80 * S, '#eae6da', '#8f8a76', 1.2)
p.line(px(2.28), py(0), px(2.28), py(1.80), '#b0ab99', 0.8, 'stroke-dasharray="3 2"')
p.text(px(2.34), py(1.80) + 9, 'vuelo', 5.5, fill='#8a877e')
# paso de entrada a la cocina, entre la punta de la barra y el muro norte
p.dimv(py(1.80), py(3.01), px(2.10), '1,21 paso', left=False)
# mueble de la barra: rincón ciego (0–0,60, puerta hacia el Comedor) y dos cajoneras de 0,60 (0,60–1,20 y 1,20–1,80)
p.rect(px(2.28), py(0), 0.48 * S, 0.60 * S, '#dedacb', '#8f8a76', 0.8)
for Y in (0.60, 1.20):
    p.line(px(2.28), py(Y), px(1.80), py(Y), '#8f8a76', 0.8)
p.text(px(2.04), py(0.30) + 2, 'ciego', 6, fill='#8a877e')
p.line(px(2.28), py(0.55), px(2.78), py(0.55), '#6d6d68', 1)
p.a(f'<path d="M {px(2.28):.1f} {py(0.05):.1f} A {0.50*S:.1f} {0.50*S:.1f} 0 0 0 {px(2.78):.1f} {py(0.55):.1f}" fill="none" stroke="#b0ab99" stroke-width="0.8" stroke-dasharray="3 2"/>')
p.text(px(2.53), py(0.55) + 9, 'puerta al Comedor', 5.5, fill='#8a877e')
p.text(px(2.04), py(1.20), 'Barra 0,60 × 1,80', 7, bold=True, extra=f'transform="rotate(-90 {px(2.04):.1f} {py(1.20):.1f})"')
# rótulos de muebles
p.text(px(0.30), py(0.85) + 3, 'Esquinero', 6.5, extra=f'transform="rotate(-90 {px(0.30):.1f} {py(0.85)+3:.1f})"')
p.text(px(0.30), py(1.98) + 3, 'Cajonera', 6.5, extra=f'transform="rotate(-90 {px(0.30):.1f} {py(1.98)+3:.1f})"')
p.text(px(1.61), py(0.45), 'Esp.', 6.5)
p.text(px(1.20), py(1.55), 'Pasillo de trabajo', 7, fill='#8a877e')
p.dimh(px(0.60), px(1.80), py(1.30), '1,20')
p.text(px(0.16), py(0.30), 'alacena arriba', 6, fill='#a9825a', extra=f'transform="rotate(-90 {px(0.16):.1f} {py(0.30):.1f})"')
# cotas muro oeste (a la derecha)
xd = px(0) + T + 18
marcas = [0, 0.60, 1.10, 1.70, 2.26, 3.01]
for a, b in zip(marcas, marcas[1:]):
    p.dimv(py(a), py(b), xd, left=False)
p.dimv(py(0), py(3.01), xd + 20, '3,01', left=False)
# cotas muro sur (arriba)
yd = py(0) - T - 18
ms = [0, 0.515, 1.505, 1.80, 2.40, 2.78]
for a, b in zip(ms, ms[1:]):
    p.dimh(px(a), px(b), yd, {0.515: '0,52', 1.505: '0,99', 1.80: '0,30'}.get(b))
plano = p.svg('0 0 420 400', 560, 'Planta del amoblamiento de la Cocina con medidas de obra')

# ───────── VISTA MURO OESTE (parado en la cocina mirando al oeste: sur a la izquierda) ─────────
v = D()
OX2, PISO = 40, 300
vx = lambda Y: OX2 + Y * S
vy = lambda H: PISO - H * S
v.rect(vx(-0.15), vy(2.60), 15, 260, '#3a3a36', 'none', 0)
v.rect(vx(3.01), vy(2.60), 15, 260, '#3a3a36', 'none', 0)
v.line(vx(-0.15), vy(0), vx(3.16), vy(0), '#2e2e2b', 1.6)
v.line(vx(-0.15), vy(2.60), vx(3.16), vy(2.60), '#2e2e2b', 1.2)
v.text(vx(-0.15) + 2, vy(2.60) - 4, 'cielorraso 2,60', 6.5, anchor='start', fill='#8a877e')
v.text(vx(-0.15), vy(0) + 44, '← muro sur', 6.5, anchor='start', fill='#8a877e')
v.text(vx(3.16), vy(0) + 44, 'muro norte →', 6.5, anchor='end', fill='#8a877e')
# salpicadero
v.rect(vx(0), vy(1.50), 1.10 * S, 0.60 * S, '#f1efe8', 'none', 0)
v.rect(vx(1.70), vy(1.50), 0.56 * S, 0.60 * S, '#f1efe8', 'none', 0)
v.rect(vx(1.10), vy(1.62), 0.60 * S, 0.72 * S, '#f1efe8', 'none', 0)
# bajo mesada
def bajo(y0, y1, puertas=1, cajones=0):
    v.rect(vx(y0), vy(0.86), (y1 - y0) * S, 0.76 * S, '#eae6da', '#8f8a76', 1)
    v.rect(vx(y0), vy(0.10), (y1 - y0) * S, 0.10 * S, '#d9d4c3', '#8f8a76', 0.8)
    if cajones:
        for k in range(1, cajones):
            h = 0.10 + 0.76 * k / cajones
            v.line(vx(y0), vy(h), vx(y1), vy(h), '#8f8a76', 0.8)
    elif puertas == 2:
        v.line(vx((y0 + y1) / 2), vy(0.86), vx((y0 + y1) / 2), vy(0.10), '#8f8a76', 0.8)
bajo(0, 1.10)
v.rect(vx(0), vy(0.86), 0.60 * S, 0.76 * S, '#dedacb', '#8f8a76', 1)
v.text(vx(0.30), vy(0.50), 'rincón', 6.5, fill='#8a877e')
v.text(vx(0.85), vy(0.50), 'esquinero', 6.5, fill='#8a877e')
bajo(1.70, 2.26, cajones=3)
v.text(vx(1.98), vy(0.62), 'cajonera', 6.5, fill='#8a877e')
# mesada
for a, b in ((0, 1.10), (1.70, 2.26)):
    v.rect(vx(a), vy(0.90), (b - a) * S, 4, '#bfb9a8', '#7d7866', 0.8)
# cocina
v.rect(vx(1.10), vy(0.90), 60, 90, '#e9e9e6', '#6d6d68', 1.2)
v.rect(vx(1.15), vy(0.70), 50, 45, '#d4d6d6', '#6d6d68', 0.9)
v.text(vx(1.40), vy(0.45) + 3, 'horno', 6.5)
v.text(vx(1.40), vy(0.80), 'cocina', 7, bold=True)
# heladera
v.rect(vx(2.28), vy(1.80), 70, 180, '#eef0f1', '#6d6d68', 1.2)
v.line(vx(2.28), vy(1.15), vx(2.98), vy(1.15), '#6d6d68', 0.9)
v.text(vx(2.63), vy(0.80), 'heladera', 7, bold=True)
v.text(vx(2.63), vy(0.80) + 9, '≤ 0,70 × 1,80', 6.5)
# alacenas
def mod(y0, y1, h0, h1, fill='#d8c3a5', txt=None, size=6.5):
    v.rect(vx(y0), vy(h1), (y1 - y0) * S, (h1 - h0) * S, fill, '#8a6a46', 1)
    if txt: v.text(vx((y0 + y1) / 2), vy((h0 + h1) / 2) + 2.5, txt, size, fill='#5c4a33')
mod(0, 0.55, 1.50, 2.25); mod(0.55, 1.10, 1.50, 2.25)
mod(1.10, 1.70, 1.62, 2.25)
v.rect(vx(1.10), vy(1.62), 60, 5, '#c3c7ca', '#6d6d68', 1)
v.text(vx(1.40), vy(1.62) + 11, 'campana slim', 6.5)
v.line(vx(1.40), vy(2.25), vx(1.40), vy(2.60), '#8a877e', 1.4, 'stroke-dasharray="3 2"')
mod(1.70, 2.26, 1.50, 1.92, '#f6efe4')
v.rect(vx(1.755), vy(1.78), 45, 26, '#e9e9e6', '#6d6d68', 1)
v.text(vx(1.98), vy(1.66), 'microondas', 6.5)
mod(1.70, 2.26, 1.92, 2.25)
mod(2.26, 3.01, 1.85, 2.25, txt='fondo 0,60–0,70')
for a, b in ((0, 0.55), (0.55, 1.10), (1.10, 1.70), (1.70, 2.26), (2.26, 3.01)):
    mod(a, b, 2.25, 2.60, '#e6d6bf')
v.text(vx(0.55), vy(2.43) + 2.5, 'cajón alto (lo que se usa poco)', 6.5, fill='#5c4a33')
# tira LED
for a, b in ((0.02, 1.08), (1.72, 2.24)):
    v.line(vx(a), vy(1.50) + 1.5, vx(b), vy(1.50) + 1.5, '#e0b100', 2.2)
# tomas y llaves
def caja(y0, y1, h, t, tip, hecha=True, color='#00897b'):
    # la caja va en un grupo con su <title>: tooltip.js lo muestra al pasar el mouse (o tocar en el celular)
    dash = '' if hecha else 'stroke-dasharray="2 1.4"'
    v.a(f'<g><title>{tip}</title><rect x="{vx(y0)-4:.1f}" y="{vy(h)-8:.1f}" width="{(y1-y0)*S+8:.1f}" height="16" fill="transparent"/>')
    v.rect(vx(y0), vy(h) - 3, (y1 - y0) * S, 6, '#fff', color, 1.2, dash)
    v.a('</g>')
    if t: v.text(vx((y0 + y1) / 2), vy(h) - 5.5, t, 6, fill=color)
EMB = 'ya embutida, medida en obra con revoque grueso'
ALT = 'Altura: 1,20–1,25 m del contrapiso → ≈1,16–1,21 del piso terminado (0,26–0,31 sobre la mesada)'
caja(0.31, 0.43, 1.185, 'toma doble',
     f'Toma doble sobre la mesada ({EMB}) | Muro oeste: a 0,31–0,43 m del muro sur (centro 0,37) y a 2,59–2,71 del muro norte | {ALT} | Sobre el rincón de la L — TUG 3')
caja(1.94, 2.04, 1.185, 'llave B + toma',
     f'Llave B (tira LED) + toma, en la misma caja ({EMB}) | Muro oeste: a 0,98–1,08 m del muro norte y a 1,94–2,04 del muro sur | {ALT} | A 0,24 m del costado de la cocina — IUG 1 + TUG 3')
caja(2.32, 2.42, 1.185, '',
     f'Toma de la heladera ({EMB}) | Muro oeste: a 0,60–0,70 m del muro norte y a 2,32–2,42 del muro sur | Altura: 1,20–1,25 m del contrapiso → ≈1,16–1,21 del piso terminado | Queda tapada detrás de la heladera. Sola, sin zapatilla — TUG 3')
v.text(vx(2.37), vy(1.185) + 11, 'toma (detrás)', 6, fill='#00897b')
caja(1.53, 1.63, 1.95, 'toma campana',
     'Toma de la campana — A HACER | Muro oeste: centro a 1,58 m del muro sur (≈18 cm al costado del caño, que sube a 1,40) y a ≈1,44 del muro norte | Altura: 1,99 m del contrapiso → 1,95 del piso terminado | Queda dentro del módulo de alacena de arriba de la campana — TUG 3', False)
caja(2.05, 2.15, 1.85, '',
     'Toma del microondas — A HACER | Muro oeste: centro a 0,92 m del muro norte y a 2,10 del muro sur | Altura: 1,89 m del contrapiso → 1,85 del piso terminado | En el fondo del nicho, arriba del aparato (nunca detrás) — TUG 3', False)
v.text(vx(2.03), vy(1.85) + 2, 'toma', 6, anchor='end', fill='#00897b')
# cotas horizontales (abajo)
mk = [0, 0.60, 1.10, 1.70, 2.26, 3.01]
for a, b in zip(mk, mk[1:]):
    v.dimh(vx(a), vx(b), vy(0) + 14, up=False)
v.dimh(vx(0), vx(3.01), vy(0) + 30, '3,01', up=False)
# cotas verticales (izquierda)
xh = vx(-0.15) - 10
for a, b in ((0, 0.90), (0.90, 1.50), (1.50, 2.25), (2.25, 2.60)):
    v.dimv(vy(a), vy(b), xh)
v.text(vx(1.10) - 3, vy(1.62) + 3, '1,62', 6, anchor='end', fill='#8a877e')
v.text(vx(2.98) + 3, vy(1.80) + 3, '', 6)
oeste = v.svg('-10 0 400 355', 640, 'Vista del muro oeste de la Cocina')

# ───────── VISTA MURO SUR (parado en la cocina mirando al sur: este a la izquierda, oeste a la derecha) ─────────
w = D()
OX3 = 370
wx = lambda X: OX3 - X * S
wy = lambda H: PISO - H * S
w.rect(wx(0), wy(2.60), 15, 260, '#3a3a36', 'none', 0)
w.line(wx(3.10), wy(0), wx(-0.15), wy(0), '#2e2e2b', 1.6)
w.line(wx(3.10), wy(2.60), wx(-0.15), wy(2.60), '#2e2e2b', 1.2)
w.text(wx(-0.15), wy(0) + 44, 'muro oeste →', 6.5, anchor='end', fill='#8a877e')
# ventana
w.rect(wx(1.505), wy(1.98), 99, 100, '#e3f0f7', '#1f7fae', 1.2)
w.line(wx(1.01), wy(1.98), wx(1.01), wy(0.98), '#1f7fae', 1)
w.text(wx(1.01), wy(1.48), 'ventana corrediza', 6.5, fill='#1f7fae')
w.text(wx(1.505) - 3, wy(0.94) + 2, 'zócalo de granito', 5.5, anchor='end')
# corrediza del comedor
w.rect(wx(3.10), wy(2.10), 32, 210, '#e3f0f7', '#1f7fae', 1, 'stroke-dasharray="4 2"')
w.text(wx(2.94), wy(2.20), 'corrediza', 6.5, fill='#1f7fae')
# alacena del muro oeste, cortada
w.rect(wx(0.32), wy(2.60), 32, 110, '#d8c3a5', '#8a6a46', 1)
w.text(wx(0.16), wy(2.05), 'alacena', 6, fill='#5c4a33', extra=f'transform="rotate(-90 {wx(0.16):.1f} {wy(2.05):.1f})"')
# zócalo de granito bajo la ventana
w.rect(wx(1.505), wy(0.98), 99, 8, '#bfb9a8', '#7d7866', 0.8)
# bajo mesada
def b2(x0, x1, label=None, sep=None):
    w.rect(wx(x1), wy(0.86), (x1 - x0) * S, 76, '#eae6da', '#8f8a76', 1)
    w.rect(wx(x1), wy(0.10), (x1 - x0) * S, 10, '#d9d4c3', '#8f8a76', 0.8)
    if sep: w.line(wx(sep), wy(0.86), wx(sep), wy(0.10), '#8f8a76', 0.8)
    if label: w.text(wx((x0 + x1) / 2), wy(0.55), label, 6.5, fill='#8a877e')
b2(0, 0.60, 'rincón')
b2(0.62, 1.42, 'bajo bacha', sep=1.02)
b2(1.42, 1.80, 'esp.')
w.rect(wx(0.62), wy(0.86), 2, 76, '#d9d4c3', '#8f8a76', 0.6)
w.rect(wx(1.80), wy(0.90), 180, 4, '#bfb9a8', '#7d7866', 0.8)
# bacha (en corte, punteada) y grifería
w.rect(wx(1.29), wy(0.90), 54, 18, 'none', '#5d7f95', 1, 'stroke-dasharray="3 2"')
w.a(f'<path d="M {wx(1.02):.1f} {wy(0.90):.1f} L {wx(1.02):.1f} {wy(1.18):.1f} Q {wx(1.02):.1f} {wy(1.24):.1f} {wx(1.10):.1f} {wy(1.22):.1f} L {wx(1.10):.1f} {wy(1.16):.1f}" fill="none" stroke="#5d7f95" stroke-width="2"/>')
# barra
w.rect(wx(2.28), wy(0.86), 48, 76, '#eae6da', '#8f8a76', 1)
w.rect(wx(2.28), wy(0.10), 48, 10, '#d9d4c3', '#8f8a76', 0.8)
w.rect(wx(2.40), wy(0.90), 60, 4, '#bfb9a8', '#7d7866', 0.8)
w.text(wx(2.34), wy(0.90) - 3, 'vuelo 0,12', 5.5, fill='#8a877e')
w.text(wx(2.04), wy(0.55), 'barra', 6.5, bold=True)
# caja llave C + toma
w.a(f'<g><title>Llave C (luces de la barra) + toma, en la misma caja (ya embutida, medida en obra con revoque grueso) | Muro sur: a 0,58 m del borde este de la ventana, a ≈0,60–0,70 de la corrediza del Comedor y ≈2,10 de la pared oeste (cae sobre la barra, que va de 1,80 a 2,40) | Altura: 1,20–1,25 m del contrapiso → ≈1,16–1,21 del piso terminado (≈0,30 sobre la barra) — IUG 1 + TUG 3</title><rect x="{wx(2.135)-4:.1f}" y="{wy(1.185)-8:.1f}" width="18" height="16" fill="transparent"/>')
w.rect(wx(2.135), wy(1.185) - 3, 10, 6, '#fff', '#00897b', 1.2)
w.a('</g>')
w.text(wx(2.085), wy(1.185) - 5.5, 'llave C + toma', 6, fill='#00897b')
# cotas
ms = [0, 0.515, 1.505, 1.80, 2.40, 2.78]
for a, b in zip(ms, ms[1:]):
    w.dimh(wx(b), wx(a), wy(0) + 14, {0.515: '0,52', 1.505: '0,99', 1.80: '0,30'}.get(b), up=False)
w.dimh(wx(2.085), wx(1.505), wy(1.185) + 12, '0,58', 6)
xr = wx(0) + 15 + 12
for a, b in ((0, 0.90), (0.90, 0.98), (0.98, 1.98), (1.98, 2.60)):
    w.dimv(wy(a), wy(b), xr, '0,08' if b == 0.98 else None, left=False)
sur = w.svg('30 28 380 327', 640, 'Vista del muro sur de la Cocina')

# ───────── BARRA: vistas desde la Cocina (mirando al este) y desde el Comedor (mirando al oeste) ─────────
b = D()
def barra_vista(x0, desde_cocina):
    # Y (distancia al muro sur) crece hacia la izquierda mirando al este y hacia la derecha mirando al oeste
    bx = (lambda Y: x0 - Y * S) if desde_cocina else (lambda Y: x0 + Y * S)
    izq = lambda a, c: min(bx(a), bx(c))
    by = lambda H: 150 - H * S
    # muro sur (de canto)
    mx = bx(0) if desde_cocina else bx(0) - 15
    b.rect(mx, by(1.40), 15, 140, '#3a3a36', 'none', 0)
    b.line(min(bx(0), bx(1.70)) - 5, by(0), max(bx(0), bx(1.70)) + 5, by(0), '#2e2e2b', 1.4)
    def mod(a, c, fill='#eae6da'):
        b.rect(izq(a, c), by(0.86), abs(bx(c) - bx(a)), 76, fill, '#8f8a76', 1)
        b.rect(izq(a, c), by(0.10), abs(bx(c) - bx(a)), 10, '#d9d4c3', '#8f8a76', 0.8)
    if desde_cocina:
        mod(0, 0.60, '#dedacb')
        b.text((bx(0) + bx(0.60)) / 2, by(0.52), 'lado del especiero', 6, fill='#8a877e')
        b.text((bx(0) + bx(0.60)) / 2, by(0.52) + 9, '(rincón ciego detrás)', 6, fill='#8a877e')
        for a, c in ((0.60, 1.20), (1.20, 1.80)):
            mod(a, c)
            for H in (0.40, 0.68):
                b.line(izq(a, c), by(H), izq(a, c) + abs(bx(c) - bx(a)), by(H), '#8f8a76', 0.8)
            for H in (0.77, 0.54, 0.25):
                cx = (bx(a) + bx(c)) / 2
                b.line(cx - 8, by(H), cx + 8, by(H), '#6d6d68', 1.4)
        b.rect(izq(0, 1.80), by(0.90), 180, 4, '#bfb9a8', '#7d7866', 0.8)
        b.text((bx(0) + bx(1.80)) / 2, by(1.10), 'Desde la Cocina (mirando al este)', 7, bold=True)
        ms = [0, 0.60, 1.20, 1.80]
    else:
        mod(0, 0.50)
        b.rect(izq(0.50, 1.80), by(0.86), 130, 76, '#f1efe8', '#8f8a76', 1)
        b.rect(izq(0.50, 1.80), by(0.10), 130, 10, '#d9d4c3', '#8f8a76', 0.8)
        b.line(bx(0.44), by(0.60), bx(0.44), by(0.40), '#6d6d68', 1.4)
        b.text(bx(0.25), by(0.50), 'puerta', 6, fill='#8a877e')
        b.text(bx(0.25), by(0.50) + 8, '(rincón ciego)', 6, fill='#8a877e')
        b.text(bx(1.15), by(0.50), 'panel liso (fondo de los cajones)', 6, fill='#8a877e')
        b.rect(izq(0, 1.80), by(0.90), 180, 4, '#bfb9a8', '#7d7866', 0.8)
        b.text((bx(0) + bx(1.80)) / 2, by(1.10), 'Desde el Comedor (mirando al oeste)', 7, bold=True)
        b.text((bx(0) + bx(1.80)) / 2, by(0.90) - 5, 'la tapa vuela 0,12 sobre este lado', 5.5, fill='#8a877e')
        ms = [0, 0.50, 1.80]
    for a, c in zip(ms, ms[1:]):
        b.dimh(izq(a, c), izq(a, c) + abs(bx(c) - bx(a)), by(0) + 13, up=False)
barra_vista(230, True)
barra_vista(280, False)
b.text(255, 5, 'muro sur (de canto)', 6, fill='#8a877e')
for H0, H1 in ((0, 0.10), (0.10, 0.90)):
    b.dimv(150 - H0 * S, 150 - H1 * S, 38)
barra = b.svg('22 -4 450 179', 640, 'Vistas del mueble de la barra')

html = '''<h2>Dibujo del amoblamiento <span style="font-weight:400;color:#8a877e;font-size:12.5px">con las medidas de obra</span></h2>
<p style="font-size:12.5px;color:#8a877e">Medidas en metros, terminadas (con revoque fino y piso puesto). Planta con el norte hacia abajo y el este a la izquierda, igual que el esquema de arriba. Las cajas de luz y tomas con borde lleno ya están embutidas; las punteadas faltan hacer.</p>
<h3 style="font-size:13.5px;margin:14px 0 6px">Planta</h3>
''' + plano + '''
<h3 style="font-size:13.5px;margin:18px 0 6px">Muro oeste — parado en la Cocina, mirando hacia la Habitación 1</h3>
''' + oeste + '''
<h3 style="font-size:13.5px;margin:18px 0 6px">Muro sur — mirando hacia la ventana y la galería</h3>
''' + sur + '''
<h3 style="font-size:13.5px;margin:18px 0 6px">Mueble de la barra — despensa de uso diario</h3>
''' + barra + '''
<p style="font-size:12px;color:#8a877e;margin-top:6px">Del lado de la Cocina: 2 cajoneras de 0,60 con 3 cajones de extensión total cada una (0,56 libres por dentro) (uno bajo arriba, dos hondos abajo), para la mercadería de la semana. Los primeros 0,60 desde el muro sur quedan tapados por el especiero de la mesada sur: ese rincón ciego se abre desde el Comedor, con una puerta de 0,50 (bisagra del lado norte) debajo del vuelo de la tapa, para la reserva (packs, conservas). Interior útil ≈ 0,44 de fondo × 0,70 de alto.</p>
<p style="font-size:12px;color:#8a877e;margin-top:8px">Alturas: zócalo 0,10 · mesada 0,90 · alacena de 1,50 a 2,25 y cajón alto hasta el cielorraso (2,60) · campana slim abajo a ~1,62 (0,70 sobre las hornallas) · nicho del microondas 0,56 de ancho, 0,40 de fondo, de 1,52 a 1,92 · módulo sobre la heladera de 1,85 a 2,25, de 0,60–0,70 de fondo.</p>
'''
import os, re
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'ambientes', 'cocina.html')
doc = io.open(f, encoding='utf-8').read()
doc = re.sub(r'<!--AMOB-->.*?<!--/AMOB-->\n', lambda m: '<!--AMOB-->\n' + html + '<!--/AMOB-->\n', doc, flags=re.S)
io.open(f, 'w', encoding='utf-8', newline='').write(doc)
print('Dibujo del amoblamiento de la Cocina actualizado.')
