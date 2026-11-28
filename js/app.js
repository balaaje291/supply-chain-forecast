/* ═══════════════════════════════════════════════════════
   SupplyVision — Application Logic
   ═══════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {

  // ── DOM refs ──
  const sidebar       = document.getElementById('sidebar');
  const sidebarToggle = document.getElementById('sidebarToggle');
  const themeToggle   = document.getElementById('themeToggle');
  const navItems      = document.querySelectorAll('.nav-item');
  const pages         = document.querySelectorAll('.page');
  const pageTitle     = document.getElementById('pageTitle');

  // ── Sidebar collapse ──
  sidebarToggle.addEventListener('click', () => {
    sidebar.classList.toggle('collapsed');
  });

  // ── Theme toggle ──
  const savedTheme = localStorage.getItem('sv-theme') || 'light';
  if (savedTheme === 'dark') applyDark();

  themeToggle.addEventListener('click', () => {
    document.documentElement.dataset.theme === 'dark' ? applyLight() : applyDark();
  });

  function applyDark() {
    document.documentElement.dataset.theme = 'dark';
    themeToggle.querySelector('i').className = 'fas fa-sun';
    localStorage.setItem('sv-theme', 'dark');
    setTimeout(refreshVisibleCharts, 100);
  }
  function applyLight() {
    document.documentElement.dataset.theme = 'light';
    themeToggle.querySelector('i').className = 'fas fa-moon';
    localStorage.setItem('sv-theme', 'light');
    setTimeout(refreshVisibleCharts, 100);
  }

  // ── Page navigation ──
  const pageTitles = {
    dashboard: 'Dashboard',
    forecast:  'Demand Forecast',
    inventory: 'Inventory Management',
    suppliers: 'Supplier Management',
    orders:    'Order Management',
    analytics: 'Analytics & Reports',
    alerts:    'Alerts & Notifications',
    settings:  'Settings'
  };

  const pageInitialized = {};

  navItems.forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      const target = item.dataset.page;
      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      pages.forEach(p => p.classList.remove('active'));
      document.getElementById('page-' + target)?.classList.add('active');
      pageTitle.textContent = pageTitles[target] || target;
      document.querySelector('.breadcrumb').textContent = `Home / ${pageTitles[target]}`;
      initPage(target);
    });
  });

  // ── Initialize pages on first visit ──
  function initPage(page) {
    if (pageInitialized[page]) return;
    pageInitialized[page] = true;
    switch (page) {
      case 'dashboard':  initDashboard(); break;
      case 'forecast':   initForecast();  break;
      case 'inventory':  initInventory(); break;
      case 'suppliers':  initSuppliers(); break;
      case 'orders':     initOrders();    break;
      case 'analytics':  initAnalytics(); break;
      case 'alerts':     initAlerts();    break;
    }
  }

  // ── Dashboard ──
  function initDashboard() {
    CHARTS.demandSupplyChart();
    CHARTS.inventoryDonut();
    CHARTS.topProductsChart();
    CHARTS.fulfillmentChart();

    // Demand/supply range selector
    document.getElementById('demandSupplyRange')?.addEventListener('change', e => {
      CHARTS.demandSupplyChart(Number(e.target.value));
    });

    // Activity list
    const actList = document.getElementById('activityList');
    actList.innerHTML = DATA.activities.map(a => `
      <div class="activity-item">
        <div class="activity-icon ${a.icon}"><i class="fas fa-${
          a.icon === 'order' ? 'shopping-cart' :
          a.icon === 'shipment' ? 'truck' :
          a.icon === 'alert' ? 'exclamation-triangle' : 'box'
        }"></i></div>
        <div class="activity-text">${a.text}</div>
        <div class="activity-time">${a.time}</div>
      </div>
    `).join('');
  }

  // ── Forecast ──
  function initForecast() {
    CHARTS.forecastMainChart();
    CHARTS.seasonalityChart();
    CHARTS.errorDistChart();
    renderForecastTable();

    document.getElementById('runForecast')?.addEventListener('click', () => {
      const btn = document.getElementById('runForecast');
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Running...';
      btn.disabled = true;
      const chart = document.querySelector('#page-forecast .chart-card.full');
      chart?.classList.add('forecast-running');
      setTimeout(() => {
        btn.innerHTML = '<i class="fas fa-play"></i> Run Forecast';
        btn.disabled = false;
        chart?.classList.remove('forecast-running');
        showToast('Forecast updated successfully', 'success');
        CHARTS.forecastMainChart();
      }, 2000);
    });

    document.getElementById('exportForecast')?.addEventListener('click', () => {
      exportCSV();
    });
  }

  function renderForecastTable() {
    const tbody = document.getElementById('forecastTableBody');
    if (!tbody) return;
    tbody.innerHTML = DATA.forecastTableData.slice(0, 20).map(row => `
      <tr>
        <td>${row.month}</td>
        <td>${row.category}</td>
        <td>${row.demand.toLocaleString()}</td>
        <td>${row.lower.toLocaleString()}</td>
        <td>${row.upper.toLocaleString()}</td>
        <td>${row.confidence}%</td>
        <td><i class="fas fa-arrow-${row.trend === 'up' ? 'up' : row.trend === 'down' ? 'down' : 'right'}"
            style="color:${row.trend === 'up' ? 'var(--success)' : row.trend === 'down' ? 'var(--danger)' : 'var(--text-secondary)'}"></i>
        </td>
      </tr>
    `).join('');
  }

  function exportCSV() {
    const headers = ['Month','Category','Forecasted Demand','Lower Bound','Upper Bound','Confidence','Trend'];
    const rows = DATA.forecastTableData.map(r => [r.month, r.category, r.demand, r.lower, r.upper, r.confidence+'%', r.trend]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'forecast_data.csv'; a.click();
    URL.revokeObjectURL(url);
    showToast('Forecast exported as CSV', 'info');
  }

  // ── Inventory ──
  function initInventory() {
    CHARTS.inventoryLevelChart();
    CHARTS.stockHealthChart();
    renderInventoryTable();

    document.getElementById('inventorySearch')?.addEventListener('input', e => {
      const q = e.target.value.toLowerCase();
      const filtered = DATA.inventoryItems.filter(i =>
        i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q) || i.category.toLowerCase().includes(q)
      );
      renderInventoryTable(filtered);
    });
  }

  function renderInventoryTable(items) {
    items = items || DATA.inventoryItems;
    const tbody = document.getElementById('inventoryTableBody');
    if (!tbody) return;
    tbody.innerHTML = items.map(item => `
      <tr>
        <td><strong>${item.sku}</strong></td>
        <td>${item.name}</td>
        <td>${item.category}</td>
        <td>${item.warehouse}</td>
        <td>${item.qty.toLocaleString()}</td>
        <td>${item.reorderPoint.toLocaleString()}</td>
        <td><span class="status-badge ${item.status}">${item.status.charAt(0).toUpperCase() + item.status.slice(1)}</span></td>
        <td>
          <button class="action-btn" title="View details"><i class="fas fa-eye"></i></button>
          <button class="action-btn" title="Edit"><i class="fas fa-edit"></i></button>
        </td>
      </tr>
    `).join('');
  }

  // ── Suppliers ──
  function initSuppliers() {
    CHARTS.supplierScoreChart();
    CHARTS.leadTimeChart();

    const grid = document.getElementById('supplierGrid');
    if (!grid) return;
    grid.innerHTML = DATA.suppliers.map(s => `
      <div class="supplier-card">
        <div class="supplier-card-header">
          <div class="supplier-avatar" style="background:${s.color}">${s.name.split(' ').map(w=>w[0]).join('').slice(0,2)}</div>
          <div>
            <div class="supplier-name">${s.name}</div>
            <div class="supplier-region"><i class="fas fa-map-marker-alt"></i> ${s.region}</div>
          </div>
        </div>
        <div class="supplier-rating">${'★'.repeat(Math.floor(s.rating))}${'☆'.repeat(5 - Math.floor(s.rating))} ${s.rating}</div>
        <div class="supplier-stats">
          <div><div class="supplier-stat-label">On-Time %</div><div class="supplier-stat-value">${s.onTime}%</div></div>
          <div><div class="supplier-stat-label">Lead Time</div><div class="supplier-stat-value">${s.leadTime} days</div></div>
          <div><div class="supplier-stat-label">Total Orders</div><div class="supplier-stat-value">${s.orders}</div></div>
          <div><div class="supplier-stat-label">Rating</div><div class="supplier-stat-value">${s.rating}/5.0</div></div>
        </div>
      </div>
    `).join('');
  }

  // ── Orders ──
  function initOrders() {
    const tbody = document.getElementById('ordersTableBody');
    if (!tbody) return;
    tbody.innerHTML = DATA.orders.map(o => `
      <tr>
        <td><strong>${o.id}</strong></td>
        <td>${o.customer}</td>
        <td>${o.products} item${o.products>1?'s':''}</td>
        <td>$${o.total.toLocaleString()}</td>
        <td>${o.date}</td>
        <td><span class="status-badge ${o.status}">${o.status.charAt(0).toUpperCase() + o.status.slice(1)}</span></td>
        <td>
          <button class="action-btn" title="View"><i class="fas fa-eye"></i></button>
          <button class="action-btn" title="Track"><i class="fas fa-map-marked-alt"></i></button>
        </td>
      </tr>
    `).join('');
  }

  // ── Analytics ──
  function initAnalytics() {
    CHARTS.revenueCostChart();
    CHARTS.categoryRevenueChart();
    CHARTS.warehouseUtilChart();
    renderHeatmap();
  }

  function renderHeatmap() {
    const container = document.getElementById('heatmapContainer');
    if (!container) return;
    // Header row (months)
    let html = '<div class="heatmap-cell" style="background:transparent;color:var(--text-secondary);font-weight:600;font-size:0.75rem"></div>';
    DATA.months.forEach(m => {
      html += `<div class="heatmap-cell" style="background:transparent;color:var(--text-secondary);font-weight:600;font-size:0.75rem">${m}</div>`;
    });
    // Adjust grid for 13 columns (label + 12 months)
    container.style.gridTemplateColumns = '100px repeat(12, 1fr)';

    DATA.heatmapMetrics.forEach((metric, mi) => {
      html += `<div class="heatmap-cell" style="background:transparent;color:var(--text-primary);font-weight:600;font-size:0.75rem;justify-content:flex-start">${metric}</div>`;
      DATA.heatmapData[mi].forEach(val => {
        const hue = val >= 90 ? 142 : val >= 80 ? 48 : val >= 70 ? 25 : 0;
        const sat = val >= 90 ? '70%' : '65%';
        const light = val >= 90 ? '40%' : val >= 80 ? '50%' : '45%';
        html += `<div class="heatmap-cell" style="background:hsl(${hue},${sat},${light})" title="${metric}: ${val}%">${val}</div>`;
      });
    });
    container.innerHTML = html;
  }

  // ── Alerts ──
  function initAlerts() {
    const list = document.getElementById('alertsList');
    if (!list) return;
    list.innerHTML = DATA.alerts.map(a => `
      <div class="alert-item ${a.unread ? 'unread' : ''}">
        <div class="alert-icon ${a.type}"><i class="fas fa-${
          a.type === 'critical' ? 'exclamation-circle' :
          a.type === 'warning' ? 'exclamation-triangle' : 'info-circle'
        }"></i></div>
        <div class="alert-content">
          <div class="alert-title">${a.title}</div>
          <div class="alert-desc">${a.desc}</div>
        </div>
        <div class="alert-time">${a.time}</div>
      </div>
    `).join('');

    document.getElementById('markAllRead')?.addEventListener('click', () => {
      document.querySelectorAll('.alert-item.unread').forEach(el => el.classList.remove('unread'));
      document.getElementById('alertBadge').textContent = '0';
      showToast('All alerts marked as read', 'info');
    });
  }

  // ── Refresh charts on theme change ──
  function refreshVisibleCharts() {
    const activePage = document.querySelector('.page.active')?.id?.replace('page-', '');
    pageInitialized[activePage] = false;
    initPage(activePage);
  }

  // ── Toast ──
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'times-circle' : 'info-circle'}"></i> ${message}`;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity 0.3s'; }, 2500);
    setTimeout(() => toast.remove(), 2800);
  }

  // ── Settings: Theme select ──
  document.getElementById('themeSelect')?.addEventListener('change', e => {
    if (e.target.value === 'dark') applyDark();
    else applyLight();
  });

  // ── Color accent ──
  document.querySelectorAll('.color-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
      const colors = {
        indigo: '#4f46e5',
        sky: '#0ea5e9',
        emerald: '#10b981',
        amber: '#f59e0b',
        red: '#ef4444'
      };
      const accent = colors[dot.dataset.color] || '#4f46e5';
      document.documentElement.style.setProperty('--accent', accent);
      showToast(`Accent color changed to ${dot.dataset.color}`, 'success');
    });
  });

  // ── Init dashboard on load ──
  initPage('dashboard');
});
