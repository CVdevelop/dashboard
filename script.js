/* ============================================================
   1. DATOS INICIALES
   ============================================================ */
const APP_NAME = 'analyticsPro';

// Generar transacciones con fechas dinámicas
function generateTransactions() {
    const now = new Date();
    const data = [];
    const names = ['María González', 'Carlos Rodríguez', 'Ana Martínez', 'Luis Pérez', 'Laura Gómez', 'Javier Fernández', 'Sofía Ramírez', 'Miguel Torres', 'Elena Castro', 'David Mendoza', 'Patricia López', 'Roberto Sánchez'];
    const statuses = ['completado', 'pendiente', 'cancelado'];
    
    for (let i = 0; i < 35; i++) {
        const date = new Date(now);
        date.setDate(date.getDate() - Math.floor(Math.random() * 90));
        const amount = Math.round((Math.random() * 500 + 50) * 100) / 100;
        const status = statuses[Math.floor(Math.random() * 3)];
        data.push({
            id: `#T-${String(i + 1).padStart(3, '0')}`,
            client: names[Math.floor(Math.random() * names.length)],
            amount: amount,
            status: status,
            date: date.toISOString().slice(0, 10)
        });
    }
    data.sort((a, b) => new Date(b.date) - new Date(a.date));
    return data;
}

let transactions = generateTransactions();
let users = [];
let currentUser = null;
let nextUserId = 1;
let filteredTransactions = [...transactions];

// Variables para gráficos
let barChartInstance = null;
let lineChartInstance = null;
let doughnutChartInstance = null;

// Estado de fechas
let dateRange = { start: null, end: null };
let isFirstLoad = true;

/* ============================================================
   2. TOAST NOTIFICATIONS (sin alert/confirm/prompt)
   ============================================================ */
