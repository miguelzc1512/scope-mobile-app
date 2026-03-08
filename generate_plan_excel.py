import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

wb = openpyxl.Workbook()

# ─── Estilos ───────────────────────────────────────────────────────────────────
BLACK    = "00000000"
WHITE    = "00FFFFFF"
ZINC900  = "0018181B"
ZINC100  = "00F4F4F5"
ZINC50   = "00FAFAFA"
EMERALD  = "00059669"
RED      = "00DC2626"
AMBER    = "00D97706"

def hdr_fill(hex_color):
    return PatternFill("solid", fgColor=hex_color)

def thin_border():
    s = Side(style="thin", color="00D4D4D8")
    return Border(left=s, right=s, top=s, bottom=s)

def bold(size=11, color=BLACK, italic=False):
    return Font(name="Calibri", bold=True, size=size, color=color, italic=italic)

def normal(size=11, color=BLACK, italic=False):
    return Font(name="Calibri", size=size, color=color, italic=italic)

def center():
    return Alignment(horizontal="center", vertical="center", wrap_text=True)

def left():
    return Alignment(horizontal="left", vertical="center", wrap_text=True)


def write_sheet(ws, title, headers, col_widths, data_rows, section_rows):
    """
    section_rows: lista de (índice_fila, etiqueta_sección).
    data_rows: lista de (etiqueta, gratis, pro, elite, nota).
    """
    ws.title = title
    ws.sheet_view.showGridLines = False

    # ── Fila de título ────────────────────────────────────────────────────────
    ws.merge_cells("A1:E1")
    c = ws["A1"]
    c.value = "Scope — Comparativa de Planes"
    c.font = bold(16, WHITE)
    c.fill = hdr_fill(ZINC900[2:])
    c.alignment = center()
    ws.row_dimensions[1].height = 32

    # ── Encabezados de columnas ───────────────────────────────────────────────
    hdr_colors = [ZINC900[2:], "004D4D4D", "001E40AF", "006B21A8", "0092400E"]
    hdr_labels = headers
    for col, (lbl, clr) in enumerate(zip(hdr_labels, hdr_colors), start=1):
        c = ws.cell(row=2, column=col, value=lbl)
        c.font = bold(11, WHITE)
        c.fill = hdr_fill(clr)
        c.alignment = center()
        c.border = thin_border()
    ws.row_dimensions[2].height = 24

    # ── Anchos de columna ─────────────────────────────────────────────────────
    for col, w in enumerate(col_widths, start=1):
        ws.column_dimensions[get_column_letter(col)].width = w

    # ── Filas de datos ────────────────────────────────────────────────────────
    ROW_START = 3
    row = ROW_START
    parity = 0

    for item in data_rows:
        if isinstance(item, str):
            # Encabezado de sección
            ws.merge_cells(f"A{row}:E{row}")
            c = ws.cell(row=row, column=1, value=item)
            c.font = bold(11, WHITE)
            c.fill = hdr_fill("002563EB")
            c.alignment = left()
            for col in range(1, 6):
                ws.cell(row=row, column=col).border = thin_border()
            ws.row_dimensions[row].height = 20
            row += 1
            parity = 0
        else:
            label, free, pro, elite, note = item
            bg = "00F9FAFB" if parity % 2 == 0 else WHITE
            parity += 1

            values = [label, free, pro, elite, note]
            for col, val in enumerate(values, start=1):
                c = ws.cell(row=row, column=col, value=val)
                c.fill = hdr_fill(bg[2:])
                c.border = thin_border()
                c.alignment = left() if col in (1, 5) else center()

                if col == 1:
                    c.font = normal(10)
                elif col in (2, 3, 4):
                    if val == "✅":
                        c.font = Font(name="Calibri", size=12, color="00059669")
                    elif val == "❌":
                        c.font = Font(name="Calibri", size=12, color="00DC2626")
                    elif val and val.startswith("⚠"):
                        c.font = Font(name="Calibri", size=11, color="00D97706")
                    else:
                        c.font = normal(10, "003F3F46")
                else:
                    c.font = normal(9, "0071717A", italic=True)

            ws.row_dimensions[row].height = 18
            row += 1


