// =======================
// VARIABLES GLOBALES
// =======================
let carrito = JSON.parse(localStorage.getItem('carrito')) || [];
let productosGlobal = [];

const contenedorProductos = document.getElementById('productos');
const verCarritoBtn = document.getElementById('verCarrito');

// =======================
// CARGAR PRODUCTOS DESDE JSON
// =======================
fetch('data/productos.json')
  .then(res => res.json())
  .then(data => {
    productosGlobal = data;
    renderizarProductos(productosGlobal);
  })
  .catch(err => console.error('Error al cargar productos:', err));

// =======================
// RENDERIZAR PRODUCTOS
// =======================
function renderizarProductos(productos) {
  contenedorProductos.innerHTML = '';
  productos.forEach(producto => {
    const card = document.createElement('div');
    card.classList.add('producto'); // cambio aquí
    card.innerHTML = `
      <img src="${producto.imagen}" alt="${producto.nombre}">
      <h3>${producto.nombre}</h3>
      <p>$${producto.precio}</p>
      <p><strong>Stock: ${producto.stock}</strong></p>
      <button class="btn-agregar" onclick="agregarAlCarrito(${producto.id})">Agregar al carrito</button>
    `;
    contenedorProductos.appendChild(card);
  });
}

// =======================
// GUARDAR CARRITO EN LOCALSTORAGE
// =======================
function guardarCarrito() {
  localStorage.setItem('carrito', JSON.stringify(carrito));
}

// =======================
// AGREGAR AL CARRITO (con control de stock)
// =======================
function agregarAlCarrito(id) {
  const producto = productosGlobal.find(prod => prod.id === id);
  if (!producto) return;

  const existe = carrito.find(item => item.id === id);
  if (existe) {
    if (existe.cantidad + 1 > producto.stock) {
      Swal.fire({
        icon: 'warning',
        title: 'Stock insuficiente',
        text: `No hay más stock disponible para ${producto.nombre}`,
      });
      return;
    }
    existe.cantidad++;
  } else {
    if (producto.stock < 1) {
      Swal.fire({
        icon: 'warning',
        title: 'Producto sin stock',
        text: `${producto.nombre} está agotado`,
      });
      return;
    }
    carrito.push({ ...producto, cantidad: 1 });
  }

  guardarCarrito();
  Swal.fire({
    icon: 'success',
    title: 'Agregado',
    text: `${producto.nombre} se agregó al carrito`,
    timer: 1200,
    showConfirmButton: false,
  });
}

// =======================
// CALCULAR TOTAL
// =======================
function calcularTotal() {
  return carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
}