function showToast(message, title = '', type = 'info', duration = 4000) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    
    const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
    };
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
        <div class="toast-content">
            ${title ? `<div class="toast-title">${title}</div>` : ''}
            <div class="toast-message">${message}</div>
        </div>
        <button class="toast-close">✕</button>
    `;
    
    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', () => {
        toast.classList.add('hiding');
        setTimeout(() => toast.remove(), 300);
    });
    
    container.appendChild(toast);
    
    setTimeout(() => {
        if (toast.parentNode) {
            toast.classList.add('hiding');
            setTimeout(() => toast.remove(), 300);
        }
    }, duration);
}

/* ============================================================
   3. SISTEMA DE AUTENTICACIÓN
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
    const authContainer = document.getElementById('authContainer');
    const dashboard = document.getElementById('dashboard');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const showRegister = document.getElementById('showRegister');
    const showLogin = document.getElementById('showLogin');

    // Cargar usuarios
    const storedUsers = localStorage.getItem(`${APP_NAME}_users`);
    if (storedUsers) {
        try {
            users = JSON.parse(storedUsers);
            nextUserId = users.length + 1;
        } catch { users = []; }
    }

    if (!users || users.length === 0) {
        users = [
            { id: 1, name: 'Omar Rengel', email: 'admin@createandvision.com', role: 'Administrador', status: 'Activo' }
        ];
        localStorage.setItem(`${APP_NAME}_users`, JSON.stringify(users));
        nextUserId = 2;
    }

    // Verificar sesión
    const savedUser = localStorage.getItem(`${APP_NAME}_user`);
    if (savedUser) {
        try {
            currentUser = JSON.parse(savedUser);
            // Verificar que el usuario aún existe
            const exists = users.find(u => u.id === currentUser.id);
            if (exists) {
                showDashboard();
                return;
            } else {
                localStorage.removeItem(`${APP_NAME}_user`);
            }
        } catch (e) {
            localStorage.removeItem(`${APP_NAME}_user`);
        }
    }

    // Mostrar login
    loginForm.classList.add('active');
    registerForm.classList.remove('active');

    showRegister.addEventListener('click', (e) => {
        e.preventDefault();
        loginForm.classList.remove('active');
        registerForm.classList.add('active');
    });
    showLogin.addEventListener('click', (e) => {
        e.preventDefault();
        registerForm.classList.remove('active');
        loginForm.classList.add('active');
    });

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value.trim();

        const user = users.find(u => u.email === email);
        if (!user) {
            showToast('Verifica tus datos o regístrate.', 'Usuario no encontrado', 'error');
            return;
        }
        if (password.length < 1) {
            showToast('Por favor, ingresa tu contraseña.', 'Contraseña requerida', 'warning');
            return;
        }

        currentUser = user;
        localStorage.setItem(`${APP_NAME}_user`, JSON.stringify(user));
        showToast(`Bienvenido de vuelta, ${user.name}`, '✅ Sesión iniciada', 'success');
        showDashboard();
    });

    registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('registerName').value.trim();
        const email = document.getElementById('registerEmail').value.trim();
        const password = document.getElementById('registerPassword').value.trim();

        if (name.length < 2) {
            showToast('Ingresa tu nombre completo.', 'Nombre requerido', 'warning');
            return;
        }
        if (!email.includes('@') || !email.includes('.')) {
            showToast('Ingresa un correo electrónico válido.', 'Correo inválido', 'warning');
            return;
        }
        if (password.length < 6) {
            showToast('La contraseña debe tener al menos 6 caracteres.', 'Contraseña corta', 'warning');
            return;
        }

        if (users.find(u => u.email === email)) {
            showToast('Este correo ya está registrado. Inicia sesión.', 'Correo duplicado', 'error');
            return;
        }

        const newUser = {
            id: nextUserId++,
            name: name,
            email: email,
            role: 'Usuario',
            status: 'Activo'
        };
        users.push(newUser);
        localStorage.setItem(`${APP_NAME}_users`, JSON.stringify(users));

        currentUser = newUser;
        localStorage.setItem(`${APP_NAME}_user`, JSON.stringify(newUser));

        showToast(`Bienvenido ${name}! Tu cuenta ha sido creada.`, '✅ Registro exitoso', 'success');
        showDashboard();
    });
});

/* ============================================================
   4. MOSTRAR DASHBOARD
   ============================================================ */
function showDashboard() {
    document.getElementById('authContainer').style.display = 'none';
    document.getElementById('dashboard').style.display = 'flex';
    document.getElementById('userGreeting').textContent = `Bienvenido de vuelta, ${currentUser.name}`;
    const initials = currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase();
    document.getElementById('userAvatar').textContent = initials;
    initDashboard();
}

/* ============================================================
   5. INICIALIZAR DASHBOARD
   ============================================================ */
function initDashboard() {
    // Fecha
    const now = new Date();
    const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    const dateDisplay = document.getElementById('dateDisplay');
    if (dateDisplay) dateDisplay.textContent = now.toLocaleDateString('es-ES', options);

    // Fechas por defecto (últimos 30 días)
    const startDate = new Date(now);
    startDate.setDate(startDate.getDate() - 30);
    const startInput = document.getElementById('startDate');
    const endInput = document.getElementById('endDate');
    if (startInput) startInput.value = startDate.toISOString().slice(0, 10);
    if (endInput) endInput.value = now.toISOString().slice(0, 10);
    dateRange.start = startDate.toISOString().slice(0, 10);
    dateRange.end = now.toISOString().slice(0, 10);

    // Inicializar todo
    applyDateFilter();
    renderUsers();
    initNavigation();
    initTheme();
    initModals();
    initSettings();
    initNotifications();
    initDragDrop();
    initProfile();
    initDateRange();

    // Inicializar gráficos (con delay para asegurar DOM)
    setTimeout(() => {
        initCharts();
        initDoughnutChart();
        initCalendar();
        renderRecentTransactions();
    }, 200);

    // Eventos de exportación
    const exportBtn = document.getElementById('exportBtn');
    if (exportBtn) {
        exportBtn.addEventListener('click', () => exportCSV(filteredTransactions));
    }
    const exportCsvBtn = document.getElementById('exportCsvBtn');
    if (exportCsvBtn) {
        exportCsvBtn.addEventListener('click', () => exportCSV(filteredTransactions));
    }

    // Evento de logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem(`${APP_NAME}_user`);
            currentUser = null;
            document.getElementById('authContainer').style.display = 'flex';
            document.getElementById('dashboard').style.display = 'none';
            document.getElementById('loginForm').classList.add('active');
            document.getElementById('registerForm').classList.remove('active');
            document.getElementById('loginForm').reset();
            showToast('Has cerrado sesión correctamente.', '👋 Hasta luego', 'info');
        });
    }

    isFirstLoad = false;
}

/* ============================================================
   6. FILTRO POR FECHAS
   ============================================================ */
function applyDateFilter() {
    const start = dateRange.start;
    const end = dateRange.end;
    
    if (start && end) {
        filteredTransactions = transactions.filter(t => {
            return t.date >= start && t.date <= end;
        });
    } else {
        filteredTransactions = [...transactions];
    }
    
    updateKPIs();
    renderTransactions();
    renderTransactionsFull();
    renderRecentTransactions();
    initCalendar();
    initDoughnutChart();
    // Actualizar gráficos también
    setTimeout(() => {
        initCharts();
    }, 100);
}

function initDateRange() {
    const applyBtn = document.getElementById('applyDate');
    const resetBtn = document.getElementById('resetDate');
    const startInput = document.getElementById('startDate');
    const endInput = document.getElementById('endDate');

    if (!applyBtn || !resetBtn || !startInput || !endInput) return;

    applyBtn.addEventListener('click', () => {
        const start = startInput.value;
        const end = endInput.value;
        if (start && end) {
            if (start > end) {
                showToast('La fecha de inicio no puede ser mayor que la fecha final.', 'Rango inválido', 'warning');
                return;
            }
            dateRange.start = start;
            dateRange.end = end;
            applyDateFilter();
            showToast(`Mostrando datos del ${start} al ${end}`, '📅 Rango aplicado', 'success');
        } else {
            showToast('Selecciona ambas fechas para aplicar el filtro.', 'Fechas incompletas', 'warning');
        }
    });

    resetBtn.addEventListener('click', () => {
        const now = new Date();
        const startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 30);
        startInput.value = startDate.toISOString().slice(0, 10);
        endInput.value = now.toISOString().slice(0, 10);
        dateRange.start = startDate.toISOString().slice(0, 10);
        dateRange.end = now.toISOString().slice(0, 10);
        applyDateFilter();
        showToast('Rango de fechas restablecido.', '🔄 Filtro resetado', 'info');
    });
}

/* ============================================================
   7. KPI
   ============================================================ */
function updateKPIs() {
    const data = filteredTransactions;
    const totalRevenue = data.reduce((sum, t) => {
        if (t.status === 'completado') return sum + t.amount;
        return sum;
    }, 0);

    const totalOrders = data.filter(t => t.status === 'completado').length;
    const totalUsers_ = users.length;

    // Calcular cambios
    const midPoint = Math.max(1, Math.floor(data.length / 2));
    const recent = data.slice(0, midPoint);
    const previous = data.slice(midPoint);
    
    const recentRevenue = recent.reduce((s, t) => t.status === 'completado' ? s + t.amount : s, 0);
    const prevRevenue = previous.reduce((s, t) => t.status === 'completado' ? s + t.amount : s, 0);
    const revenueChange = prevRevenue > 0 ? ((recentRevenue - prevRevenue) / prevRevenue * 100) : 0;

    const recentOrders = recent.filter(t => t.status === 'completado').length;
    const prevOrders = previous.filter(t => t.status === 'completado').length;
    const ordersChange = prevOrders > 0 ? ((recentOrders - prevOrders) / prevOrders * 100) : 0;

    const revenueEl = document.getElementById('totalRevenue');
    const ordersEl = document.getElementById('totalOrders');
    const usersEl = document.getElementById('totalUsers');
    const ratingEl = document.getElementById('totalRating');
    const revenueChangeEl = document.getElementById('revenueChange');
    const ordersChangeEl = document.getElementById('ordersChange');
    const usersChangeEl = document.getElementById('usersChange');
    const ratingChangeEl = document.getElementById('ratingChange');

    if (revenueEl) revenueEl.textContent = `$${totalRevenue.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
    if (ordersEl) ordersEl.textContent = totalOrders;
    if (usersEl) usersEl.textContent = totalUsers_;
    if (ratingEl) ratingEl.textContent = (data.length > 0 ? (4.5 + Math.random() * 0.5) : 0).toFixed(1);

    if (revenueChangeEl) {
        revenueChangeEl.textContent = `${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}%`;
        revenueChangeEl.className = `kpi-change ${revenueChange >= 0 ? 'positive' : 'negative'}`;
    }
    if (ordersChangeEl) {
        ordersChangeEl.textContent = `${ordersChange >= 0 ? '+' : ''}${ordersChange.toFixed(1)}%`;
        ordersChangeEl.className = `kpi-change ${ordersChange >= 0 ? 'positive' : 'negative'}`;
    }
    if (usersChangeEl) usersChangeEl.textContent = `+${Math.round(Math.random() * 10)}%`;
    if (ratingChangeEl) ratingChangeEl.textContent = `+${(Math.random() * 0.5).toFixed(1)}`;
}

