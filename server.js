const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_PATH = path.join(__dirname, 'data.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const seedData = {
  categorias: [
    { IdCategoria: 1, CodigoCategoria: 'CAT-001', Nombre: 'Ingreso Fijo', TipoAplica: 'Ingreso', EsGastoHormiga: 0, Estado: 'Activo' },
    { IdCategoria: 2, CodigoCategoria: 'CAT-002', Nombre: 'Vivienda', TipoAplica: 'Gasto', EsGastoHormiga: 0, Estado: 'Activo' },
    { IdCategoria: 3, CodigoCategoria: 'CAT-003', Nombre: 'Alimentación', TipoAplica: 'Gasto', EsGastoHormiga: 0, Estado: 'Activo' },
    { IdCategoria: 4, CodigoCategoria: 'CAT-004', Nombre: 'Café/Snacks', TipoAplica: 'Gasto', EsGastoHormiga: 1, Estado: 'Activo' },
    { IdCategoria: 5, CodigoCategoria: 'CAT-005', Nombre: 'Transporte', TipoAplica: 'Gasto', EsGastoHormiga: 0, Estado: 'Activo' },
    { IdCategoria: 6, CodigoCategoria: 'CAT-006', Nombre: 'Fondo Emergencia', TipoAplica: 'Ambos', EsGastoHormiga: 0, Estado: 'Activo' }
  ],
  presupuestosMetas: [
    { IdPresupuestoMeta: 1, CodigoRegistro: 'PRE-001', TipoRegistro: 'Presupuesto', NombreMeta: 'Presupuesto Mensual Alimentación', IdCategoria: 3, AnioMes: '2026-11', MontoObjetivo: 600, MontoActual: 528, Estado: 'Activo' },
    { IdPresupuestoMeta: 2, CodigoRegistro: 'PRE-002', TipoRegistro: 'Presupuesto', NombreMeta: 'Presupuesto Mensual Vivienda', IdCategoria: 2, AnioMes: '2026-11', MontoObjetivo: 1200, MontoActual: 1100, Estado: 'Activo' },
    { IdPresupuestoMeta: 3, CodigoRegistro: 'MET-001', TipoRegistro: 'MetaAhorro', NombreMeta: 'Fondo emergencia', IdCategoria: 6, AnioMes: '2026-11', MontoObjetivo: 1500, MontoActual: 960, Estado: 'Activo' }
  ],
  movimientos: [
    { IdMovimiento: 1, CodigoMovimiento: 'MOV-001', IdCategoria: 1, TipoMovimiento: 'Ingreso', Concepto: 'Sueldo mensual', Descripcion: 'Pago de remuneración mensual', MedioPago: 'Transferencia', Monto: 4200, FechaMovimiento: '2026-11-15', Estado: 'Registrado' },
    { IdMovimiento: 2, CodigoMovimiento: 'MOV-002', IdCategoria: 2, TipoMovimiento: 'Gasto', Concepto: 'Pago alquiler', Descripcion: 'Vivienda - alquiler mensual', MedioPago: 'Transferencia', Monto: 1100, FechaMovimiento: '2026-11-23', Estado: 'Registrado' },
    { IdMovimiento: 3, CodigoMovimiento: 'MOV-003', IdCategoria: 3, TipoMovimiento: 'Gasto', Concepto: 'Almuerzo ejecutivo', Descripcion: 'Almuerzo del día', MedioPago: 'Tarjeta Débito', Monto: 18, FechaMovimiento: '2026-11-24', Estado: 'Registrado' },
    { IdMovimiento: 4, CodigoMovimiento: 'MOV-004', IdCategoria: 4, TipoMovimiento: 'Gasto', Concepto: 'Café y snack tarde', Descripcion: 'Compra en cafetería', MedioPago: 'Billetera Digital', Monto: 14.5, FechaMovimiento: '2026-11-20', Estado: 'Registrado' },
    { IdMovimiento: 5, CodigoMovimiento: 'MOV-005', IdCategoria: 3, TipoMovimiento: 'Gasto', Concepto: 'Compra de frutas y verduras en mercado', Descripcion: 'Abastecimiento semanal', MedioPago: 'Tarjeta Débito', Monto: 25, FechaMovimiento: '2026-11-24', Estado: 'Registrado' }
  ],
  alertas: [
    { IdAlerta: 1, CodigoAlerta: 'ALE-001', TipoAlerta: 'Presupuesto', Mensaje: '"Alimentación" alcanzó el 88% de su presupuesto mensual (quedan 6 días).', Severidad: 'Alta', Leida: 0 },
    { IdAlerta: 2, CodigoAlerta: 'ALE-002', TipoAlerta: 'GastoHormiga', Mensaje: 'Se detectaron 14 microcompras (< S/ 20) en snacks/café por S/ 218.00.', Severidad: 'Media', Leida: 0 }
  ]
};

