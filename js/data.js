/* ═══════════════════════════════════════════════════════
   SupplyVision — Simulated Data Layer
   ═══════════════════════════════════════════════════════ */

const DATA = (() => {
  // ── Helpers ──
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const monthsFull = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const rand = (min, max) => Math.round(min + Math.random() * (max - min));
  const pick = arr => arr[rand(0, arr.length - 1)];

  // ── 24-month history (demand & supply) ──
  const demandHistory = [4200,3800,4500,5100,5600,6200,5800,6400,7100,6800,7400,8200,
                         7800,7200,8100,8900,9400,10200,9600,10800,11400,10900,11800,12500];
  const supplyHistory = [4000,3600,4200,4800,5200,5800,5500,6000,6600,6400,7000,7800,
                         7400,6800,7600,8400,8800,9600,9100,10200,10800,10400,11200,11800];
  const demandLabels  = [];
  for (let i = 0; i < 24; i++) {
    const yr = i < 12 ? 2025 : 2026;
    demandLabels.push(`${months[i % 12]} ${yr}`);
  }

  // ── Forecast future (12 months ahead from Dec 2026) ──
  const forecastMonths = [];
  const forecastDemand = [];
  const forecastLower = [];
  const forecastUpper = [];
  let last = demandHistory[demandHistory.length - 1];
  for (let i = 0; i < 12; i++) {
    const m = (i) % 12; // Jan 2027 onward
    const yr = 2027;
    forecastMonths.push(`${months[m]} ${yr}`);
    const seasonal = [0.85,0.80,0.90,1.0,1.05,1.15,1.10,1.20,1.25,1.15,1.30,1.35][m];
    const trend = last * (1 + 0.02 + (Math.random() - 0.5) * 0.03) * (seasonal / 1.1);
    last = Math.round(trend);
    forecastDemand.push(last);
    forecastLower.push(Math.round(last * 0.88));
    forecastUpper.push(Math.round(last * 1.12));
  }

  // ── Seasonality data ──
  const seasonality = months.map((m, i) => {
    const factor = [0.82,0.78,0.88,0.95,1.02,1.12,1.08,1.18,1.25,1.14,1.28,1.35][i];
    return { month: m, factor: factor, index: Math.round(factor * 100) };
  });

  // ── Forecast error distribution ──
  const errorBins = ['-15%','-12%','-9%','-6%','-3%','0%','3%','6%','9%','12%','15%'];
  const errorFreq = [2, 5, 12, 28, 42, 55, 40, 25, 10, 4, 1];

  // ── Inventory data ──
  const categories = ['Electronics','Apparel','Food & Beverages','Automotive Parts','Home & Garden'];
  const warehouses = ['Warehouse East','Warehouse West','Warehouse Central'];
  const statuses = ['optimal','low','overstock','critical'];
  const products = [
    'Wireless Earbuds','Smart Watch','LED Monitor','USB-C Hub','Bluetooth Speaker',
    'Cotton T-Shirt','Denim Jacket','Running Shoes','Yoga Pants','Wool Scarf',
    'Organic Coffee','Energy Bars','Sparkling Water','Protein Powder','Olive Oil',
    'Brake Pads','Oil Filter','Spark Plugs','Wiper Blades','Car Battery',
    'Garden Hose','LED Bulb','Tool Set','Paint Brush','Storage Box'
  ];

  const inventoryItems = products.map((name, i) => {
    const cat = categories[Math.floor(i / 5)];
    const qty = rand(0, 2000);
    const reorder = rand(50, 500);
    let status;
    if (qty === 0 || qty < reorder * 0.3) status = 'critical';
    else if (qty < reorder) status = 'low';
    else if (qty > reorder * 4) status = 'overstock';
    else status = 'optimal';
    return {
      sku: `SKU-${String(1000 + i).padStart(5,'0')}`,
      name,
      category: cat,
      warehouse: pick(warehouses),
      qty,
      reorderPoint: reorder,
      status,
      unitCost: rand(5, 500)
    };
  });

  // ── Inventory levels over time ──
  const invLevelLabels = months.map(m => `${m} 2026`);
  const invLevels = {
    raw: [1800,1650,1900,2100,2300,2000,1850,2200,2500,2350,2600,2800],
    wip: [600,550,700,750,800,720,680,780,850,800,900,950],
    finished: [3200,3000,3400,3600,3900,3500,3300,3700,4100,3900,4300,4600]
  };

  // ── Inventory distribution ──
  const invDistribution = {
    labels: categories,
    values: [32, 18, 22, 15, 13]
  };

  // ── Top products ──
  const topProducts = {
    labels: ['Smart Watch','Wireless Earbuds','Running Shoes','LED Monitor','Organic Coffee'],
    revenue: [420000, 380000, 310000, 285000, 240000]
  };

  // ── Fulfillment rate ──
  const fulfillmentLabels = months.map(m => `${m} 2026`);
  const fulfillmentRate = [94.2, 93.8, 95.1, 96.0, 95.5, 97.2, 96.8, 97.5, 98.1, 97.0, 98.4, 98.8];

  // ── Suppliers ──
  const suppliers = [
    { name:'TechParts Global', region:'North America', rating:4.8, leadTime:5, onTime:98.2, orders:342, color:'#4f46e5' },
    { name:'FabricWorld Co.', region:'Asia Pacific', rating:4.5, leadTime:12, onTime:94.5, orders:218, color:'#10b981' },
    { name:'FreshSource Ltd.', region:'Europe', rating:4.7, leadTime:3, onTime:97.8, orders:456, color:'#f59e0b' },
    { name:'AutoParts Pro', region:'North America', rating:4.3, leadTime:7, onTime:92.1, orders:189, color:'#ef4444' },
    { name:'HomeGoods Intl.', region:'Asia Pacific', rating:4.6, leadTime:14, onTime:95.3, orders:275, color:'#0ea5e9' },
    { name:'ElectroniCore', region:'Europe', rating:4.9, leadTime:4, onTime:99.1, orders:410, color:'#8b5cf6' },
    { name:'GreenHarvest', region:'South America', rating:4.2, leadTime:8, onTime:91.4, orders:163, color:'#ec4899' },
    { name:'PrecisionMfg', region:'North America', rating:4.4, leadTime:6, onTime:93.7, orders:297, color:'#14b8a6' },
  ];

  // ── Orders ──
  const customers = ['Acme Corp','Global Retail','MegaMart','QuickShip Inc','Urban Outfitters','Target Plus',
                     'Costco Direct','Amazon Wholesale','Best Buy Pro','Walmart Supply'];
  const orderStatuses = ['pending','processing','shipped','delivered'];
  const orders = [];
  for (let i = 0; i < 20; i++) {
    const status = pick(orderStatuses);
    const daysAgo = rand(0, 30);
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    orders.push({
      id: `ORD-${String(50000 + i)}`,
      customer: pick(customers),
      products: rand(1, 8),
      total: rand(500, 15000),
      date: d.toISOString().slice(0,10),
      status
    });
  }
  orders.sort((a, b) => b.date.localeCompare(a.date));

  // ── Revenue & Cost ──
  const revenueCost = {
    labels: months.map(m => `${m} 2026`),
    revenue: [1800000,1650000,1950000,2100000,2250000,2400000,2300000,2550000,2700000,2600000,2850000,3000000],
    cost:    [1200000,1100000,1300000,1350000,1450000,1550000,1500000,1650000,1750000,1700000,1850000,1950000],
    profit:  [ 600000, 550000, 650000, 750000, 800000, 850000, 800000, 900000, 950000, 900000,1000000,1050000]
  };

  // ── Category revenue ──
  const categoryRevenue = {
    labels: categories,
    values: [8200000, 4500000, 5800000, 3900000, 3200000]
  };

  // ── Warehouse utilization ──
  const warehouseUtil = {
    labels: warehouses,
    capacity: [85, 72, 91],
    used: [78, 65, 88]
  };

  // ── Heatmap (metrics × months) ──
  const heatmapMetrics = ['On-Time %','Fill Rate','Lead Time','Stockout','Cost Var','Quality'];
  const heatmapData = heatmapMetrics.map(metric => {
    return months.map(() => rand(60, 100));
  });

  // ── Alerts ──
  const alerts = [
    { type:'critical', title:'Critical: Stock Depletion — Wireless Earbuds', desc:'Current stock at Warehouse East has dropped below safety threshold. Immediate reorder required.', time:'2 hours ago', unread:true },
    { type:'warning',  title:'Warning: Supplier Delay — FabricWorld Co.', desc:'Shipment #SH-78234 delayed by 3 days due to port congestion in Shanghai.', time:'5 hours ago', unread:true },
    { type:'info',     title:'Forecast Update: Electronics Category', desc:'New demand forecast generated. Predicted 12% increase for Q1 2027.', time:'1 day ago', unread:true },
    { type:'warning',  title:'Warning: Overstock — Yoga Pants', desc:'Inventory exceeds 4x reorder point. Consider running promotion or redistributing.', time:'1 day ago', unread:false },
    { type:'critical', title:'Critical: Quality Issue — Brake Pads Batch #BP-991', desc:'Quality control flagged 15% defect rate on latest batch from AutoParts Pro.', time:'2 days ago', unread:false },
    { type:'info',     title:'System: Data Sync Complete', desc:'ERP data synchronization completed successfully. 12,483 records updated.', time:'3 days ago', unread:false },
  ];

  // ── Recent activity ──
  const activities = [
    { icon:'order', text:'<strong>Order ORD-50012</strong> placed by Acme Corp — 5 items, $4,280', time:'10 min ago' },
    { icon:'shipment', text:'<strong>Shipment SH-78241</strong> departed Warehouse East → Target Plus', time:'25 min ago' },
    { icon:'alert', text:'<strong>Low stock alert</strong> for Bluetooth Speaker (SKU-01004) — 23 units remaining', time:'1 hour ago' },
    { icon:'stock', text:'<strong>Reorder triggered</strong> for USB-C Hub — PO #PO-9871 sent to TechParts Global', time:'2 hours ago' },
    { icon:'order', text:'<strong>Order ORD-50011</strong> delivered to MegaMart — 3 items, $6,100', time:'3 hours ago' },
    { icon:'shipment', text:'<strong>Shipment SH-78239</strong> cleared customs — ETA Warehouse Central Dec 1', time:'5 hours ago' },
  ];

  // ── Forecast table ──
  const forecastTableData = [];
  forecastMonths.forEach((month, i) => {
    categories.forEach(cat => {
      const base = forecastDemand[i];
      const catMul = { 'Electronics':1.4,'Apparel':0.8,'Food & Beverages':1.0,'Automotive Parts':0.6,'Home & Garden':0.5 }[cat];
      const val = Math.round(base * catMul * (0.9 + Math.random()*0.2));
      const low = Math.round(val * 0.88);
      const high = Math.round(val * 1.12);
      const conf = (88 + Math.random()*10).toFixed(1);
      const trend = Math.random() > 0.4 ? 'up' : (Math.random() > 0.5 ? 'down' : 'flat');
      forecastTableData.push({ month, category:cat, demand:val, lower:low, upper:high, confidence:conf, trend });
    });
  });

  return {
    months, monthsFull,
    demandLabels, demandHistory, supplyHistory,
    forecastMonths, forecastDemand, forecastLower, forecastUpper,
    seasonality, errorBins, errorFreq,
    inventoryItems, invLevelLabels, invLevels, invDistribution,
    topProducts, fulfillmentLabels, fulfillmentRate,
    suppliers, orders,
    revenueCost, categoryRevenue, warehouseUtil,
    heatmapMetrics, heatmapData, months,
    alerts, activities, forecastTableData
  };
})();