/* ============================================================
   8. TRANSACCIONES
   ============================================================ */
function renderTransactions(data = filteredTransactions) {
    const tbody = document.getElementById('tableBody');
    if (!tbody) return;

    const displayData = data.slice(0, 8);
    if (!displayData.length) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--text-muted);">No hay transacciones en este rango</td></tr>`;
        return;
    }

    tbody.innerHTML = displayData.map(t => `
        <tr>
            <td>${t.id}</td>
            <td>${t.client}</td>
            <td>$${t.amount.toFixed(2)}</td>
            <td><span class="status ${t.status}">${t.status.charAt(0).toUpperCase() + t.status.slice(1)}</span></td>
            <td>${t.date}</td>
        </tr>
    `).join('');

    const totalDisplay = document.getElementById('totalTransactionsDisplay');
    if (totalDisplay) totalDisplay.textContent = `Total: ${data.length} transacciones`;
}

function renderTransactionsFull(data = filteredTransactions) {
    const tbody = document.getElementById('transTableBody');
    if (!tbody) return;

    if (!data.length) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--text-muted);">No hay transacciones en este rango</td></tr>`;
        return;
    }

    tbody.innerHTML = data.map(t => `
        <tr>
            <td>${t.id}</td>
            <td>${t.client}</td>
            <td>$${t.amount.toFixed(2)}</td>
            <td><span class="status ${t.status}">${t.status.charAt(0).toUpperCase() + t.status.slice(1)}</span></td>
            <td>${t.date}</td>
        </tr>
    `).join('');
}

// Filtros de transacciones (dashboard)
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('tableSearch');
    const filterSelect = document.getElementById('tableFilter');

    if (searchInput && filterSelect) {
        function filterTransactions() {
            const search = searchInput.value.toLowerCase().trim();
            const status = filterSelect.value;

            const filtered = filteredTransactions.filter(t => {
                const matchSearch = t.client.toLowerCase().includes(search) || t.id.toLowerCase().includes(search);
                const matchStatus = status === 'all' || t.status === status;
                return matchSearch && matchStatus;
            });
            renderTransactions(filtered);
        }

        searchInput.addEventListener('input', filterTransactions);
        filterSelect.addEventListener('change', filterTransactions);
    }

    // Filtros para página de transacciones
    const transSearch = document.getElementById('transSearch');
    const transFilter = document.getElementById('transFilter');

    if (transSearch && transFilter) {
        function filterFullTransactions() {
            const search = transSearch.value.toLowerCase().trim();
            const status = transFilter.value;

            const filtered = filteredTransactions.filter(t => {
                const matchSearch = t.client.toLowerCase().includes(search) || t.id.toLowerCase().includes(search);
                const matchStatus = status === 'all' || t.status === status;
                return matchSearch && matchStatus;
            });
            renderTransactionsFull(filtered);
        }

        transSearch.addEventListener('input', filterFullTransactions);
        transFilter.addEventListener('change', filterFullTransactions);
    }
});

/* ============================================================
   9. USUARIOS (CRUD)
   ============================================================ */