# ═══════════════════════════════════════════════════════════════════════════════
# HOJA 1 — Comparativa completa de planes
# ═══════════════════════════════════════════════════════════════════════════════
ws1 = wb.active
headers = ["Función", "Gratis", "Pro", "Elite", "Notas"]
col_widths = [40, 14, 14, 14, 44]

data = [
    # ── Precios
    "💰  Precios",
    ("Precio mensual",              "$0",         "$4.99/mes",    "$11.99/mes",  "Anual: $49.90 / $119.90"),
    ("Precio anual",                "$0",         "$49.90/año",   "$119.90/año", "Ahorro de ~2 meses vs mensual"),

    # ── Compromisos
    "📋  Compromisos (Deudas y Suscripciones)",
    ("Máx. deudas / compromisos",   "5",          "15",           "Ilimitado",   "✅ Aplicado en código"),
    ("Máx. suscripciones",          "3",          "5",            "Ilimitado",   "✅ Aplicado en código"),
    ("Agregar / Editar / Eliminar", "✅",          "✅",            "✅",          ""),
    ("Sincronización en tiempo real","✅",          "✅",            "✅",          "Firestore onSnapshot"),
    ("Vincular a tarjeta de crédito","✅",          "✅",            "✅",          ""),
    ("Bloqueo premium al límite",   "✅",          "✅",            "❌",          "Muestra PremiumFeatureModal"),

    # ── Ingresos
    "💵  Fuentes de Ingreso",
    ("Máx. fuentes de ingreso",     "1",          "3",            "Ilimitado",   "✅ Aplicado en código"),
    ("Agregar / Editar / Eliminar", "✅",          "✅",            "✅",          "Corregido: serialización de fechas en Firestore"),
    ("Frecuencias",                 "✅",          "✅",            "✅",          "Semanal, Quincenal, Mensual, Anual"),
    ("Día de pago específico",      "✅",          "✅",            "✅",          ""),
    ("Dos días de pago",            "✅",          "✅",            "✅",          "Para frecuencia quincenal (15 y 30)"),
    ("Cálculo total mensual",       "✅",          "✅",            "✅",          "Se calcula automáticamente al guardar"),

    # ── Tarjetas
    "💳  Tarjetas de Crédito",
    ("Máx. tarjetas de crédito",    "1",          "3",            "Ilimitado",   "✅ Aplicado en código"),
    ("Agregar / Editar / Eliminar", "✅",          "✅",            "✅",          ""),
    ("Rastrear corte y día de pago","✅",          "✅",            "✅",          ""),
    ("Rastrear tasa de interés",    "✅",          "✅",            "✅",          "Para el CAT en la página de Estrategia"),
    ("Vincular a compromiso",       "✅",          "✅",            "✅",          ""),

    # ── Buckets
    "🪣  Savings Buckets",
    ("Máx. savings buckets",        "1",          "5",            "Ilimitado",   "✅ Aplicado en código"),
    ("Agregar / Editar / Eliminar", "✅",          "✅",            "✅",          ""),
    ("Deslizador de % asignación",  "✅",          "✅",            "✅",          ""),
    ("Proyección de crecimiento",   "✅",          "✅",            "✅",          "3M/6M/12M/24M — sin restricción para todos"),
    ("Integración con Dashboard",   "✅",          "✅",            "✅",          "Se deduce del dinero libre"),

    # ── Línea de tiempo
    "📈  Línea de Tiempo Financiera (Dashboard)",
    ("Duración de la línea",        "3 meses",    "12 meses",     "24 meses",    "✅ Aplicado en código"),
    ("Visualización dinero libre",  "✅",          "✅",            "✅",          ""),
    ("Anillo de compromisos",       "✅",          "✅",            "✅",          ""),
    ("Tarjetas de resumen",         "✅",          "✅",            "✅",          "Deudas fijas vs Suscripciones"),

    # ── Estrategia
    "🎯  Estrategia de Deudas",
    ("Estrategia Bola de nieve",    "✅",          "✅",            "✅",          "✅ Aplicado en código"),
    ("Estrategia Avalancha",        "❌",          "✅",            "✅",          "✅ Aplicado en código"),
    ("Proyección costo real",       "✅",          "✅",            "✅",          "Visible para todos los planes"),
    ("Simulador pago extra",        "✅",          "✅",            "✅",          "Sin restricción — disponible para todos"),
    ("Aplicar pago extra",          "✅",          "✅",            "✅",          "Escribe en Firestore"),

    # ── Simulador de compras
    "🛍️  Simulador de Compras",
    ("Acceso al simulador",         "❌",          "✅",            "✅",          "✅ Aplicado en código"),
    ("'¿Lo puedo pagar?'",          "❌",          "✅",            "✅",          "PremiumFeatureModal para plan gratis"),

    # ── Calendario
    "📅  Calendario de Flujo de Efectivo",
    ("Vista de calendario mensual", "✅",          "✅",            "✅",          "Sin restricción para todos los planes"),
    ("Indicadores de ingresos",     "✅",          "✅",            "✅",          ""),
    ("Indicadores de pagos",        "✅",          "✅",            "✅",          ""),
    ("Mapa de calor diario",        "✅",          "✅",            "✅",          "Balance proyectado en rojo/verde"),
    ("Navegación por mes",          "✅",          "✅",            "✅",          ""),

    # ── Hub
    "🤝  The Hub (Gastos Compartidos)",
    ("Crear grupos",                "✅",          "✅",            "✅",          "Viaje, Hogar, Pareja, Otro"),
    ("Unirse a grupos (enlace)",    "✅",          "✅",            "✅",          ""),
    ("Agregar gastos compartidos",  "✅",          "✅",            "✅",          ""),
    ("Métodos de división",         "✅",          "✅",            "✅",          "Igual / Exacto / % / Partes"),
    ("Soporte MSI",                 "✅",          "✅",            "✅",          "Meses sin intereses"),
    ("Flujo saldar cuentas",        "✅",          "✅",            "✅",          ""),
    ("Modo privado (Ghost Mode)",   "✅",          "✅",            "✅",          "Toggle global en Navbar"),
    ("Impacto del Hub en Dashboard","✅",          "✅",            "✅",          ""),
    ("Límite de grupos",            "0",          "3",            "Ilimitado",   "✅ Aplicado en código"),

    # ── IA e Inteligencia
    "🤖  Funciones de IA e Inteligencia",
    ("Contador IA (PDFs)",          "❌",          "❌",            "⚠️ Planeado", "NO CONSTRUIDO — solo en marketing"),
    ("Alertas predictivas",         "❌",          "❌",            "⚠️ Planeado", "NO CONSTRUIDO — sin implementación"),

    # ── Privacidad
    "🔒  Privacidad y UX",
    ("Modo privado (global)",       "✅",          "✅",            "✅",          "Ícono ojo en Navbar, oculta todos los números"),

    # ── Soporte
    "🎧  Soporte",
    ("Soporte prioritario 24/7",    "❌",          "❌",            "⚠️ Planeado", "NO CONSTRUIDO — sin sistema de soporte"),
]

