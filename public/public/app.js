const periodoInput = document.getElementById('periodoInput');
const categoriaSelect = document.getElementById('categoriaId');
const formMovimiento = document.getElementById('formMovimiento');
const tablaMovimientos = document.getElementById('tablaMovimientos');
const listaAlertas = document.getElementById('listaAlertas');
const listaPresupuestos = document.getElementById('listaPresupuestos');
const mensajeEstado = document.getElementById('mensajeEstado');
const filtroTipo = document.getElementById('filtroTipo');
const filtroBuscar = document.getElementById('filtroBuscar');

function formatoSoles(valor) {
  return `S/ ${Number(valor || 0).toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

async function cargarCategorias() {
  const res = await fetch('/api/categorias');
  const categorias = await res.json();
  categoriaSelect.innerHTML = categorias
    .map((c) => `<option value="${c.IdCategoria}">${c.Nombre} (${c.TipoAplica})</option>`)
    .join('');
}

function renderPresupuestos(presupuestos = []) {
  if (!listaPresupuestos) return;

  if (!presupuestos.length) {
    listaPresupuestos.innerHTML = '<p class="desc-sub">No hay presupuestos activos para este periodo.</p>';
    return;
  }

  listaPresupuestos.innerHTML = presupuestos
    .map((p) => {
      const pct = Number(p.Porcentaje || 0);
      const ancho = Math.min(Math.max(pct, 0), 100);
      const claseAlerta = pct >= 85 ? 'alerta' : '';
      return `
        <div class="presupuesto-item">
          <div class="presupuesto-top">
            <strong>${p.NombreMeta}</strong>
            <span class="presupuesto-pct">${pct.toFixed(1)}%</span>
          </div>
          <small class="desc-sub">${p.CodigoRegistro} · ${p.Categoria}</small>
          <div class="presupuesto-montos">
            ${formatoSoles(p.MontoActual)} / ${formatoSoles(p.MontoObjetivo)}
          </div>
          <div class="barra-bg">
            <div class="barra-fill ${claseAlerta}" style="width: ${ancho}%"></div>
          </div>
        </div>
      `;
    })
    .join('');
}

async function cargarResumen() {
  const periodo = periodoInput.value || '2026-11';
  const res = await fetch(`/api/resumen?periodo=${encodeURIComponent(periodo)}`);
  const data = await res.json();

  document.getElementById('kpiIngresos').textContent = formatoSoles(data.totales.IngresosMes);
  document.getElementById('kpiGastos').textContent = formatoSoles(data.totales.GastosMes);
  document.getElementById('kpiDisponible').textContent = formatoSoles(data.totales.DisponibleMes);

  if (data.meta) {
    document.getElementById('kpiMeta').textContent = `${data.meta.Porcentaje}%`;
    document.getElementById('kpiMetaDetalle').textContent =
      `${data.meta.NombreMeta}: ${formatoSoles(data.meta.MontoActual)} / ${formatoSoles(data.meta.MontoObjetivo)}`;
  } else {
    document.getElementById('kpiMeta').textContent = '0%';
    document.getElementById('kpiMetaDetalle').textContent = 'Sin meta activa';
  }

  listaAlertas.innerHTML = data.alertas.length
    ? data.alertas.map((a) => `<li><strong>[${a.TipoAlerta}]</strong> ${a.Mensaje}</li>`).join('')
    : '<li>Sin alertas pendientes en este periodo.</li>';

  renderPresupuestos(data.presupuestos);
}

async function cargarMovimientos() {
  const params = new URLSearchParams({
    tipo: filtroTipo.value,
    buscar: filtroBuscar.value
  });
  const res = await fetch(`/api/movimientos?${params.toString()}`);
  const movimientos = await res.json();

  tablaMovimientos.innerHTML = movimientos
    .map((m) => {
      const signo = m.TipoMovimiento === 'Ingreso' ? '+' : '-';
      const claseMonto = m.TipoMovimiento === 'Ingreso' ? 'positive' : 'negative';
      const descripcionTexto = m.Descripcion && m.Descripcion.trim() !== ''
        ? m.Descripcion
        : 'Sin descripción';
      return `
        <tr>
          <td>${m.FechaMovimiento}</td>
          <td><strong>${m.Concepto}</strong></td>
          <td><span class="desc-sub">${descripcionTexto}</span></td>
          <td>${m.Categoria}</td>
          <td>${m.MedioPago}</td>
          <td class="${claseMonto}"><strong>${signo}${formatoSoles(m.Monto)}</strong></td>
          <td><button class="btn-delete" onclick="anularMovimiento(${m.IdMovimiento})">Anular</button></td>
        </tr>
      `;
    })
    .join('');
}

async function anularMovimiento(id) {
  const res = await fetch(`/api/movimientos/${id}`, { method: 'DELETE' });
  if (!res.ok) return;
  await Promise.all([cargarResumen(), cargarMovimientos()]);
}

formMovimiento.addEventListener('submit', async (e) => {
  e.preventDefault();
  mensajeEstado.textContent = 'Guardando...';

  const payload = {
    TipoMovimiento: document.getElementById('tipoMovimiento').value,
    Concepto: document.getElementById('concepto').value,
    IdCategoria: document.getElementById('categoriaId').value,
    Monto: document.getElementById('monto').value,
    FechaMovimiento: document.getElementById('fechaMovimiento').value,
    MedioPago: document.getElementById('medioPago').value,
    Descripcion: document.getElementById('descripcion').value
  };

  const res = await fetch('/api/movimientos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const result = await res.json();
  if (res.ok) {
    mensajeEstado.textContent = `Guardado (${result.codigo})`;
    const mesGuardado = String(payload.FechaMovimiento || '').slice(0, 7);
    formMovimiento.reset();
    document.getElementById('fechaMovimiento').value = '2026-11-24';
    if (periodoInput && /^\d{4}-\d{2}$/.test(mesGuardado)) {
      periodoInput.value = mesGuardado;
    }
    await Promise.all([cargarResumen(), cargarMovimientos()]);
  } else {
    mensajeEstado.textContent = result.error || 'Error al guardar';
  }
});

periodoInput.addEventListener('change', cargarResumen);
filtroTipo.addEventListener('change', cargarMovimientos);
filtroBuscar.addEventListener('input', cargarMovimientos);
document.getElementById('btnScrollForm').addEventListener('click', () => {
  document.getElementById('concepto').focus();
});

(async function init() {
  await cargarCategorias();
  await Promise.all([cargarResumen(), cargarMovimientos()]);
})();