function renderUsers() {
    const tbody = document.getElementById('usersTableBody');
    if (!tbody) return;

    if (!users.length) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--text-muted);">No hay usuarios registrados</td></tr>`;
        return;
    }

    tbody.innerHTML = users.map(u => `
        <tr>
            <td>#${String(u.id).padStart(3, '0')}</td>
            <td>${u.name}</td>
            <td>${u.email}</td>
            <td>${u.role}</td>
            <td><span class="status ${u.status === 'Activo' ? 'completado' : 'cancelado'}">${u.status}</span></td>
            <td>
                <button class="btn-edit-user" data-id="${u.id}" style="background:transparent;border:none;color:var(--accent);cursor:pointer;font-size:0.85rem;margin-right:0.5rem;">✏️</button>
                <button class="btn-delete-user" data-id="${u.id}" style="background:transparent;border:none;color:#ef4444;cursor:pointer;font-size:0.85rem;">🗑️</button>
            </td>
        </tr>
    `).join('');

    // Eventos editar
    document.querySelectorAll('.btn-edit-user').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = parseInt(btn.dataset.id);
            const user = users.find(u => u.id === id);
            if (user) openUserModal(user);
        });
    });

    // Eventos eliminar
    document.querySelectorAll('.btn-delete-user').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = parseInt(btn.dataset.id);
            if (id === currentUser.id) {
                showToast('No puedes eliminar tu propio usuario.', 'Acción no permitida', 'warning');
                return;
            }
            users = users.filter(u => u.id !== id);
            localStorage.setItem(`${APP_NAME}_users`, JSON.stringify(users));
            renderUsers();
            updateKPIs();
            showToast('Usuario eliminado correctamente.', '🗑️ Eliminado', 'success');
        });
    });

    // Buscar usuarios
    const userSearch = document.getElementById('userSearch');
    if (userSearch) {
        userSearch.addEventListener('input', () => {
            const search = userSearch.value.toLowerCase().trim();
            const filtered = users.filter(u =>
                u.name.toLowerCase().includes(search) ||
                u.email.toLowerCase().includes(search)
            );
            const tbody = document.getElementById('usersTableBody');
            if (!filtered.length) {
                tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--text-muted);">No se encontraron usuarios</td></tr>`;
                return;
            }
            tbody.innerHTML = filtered.map(u => `
                <tr>
                    <td>#${String(u.id).padStart(3, '0')}</td>
                    <td>${u.name}</td>
                    <td>${u.email}</td>
                    <td>${u.role}</td>
                    <td><span class="status ${u.status === 'Activo' ? 'completado' : 'cancelado'}">${u.status}</span></td>
                    <td>
                        <button class="btn-edit-user" data-id="${u.id}" style="background:transparent;border:none;color:var(--accent);cursor:pointer;font-size:0.85rem;margin-right:0.5rem;">✏️</button>
                        <button class="btn-delete-user" data-id="${u.id}" style="background:transparent;border:none;color:#ef4444;cursor:pointer;font-size:0.85rem;">🗑️</button>
                    </td>
                </tr>
            `).join('');

            document.querySelectorAll('.btn-edit-user').forEach(btn => {
                btn.addEventListener('click', () => {
                    const id = parseInt(btn.dataset.id);
                    const user = users.find(u => u.id === id);
                    if (user) openUserModal(user);
                });
            });
            document.querySelectorAll('.btn-delete-user').forEach(btn => {
                btn.addEventListener('click', () => {
                    const id = parseInt(btn.dataset.id);
                    if (id === currentUser.id) {
                        showToast('No puedes eliminar tu propio usuario.', 'Acción no permitida', 'warning');
                        return;
                    }
                    users = users.filter(u => u.id !== id);
                    localStorage.setItem(`${APP_NAME}_users`, JSON.stringify(users));
                    renderUsers();
                    updateKPIs();
                    showToast('Usuario eliminado correctamente.', '🗑️ Eliminado', 'success');
                });
            });
        });
    }
}

/* ============================================================
   10. MODAL DE USUARIOS
   ============================================================ */
let editingUserId = null;

function openUserModal(user = null) {
    const modal = document.getElementById('userModal');
    const form = document.getElementById('userForm');
    const title = document.getElementById('modalTitle');

    if (!modal) return;

    if (user) {
        editingUserId = user.id;
        title.textContent = 'Editar usuario';
        document.getElementById('userFormName').value = user.name;
        document.getElementById('userFormEmail').value = user.email;
        document.getElementById('userFormRole').value = user.role;
        document.getElementById('userFormStatus').value = user.status;
        document.getElementById('editUserId').value = user.id;
    } else {
        editingUserId = null;
        title.textContent = 'Agregar usuario';
        form.reset();
        document.getElementById('editUserId').value = '';
    }

    modal.classList.add('active');
}