write_sheet(ws1, "Comparativa de Planes", headers, col_widths, data, [])


# ═══════════════════════════════════════════════════════════════════════════════
# HOJA 2 — Estado de Aplicación de Restricciones
# ═══════════════════════════════════════════════════════════════════════════════
ws2 = wb.create_sheet("Estado de Restricciones")
ws2.sheet_view.showGridLines = False

ws2.merge_cells("A1:E1")
c = ws2["A1"]
c.value = "Scope — Estado de Aplicación de Restricciones por Plan"
c.font = bold(16, WHITE)
c.fill = hdr_fill("18181B")
c.alignment = center()
ws2.row_dimensions[1].height = 32

hdrs2 = ["Límite / Función", "Gratis", "Pro", "Elite", "¿Aplicado en código?"]
colors2 = ["001E1E1E", "004D4D4D", "001E40AF", "006B21A8", "00374151"]
col_widths2 = [35, 16, 16, 16, 35]

for col, (lbl, clr) in enumerate(zip(hdrs2, colors2), start=1):
    c = ws2.cell(row=2, column=col, value=lbl)
    c.font = bold(11, WHITE)
    c.fill = hdr_fill(clr)
    c.alignment = center()
    c.border = thin_border()
    ws2.column_dimensions[get_column_letter(col)].width = col_widths2[col - 1]
