/* ═══════════════════════════════════════════════════════
   SupplyVision — Global Product Search & Optimization
   ═══════════════════════════════════════════════════════ */

const SEARCH = (() => {
  const overlay      = document.getElementById('searchOverlay');
  const modal        = document.getElementById('searchModal');
  const input        = document.getElementById('globalSearchInput');
  const resultsList  = document.getElementById('searchResultsList');
  const emptyState   = document.getElementById('searchEmpty');
  const noResults    = document.getElementById('searchNoResults');
  const filterBtns   = document.querySelectorAll('.search-filter-btn');
  const panelOverlay = document.getElementById('productPanelOverlay');
  const panel        = document.getElementById('productPanel');
  const panelTitle   = document.getElementById('productPanelTitle');
  const panelBody    = document.getElementById('productPanelBody');

  let currentFilter = 'all';
  let selectedIndex = -1;
  let currentResults = [];

  // ── Build searchable index ──
  function buildIndex() {
    const items = [];

    // Inventory products
    DATA.inventoryItems.forEach(item => {
      items.push({
        type: 'inventory',
        icon: 'fas fa-box',
        title: item.name,
        sku: item.sku,
        category: item.category,
        warehouse: item.warehouse,
        status: item.status,
        qty: item.qty,
        reorderPoint: item.reorderPoint,
        unitCost: item.unitCost,
        searchText: `${item.name} ${item.sku} ${item.category} ${item.warehouse} ${item.status}`.toLowerCase(),
        data: item
      });
    });

    // Forecast entries (grouped by category)
    const forecastByCategory = {};
    DATA.forecastTableData.forEach(row => {
      if (!forecastByCategory[row.category]) {
        forecastByCategory[row.category] = { rows: [], totalDemand: 0 };
      }
      forecastByCategory[row.category].rows.push(row);
      forecastByCategory[row.category].totalDemand += row.demand;
    });
    Object.entries(forecastByCategory).forEach(([category, data]) => {
      const avgConf = (data.rows.reduce((s, r) => s + parseFloat(r.confidence), 0) / data.rows.length).toFixed(1);
      items.push({
        type: 'forecast',
        icon: 'fas fa-chart-line',
        title: `${category} — Demand Forecast`,
        category,
        totalDemand: data.totalDemand,
        avgConfidence: avgConf,
        months: data.rows.length,
        searchText: `${category} forecast demand prediction`.toLowerCase(),
        data: data.rows
      });
    });

    // Orders
    DATA.orders.forEach(order => {
      items.push({
        type: 'orders',
        icon: 'fas fa-shopping-cart',
        title: `${order.id} — ${order.customer}`,
        orderId: order.id,
        customer: order.customer,
        total: order.total,
        date: order.date,
        status: order.status,
        products: order.products,
        searchText: `${order.id} ${order.customer} ${order.status}`.toLowerCase(),
        data: order
      });
    });

    // Suppliers
    DATA.suppliers.forEach(supplier => {
      items.push({
        type: 'suppliers',
        icon: 'fas fa-truck',
        title: supplier.name,
        region: supplier.region,
        rating: supplier.rating,
        onTime: supplier.onTime,
        leadTime: supplier.leadTime,
        orders: supplier.orders,
        color: supplier.color,
        searchText: `${supplier.name} ${supplier.region} supplier`.toLowerCase(),
        data: supplier
      });
    });

    return items;
  }

  const searchIndex = buildIndex();

  // ── Fuzzy match / highlight ──
  function matchScore(text, query) {
    const lower = text.toLowerCase();
    const q = query.toLowerCase();
    if (lower === q) return 100;
    if (lower.startsWith(q)) return 90;
    if (lower.includes(q)) return 70;
    // Fuzzy: check if all query chars appear in order
    let qi = 0;
    for (let i = 0; i < lower.length && qi < q.length; i++) {
      if (lower[i] === q[qi]) qi++;
    }
    if (qi === q.length) return 40;
    return 0;
  }

  function highlightText(text, query) {
    if (!query) return text;
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
  }

  // ── Search ──
  function search(query) {
    if (!query || query.trim().length === 0) {
      showEmpty();
      return;
    }

    const q = query.trim().toLowerCase();
    let results = [];

    searchIndex.forEach(item => {
      const score = matchScore(item.searchText, q);
      if (score > 0) {
        results.push({ ...item, score });
      }
    });

    // Apply filter
    if (currentFilter !== 'all') {
      results = results.filter(r => r.type === currentFilter);
    }

    // Sort by score descending
    results.sort((a, b) => b.score - a.score);

    currentResults = results;
    selectedIndex = -1;

    if (results.length === 0) {
      showNoResults();
    } else {
      renderResults(results, query);
    }
  }

  function showEmpty() {
    emptyState.style.display = 'flex';
    noResults.style.display = 'none';
    resultsList.style.display = 'none';
    currentResults = [];
    selectedIndex = -1;
  }

  function showNoResults() {
    emptyState.style.display = 'none';
    noResults.style.display = 'flex';
    resultsList.style.display = 'none';
  }

  function renderResults(results, query) {
    emptyState.style.display = 'none';
    noResults.style.display = 'none';
    resultsList.style.display = 'block';

    // Group by type
    const groups = {};
    results.forEach(r => {
      if (!groups[r.type]) groups[r.type] = [];
      groups[r.type].push(r);
    });

    const groupOrder = ['inventory', 'forecast', 'orders', 'suppliers'];
    const groupNames = { inventory: 'Inventory', forecast: 'Forecasts', orders: 'Orders', suppliers: 'Suppliers' };
    let html = '';
    let globalIdx = 0;

    groupOrder.forEach(type => {
      if (!groups[type]) return;
      html += `<div class="search-result-group-header">${groupNames[type]} (${groups[type].length})</div>`;
      groups[type].forEach(item => {
        html += renderResultItem(item, query, globalIdx);
        globalIdx++;
      });
    });

    resultsList.innerHTML = html;

    // Attach click handlers
    resultsList.querySelectorAll('.search-result-item').forEach(el => {
      el.addEventListener('click', () => {
        const idx = parseInt(el.dataset.index);
        openProductDetail(currentResults[idx]);
      });
    });
  }

  function renderResultItem(item, query, index) {
    const title = highlightText(item.title, query);
    let meta = '';
    let stats = '';

    switch (item.type) {
      case 'inventory':
        meta = `<span>${item.sku}</span><span>${item.category}</span><span>${item.warehouse}</span>`;
        stats = `
          <div class="search-result-stat">
            <div class="search-result-stat-label">Qty</div>
            <div class="search-result-stat-value">${item.qty.toLocaleString()}</div>
          </div>
          <div class="search-result-stat">
            <div class="search-result-stat-label">Status</div>
            <div class="search-result-stat-value"><span class="status-badge ${item.status}" style="font-size:0.7rem">${cap(item.status)}</span></div>
          </div>`;
        break;
      case 'forecast':
        meta = `<span>${item.category}</span><span>${item.months} months forecast</span>`;
        stats = `
          <div class="search-result-stat">
            <div class="search-result-stat-label">Total Demand</div>
            <div class="search-result-stat-value">${item.totalDemand.toLocaleString()}</div>
          </div>
          <div class="search-result-stat">
            <div class="search-result-stat-label">Avg Confidence</div>
            <div class="search-result-stat-value">${item.avgConfidence}%</div>
          </div>`;
        break;
      case 'orders':
        meta = `<span>${item.customer}</span><span>${item.date}</span>`;
        stats = `
          <div class="search-result-stat">
            <div class="search-result-stat-label">Total</div>
            <div class="search-result-stat-value">$${item.total.toLocaleString()}</div>
          </div>
          <div class="search-result-stat">
            <div class="search-result-stat-label">Status</div>
            <div class="search-result-stat-value"><span class="status-badge ${item.status}" style="font-size:0.7rem">${cap(item.status)}</span></div>
          </div>`;
        break;
      case 'suppliers':
        meta = `<span>${item.region}</span><span>Rating: ${'★'.repeat(Math.floor(item.rating))} ${item.rating}</span>`;
        stats = `
          <div class="search-result-stat">
            <div class="search-result-stat-label">On-Time</div>
            <div class="search-result-stat-value">${item.onTime}%</div>
          </div>
          <div class="search-result-stat">
            <div class="search-result-stat-label">Lead Time</div>
            <div class="search-result-stat-value">${item.leadTime}d</div>
          </div>`;
        break;
    }

    return `
      <div class="search-result-item ${index === selectedIndex ? 'selected' : ''}" data-index="${index}">
        <div class="search-result-icon ${item.type}"><i class="${item.icon}"></i></div>
        <div class="search-result-info">
          <div class="search-result-title">${title} <span class="search-result-badge ${item.type}">${cap(item.type)}</span></div>
          <div class="search-result-meta">${meta}</div>
        </div>
        <div class="search-result-stats">${stats}</div>
      </div>`;
  }

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // ── Product Detail Panel ──
  function openProductDetail(item) {
    closeSearch();
    panelOverlay.classList.add('open');
    panelTitle.textContent = item.title;

    let html = '';
    switch (item.type) {
      case 'inventory':
        html = renderInventoryDetail(item);
        break;
      case 'forecast':
        html = renderForecastDetail(item);
        break;
      case 'orders':
        html = renderOrderDetail(item);
        break;
      case 'suppliers':
        html = renderSupplierDetail(item);
        break;
    }
    panelBody.innerHTML = html;

    // Render mini charts after DOM update
    setTimeout(() => {
      if (item.type === 'inventory') renderInventoryMiniChart(item);
      if (item.type === 'forecast') renderForecastMiniChart(item);
      if (item.type === 'suppliers') renderSupplierMiniChart(item);
    }, 100);
  }

  function renderInventoryDetail(item) {
    const stockPercent = Math.min(100, Math.round((item.qty / (item.reorderPoint * 4)) * 100));
    const stockColor = item.status === 'critical' ? 'var(--danger)' :
                       item.status === 'low' ? 'var(--warning)' :
                       item.status === 'overstock' ? 'var(--accent)' : 'var(--success)';
    return `
      <div class="detail-section">
        <h4>Product Information</h4>
        <div class="detail-grid">
          <div class="detail-item"><span class="detail-item-label">SKU</span><span class="detail-item-value">${item.sku}</span></div>
          <div class="detail-item"><span class="detail-item-label">Category</span><span class="detail-item-value">${item.category}</span></div>
          <div class="detail-item"><span class="detail-item-label">Warehouse</span><span class="detail-item-value">${item.warehouse}</span></div>
          <div class="detail-item"><span class="detail-item-label">Unit Cost</span><span class="detail-item-value">$${item.unitCost}</span></div>
        </div>
      </div>
      <div class="detail-section">
        <h4>Stock Level</h4>
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
          <span style="font-size:1.8rem;font-weight:800">${item.qty.toLocaleString()}</span>
          <span class="status-badge ${item.status}">${cap(item.status)}</span>
        </div>
        <div style="background:var(--bg-primary);border-radius:8px;height:10px;overflow:hidden;margin-bottom:6px">
          <div style="height:100%;width:${stockPercent}%;background:${stockColor};border-radius:8px;transition:width 0.5s ease"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--text-secondary)">
          <span>Reorder Point: ${item.reorderPoint}</span>
          <span>Max: ${item.reorderPoint * 4}</span>
        </div>
      </div>
      <div class="detail-section">
        <h4>Optimization Recommendations</h4>
        ${getInventoryRecommendations(item)}
      </div>
      <div class="detail-section">
        <h4>Demand Trend (12 months)</h4>
        <div class="detail-chart-container"><canvas id="detailMiniChart"></canvas></div>
      </div>
      <div class="detail-section">
        <h4>Tags</h4>
        <div class="detail-tags">
          <span class="detail-tag">${item.category}</span>
          <span class="detail-tag">${item.warehouse}</span>
          <span class="detail-tag">${item.status}</span>
          ${item.qty < item.reorderPoint ? '<span class="detail-tag" style="background:#fef2f2;color:var(--danger)">Needs Reorder</span>' : ''}
        </div>
      </div>`;
  }

  function getInventoryRecommendations(item) {
    const recs = [];
    if (item.status === 'critical') {
      recs.push({ icon: 'exclamation-circle', color: 'var(--danger)', text: `<strong>Urgent reorder needed</strong> — Stock is critically low at ${item.qty} units, well below reorder point of ${item.reorderPoint}.` });
      recs.push({ icon: 'truck', color: 'var(--accent)', text: `Suggested PO: <strong>${item.reorderPoint * 3} units</strong> to restore to optimal level.` });
    } else if (item.status === 'low') {
      recs.push({ icon: 'exclamation-triangle', color: 'var(--warning)', text: `<strong>Reorder soon</strong> — Stock (${item.qty}) is below reorder point (${item.reorderPoint}).` });
      recs.push({ icon: 'calculator', color: 'var(--accent)', text: `Economic Order Quantity: <strong>${Math.round(item.reorderPoint * 2.5)} units</strong>` });
    } else if (item.status === 'overstock') {
      recs.push({ icon: 'chart-line', color: 'var(--accent)', text: `<strong>Overstock detected</strong> — Consider running a promotion or redistributing ${item.qty - item.reorderPoint * 2} excess units.` });
      recs.push({ icon: 'dollar-sign', color: 'var(--success)', text: `Holding cost savings opportunity: <strong>$${Math.round((item.qty - item.reorderPoint * 2) * item.unitCost * 0.02)}/month</strong>` });
    } else {
      recs.push({ icon: 'check-circle', color: 'var(--success)', text: '<strong>Stock level optimal</strong> — No action needed at this time.' });
      recs.push({ icon: 'sync', color: 'var(--accent)', text: `Next reorder estimated in <strong>${Math.round((item.qty - item.reorderPoint) / (item.reorderPoint / 30))} days</strong>` });
    }
    return recs.map(r => `
      <div style="display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--border)">
        <i class="fas fa-${r.icon}" style="color:${r.color};margin-top:3px"></i>
        <span style="font-size:0.85rem;line-height:1.5">${r.text}</span>
      </div>`).join('');
  }

  function renderForecastDetail(item) {
    return `
      <div class="detail-section">
        <h4>Forecast Summary</h4>
        <div class="detail-grid">
          <div class="detail-item"><span class="detail-item-label">Category</span><span class="detail-item-value">${item.category}</span></div>
          <div class="detail-item"><span class="detail-item-label">Horizon</span><span class="detail-item-value">${item.months} months</span></div>
          <div class="detail-item"><span class="detail-item-label">Total Demand</span><span class="detail-item-value">${item.totalDemand.toLocaleString()}</span></div>
          <div class="detail-item"><span class="detail-item-label">Avg Confidence</span><span class="detail-item-value">${item.avgConfidence}%</span></div>
        </div>
      </div>
      <div class="detail-section">
        <h4>Monthly Forecast</h4>
        <div class="detail-chart-container"><canvas id="detailMiniChart"></canvas></div>
      </div>
      <div class="detail-section">
        <h4>Optimization Insights</h4>
        <div style="display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--border)">
          <i class="fas fa-lightbulb" style="color:var(--warning);margin-top:3px"></i>
          <span style="font-size:0.85rem;line-height:1.5"><strong>Peak demand expected</strong> in later months. Pre-position inventory 2-3 weeks before seasonal surge.</span>
        </div>
        <div style="display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--border)">
          <i class="fas fa-chart-bar" style="color:var(--accent);margin-top:3px"></i>
          <span style="font-size:0.85rem;line-height:1.5">Avg monthly demand: <strong>${Math.round(item.totalDemand / item.months).toLocaleString()} units</strong></span>
        </div>
        <div style="display:flex;gap:10px;align-items:flex-start;padding:8px 0">
          <i class="fas fa-shield-alt" style="color:var(--success);margin-top:3px"></i>
          <span style="font-size:0.85rem;line-height:1.5">Safety stock recommendation: <strong>${Math.round(item.totalDemand / item.months * 0.15).toLocaleString()} units</strong></span>
        </div>
      </div>
      <div class="detail-section">
        <h4>Forecast Data</h4>
        <div class="table-wrapper" style="max-height:200px;overflow-y:auto">
          <table class="data-table" style="font-size:0.8rem">
            <thead><tr><th>Month</th><th>Demand</th><th>Confidence</th><th>Trend</th></tr></thead>
            <tbody>${item.data.map(r => `
              <tr>
                <td>${r.month}</td>
                <td>${r.demand.toLocaleString()}</td>
                <td>${r.confidence}%</td>
                <td><i class="fas fa-arrow-${r.trend === 'up' ? 'up' : r.trend === 'down' ? 'down' : 'right'}"
                    style="color:${r.trend === 'up' ? 'var(--success)' : r.trend === 'down' ? 'var(--danger)' : 'var(--text-secondary)'}"></i></td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function renderOrderDetail(item) {
    return `
      <div class="detail-section">
        <h4>Order Information</h4>
        <div class="detail-grid">
          <div class="detail-item"><span class="detail-item-label">Order ID</span><span class="detail-item-value">${item.orderId}</span></div>
          <div class="detail-item"><span class="detail-item-label">Customer</span><span class="detail-item-value">${item.customer}</span></div>
          <div class="detail-item"><span class="detail-item-label">Date</span><span class="detail-item-value">${item.date}</span></div>
          <div class="detail-item"><span class="detail-item-label">Products</span><span class="detail-item-value">${item.products} items</span></div>
          <div class="detail-item"><span class="detail-item-label">Total</span><span class="detail-item-value" style="color:var(--accent)">$${item.total.toLocaleString()}</span></div>
          <div class="detail-item"><span class="detail-item-label">Status</span><span class="status-badge ${item.status}">${cap(item.status)}</span></div>
        </div>
      </div>
      <div class="detail-section">
        <h4>Order Timeline</h4>
        ${renderOrderTimeline(item)}
      </div>`;
  }

  function renderOrderTimeline(item) {
    const stages = ['pending','processing','shipped','delivered'];
    const stageIdx = stages.indexOf(item.status);
    return stages.map((stage, i) => `
      <div style="display:flex;gap:12px;align-items:center;padding:10px 0;${i < stages.length-1 ? 'border-left:2px solid '+(i<=stageIdx?'var(--accent)':'var(--border)')+';margin-left:8px;padding-left:20px' : 'margin-left:8px;padding-left:20px'}">
        <div style="width:18px;height:18px;border-radius:50%;background:${i<=stageIdx?'var(--accent)':'var(--border)'};display:flex;align-items:center;justify-content:center;margin-left:-29px;flex-shrink:0">
          ${i<=stageIdx?'<i class="fas fa-check" style="color:#fff;font-size:0.6rem"></i>':''}
        </div>
        <span style="font-weight:${i===stageIdx?'700':'400'};color:${i<=stageIdx?'var(--text-primary)':'var(--text-secondary)'}">${cap(stage)}</span>
      </div>`).join('');
  }

  function renderSupplierDetail(item) {
    return `
      <div class="detail-section">
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px">
          <div style="width:50px;height:50px;border-radius:12px;background:${item.color};display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:1.1rem">${item.title.split(' ').map(w=>w[0]).join('').slice(0,2)}</div>
          <div>
            <div style="font-weight:700;font-size:1.1rem">${item.title}</div>
            <div style="color:var(--text-secondary);font-size:0.85rem"><i class="fas fa-map-marker-alt"></i> ${item.region}</div>
          </div>
        </div>
      </div>
      <div class="detail-section">
        <h4>Performance Metrics</h4>
        <div class="detail-grid">
          <div class="detail-item"><span class="detail-item-label">Rating</span><span class="detail-item-value" style="color:var(--warning)">${'★'.repeat(Math.floor(item.rating))} ${item.rating}</span></div>
          <div class="detail-item"><span class="detail-item-label">On-Time Delivery</span><span class="detail-item-value">${item.onTime}%</span></div>
          <div class="detail-item"><span class="detail-item-label">Lead Time</span><span class="detail-item-value">${item.leadTime} days</span></div>
          <div class="detail-item"><span class="detail-item-label">Total Orders</span><span class="detail-item-value">${item.orders}</span></div>
        </div>
      </div>
      <div class="detail-section">
        <h4>Performance Over Time</h4>
        <div class="detail-chart-container"><canvas id="detailMiniChart"></canvas></div>
      </div>
      <div class="detail-section">
        <h4>Optimization</h4>
        <div style="display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--border)">
          <i class="fas fa-${item.onTime >= 95 ? 'check-circle' : 'exclamation-triangle'}" style="color:${item.onTime >= 95 ? 'var(--success)' : 'var(--warning)'};margin-top:3px"></i>
          <span style="font-size:0.85rem;line-height:1.5">${item.onTime >= 95 ? '<strong>Reliable supplier</strong> — Strong on-time delivery performance.' : '<strong>Monitor closely</strong> — On-time rate below 95% threshold.'}</span>
        </div>
        <div style="display:flex;gap:10px;align-items:flex-start;padding:8px 0">
          <i class="fas fa-clock" style="color:var(--accent);margin-top:3px"></i>
          <span style="font-size:0.85rem;line-height:1.5">Average lead time: <strong>${item.leadTime} days</strong> ${item.leadTime <= 5 ? '(Excellent)' : item.leadTime <= 10 ? '(Good)' : '(Consider alternatives)'}</span>
        </div>
      </div>`;
  }

  // ── Mini Charts ──
  function renderInventoryMiniChart(item) {
    const ctx = document.getElementById('detailMiniChart');
    if (!ctx) return;
    // Simulated monthly demand for this product
    const data = Array.from({length:12}, (_, i) => {
      const base = item.reorderPoint * 0.8;
      const seasonal = [0.8,0.75,0.85,0.95,1.0,1.1,1.05,1.15,1.2,1.1,1.25,1.3][i];
      return Math.round(base * seasonal * (0.9 + Math.random()*0.2));
    });
    new Chart(ctx.getContext('2d'), {
      type: 'line',
      data: {
        labels: DATA.months,
        datasets: [{
          label: 'Monthly Demand',
          data,
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79,70,229,0.1)',
          fill: true,
          borderWidth: 2,
          tension: 0.4,
          pointRadius: 3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 10 } } },
          y: { grid: { color: 'rgba(0,0,0,0.05)' }, ticks: { font: { size: 10 } } }
        }
      }
    });
  }

  function renderForecastMiniChart(item) {
    const ctx = document.getElementById('detailMiniChart');
    if (!ctx) return;
    new Chart(ctx.getContext('2d'), {
      type: 'bar',
      data: {
        labels: item.data.map(r => r.month.split(' ')[0]),
        datasets: [{
          label: 'Forecasted Demand',
          data: item.data.map(r => r.demand),
          backgroundColor: item.data.map(r => r.trend === 'up' ? 'rgba(16,185,129,0.6)' : r.trend === 'down' ? 'rgba(239,68,68,0.5)' : 'rgba(79,70,229,0.5)'),
          borderRadius: 4,
          barPercentage: 0.65
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 10 } } },
          y: { grid: { color: 'rgba(0,0,0,0.05)' }, ticks: { font: { size: 10 } } }
        }
      }
    });
  }

  function renderSupplierMiniChart(item) {
    const ctx = document.getElementById('detailMiniChart');
    if (!ctx) return;
    const months = DATA.months.slice(0, 8);
    const onTimeData = months.map(() => item.onTime - 3 + Math.random() * 6);
    new Chart(ctx.getContext('2d'), {
      type: 'line',
      data: {
        labels: months,
        datasets: [{
          label: 'On-Time %',
          data: onTimeData,
          borderColor: item.color,
          backgroundColor: item.color + '20',
          fill: true,
          borderWidth: 2,
          tension: 0.4,
          pointRadius: 3,
          pointBackgroundColor: item.color
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 10 } } },
          y: { min: 85, max: 100, grid: { color: 'rgba(0,0,0,0.05)' }, ticks: { font: { size: 10 }, callback: v => v+'%' } }
        }
      }
    });
  }

  // ── Open / Close ──
  function openSearch() {
    overlay.classList.add('open');
    input.value = '';
    showEmpty();
    setTimeout(() => input.focus(), 100);
  }

  function closeSearch() {
    overlay.classList.remove('open');
    input.value = '';
  }

  function closePanel() {
    panelOverlay.classList.remove('open');
  }

  // ── Event Listeners ──
  document.getElementById('globalSearchTrigger')?.addEventListener('click', openSearch);

  document.addEventListener('keydown', e => {
    // Ctrl+K or Cmd+K to open search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      overlay.classList.contains('open') ? closeSearch() : openSearch();
    }
    // ESC to close
    if (e.key === 'Escape') {
      if (panelOverlay.classList.contains('open')) closePanel();
      else if (overlay.classList.contains('open')) closeSearch();
    }
    // Arrow navigation in results
    if (overlay.classList.contains('open') && currentResults.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedIndex = Math.min(selectedIndex + 1, currentResults.length - 1);
        updateSelection();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectedIndex = Math.max(selectedIndex - 1, 0);
        updateSelection();
      } else if (e.key === 'Enter' && selectedIndex >= 0) {
        e.preventDefault();
        openProductDetail(currentResults[selectedIndex]);
      }
    }
  });

  function updateSelection() {
    resultsList.querySelectorAll('.search-result-item').forEach((el, i) => {
      el.classList.toggle('selected', i === selectedIndex);
      if (i === selectedIndex) el.scrollIntoView({ block: 'nearest' });
    });
  }

  overlay.addEventListener('click', e => {
    if (e.target === overlay) closeSearch();
  });

  panelOverlay.addEventListener('click', e => {
    if (e.target === panelOverlay) closePanel();
  });

  document.getElementById('closeProductPanel')?.addEventListener('click', closePanel);

  // Search input
  let debounceTimer;
  input?.addEventListener('input', e => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => search(e.target.value), 150);
  });

  // Filter buttons
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      search(input.value);
    });
  });

  // Suggestion chips
  document.querySelectorAll('.search-suggestion').forEach(chip => {
    chip.addEventListener('click', () => {
      input.value = chip.dataset.query;
      search(chip.dataset.query);
    });
  });

  return { openSearch, closeSearch };
})();