function loadData() {
  if (!fs.existsSync(DATA_PATH)) {
    fs.writeFileSync(DATA_PATH, JSON.stringify(seedData, null, 2));
    return structuredClone(seedData);
  }
  return JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
}

function saveData(data) {
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
}

app.get('/api/categorias', (req, res) => {
  const data = loadData();
  res.json(data.categorias.filter((c) => c.Estado === 'Activo'));
});

app.get('/api/resumen', (req, res) => {
  const periodo = req.query.periodo || '2026-11';
  const data = loadData();

  const movPeriodo = data.movimientos.filter(
    (m) => m.Estado === 'Registrado' && String(m.FechaMovimiento).startsWith(periodo)
  );
  const ingresos = movPeriodo.filter((m) => m.TipoMovimiento === 'Ingreso').reduce((a, b) => a + Number(b.Monto), 0);
  const gastos = movPeriodo.filter((m) => m.TipoMovimiento === 'Gasto').reduce((a, b) => a + Number(b.Monto), 0);

  const metaRow = data.presupuestosMetas.find(
    (p) => p.TipoRegistro === 'MetaAhorro' && p.AnioMes === periodo && p.Estado === 'Activo'
  );
  const meta = metaRow
    ? {
        ...metaRow,
        Porcentaje: metaRow.MontoObjetivo ? Number(((metaRow.MontoActual * 100) / metaRow.MontoObjetivo).toFixed(1)) : 0
      }
    : null;

  const presupuestos = data.presupuestosMetas
    .filter((p) => p.TipoRegistro === 'Presupuesto' && p.AnioMes === periodo && p.Estado === 'Activo')
    .map((p) => {
      const cat = data.categorias.find((c) => c.IdCategoria === p.IdCategoria);
      return {
        ...p,
        Categoria: cat ? cat.Nombre : 'General',
        Porcentaje: p.MontoObjetivo ? Number(((p.MontoActual * 100) / p.MontoObjetivo).toFixed(1)) : 0
      };
    });

  res.json({
    totales: { IngresosMes: ingresos, GastosMes: gastos, DisponibleMes: ingresos - gastos },
    meta,
    alertas: data.alertas.filter((a) => a.Leida === 0),
    presupuestos
  });
});

app.get('/api/movimientos', (req, res) => {
  const { tipo, categoriaId, buscar } = req.query;
  const data = loadData();

  let lista = data.movimientos
    .filter((m) => m.Estado === 'Registrado')
    .map((m) => {
      const cat = data.categorias.find((c) => c.IdCategoria === m.IdCategoria);
      return { ...m, Categoria: cat ? cat.Nombre : 'General' };
    });

  if (tipo && tipo !== 'Todos') lista = lista.filter((m) => m.TipoMovimiento === tipo);
  if (categoriaId && categoriaId !== 'Todas') lista = lista.filter((m) => String(m.IdCategoria) === String(categoriaId));
  if (buscar && buscar.trim() !== '') {
    const q = buscar.trim().toLowerCase();
    lista = lista.filter((m) => m.Concepto.toLowerCase().includes(q) || m.Categoria.toLowerCase().includes(q));
  }

  lista.sort((a, b) => (a.FechaMovimiento < b.FechaMovimiento ? 1 : b.IdMovimiento - a.IdMovimiento));
  res.json(lista);
});

app.post('/api/movimientos', (req, res) => {
  const { IdCategoria, TipoMovimiento, Concepto, Descripcion, MedioPago, Monto, FechaMovimiento } = req.body;
  if (!IdCategoria || !TipoMovimiento || !Concepto || !MedioPago || !Monto || Number(Monto) <= 0) {
    return res.status(400).json({ error: 'Datos incompletos o monto inválido' });
  }

  const data = loadData();
  const nextId = data.movimientos.reduce((max, m) => Math.max(max, m.IdMovimiento), 0) + 1;
  const codigo = `MOV-${Date.now().toString().slice(-6)}`;

  data.movimientos.push({
    IdMovimiento: nextId,
    CodigoMovimiento: codigo,
    IdCategoria: Number(IdCategoria),
    TipoMovimiento,
    Concepto: String(Concepto).trim(),
    Descripcion: Descripcion ? String(Descripcion).trim() : null,
    MedioPago,
    Monto: Number(Monto),
    FechaMovimiento: FechaMovimiento || new Date().toISOString().slice(0, 10),
    Estado: 'Registrado'
  });

  saveData(data);
  res.status(201).json({ message: 'Movimiento registrado correctamente', codigo });
});

app.delete('/api/movimientos/:id', (req, res) => {
  const data = loadData();
  const mov = data.movimientos.find((m) => m.IdMovimiento === Number(req.params.id));
  if (!mov) return res.status(404).json({ error: 'No encontrado' });
  mov.Estado = 'Anulado';
  saveData(data);
  res.json({ message: 'Movimiento anulado' });
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});