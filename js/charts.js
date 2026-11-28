/* ═══════════════════════════════════════════════════════
   SupplyVision — Chart Initialization
   ═══════════════════════════════════════════════════════ */

const CHARTS = (() => {
  // Chart.js global defaults
  Chart.defaults.font.family = "'Segoe UI', system-ui, sans-serif";
  Chart.defaults.font.size = 12;
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.legend.labels.padding = 16;
  Chart.defaults.plugins.tooltip.cornerRadius = 8;
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.elements.point.radius = 3;
  Chart.defaults.elements.point.hoverRadius = 6;
  Chart.defaults.elements.line.tension = 0.4;

  // Track instances for cleanup
  const instances = {};

  function getThemeColors() {
    const style = getComputedStyle(document.documentElement);
    return {
      text: style.getPropertyValue('--text-primary').trim() || '#1e293b',
      textSecondary: style.getPropertyValue('--text-secondary').trim() || '#64748b',
      border: style.getPropertyValue('--border').trim() || '#e2e8f0',
      accent: style.getPropertyValue('--accent').trim() || '#4f46e5',
    };
  }

  function gridColor() {
    return getThemeColors().border;
  }

  function create(id, config) {
    if (instances[id]) { instances[id].destroy(); }
    const ctx = document.getElementById(id);
    if (!ctx) return null;
    instances[id] = new Chart(ctx.getContext('2d'), config);
    return instances[id];
  }

  // ─── Dashboard Charts ───
  function demandSupplyChart(range = 12) {
    const offset = 24 - range;
    const labels = DATA.demandLabels.slice(offset);
    const demand = DATA.demandHistory.slice(offset);
    const supply = DATA.supplyHistory.slice(offset);
    create('demandSupplyChart', {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Demand',
            data: demand,
            borderColor: '#4f46e5',
            backgroundColor: 'rgba(79,70,229,0.08)',
            fill: true,
            borderWidth: 2.5,
          },
          {
            label: 'Supply',
            data: supply,
            borderColor: '#10b981',
            backgroundColor: 'rgba(16,185,129,0.08)',
            fill: true,
            borderWidth: 2.5,
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { position: 'top' } },
        scales: {
          x: { grid: { color: gridColor() } },
          y: { grid: { color: gridColor() }, ticks: { callback: v => v >= 1000 ? (v/1000)+'k' : v } }
        }
      }
    });
  }

  function inventoryDonut() {
    create('inventoryDonut', {
      type: 'doughnut',
      data: {
        labels: DATA.invDistribution.labels,
        datasets: [{
          data: DATA.invDistribution.values,
          backgroundColor: ['#4f46e5','#10b981','#f59e0b','#ef4444','#0ea5e9'],
          borderWidth: 0,
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: { position: 'bottom', labels: { padding: 12 } }
        }
      }
    });
  }

  function topProductsChart() {
    create('topProductsChart', {
      type: 'bar',
      data: {
        labels: DATA.topProducts.labels,
        datasets: [{
          label: 'Revenue ($)',
          data: DATA.topProducts.revenue,
          backgroundColor: ['#4f46e5','#8b5cf6','#a78bfa','#c4b5fd','#ddd6fe'],
          borderRadius: 8,
          barPercentage: 0.6
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: gridColor() }, ticks: { callback: v => '$'+v/1000+'k' } },
          y: { grid: { display: false } }
        }
      }
    });
  }

  function fulfillmentChart() {
    create('fulfillmentChart', {
      type: 'line',
      data: {
        labels: DATA.fulfillmentLabels,
        datasets: [{
          label: 'Fulfillment Rate (%)',
          data: DATA.fulfillmentRate,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16,185,129,0.1)',
          fill: true,
          borderWidth: 2.5,
          pointBackgroundColor: '#10b981'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: gridColor() } },
          y: { min: 90, max: 100, grid: { color: gridColor() }, ticks: { callback: v => v+'%' } }
        }
      }
    });
  }

  // ─── Forecast Charts ───
  function forecastMainChart() {
    // Combine historical + forecast
    const histLabels = DATA.demandLabels.slice(12); // last 12 months
    const histData   = DATA.demandHistory.slice(12);
    const allLabels  = [...histLabels, ...DATA.forecastMonths];

    // Pad historical with nulls for forecast range
    const histLine = [...histData, ...Array(12).fill(null)];
    // Pad forecast with nulls for history range, overlap at boundary
    const fcLine   = [...Array(11).fill(null), histData[11], ...DATA.forecastDemand];
    const fcLower  = [...Array(11).fill(null), Math.round(histData[11]*0.88), ...DATA.forecastLower];
    const fcUpper  = [...Array(11).fill(null), Math.round(histData[11]*1.12), ...DATA.forecastUpper];

    create('forecastMainChart', {
      type: 'line',
      data: {
        labels: allLabels,
        datasets: [
          {
            label: 'Historical Demand',
            data: histLine,
            borderColor: '#4f46e5',
            backgroundColor: 'rgba(79,70,229,0.06)',
            fill: false,
            borderWidth: 2.5,
            pointRadius: 4,
            pointBackgroundColor: '#4f46e5',
            spanGaps: false
          },
          {
            label: 'Forecast',
            data: fcLine,
            borderColor: '#10b981',
            borderDash: [6, 4],
            backgroundColor: 'rgba(16,185,129,0.06)',
            fill: false,
            borderWidth: 2.5,
            pointRadius: 4,
            pointBackgroundColor: '#10b981',
            spanGaps: false
          },
          {
            label: 'Upper Bound',
            data: fcUpper,
            borderColor: 'transparent',
            backgroundColor: 'rgba(245,158,11,0.15)',
            fill: '+1',
            pointRadius: 0,
            spanGaps: false
          },
          {
            label: 'Lower Bound',
            data: fcLower,
            borderColor: 'transparent',
            backgroundColor: 'rgba(245,158,11,0.15)',
            fill: '-1',
            pointRadius: 0,
            spanGaps: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { labels: { filter: item => item.text !== 'Upper Bound' && item.text !== 'Lower Bound' } }
        },
        scales: {
          x: { grid: { color: gridColor() } },
          y: { grid: { color: gridColor() }, ticks: { callback: v => v >= 1000 ? (v/1000).toFixed(1)+'k' : v } }
        }
      }
    });
  }

  function seasonalityChart() {
    create('seasonalityChart', {
      type: 'bar',
      data: {
        labels: DATA.seasonality.map(s => s.month),
        datasets: [{
          label: 'Seasonal Index',
          data: DATA.seasonality.map(s => s.index),
          backgroundColor: DATA.seasonality.map(s => s.factor >= 1.0 ? 'rgba(79,70,229,0.7)' : 'rgba(79,70,229,0.3)'),
          borderRadius: 6,
          barPercentage: 0.65
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: ctx => `Index: ${ctx.raw} (${(ctx.raw/100).toFixed(2)}x)` } }
        },
        scales: {
          x: { grid: { display: false } },
          y: {
            grid: { color: gridColor() },
            ticks: { callback: v => v },
            suggestedMin: 70,
            suggestedMax: 140
          }
        }
      }
    });
  }

  function errorDistChart() {
    create('errorDistChart', {
      type: 'bar',
      data: {
        labels: DATA.errorBins,
        datasets: [{
          label: 'Frequency',
          data: DATA.errorFreq,
          backgroundColor: DATA.errorBins.map((_, i) => {
            const center = Math.floor(DATA.errorBins.length / 2);
            const dist = Math.abs(i - center);
            const alpha = 0.3 + (1 - dist / center) * 0.5;
            return `rgba(79,70,229,${alpha})`;
          }),
          borderRadius: 4,
          barPercentage: 0.8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { color: gridColor() }, title: { display: true, text: 'Frequency' } }
        }
      }
    });
  }

  // ─── Inventory Charts ───
  function inventoryLevelChart() {
    create('inventoryLevelChart', {
      type: 'line',
      data: {
        labels: DATA.invLevelLabels,
        datasets: [
          { label: 'Raw Materials', data: DATA.invLevels.raw, borderColor: '#4f46e5', backgroundColor: 'rgba(79,70,229,0.06)', fill: true, borderWidth: 2 },
          { label: 'Work-in-Progress', data: DATA.invLevels.wip, borderColor: '#f59e0b', backgroundColor: 'rgba(245,158,11,0.06)', fill: true, borderWidth: 2 },
          { label: 'Finished Goods', data: DATA.invLevels.finished, borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.06)', fill: true, borderWidth: 2 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { position: 'top' } },
        scales: {
          x: { grid: { color: gridColor() } },
          y: { grid: { color: gridColor() }, ticks: { callback: v => v >= 1000 ? (v/1000)+'k' : v } }
        }
      }
    });
  }

  function stockHealthChart() {
    const counts = { optimal:0, low:0, overstock:0, critical:0 };
    DATA.inventoryItems.forEach(item => counts[item.status]++);
    create('stockHealthChart', {
      type: 'doughnut',
      data: {
        labels: ['Optimal','Low Stock','Overstock','Critical'],
        datasets: [{
          data: [counts.optimal, counts.low, counts.overstock, counts.critical],
          backgroundColor: ['#10b981','#f59e0b','#4f46e5','#ef4444'],
          borderWidth: 0,
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: { legend: { position: 'bottom' } }
      }
    });
  }

  // ─── Supplier Charts ───
  function supplierScoreChart() {
    create('supplierScoreChart', {
      type: 'radar',
      data: {
        labels: ['On-Time %','Quality','Cost','Lead Time','Responsiveness','Flexibility'],
        datasets: DATA.suppliers.slice(0, 4).map(s => ({
          label: s.name,
          data: [
            s.onTime,
            85 + Math.random() * 15,
            80 + Math.random() * 15,
            100 - s.leadTime * 4,
            82 + Math.random() * 15,
            78 + Math.random() * 18
          ],
          borderColor: s.color,
          backgroundColor: s.color + '20',
          borderWidth: 2,
          pointBackgroundColor: s.color
        }))
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            beginAtZero: false,
            min: 50,
            max: 100,
            grid: { color: gridColor() },
            angleLines: { color: gridColor() },
            ticks: { stepSize: 10, backdropColor: 'transparent' }
          }
        },
        plugins: { legend: { position: 'bottom' } }
      }
    });
  }

  function leadTimeChart() {
    const sorted = [...DATA.suppliers].sort((a, b) => a.leadTime - b.leadTime);
    create('leadTimeChart', {
      type: 'bar',
      data: {
        labels: sorted.map(s => s.name.split(' ').slice(0,2).join(' ')),
        datasets: [{
          label: 'Lead Time (days)',
          data: sorted.map(s => s.leadTime),
          backgroundColor: sorted.map(s => s.leadTime <= 5 ? '#10b981' : s.leadTime <= 10 ? '#f59e0b' : '#ef4444'),
          borderRadius: 6,
          barPercentage: 0.6
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: gridColor() }, title: { display: true, text: 'Days' } },
          y: { grid: { display: false } }
        }
      }
    });
  }

  // ─── Analytics Charts ───
  function revenueCostChart() {
    create('revenueCostChart', {
      type: 'bar',
      data: {
        labels: DATA.revenueCost.labels,
        datasets: [
          { label: 'Revenue', data: DATA.revenueCost.revenue, backgroundColor: 'rgba(79,70,229,0.7)', borderRadius: 4, barPercentage: 0.5, categoryPercentage: 0.8 },
          { label: 'Cost', data: DATA.revenueCost.cost, backgroundColor: 'rgba(239,68,68,0.5)', borderRadius: 4, barPercentage: 0.5, categoryPercentage: 0.8 },
          { label: 'Profit', data: DATA.revenueCost.profit, type: 'line', borderColor: '#10b981', backgroundColor: 'transparent', borderWidth: 2.5, pointBackgroundColor: '#10b981', yAxisID: 'y' }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { position: 'top' } },
        scales: {
          x: { grid: { color: gridColor() } },
          y: { grid: { color: gridColor() }, ticks: { callback: v => '$'+(v/1000000).toFixed(1)+'M' } }
        }
      }
    });
  }

  function categoryRevenueChart() {
    create('categoryRevenueChart', {
      type: 'polarArea',
      data: {
        labels: DATA.categoryRevenue.labels,
        datasets: [{
          data: DATA.categoryRevenue.values,
          backgroundColor: ['rgba(79,70,229,0.6)','rgba(16,185,129,0.6)','rgba(245,158,11,0.6)','rgba(239,68,68,0.6)','rgba(14,165,233,0.6)']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: { label: ctx => ctx.label + ': $' + (ctx.raw/1000000).toFixed(1) + 'M' } }
        },
        scales: {
          r: { grid: { color: gridColor() }, ticks: { display: false } }
        }
      }
    });
  }

  function warehouseUtilChart() {
    create('warehouseUtilChart', {
      type: 'bar',
      data: {
        labels: DATA.warehouseUtil.labels,
        datasets: [
          { label: 'Used (%)', data: DATA.warehouseUtil.used, backgroundColor: 'rgba(79,70,229,0.7)', borderRadius: 6, barPercentage: 0.5 },
          { label: 'Capacity (%)', data: DATA.warehouseUtil.capacity, backgroundColor: 'rgba(79,70,229,0.2)', borderRadius: 6, barPercentage: 0.5 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'top' } },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { color: gridColor() }, max: 100, ticks: { callback: v => v + '%' } }
        }
      }
    });
  }

  // ─── Refresh all visible charts ───
  function refreshAll() {
    demandSupplyChart();
    inventoryDonut();
    topProductsChart();
    fulfillmentChart();
  }

  return {
    create, instances,
    demandSupplyChart, inventoryDonut, topProductsChart, fulfillmentChart,
    forecastMainChart, seasonalityChart, errorDistChart,
    inventoryLevelChart, stockHealthChart,
    supplierScoreChart, leadTimeChart,
    revenueCostChart, categoryRevenueChart, warehouseUtilChart,
    refreshAll
  };
})();
