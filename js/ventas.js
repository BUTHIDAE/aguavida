import { supabase } from './supabase-config.js';

let ventasDia = [];
let totalAppDia = 0;
let fechaSeleccionada = new Date(); // Por defecto hoy

// Inyectar estilos (los mismos que ya tenías)
const style = document.createElement('style');
style.textContent = `
  #seccionVentas { max-width: 1000px; margin: 0 auto; padding: 0 1rem; }
  .resumen-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1.5rem; margin-bottom: 2rem; }
  .card { background: #fff; padding: 1.5rem; border-radius: 20px; box-shadow: 0 10px 25px -10px rgba(0, 80, 130, 0.15); }
  .card h3 { font-size: 0.85rem; color: #417e9e; font-weight: 600; margin-bottom: 0.5rem; text-transform: uppercase; letter-spacing: 0.5px; }
  .card .amount { font-size: 2.2rem; font-weight: 800; }
  .card.app { border-left: 5px solid #2a9df4; }
  .card.ventanilla { border-left: 5px solid #10b981; }
  .card.total { background: #083c5c; color: white; border-left: 5px solid #fbbf24; }
  .card.total h3 { color: #8ec9f0; }
  .card.total .amount { color: white; }
  .form-section { background: #fff; padding: 2rem; border-radius: 20px; box-shadow: 0 10px 25px -10px rgba(0, 80, 130, 0.15); margin-bottom: 2rem; }
  .form-section h2 { margin-bottom: 1.5rem; font-size: 1.2rem; color: #083c5c; display: flex; align-items: center; gap: 10px; }
  .form-grid { display: flex; flex-direction: column; gap: 1.5rem; margin-bottom: 2rem; }
  .form-row { display: grid; grid-template-columns: 2fr 1fr 1.5fr; gap: 1rem; }
  .form-row-bottom { display: grid; grid-template-columns: 2fr 1.5fr 1fr auto; gap: 1rem; align-items: end; padding-top: 1.5rem; border-top: 1px dashed #cde3f0; }
  .form-group { display: flex; flex-direction: column; gap: 0.5rem; }
  .form-group label { font-size: 0.85rem; font-weight: 600; color: #417e9e; }
  .form-group input, .form-group select { padding: 0.8rem 1rem; border: 1.5px solid #cde3f0; border-radius: 12px; font-size: 1rem; outline: none; font-family: inherit; background: #f9fdff; transition: 0.2s; }
  .form-group input:focus, .form-group select:focus { border-color: #1f8ac0; background: #fff; }
  .otros-group { display: none; animation: slideDown 0.3s ease forwards; }
  .otros-group.visible { display: flex; }
  @keyframes slideDown { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
  .subtotal-box { background: #eef8ff; padding: 0.8rem 1rem; border-radius: 12px; border: 1.5px solid #b8dcf5; font-size: 1.2rem; font-weight: 800; color: #1f8ac0; text-align: center; display: flex; align-items: center; justify-content: center; height: 100%; }
  .btn-add-venta { padding: 0.9rem 1.5rem; border: none; border-radius: 12px; font-weight: 700; cursor: pointer; background: #1f8ac0; color: white; transition: 0.2s; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 1rem; width: 100%; }
  .btn-add-venta:hover { background: #0b5e8a; transform: translateY(-2px); }
  .tabla-ventas { width: 100%; border-collapse: collapse; }
  .tabla-ventas th, .tabla-ventas td { padding: 1rem; text-align: left; border-bottom: 1px solid #e6f4ff; font-size: 0.9rem; }
  .tabla-ventas th { color: #417e9e; font-weight: 600; font-size: 0.8rem; text-transform: uppercase; }
  .btn-delete-venta { background: #fde2e2; color: #a02020; padding: 0.5rem; border-radius: 8px; cursor: pointer; border: none; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
  .btn-delete-venta:hover { background: #f5b5b5; transform: scale(1.05); }
  .resumen-productos { margin-top: 1.5rem; padding: 1.2rem; background: #f9fdff; border: 1px solid #cde3f0; border-radius: 12px; display: flex; gap: 2rem; font-weight: 600; color: #0b5e8a; font-size: 0.95rem; }
  .resumen-productos span { display: flex; align-items: center; gap: 8px; }
`;


