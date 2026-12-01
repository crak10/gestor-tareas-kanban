/* ============================================================
   GESTOR DE TAREAS - LÓGICA PRINCIPAL (Vanilla JS)
   ============================================================ */

// --- 1. ESTADO GLOBAL Y SELECTORES DEL DOM ---

// Arreglo que contiene todas las tareas en memoria
let tareas = [];

// Clave para guardar en el localStorage
const LS_KEY = 'kanban_tareas_mvp';

// Selectores del DOM
const formTarea = document.getElementById('formTarea');
const tareaIdInput = document.getElementById('tareaId');
const tareaTituloInput = document.getElementById('tareaTitulo');
const tareaDescripcionInput = document.getElementById('tareaDescripcion');
const modalTareaLabel = document.getElementById('modalTareaLabel');
const modalElement = document.getElementById('modalTarea');
const btnNuevaTarea = document.getElementById('btnNuevaTarea');

// Instancia del modal de Bootstrap (para poder abrirlo/cerrarlo por JS)
const bootstrapModal = new bootstrap.Modal(modalElement);

// Listas de las columnas
const listas = {
  pendiente: document.getElementById('lista-pendiente'),
  progreso: document.getElementById('lista-progreso'),
  completado: document.getElementById('lista-completado')
};

// Contadores
const contadores = {
  pendiente: document.querySelector('[data-contador="pendiente"]'),
  progreso: document.querySelector('[data-contador="progreso"]'),
  completado: document.querySelector('[data-contador="completado"]')
};

// --- 2. FUNCIONES DE UTILIDAD ---

// Sanitiza el texto para evitar inyección de HTML (Buena práctica)
const escaparHTML = (str) => {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
};

// Genera un ID único basado en el tiempo actual + un número aleatorio
const generarID = () => {
  return Date.now().toString() + Math.floor(Math.random() * 1000).toString();
};

// --- 3. PERSISTENCIA (LOCALSTORAGE) ---

// Guarda el arreglo de tareas en el navegador
const guardarTareas = () => {
  localStorage.setItem(LS_KEY, JSON.stringify(tareas));
};

// Carga las tareas guardadas al iniciar
const cargarTareas = () => {
  const guardadas = localStorage.getItem(LS_KEY);
  if (guardadas) {
    tareas = JSON.parse(guardadas);
  } else {
    tareas = [];
  }
};

// --- 4. RENDERIZADO DE LA INTERFAZ ---

// Limpia y vuelve a dibujar todas las tarjetas en sus respectivas columnas
const renderizarTareas = () => {
  // 1. Limpiar listas actuales y resetear contadores
  Object.values(listas).forEach(lista => lista.innerHTML = '');
  Object.values(contadores).forEach(contador => contador.textContent = '0');

  // 2. Recorrer el arreglo de tareas y crear el HTML de cada una
  tareas.forEach(tarea => {
    // Crear el contenedor de la tarjeta
    const card = document.createElement('div');
    card.className = 'task-card';
    card.setAttribute('draggable', 'true'); // Hacerla arrastrable
    card.setAttribute('data-id', tarea.id);

    // HTML interno de la tarjeta
    card.innerHTML = `
      <h3 class="task-card__title">${escaparHTML(tarea.titulo)}</h3>
      ${tarea.descripcion ? `<p class="task-card__desc">${escaparHTML(tarea.descripcion)}</p>` : ''}
      <div class="task-card__actions">
        <button type="button" class="btn btn-outline-primary btn-editar" title="Editar">
          <i class="bi bi-pencil"></i>
        </button>
        <button type="button" class="btn btn-outline-danger btn-eliminar" title="Eliminar">
          <i class="bi bi-trash"></i>
        </button>
      </div>
    `;

    // Añadir eventos de Drag & Drop a la tarjeta recién creada
    card.addEventListener('dragstart', manejarDragStart);
    card.addEventListener('dragend', manejarDragEnd);

    // Insertar la tarjeta en la columna correspondiente
    if (listas[tarea.estado]) {
      listas[tarea.estado].appendChild(card);
      // Actualizar el contador visual
      contadores[tarea.estado].textContent = parseInt(contadores[tarea.estado].textContent) + 1;
    }
  });
};

// --- 5. LÓGICA CREAR / EDITAR TAREA (MODAL) ---

// Al hacer clic en "Nueva Tarea", limpiamos el formulario
btnNuevaTarea.addEventListener('click', () => {
  formTarea.reset();
  tareaIdInput.value = ''; // Vaciar ID significa que es una tarea nueva
  modalTareaLabel.textContent = 'Nueva tarea';
  tareaTituloInput.classList.remove('is-invalid');
});