ws2.row_dimensions[2].height = 24

enforcement_data = [
    ("Compromisos (deuda)",         "5",    "15",    "∞",       "✅ Aplicado (DashboardPage)"),
    ("Suscripciones",               "3",    "5",     "∞",       "✅ Aplicado (AddCommitmentModal)"),
    ("Tarjetas de crédito",         "1",    "3",     "∞",       "✅ Aplicado (AddCardModal)"),
    ("Fuentes de ingreso",          "1",    "3",     "∞",       "✅ Aplicado (IncomeManager)"),
    ("Savings Buckets",             "1",    "5",     "∞",       "✅ Aplicado (BucketsPage)"),
    ("Línea de tiempo (meses)",     "3",    "12",    "24",      "✅ Aplicado (gráfica Dashboard)"),
    ("Estrategia Bola de nieve",    "✅",   "✅",    "✅",      "✅ Aplicado (StrategyPage)"),
    ("Estrategia Avalancha",        "❌",   "✅",    "✅",      "✅ Aplicado (StrategyPage)"),
    ("Simulador de compras",        "❌",   "✅",    "✅",      "✅ Aplicado (DashboardPage)"),
    ("Grupos en Hub",               "0",    "3",     "∞",       "✅ Aplicado (HubPage)"),
    ("Contador IA",                 "❌",   "❌",    "Planeado", "❌ Función no construida"),
    ("Alertas predictivas",         "❌",   "❌",    "Planeado", "❌ Función no construida"),
    ("Soporte prioritario",         "❌",   "❌",    "Planeado", "❌ Función no construida"),
    ("Stripe / Pagos reales",       "—",    "Manual","Manual",  "❌ Flag mockPayments — no es real"),
]

for i, (label, free, pro, elite, note) in enumerate(enforcement_data):
    bg = "F9FAFB" if i % 2 == 0 else "FFFFFF"

    if "✅" in note:
        note_color = "00059669"
        note_bold = True
    elif "❌" in note:
        note_color = "00DC2626"
        note_bold = False
    else:
        note_color = "0071717A"
        note_bold = False

    for col, val in enumerate([label, free, pro, elite, note], start=1):
        c = ws2.cell(row=3 + i, column=col, value=val)
        c.fill = hdr_fill(bg)
        c.border = thin_border()
        c.alignment = center() if col in (2, 3, 4) else left()
        if col == 5:
            c.font = Font(name="Calibri", size=10, bold=note_bold, color=note_color)
        elif col == 1:
            c.font = normal(10)
        else:
            if val in ("✅", "❌", "∞", "—"):
                clr = "00059669" if val == "✅" else ("00DC2626" if val == "❌" else "003F3F46")
                c.font = Font(name="Calibri", size=12, color=clr)
            else:
                c.font = normal(10, "003F3F46")
    ws2.row_dimensions[3 + i].height = 18


# ═══════════════════════════════════════════════════════════════════════════════
# HOJA 3 — Funciones sin restricción para TODOS los usuarios
# ═══════════════════════════════════════════════════════════════════════════════
ws3 = wb.create_sheet("Sin Restricción")
ws3.sheet_view.showGridLines = False