document.addEventListener('input', (e) => {
  if (e.target.id === 'ventaCantidad' || e.target.id === 'ventaPrecio') calcularSubtotalVenta();
});

// ========== ENTER PARA GUARDAR VENTA ==========
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;

  const id = document.activeElement.id;

  // Si está en cantidad, precio o descripción de "Otros", guardar
  if (['ventaCantidad', 'ventaPrecio', 'ventaDescripcion'].includes(id)) {
    e.preventDefault();
    if (typeof window.registrarVentaPlanta === 'function') {
      window.registrarVentaPlanta();
    }
  }
});
document.head.appendChild(style);

// Inicializar el input de fecha con el día de hoy
function inicializarFecha() {
  const input = document.getElementById('ventaFechaFiltro');
  if (input) {
    const hoy = new Date();
    const yyyy = hoy.getFullYear();
    const mm = String(hoy.getMonth() + 1).padStart(2, '0');
    const dd = String(hoy.getDate()).padStart(2, '0');
    input.value = `${yyyy}-${mm}-${dd}`;
  }
}

// Obtener rango de fechas (inicio y fin) para un día específico
function rangoDelDia(fecha) {
  const desde = new Date(fecha);
  desde.setHours(0, 0, 0, 0);
  const hasta = new Date(fecha);
  hasta.setHours(23, 59, 59, 999);
  return { desde, hasta };
}

// Calcular ventas App de la fecha seleccionada
async function calcularVentasApp() {
  const { desde, hasta } = rangoDelDia(fechaSeleccionada);
  const { data, error } = await supabase
    .from('pedidos')
    .select('total, estado')
    .eq('estado', 'entregado')
    .gte('fecha', desde.toISOString())
    .lte('fecha', hasta.toISOString());
  totalAppDia = (!error && data) ? data.reduce((s, p) => s + (parseFloat(p.total) || 0), 0) : 0;
}

// Subtotal en vivo
function calcularSubtotalVenta() {
  const c = parseFloat(document.getElementById('ventaCantidad')?.value) || 0;
  const p = parseFloat(document.getElementById('ventaPrecio')?.value) || 0;
  const sub = document.getElementById('ventaSubtotal');
  if (sub) sub.textContent = `$${(c * p).toFixed(2)}`;
}
document.addEventListener('input', (e) => {
  if (e.target.id === 'ventaCantidad' || e.target.id === 'ventaPrecio') calcularSubtotalVenta();
});

// Mostrar/ocultar "Otros"
window.cambiarProductoVenta = () => {
  const prod = document.getElementById('ventaProducto')?.value;
  const grupo = document.getElementById('grupoOtrosVenta');
  if (!grupo) return;
  if (prod === 'Otros') grupo.classList.add('visible');
  else { grupo.classList.remove('visible'); document.getElementById('ventaDescripcion').value = ''; }
};

// Registrar venta
window.registrarVentaPlanta = async () => {
  const prod = document.getElementById('ventaProducto').value;
  const cant = parseInt(document.getElementById('ventaCantidad').value);
  const precio = parseFloat(document.getElementById('ventaPrecio').value);
  const metodo = document.getElementById('ventaMetodo').value;
  const desc = document.getElementById('ventaDescripcion')?.value || '';

  if (!cant || cant <= 0 || !precio || precio <= 0) {
    alert('Cantidad y precio válidos');
    return;
  }
  if (prod === 'Otros' && !desc.trim()) {
    alert('Escribe la descripción');
    return;
  }

  // CORRECTO: getUser() devuelve { data: { user } }
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    alert('Tu sesión ha expirado. Vuelve a iniciar sesión como admin.');
    return;
  }

  const { error } = await supabase.from('ventas_planta').insert([{
    producto: prod,
    cantidad: cant,
    precio_unitario: precio,
    total: cant * precio,
    metodo_pago: metodo,
    descripcion: desc,
    creado_por: user.id   // ← ahora sí existe
  }]);

  if (error) {
    alert('Error al guardar: ' + error.message);
    return;
  }

  // Limpiar formulario
  document.getElementById('ventaCantidad').value = 1;
  document.getElementById('ventaPrecio').value = '';
  document.getElementById('ventaDescripcion').value = '';
  document.getElementById('ventaSubtotal').textContent = '$0.00';
  cambiarProductoVenta();

  await cargarVentasHoy();
};