// Evento Submit del formulario (sirve para crear y para editar)
formTarea.addEventListener('submit', (e) => {
  e.preventDefault(); // Evitar que la página se recargue

  // Validación básica
  if (!formTarea.checkValidity()) {
    tareaTituloInput.classList.add('is-invalid');
    return;
  }

  const id = tareaIdInput.value;
  const titulo = tareaTituloInput.value.trim();
  const descripcion = tareaDescripcionInput.value.trim();

  if (id) {
    // MODO EDITAR: Buscar la tarea y actualizarla
    const index = tareas.findIndex(t => t.id === id);
    if (index !== -1) {
      tareas[index].titulo = titulo;
      tareas[index].descripcion = descripcion;
    }
  } else {
    // MODO CREAR: Añadir nueva tarea a "pendiente"
    const nuevaTarea = {
      id: generarID(),
      titulo: titulo,
      descripcion: descripcion,
      estado: 'pendiente' // Por defecto
    };
    tareas.push(nuevaTarea);
  }

  // Guardar, renderizar y cerrar modal
  guardarTareas();
  renderizarTareas();
  bootstrapModal.hide();
});

// --- 6. LÓGICA EDITAR Y ELIMINAR (DELEGACIÓN DE EVENTOS) ---

// Usamos delegación de eventos para los botones dentro de las tarjetas
Object.values(listas).forEach(lista => {
  lista.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;

    const card = btn.closest('.task-card');
    const id = card.getAttribute('data-id');

    // Si hace clic en Eliminar
    if (btn.classList.contains('btn-eliminar')) {
      if (confirm('¿Estás seguro de que deseas eliminar esta tarea?')) {
        tareas = tareas.filter(t => t.id !== id);
        guardarTareas();
        renderizarTareas();
      }
    }

    // Si hace clic en Editar
    if (btn.classList.contains('btn-editar')) {
      const tarea = tareas.find(t => t.id === id);
      if (tarea) {
        // Llenar el formulario con los datos actuales
        tareaIdInput.value = tarea.id;
        tareaTituloInput.value = tarea.titulo;
        tareaDescripcionInput.value = tarea.descripcion;
        
        // Cambiar el título del modal
        modalTareaLabel.textContent = 'Editar tarea';
        
        // Abrir el modal
        bootstrapModal.show();
      }
    }
  });
});

// --- 7. LÓGICA DE DRAG & DROP ---

// Variable temporal para guardar el ID de la tarjeta que estamos arrastrando
let tarjetaArrastradaID = null;

// Función al empezar a arrastrar
function manejarDragStart(e) {
  const card = e.target.closest('.task-card');
  tarjetaArrastradaID = card.getAttribute('data-id');
  
  // Añadimos la clase visual de arrastre
  setTimeout(() => card.classList.add('dragging'), 0);
  
  // Configurar los datos que se transfieren (necesario en algunos navegadores)
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', tarjetaArrastradaID);
}

// Función al terminar de arrastrar
function manejarDragEnd(e) {
  const card = e.target.closest('.task-card');
  card.classList.remove('dragging');
  tarjetaArrastradaID = null;
}

// Configurar los eventos en las columnas (zonas de drop)
Object.values(listas).forEach(lista => {
  
  // Previene el comportamiento por defecto para permitir el drop
  lista.addEventListener('dragover', (e) => {
    e.preventDefault(); 
    e.dataTransfer.dropEffect = 'move';
    lista.classList.add('drag-over'); // Efecto visual de la columna
  });

  // Quitar el efecto visual cuando el mouse sale de la columna
  lista.addEventListener('dragleave', (e) => {
    lista.classList.remove('drag-over');
  });

  // Manejar el evento Drop (cuando se suelta la tarjeta)
  lista.addEventListener('drop', (e) => {
    e.preventDefault();
    lista.classList.remove('drag-over');

    const nuevoEstado = lista.getAttribute('data-estado');

    // Si no hay ID de arrastre, salir
    if (!tarjetaArrastradaID) return;

    // Buscar la tarea y actualizar su estado
    const tarea = tareas.find(t => t.id === tarjetaArrastradaID);
    if (tarea && tarea.estado !== nuevoEstado) {
      tarea.estado = nuevoEstado;
      
      // Guardar y re-renderizar
      guardarTareas();
      renderizarTareas();
    }
  });
});

// --- 8. INICIALIZACIÓN ---

// Escuchar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
  cargarTareas();
  renderizarTareas();
});