document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('userModal');
    const closeBtn = document.getElementById('closeUserModal');
    const form = document.getElementById('userForm');
    const addBtn = document.getElementById('addUserBtn');

    if (closeBtn && modal) {
        closeBtn.addEventListener('click', () => modal.classList.remove('active'));
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.remove('active');
        });
    }

    if (addBtn) {
        addBtn.addEventListener('click', () => openUserModal());
    }

    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const name = document.getElementById('userFormName').value.trim();
            const email = document.getElementById('userFormEmail').value.trim();
            const role = document.getElementById('userFormRole').value;
            const status = document.getElementById('userFormStatus').value;
            const editId = document.getElementById('editUserId').value;

            if (name.length < 2) {
                showToast('Ingresa un nombre válido.', 'Nombre requerido', 'warning');
                return;
            }
            if (!email.includes('@') || !email.includes('.')) {
                showToast('Ingresa un correo electrónico válido.', 'Correo inválido', 'warning');
                return;
            }

            if (editId) {
                const id = parseInt(editId);
                const user = users.find(u => u.id === id);
                if (user) {
                    user.name = name;
                    user.email = email;
                    user.role = role;
                    user.status = status;
                    localStorage.setItem(`${APP_NAME}_users`, JSON.stringify(users));
                    showToast('Usuario actualizado correctamente.', '✏️ Actualizado', 'success');
                }
            } else {
                const newUser = {
                    id: nextUserId++,
                    name: name,
                    email: email,
                    role: role,
                    status: status
                };
                users.push(newUser);
                localStorage.setItem(`${APP_NAME}_users`, JSON.stringify(users));
                showToast(`Usuario ${name} creado correctamente.`, '✅ Creado', 'success');
            }

            modal.classList.remove('active');
            renderUsers();
            updateKPIs();
            form.reset();
        });
    }
});

/* ============================================================
   11. NAVEGACIÓN
   ============================================================ */
function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const sections = {
        dashboard: document.getElementById('section-dashboard'),
        users: document.getElementById('section-users'),
        transactions: document.getElementById('section-transactions'),
        profile: document.getElementById('section-profile'),
        settings: document.getElementById('section-settings'),
    };

    if (!navItems.length) return;

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');

            const section = item.dataset.section;
            Object.keys(sections).forEach(key => {
                if (sections[key]) {
                    sections[key].style.display = key === section ? 'block' : 'none';
                }
            });

            const pageTitle = document.getElementById('pageTitle');
            if (pageTitle) {
                pageTitle.textContent = item.querySelector('span:last-child')?.textContent || 'Dashboard';
            }

            if (section === 'transactions') {
                renderTransactionsFull(filteredTransactions);
            }
            if (section === 'users') {
                renderUsers();
            }
            if (section === 'profile') {
                initProfile();
            }
        });
    });

    // Menú hamburguesa
    const toggle = document.getElementById('menuToggleDash');
    const sidebar = document.getElementById('sidebar');

    if (toggle && sidebar) {
        toggle.addEventListener('click', () => {
            toggle.classList.toggle('active');
            sidebar.classList.toggle('open');
        });
    }

    // Cerrar sidebar al hacer clic fuera
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 768) {
            if (sidebar && toggle && !sidebar.contains(e.target) && !toggle.contains(e.target)) {
                sidebar.classList.remove('open');
                toggle.classList.remove('active');
            }
        }
    });
}

/* ============================================================
   12. TEMA OSCURO/CLARO
   ============================================================ */
function initTheme() {
    const themeToggle = document.getElementById('themeToggle');
    const themeIcon = document.getElementById('themeIcon');

    if (!themeToggle) return;

    const savedTheme = localStorage.getItem(`${APP_NAME}_theme`);
    if (savedTheme === 'light') {
        document.body.classList.add('light-mode');
        if (themeIcon) themeIcon.textContent = '☀️';
        const settingsTheme = document.getElementById('settingsTheme');
        if (settingsTheme) settingsTheme.value = 'light';
    } else {
        if (themeIcon) themeIcon.textContent = '🌙';
        const settingsTheme = document.getElementById('settingsTheme');
        if (settingsTheme) settingsTheme.value = 'dark';
    }

    themeToggle.addEventListener('click', () => {
        toggleTheme();
    });
}

function toggleTheme() {
    const themeIcon = document.getElementById('themeIcon');
    document.body.classList.toggle('light-mode');
    const isLight = document.body.classList.contains('light-mode');
    if (themeIcon) themeIcon.textContent = isLight ? '☀️' : '🌙';
    localStorage.setItem(`${APP_NAME}_theme`, isLight ? 'light' : 'dark');
    const settingsTheme = document.getElementById('settingsTheme');
    if (settingsTheme) settingsTheme.value = isLight ? 'light' : 'dark';

    // Recrear gráficos
    setTimeout(() => {
        initCharts();
        initDoughnutChart();
    }, 150);
}

/* ============================================================
   13. GRÁFICOS CON CHART.JS
   ============================================================ */