ws3.merge_cells("A1:E1")
c = ws3["A1"]
c.value = "Funciones Sin Definición de Plan — Sin Restricción para TODOS los Usuarios"
c.font = bold(14, WHITE)
c.fill = hdr_fill("D97706")
c.alignment = center()
ws3.row_dimensions[1].height = 32

hdrs3 = ["Función", "Comportamiento actual", "Límite en marketing (Gratis / Pro / Elite)", "Acción recomendada", "Riesgo"]
col_widths3 = [28, 30, 34, 42, 10]
clrs3 = ["001C1917", "0078716C", "00854D0E", "0015803D", "009F1239"]

for col, (lbl, clr) in enumerate(zip(hdrs3, clrs3), start=1):
    c = ws3.cell(row=2, column=col, value=lbl)
    c.font = bold(11, WHITE)
    c.fill = hdr_fill(clr)
    c.alignment = center()
    c.border = thin_border()
    ws3.column_dimensions[get_column_letter(col)].width = col_widths3[col - 1]
ws3.row_dimensions[2].height = 28

ungated_data = [

    ("Hub — miembros por grupo","Ilimitado para todos",                    "No definido",                 "Definir límite o dejar ilimitado intencionalmente",             "🟡 Bajo"),
    ("Hub — transacciones",     "Ilimitado para todos",                    "No definido",                 "Definir límite o dejar ilimitado intencionalmente",             "🟡 Bajo"),
    ("Calendario de flujo",     "Todos los meses disponibles gratis",      "No definido (solo Dashboard)","Considerar limitar meses visibles para plan gratis",            "🟡 Bajo"),
    ("Crecimiento futuro Buckets","3M/6M/12M/24M para todos",              "No definido",                 "Podría restringirse >3M para plan gratis",                      "🟡 Bajo"),
    ("Pago extra en Estrategia","Disponible para todos los planes",         "No definido",                 "Decidir si debe tener restricción",                             "🟡 Bajo"),
]

for i, row_data in enumerate(ungated_data):
    bg = "FFF7ED" if i % 2 == 0 else "FFFFFF"
    for col, val in enumerate(row_data, start=1):
        c = ws3.cell(row=3 + i, column=col, value=val)
        c.fill = hdr_fill(bg)
        c.border = thin_border()
        c.alignment = left()
        if col == 1:
            c.font = bold(10, "001C1917")
        elif col == 5:
            clr = "00DC2626" if "🔴" in val else ("00D97706" if "🟠" in val else "0092400E")
            c.font = bold(11, clr)
            c.alignment = center()
        else:
            c.font = normal(9, "0044403C")
    ws3.row_dimensions[3 + i].height = 22


# ═══════════════════════════════════════════════════════════════════════════════
# HOJA 4 — Funciones anunciadas pero NO implementadas
# ═══════════════════════════════════════════════════════════════════════════════
ws4 = wb.create_sheet("No Implementadas")
ws4.sheet_view.showGridLines = False

ws4.merge_cells("A1:F1")
c = ws4["A1"]
c.value = "Funciones Anunciadas pero NO Implementadas en Código"
c.font = bold(14, WHITE)
c.fill = hdr_fill("DC2626")
c.alignment = center()
ws4.row_dimensions[1].height = 32

hdrs4 = ["Función", "Plan(es)", "Dónde se anuncia", "Estado en código", "Qué falta", "Prioridad"]
col_widths4 = [27, 14, 24, 17, 46, 12]
clrs4 = ["001C1917", "006B21A8", "001E40AF", "009F1239", "0078716C", "0015803D"]

for col, (lbl, clr) in enumerate(zip(hdrs4, clrs4), start=1):
    c = ws4.cell(row=2, column=col, value=lbl)
    c.font = bold(11, WHITE)
    c.fill = hdr_fill(clr)
    c.alignment = center()
    c.border = thin_border()
    ws4.column_dimensions[get_column_letter(col)].width = col_widths4[col - 1]