// Cargar ventas de la fecha seleccionada
window.cargarVentasHoy = async () => {
  await cargarVentasDia();
};

async function cargarVentasDia() {
  await calcularVentasApp();
  const { desde, hasta } = rangoDelDia(fechaSeleccionada);
  const { data, error } = await supabase
    .from('ventas_planta')
    .select('*')
    .gte('fecha', desde.toISOString())
    .lte('fecha', hasta.toISOString())
    .order('fecha', { ascending: false });
  if (!error) {
    ventasDia = data || [];
    renderVentasPlanta();
  }
}

// Renderizar tabla y totales
function renderVentasPlanta() {
  const tbody = document.getElementById('tablaVentasPlanta');
  if (!tbody) return;
  tbody.innerHTML = '';

  let totalPlanta = 0, llenos = 0, vacios = 0, otros = 0;

  ventasDia.forEach(v => {
    totalPlanta += parseFloat(v.total) || 0;
    if (v.producto === 'Botellón Lleno 5GL') llenos += v.cantidad;
    else if (v.producto === 'Botellón Vacío 5GL') vacios += v.cantidad;
    else otros += v.cantidad;

    const nombre = v.producto === 'Otros' ? `Otros: ${v.descripcion}` : v.producto;
    const hora = new Date(v.fecha).toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit' });

    tbody.innerHTML += `
      <tr>
        <td>${hora}</td>
        <td>${nombre}</td>
        <td>${v.cantidad}</td>
        <td>$${v.precio_unitario}</td>
        <td style="font-weight:600;">$${Number(v.total).toFixed(2)}</td>
        <td>${v.metodo_pago}</td>
        <td><button class="btn-delete-venta" onclick="eliminarVentaPlanta('${v.id}')"><i class="fas fa-trash"></i></button></td>
      </tr>
    `;
  });

  document.getElementById('cajaTotalApp').textContent = `$${totalAppDia.toFixed(2)}`;
  document.getElementById('cajaTotalPlanta').textContent = `$${totalPlanta.toFixed(2)}`;
  document.getElementById('cajaTotalGeneral').textContent = `$${(totalAppDia + totalPlanta).toFixed(2)}`;
  document.getElementById('contLlenos').textContent = llenos;
  document.getElementById('contVacios').textContent = vacios;
  document.getElementById('contOtros').textContent = otros;
}

// Eliminar venta
window.eliminarVentaPlanta = async (id) => {
  if (!confirm('¿Eliminar esta venta?')) return;
  await supabase.from('ventas_planta').delete().eq('id', id);
  await cargarVentasDia();
};

// ========== LÓGICA DEL FILTRO DE FECHA ==========
document.addEventListener('DOMContentLoaded', () => {
  inicializarFecha();
  
  const inputFecha = document.getElementById('ventaFechaFiltro');
  const btnHoy = document.getElementById('btnVentaHoy');
  const btnAyer = document.getElementById('btnVentaAyer');

  if (inputFecha) {
    inputFecha.addEventListener('change', () => {
      const [y, m, d] = inputFecha.value.split('-').map(Number);
      fechaSeleccionada = new Date(y, m - 1, d);
      cargarVentasDia();
    });
  }

  if (btnHoy) {
    btnHoy.addEventListener('click', () => {
      fechaSeleccionada = new Date();
      inicializarFecha();
      cargarVentasDia();
    });
  }

  if (btnAyer) {
    btnAyer.addEventListener('click', () => {
      const ayer = new Date();
      ayer.setDate(ayer.getDate() - 1);
      fechaSeleccionada = ayer;
      const yyyy = ayer.getFullYear();
      const mm = String(ayer.getMonth() + 1).padStart(2, '0');
      const dd = String(ayer.getDate()).padStart(2, '0');
      if (inputFecha) inputFecha.value = `${yyyy}-${mm}-${dd}`;
      cargarVentasDia();
    });
  }
});