function initCharts() {
    const ctxBar = document.getElementById('barChart')?.getContext('2d');
    const ctxLine = document.getElementById('lineChart')?.getContext('2d');

    if (!ctxBar && !ctxLine) return;

    // Agrupar por mes
    const monthlyData = {};
    filteredTransactions.forEach(t => {
        const month = t.date.slice(0, 7);
        if (!monthlyData[month]) monthlyData[month] = { revenue: 0, count: 0 };
        monthlyData[month].revenue += t.amount;
        monthlyData[month].count += 1;
    });

    let months = Object.keys(monthlyData).sort();
    let salesData = months.map(m => monthlyData[m].revenue);
    let revenueData = months.map(m => monthlyData[m].revenue);

    // Si no hay datos, mostrar valores por defecto
    if (months.length === 0) {
        const now = new Date();
        const last6Months = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now);
            d.setMonth(d.getMonth() - i);
            last6Months.push(d.toISOString().slice(0, 7));
        }
        months = last6Months;
        salesData = months.map(() => Math.round(Math.random() * 3000 + 1000));
        revenueData = salesData.map(v => v * 0.85);
    }

    const isLight = document.body.classList.contains('light-mode');

    const colors = {
        grid: isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)',
        ticks: isLight ? '#94a3b8' : '#6b7280',
        barBg: isLight ? 'rgba(0,230,118,0.15)' : 'rgba(0,230,118,0.2)',
        barBorder: isLight ? 'rgba(0,230,118,0.8)' : '#00e676',
        lineColor: '#00e676',
        lineBg: isLight ? 'rgba(0,230,118,0.1)' : 'rgba(0,230,118,0.15)',
    };

    const chartConfig = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: isLight ? 'rgba(255,255,255,0.95)' : 'rgba(10,10,12,0.9)',
                titleColor: isLight ? '#0f172a' : '#f3f4f6',
                bodyColor: isLight ? '#475569' : '#9ca3af',
                borderColor: isLight ? '#e2e8f0' : '#2a2a35',
                borderWidth: 1,
                padding: 10,
                cornerRadius: 8,
                callbacks: {
                    label: function(context) {
                        return '$' + context.parsed.y.toLocaleString();
                    }
                }
            }
        },
        scales: {
            y: {
                beginAtZero: true,
                grid: { color: colors.grid },
                ticks: { color: colors.ticks, font: { size: 10 }, callback: function(value) { return '$' + value.toLocaleString(); } }
            },
            x: {
                grid: { display: false },
                ticks: { color: colors.ticks, font: { size: 10 }, maxRotation: 45 }
            }
        }
    };

    const barPeriod = document.getElementById('barPeriod');
    if (barPeriod && months.length > 0) {
        barPeriod.textContent = `${months[0]} - ${months[months.length-1]}`;
    }

    // Bar Chart
    if (ctxBar) {
        try {
            if (barChartInstance) barChartInstance.destroy();
        } catch(e) {}
        barChartInstance = new Chart(ctxBar, {
            type: 'bar',
            data: {
                labels: months,
                datasets: [{
                    data: salesData,
                    backgroundColor: colors.barBg,
                    borderColor: colors.barBorder,
                    borderWidth: 2,
                    borderRadius: 4,
                }]
            },
            options: chartConfig
        });
    }

    // Line Chart
    if (ctxLine) {
        try {
            if (lineChartInstance) lineChartInstance.destroy();
        } catch(e) {}
        lineChartInstance = new Chart(ctxLine, {
            type: 'line',
            data: {
                labels: months,
                datasets: [{
                    data: revenueData,
                    borderColor: colors.lineColor,
                    backgroundColor: colors.lineBg,
                    fill: true,
                    tension: 0.3,
                    pointBackgroundColor: colors.lineColor,
                    pointBorderColor: colors.lineColor,
                    pointRadius: 3,
                }]
            },
            options: chartConfig
        });
    }
}

/* ============================================================
   14. GRÁFICO DE DONA (DOUGHNUT)
   ============================================================ */
function initDoughnutChart() {
    const ctx = document.getElementById('doughnutChart')?.getContext('2d');
    if (!ctx) return;

    const completados = filteredTransactions.filter(t => t.status === 'completado').length;
    const pendientes = filteredTransactions.filter(t => t.status === 'pendiente').length;
    const cancelados = filteredTransactions.filter(t => t.status === 'cancelado').length;

    const total = completados + pendientes + cancelados;
    const isLight = document.body.classList.contains('light-mode');
    const colors = {
        text: isLight ? '#475569' : '#9ca3af',
        border: isLight ? '#e2e8f0' : '#2a2a35',
    };

    try {
        if (doughnutChartInstance) doughnutChartInstance.destroy();
    } catch(e) {}

    if (total === 0) {
        doughnutChartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Sin datos'],
                datasets: [{ data: [1], backgroundColor: ['#6b7280'], borderColor: colors.border, borderWidth: 2 }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom', labels: { color: colors.text, font: { size: 11 }, padding: 15, usePointStyle: true, pointStyle: 'circle' } }
                },
                cutout: '65%',
            }
        });
        return;
    }

    doughnutChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Completados', 'Pendientes', 'Cancelados'],
            datasets: [{
                data: [completados, pendientes, cancelados],
                backgroundColor: ['#00e676', '#fbbf24', '#ef4444'],
                borderColor: colors.border,
                borderWidth: 2,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: colors.text,
                        font: { size: 11 },
                        padding: 15,
                        usePointStyle: true,
                        pointStyle: 'circle',
                    }
                },
                tooltip: {
                    backgroundColor: isLight ? 'rgba(255,255,255,0.95)' : 'rgba(10,10,12,0.9)',
                    titleColor: isLight ? '#0f172a' : '#f3f4f6',
                    bodyColor: isLight ? '#475569' : '#9ca3af',
                    borderColor: isLight ? '#e2e8f0' : '#2a2a35',
                    borderWidth: 1,
                    padding: 10,
                    cornerRadius: 8,
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.parsed / total) * 100).toFixed(1);
                            return context.label + ': ' + context.parsed + ' (' + percentage + '%)';
                        }
                    }
                }
            },
            cutout: '65%',
        }
    });
}

/* ============================================================
   15. CALENDARIO
   ============================================================ */