// =======================
// MOSTRAR CARRITO EN MODAL
// =======================
function mostrarCarrito() {
  if (carrito.length === 0) {
    Swal.fire({
      icon: 'info',
      title: 'Tu carrito está vacío',
    });
    return;
  }

  let contenido = carrito.map(item => {
    const productoStock = productosGlobal.find(p => p.id === item.id)?.stock || 0;

    return `
      <div class="item-carrito" style="display:flex; align-items:center; gap:10px;">
        <strong style="flex:1;">${item.nombre}</strong>
        <span>$${item.precio}</span>
        <input
          type="number"
          min="1"
          max="${productoStock}"
          value="${item.cantidad}"
          data-id="${item.id}"
          class="cantidad-input"
          title="Stock máximo: ${productoStock}"
          style="width:60px;"
        />
        <button data-id="${item.id}" class="btn-eliminar" style="cursor:pointer;">🗑️</button>
      </div>
    `;
  }).join('');

  contenido += `
    <hr>
    <p><strong>Total: $${calcularTotal()}</strong></p>
    <form id="formCompra" class="form-carrito">
      <h3 style="text-align:center;">Formulario de Compra</h3>
      <input class="swal2-input" type="text" id="nombre" placeholder="Nombre" required />
      <input class="swal2-input" type="email" id="email" placeholder="Email" required />
      <input class="swal2-input" type="tel" id="telefono" placeholder="Teléfono" required />
      <input class="swal2-input" type="text" id="direccion" placeholder="Dirección" required />

      <select id="medioPago" class="swal2-input" required>
        <option value="">Seleccionar medio de pago</option>
        <option value="tarjeta">Tarjeta de crédito</option>
        <option value="efectivo">Efectivo</option>
        <option value="transferencia">Transferencia bancaria</option>
      </select>

      <div id="extraInputs"></div>

      <button type="submit" class="swal2-confirm swal2-styled">Finalizar compra</button>
    </form>
  `;

  Swal.fire({
    title: 'Tu carrito',
    html: contenido,
    showConfirmButton: false,
    width: '600px',
    didOpen: () => {
      const popup = Swal.getPopup();

      popup.querySelectorAll('.cantidad-input').forEach(input => {
        input.addEventListener('change', e => {
          const id = parseInt(e.target.dataset.id);
          let nuevaCantidad = parseInt(e.target.value);
          const maxStock = parseInt(e.target.max);

          if (isNaN(nuevaCantidad) || nuevaCantidad < 1) {
            nuevaCantidad = 1;
            e.target.value = nuevaCantidad;
            e.target.focus();
            return;
          }
          if (nuevaCantidad > maxStock) {
            nuevaCantidad = maxStock;
            Swal.fire({
              icon: 'warning',
              title: 'Stock limitado',
              text: `Sólo quedan ${maxStock} unidades disponibles`,
              timer: 1500,
              showConfirmButton: false,
            });
          }

          e.target.value = nuevaCantidad;
          actualizarCantidad(id, nuevaCantidad);
          mostrarCarrito();
        });
      });

      popup.querySelectorAll('.btn-eliminar').forEach(btn => {
        btn.addEventListener('click', e => {
          const id = parseInt(e.target.dataset.id);
          eliminarDelCarrito(id);
          mostrarCarrito();
        });
      });

      const medioPagoSelect = popup.querySelector('#medioPago');
      const form = popup.querySelector('#formCompra');
      const extraInputsContainer = popup.querySelector('#extraInputs');

      medioPagoSelect.addEventListener('change', (e) => {
        const metodo = e.target.value;
        extraInputsContainer.innerHTML = '';

        if (metodo === 'tarjeta') {
          extraInputsContainer.innerHTML = `
            <input class="swal2-input" type="text" id="numeroTarjeta" placeholder="Número de tarjeta" required />
            <input class="swal2-input" type="text" id="nombreTitular" placeholder="Nombre del titular" required />
            <input class="swal2-input" type="text" id="vencimiento" placeholder="MM/AA" required />
            <input class="swal2-input" type="text" id="cvv" placeholder="CVV" required />
          `;
        } else if (metodo === 'transferencia') {
          extraInputsContainer.innerHTML = `
            <div class="swal2-html-container" style="text-align:left;">
              <p><strong>CBU:</strong> 1234567890123456789012</p>
              <p><strong>Alias:</strong> tienda.romero</p>
              <p>Por favor, enviar comprobante a <strong>pagos@tiendaromero.com</strong></p>
            </div>
          `;
        } else if (metodo === 'efectivo') {
          extraInputsContainer.innerHTML = `
            <div class="swal2-html-container" style="text-align:left;">
              <p>Podrás abonar en efectivo al momento de retirar el producto por nuestro local.</p>
              <p>Dirección: Calle Falsa 123, Ciudad</p>
            </div>
          `;
        }
      });

      form.addEventListener('submit', procesarCompra);
    },
  });
}

// =======================
// ACTUALIZAR CANTIDAD
// =======================
function actualizarCantidad(id, cantidad) {
  const producto = carrito.find(item => item.id === id);
  if (!producto) return;
  producto.cantidad = cantidad;
  guardarCarrito();
}

// =======================
// ELIMINAR DEL CARRITO
// =======================
function eliminarDelCarrito(id) {
  carrito = carrito.filter(item => item.id !== id);
  guardarCarrito();
}

// =======================
// PROCESAR COMPRA
// =======================
function procesarCompra(e) {
  e.preventDefault();

  const nombre = document.getElementById('nombre').value.trim();
  const email = document.getElementById('email').value.trim();
  const telefono = document.getElementById('telefono').value.trim();
  const direccion = document.getElementById('direccion').value.trim();
  const medioPago = document.getElementById('medioPago').value;
  const total = calcularTotal();
  const idOrden = Math.floor(Math.random() * 1000000);

  if (!nombre || !email || !telefono || !direccion || !medioPago) {
    Swal.showValidationMessage('Por favor completa todos los campos');
    return;
  }

  Swal.fire({
    icon: 'success',
    title: '¡Compra realizada!',
    html: `
      <p>Gracias, <strong>${nombre}</strong></p>
      <p>Tu orden es <strong>#${idOrden}</strong></p>
      <p>Resumen enviado a: ${email}</p>
      <p>Teléfono: ${telefono}</p>
      <p>Dirección: ${direccion}</p>
      <p>Medio de pago: <strong>${medioPago}</strong></p>
      <p>Total: $${total}</p>
    `,
  });

  carrito = [];
  guardarCarrito();
}

// =======================
// EVENTO VER CARRITO
// =======================
verCarritoBtn.addEventListener('click', mostrarCarrito);