ws4.row_dimensions[2].height = 28

not_impl_data = [
    ("Contador IA (análisis de PDFs)", "Elite",    "PricingPage + marketing",       "❌ Cero código",  "Sin ruta, sin componente, sin servicio, sin función Firebase, sin parser de PDF", "🔴 Alto"),
    ("Alertas predictivas",            "Elite",    "PricingPage + marketing",       "❌ Cero código",  "Sin sistema de notificaciones, sin scheduler, sin push",                         "🔴 Alto"),
    ("Stripe / Pagos reales",          "Pro+Elite","PricingPage (precios visibles)", "❌ Cero código",  "Cambios de plan son escrituras manuales a Firestore; flag mockPayments en config", "🔴 Alto"),
    ("Facturación anual",              "Pro+Elite","PricingPage (toggle visible)",   "❌ Solo UI",      "Toggle existe en UI pero sin lógica de cobro, Stripe ni webhooks",               "🔴 Alto"),
    ("Soporte prioritario 24/7",       "Elite",    "PricingPage",                    "❌ Cero código",  "Sin chat, sin sistema de tickets, sin flujo de correo de soporte",               "🟠 Medio"),
    ("Simulador de compras (completo)","Pro+Elite","Dashboard CTA + Pricing",        "⚠️ Solo gate",   "El gate PremiumFeatureModal existe pero el contenido del simulador es mínimo",    "🟠 Medio"),
    ("Página roadmap (/roadmap)",      "Todos",    "Navbar → menú Producto",         "❌ Sin ruta",     "/roadmap está en Navbar pero no definida en App.tsx",                            "🟡 Bajo"),
    ("Página funciones (/features)",   "Todos",    "Navbar → menú Producto",         "❌ Sin ruta",     "/features está en Navbar pero no definida en App.tsx",                           "🟡 Bajo"),
    ("Página nosotros (/about)",       "Todos",    "Navbar → menú Empresa",          "❌ Sin ruta",     "/about está en Navbar pero no definida en App.tsx",                              "🟡 Bajo"),
    ("Página FAQ (/faq)",              "Todos",    "Navbar → menú Empresa",          "❌ Sin ruta",     "/faq está en Navbar pero no definida en App.tsx",                                "🟡 Bajo"),
]

for i, row_data in enumerate(not_impl_data):
    bg = "FEF2F2" if i % 2 == 0 else "FFFFFF"
    for col, val in enumerate(row_data, start=1):
        c = ws4.cell(row=3 + i, column=col, value=val)
        c.fill = hdr_fill(bg)
        c.border = thin_border()
        c.alignment = left()
        if col == 1:
            c.font = bold(10, "001C1917")
        elif col == 4:
            clr = "00DC2626" if "❌" in val else ("00D97706" if "⚠️" in val else "00059669")
            c.font = bold(10, clr)
            c.alignment = center()
        elif col == 6:
            clr = "00DC2626" if "🔴" in val else ("00D97706" if "🟠" in val else "0092400E")
            c.font = bold(11, clr)
            c.alignment = center()
        else:
            c.font = normal(9, "0044403C")
    ws4.row_dimensions[3 + i].height = 20

# Nota al pie
note_row = 3 + len(not_impl_data) + 1
ws4.merge_cells(f"A{note_row}:F{note_row}")
c = ws4.cell(row=note_row, column=1,
             value="⚠️ El gate del Simulador de Compras (PremiumFeatureModal) existe en código, pero el contenido real del simulador para usuarios Pro/Elite necesita desarrollarse.")
c.font = Font(name="Calibri", size=9, italic=True, color="00D97706")
c.fill = hdr_fill("FFFBEB")
c.alignment = left()
c.border = thin_border()
ws4.row_dimensions[note_row].height = 20


# ─── Guardar ───────────────────────────────────────────────────────────────────
output = "/Users/miguelz/Desktop/Scope_Plan_Comparison.xlsx"
wb.save(output)
print(f"✅ Guardado: {output}")