function initCalendar() {
    const grid = document.getElementById('calendarGrid');
    const monthDisplay = document.getElementById('calendarMonth');
    if (!grid) return;

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    if (monthDisplay) monthDisplay.textContent = monthNames[month] + ' ' + year;

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = now.getDate();

    // Días con transacciones en el mes actual
    const transactionDays = new Set();
    filteredTransactions.forEach(t => {
        const tDate = new Date(t.date);
        if (tDate.getMonth() === month && tDate.getFullYear() === year) {
            transactionDays.add(tDate.getDate());
        }
    });

    let html = '';
    const weekDays = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'];
    weekDays.forEach(d => {
        html += `<div class="calendar-header">${d}</div>`;
    });

    for (let i = 0; i < firstDay; i++) {
        html += `<div class="calendar-day empty"></div>`;
    }

    for (let d = 1; d <= daysInMonth; d++) {
        const isToday = d === today ? 'today' : '';
        const hasTransaction = transactionDays.has(d) ? 'has-transaction' : '';
        const hasEvent = [3, 7, 12, 18, 24, 29].includes(d) ? 'has-event' : '';
        html += `<div class="calendar-day ${isToday} ${hasTransaction} ${hasEvent}">${d}</div>`;
    }

    grid.innerHTML = html;
}

/* ============================================================
   16. TRANSACCIONES RECIENTES
   ============================================================ */
function renderRecentTransactions() {
    const container = document.getElementById('recentTransactions');
    const countDisplay = document.getElementById('recentCount');
    if (!container) return;

    const recent = filteredTransactions.slice(0, 5);
    if (countDisplay) countDisplay.textContent = `Últimas ${recent.length} transacciones`;

    if (!recent.length) {
        container.innerHTML = `<div style="text-align:center;padding:1rem;color:var(--text-muted);font-size:0.85rem;">No hay transacciones recientes</div>`;
        return;
    }

    container.innerHTML = recent.map(t => `
        <div class="recent-transaction">
            <div class="recent-info">
                <span class="recent-name">${t.client}</span>
                <span class="recent-date">${t.date}</span>
            </div>
            <span class="recent-amount">$${t.amount.toFixed(2)}</span>
        </div>
    `).join('');
}

/* ============================================================
   17. EXPORTAR CSV
   ============================================================ */
function exportCSV(data) {
    if (!data || data.length === 0) {
        showToast('No hay datos para exportar en el rango seleccionado.', 'Sin datos', 'warning');
        return;
    }

    const headers = ['ID', 'Cliente', 'Monto', 'Estado', 'Fecha'];
    const rows = data.map(t => [
        t.id,
        t.client,
        t.amount.toFixed(2),
        t.status,
        t.date
    ]);

    let csvContent = headers.join(',') + '\n';
    rows.forEach(row => {
        csvContent += row.join(',') + '\n';
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `transacciones_${new Date().toISOString().slice(0,10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    showToast(`Exportadas ${data.length} transacciones.`, '📥 CSV descargado', 'success');
}

/* ============================================================
   18. DRAG & DROP WIDGETS
   ============================================================ */
function initDragDrop() {
    const cards = document.querySelectorAll('.kpi-card');
    let draggedCard = null;

    cards.forEach(card => {
        card.addEventListener('dragstart', (e) => {
            draggedCard = card;
            card.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
        });

        card.addEventListener('dragend', () => {
            card.classList.remove('dragging');
            document.querySelectorAll('.kpi-card').forEach(c => c.classList.remove('drag-over'));
        });

        card.addEventListener('dragover', (e) => {
            e.preventDefault();
            if (draggedCard && draggedCard !== card) {
                card.classList.add('drag-over');
            }
        });

        card.addEventListener('dragleave', () => {
            card.classList.remove('drag-over');
        });

        card.addEventListener('drop', (e) => {
            e.preventDefault();
            card.classList.remove('drag-over');
            if (draggedCard && draggedCard !== card) {
                const parent = card.parentNode;
                const draggedIndex = Array.from(parent.children).indexOf(draggedCard);
                const targetIndex = Array.from(parent.children).indexOf(card);
                if (draggedIndex < targetIndex) {
                    parent.insertBefore(draggedCard, card.nextSibling);
                } else {
                    parent.insertBefore(draggedCard, card);
                }
                const order = Array.from(parent.children).map(c => c.dataset.widget);
                localStorage.setItem('dashboard_widget_order', JSON.stringify(order));
                showToast('Widgets reorganizados.', '📊 Orden guardado', 'info');
            }
        });
    });
}

/* ============================================================
   19. PERFIL DE USUARIO
   ============================================================ */
function initProfile() {
    const avatar = document.getElementById('profileAvatar');
    const nameInput = document.getElementById('profileName');
    const emailInput = document.getElementById('profileEmail');
    const passwordInput = document.getElementById('profilePassword');
    const saveBtn = document.getElementById('saveProfileBtn');
    const uploadBtn = document.getElementById('avatarUploadBtn');
    const fileInput = document.getElementById('avatarInput');

    if (!currentUser || !avatar) return;

    const initials = currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase();
    avatar.textContent = initials;
    if (nameInput) nameInput.value = currentUser.name;
    if (emailInput) emailInput.value = currentUser.email;

    const userTrans = filteredTransactions.filter(t => t.client === currentUser.name);
    const totalTrans = userTrans.length;
    const totalSpent = userTrans.reduce((sum, t) => sum + t.amount, 0);
    const avgOrder = totalTrans > 0 ? totalSpent / totalTrans : 0;

    const totalTransEl = document.getElementById('profileTotalTrans');
    const totalSpentEl = document.getElementById('profileTotalSpent');
    const avgOrderEl = document.getElementById('profileAvgOrder');
    if (totalTransEl) totalTransEl.textContent = totalTrans;
    if (totalSpentEl) totalSpentEl.textContent = '$' + totalSpent.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    if (avgOrderEl) avgOrderEl.textContent = '$' + avgOrder.toFixed(2);

    if (uploadBtn && fileInput) {
        uploadBtn.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const dataUrl = event.target.result;
                    avatar.style.backgroundImage = `url(${dataUrl})`;
                    avatar.style.backgroundSize = 'cover';
                    avatar.style.backgroundPosition = 'center';
                    avatar.textContent = '';
                    localStorage.setItem('profile_avatar', dataUrl);
                    showToast('Foto de perfil actualizada.', '🖼️ Avatar cambiado', 'success');
                };
                reader.readAsDataURL(file);
            }
        });

        const savedAvatar = localStorage.getItem('profile_avatar');
        if (savedAvatar) {
            avatar.style.backgroundImage = `url(${savedAvatar})`;
            avatar.style.backgroundSize = 'cover';
            avatar.style.backgroundPosition = 'center';
            avatar.textContent = '';
        }
    }

    if (saveBtn) {
        saveBtn.addEventListener('click', () => {
            const name = nameInput ? nameInput.value.trim() : '';
            const email = emailInput ? emailInput.value.trim() : '';
            const password = passwordInput ? passwordInput.value.trim() : '';

            if (name.length < 2) {
                showToast('Ingresa un nombre válido.', 'Nombre requerido', 'warning');
                return;
            }
            if (!email.includes('@') || !email.includes('.')) {
                showToast('Ingresa un correo electrónico válido.', 'Correo inválido', 'warning');
                return;
            }

            const user = users.find(u => u.id === currentUser.id);
            if (user) {
                user.name = name;
                user.email = email;
                localStorage.setItem(`${APP_NAME}_users`, JSON.stringify(users));
                currentUser = user;
                localStorage.setItem(`${APP_NAME}_user`, JSON.stringify(user));

                if (password.length >= 6) {
                    showToast('Contraseña actualizada correctamente.', '🔒 Actualizada', 'success');
                }

                const greeting = document.getElementById('userGreeting');
                if (greeting) greeting.textContent = `Bienvenido de vuelta, ${user.name}`;
                const userAvatar = document.getElementById('userAvatar');
                if (userAvatar) userAvatar.textContent = user.name.split(' ').map(n => n[0]).join('').toUpperCase();
                avatar.textContent = user.name.split(' ').map(n => n[0]).join('').toUpperCase();
                showToast('Perfil actualizado exitosamente.', '✅ Perfil guardado', 'success');
            }
        });
    }
}

/* ============================================================
   20. CONFIGURACIÓN
   ============================================================ */
function initSettings() {
    const settingsName = document.getElementById('settingsName');
    const settingsEmail = document.getElementById('settingsEmail');
    const settingsTheme = document.getElementById('settingsTheme');
    const saveBtn = document.getElementById('saveSettingsBtn');

    if (!currentUser) return;

    if (settingsName) settingsName.value = currentUser.name;
    if (settingsEmail) settingsEmail.value = currentUser.email;

    if (settingsTheme) {
        settingsTheme.addEventListener('change', () => {
            const value = settingsTheme.value;
            if (value === 'light') {
                if (!document.body.classList.contains('light-mode')) toggleTheme();
            } else {
                if (document.body.classList.contains('light-mode')) toggleTheme();
            }
        });
    }

    if (saveBtn) {
        saveBtn.addEventListener('click', () => {
            const name = settingsName ? settingsName.value.trim() : '';
            const email = settingsEmail ? settingsEmail.value.trim() : '';

            if (name.length < 2) {
                showToast('Ingresa un nombre válido.', 'Nombre requerido', 'warning');
                return;
            }
            if (!email.includes('@') || !email.includes('.')) {
                showToast('Ingresa un correo electrónico válido.', 'Correo inválido', 'warning');
                return;
            }

            const user = users.find(u => u.id === currentUser.id);
            if (user) {
                user.name = name;
                user.email = email;
                localStorage.setItem(`${APP_NAME}_users`, JSON.stringify(users));
                currentUser = user;
                localStorage.setItem(`${APP_NAME}_user`, JSON.stringify(user));
                const greeting = document.getElementById('userGreeting');
                if (greeting) greeting.textContent = `Bienvenido de vuelta, ${user.name}`;
                const userAvatar = document.getElementById('userAvatar');
                if (userAvatar) userAvatar.textContent = user.name.split(' ').map(n => n[0]).join('').toUpperCase();
                showToast('Configuración guardada.', '✅ Cambios aplicados', 'success');
            }
        });
    }
}

/* ============================================================
   21. NOTIFICACIONES
   ============================================================ */
function initNotifications() {
    const bell = document.getElementById('notificationBell');
    const modal = document.getElementById('notificationModal');
    const closeBtn = document.getElementById('closeNotifications');

    if (bell && modal && closeBtn) {
        bell.addEventListener('click', () => {
            modal.classList.toggle('active');
        });

        closeBtn.addEventListener('click', () => {
            modal.classList.remove('active');
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.remove('active');
        });
    }
}

/* ============================================================
   22. MODALES
   ============================================================ */
function initModals() {
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay.active, .notification-modal.active').forEach(el => {
                el.classList.remove('active');
            });
        }
    });

    document.querySelectorAll('.modal-overlay, .notification-modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    });
}

/* ============================================================
   23. RECARGAR GRÁFICOS AL CAMBIAR TAMAÑO
   ============================================================ */
let resizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        // Solo recargar si hay gráficos
        if (document.getElementById('barChart') || document.getElementById('doughnutChart')) {
            initCharts();
            initDoughnutChart();
        }
    }, 300);
});