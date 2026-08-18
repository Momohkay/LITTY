/* ==========================================================================
   NutriPulse - Calorie & Macro Tracker JavaScript Logic
   100% Vanilla JS, LocalStorage Persistence, HTML5 Canvas Charting
   ========================================================================== */

(function () {
  'use strict';

  // --- STORAGE KEYS ---
  const STORAGE_KEYS = {
    GOALS: 'nutripulse_goals',
    LOGS: 'nutripulse_logs',
    THEME: 'nutripulse_theme'
  };

  // --- STATE ---
  let state = {
    selectedDate: getFormattedDate(new Date()),
    theme: 'dark',
    goals: {
      calories: 2000,
      protein: 150,
      carbs: 225,
      fat: 65
    },
    logs: {}
  };

  // --- INITIALIZATION ---
  document.addEventListener('DOMContentLoaded', () => {
    initApp();
  });

  function initApp() {
    loadStorageData();
    applyTheme(state.theme);
    setupEventListeners();
    updateDateDisplay();
    renderAll();
  }

  // Helper: Format Date to YYYY-MM-DD
  function getFormattedDate(dateObj) {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Helper: Format readable date (e.g. "Tuesday, Aug 18")
  function getReadableDate(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    const todayStr = getFormattedDate(new Date());
    
    if (dateStr === todayStr) {
      return 'Today';
    }
    
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (dateStr === getFormattedDate(yesterday)) {
      return 'Yesterday';
    }

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (dateStr === getFormattedDate(tomorrow)) {
      return 'Tomorrow';
    }

    const options = { weekday: 'short', month: 'short', day: 'numeric' };
    return dateObj.toLocaleDateString('en-US', options);
  }

  // --- LOCALSTORAGE PERSISTENCE ---
  function loadStorageData() {
    // Theme
    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
    if (savedTheme) state.theme = savedTheme;

    // Goals
    const savedGoals = localStorage.getItem(STORAGE_KEYS.GOALS);
    if (savedGoals) {
      try {
        state.goals = JSON.parse(savedGoals);
      } catch (e) {
        console.error('Failed to parse saved goals', e);
      }
    }

    // Logs
    const savedLogs = localStorage.getItem(STORAGE_KEYS.LOGS);
    if (savedLogs) {
      try {
        state.logs = JSON.parse(savedLogs);
      } catch (e) {
        console.error('Failed to parse saved logs', e);
      }
    } else {
      // Seed realistic initial demo data if empty
      seedInitialDemoData();
    }
  }

  function saveStorageData() {
    localStorage.setItem(STORAGE_KEYS.THEME, state.theme);
    localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(state.goals));
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(state.logs));
  }

  // Seed sample data for last 7 days for immediate visual aesthetic
  function seedInitialDemoData() {
    const today = new Date();
    state.logs = {};

    const sampleMeals = [
      { name: "Avocado Toast & Eggs", cals: 380, protein: 18, carbs: 35, fat: 20, category: "breakfast" },
      { name: "Greek Yogurt & Honey", cals: 180, protein: 15, carbs: 22, fat: 3, category: "breakfast" },
      { name: "Grilled Chicken Rice Bowl", cals: 540, protein: 48, carbs: 55, fat: 12, category: "lunch" },
      { name: "Mixed Protein Shake", cals: 170, protein: 30, carbs: 5, fat: 2, category: "snacks" },
      { name: "Pan-Seared Salmon & Asparagus", cals: 520, protein: 42, carbs: 14, category: "dinner", fat: 28 },
      { name: "Handful of Almonds", cals: 160, protein: 6, carbs: 6, fat: 14, category: "snacks" }
    ];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateKey = getFormattedDate(d);

      if (i === 0) {
        // Today's realistic partial log
        state.logs[dateKey] = {
          water: 1250,
          items: [
            { id: '1', name: "Oatmeal & Blueberries", cals: 250, protein: 9, carbs: 45, fat: 4, category: "breakfast" },
            { id: '2', name: "Grilled Chicken Salad", cals: 420, protein: 45, carbs: 12, fat: 18, category: "lunch" },
            { id: '3', name: "Apple & Almonds", cals: 190, protein: 4, carbs: 24, fat: 9, category: "snacks" },
            { id: '4', name: "Evening 5K Run", cals: 310, protein: 0, carbs: 0, fat: 0, category: "exercise" }
          ]
        };
      } else {
        // Past days random variation
        const item1 = sampleMeals[Math.floor(Math.random() * sampleMeals.length)];
        const item2 = sampleMeals[Math.floor(Math.random() * sampleMeals.length)];
        const item3 = sampleMeals[Math.floor(Math.random() * sampleMeals.length)];
        state.logs[dateKey] = {
          water: Math.min(2000, 1000 + Math.floor(Math.random() * 5) * 250),
          items: [
            { id: `demo_${i}_1`, ...item1 },
            { id: `demo_${i}_2`, ...item2 },
            { id: `demo_${i}_3`, ...item3 }
          ]
        };
      }
    }
    saveStorageData();
  }

  // Ensure current date log object exists
  function getOrCreateDayLog(dateStr) {
    if (!state.logs[dateStr]) {
      state.logs[dateStr] = {
        water: 0,
        items: []
      };
    }
    return state.logs[dateStr];
  }

  // --- THEME MANAGEMENT ---
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    state.theme = theme;
    saveStorageData();
  }

  // --- RENDER ALL UI COMPONENTS ---
  function renderAll() {
    const dayLog = getOrCreateDayLog(state.selectedDate);
    const items = dayLog.items || [];

    let totalConsumed = 0;
    let totalBurned = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFat = 0;

    items.forEach(item => {
      if (item.category === 'exercise') {
        totalBurned += Math.abs(Number(item.cals) || 0);
      } else {
        totalConsumed += Number(item.cals) || 0;
        totalProtein += Number(item.protein) || 0;
        totalCarbs += Number(item.carbs) || 0;
        totalFat += Number(item.fat) || 0;
      }
    });

    const netCalories = totalConsumed - totalBurned;
    const remainingCalories = state.goals.calories - netCalories;

    // Render Components
    renderGauge(state.goals.calories, netCalories, remainingCalories);
    renderStats(state.goals.calories, totalConsumed, totalBurned, netCalories);
    renderMacros(totalProtein, totalCarbs, totalFat);
    renderWater(dayLog.water || 0);
    renderMeals(items);
    renderCharts();
  }

  // Render Gauge Circular Progress
  function renderGauge(goal, net, remaining) {
    const circle = document.getElementById('gauge-progress-circle');
    const remainingValEl = document.getElementById('gauge-remaining-val');

    if (!circle || !remainingValEl) return;

    remainingValEl.textContent = remaining.toLocaleString();

    // SVG circle circumference = 2 * PI * 70 ≈ 440
    const circumference = 440;
    const progress = Math.min(Math.max(net / goal, 0), 1);
    const offset = circumference - progress * circumference;

    circle.style.strokeDashoffset = offset;
  }

  // Render Numeric Stat Cards
  function renderStats(goal, consumed, burned, net) {
    document.getElementById('stat-goal-val').textContent = goal.toLocaleString();
    document.getElementById('stat-consumed-val').textContent = consumed.toLocaleString();
    document.getElementById('stat-burned-val').textContent = burned.toLocaleString();
    document.getElementById('stat-net-val').textContent = net.toLocaleString();
  }

  // Render Macro Progress Bars
  function renderMacros(p, c, f) {
    const g = state.goals;

    document.getElementById('protein-ratio-text').textContent = `${Math.round(p)}g / ${g.protein}g`;
    document.getElementById('carbs-ratio-text').textContent = `${Math.round(c)}g / ${g.carbs}g`;
    document.getElementById('fats-ratio-text').textContent = `${Math.round(f)}g / ${g.fat}g`;

    const pPct = Math.min(Math.round((p / g.protein) * 100), 100);
    const cPct = Math.min(Math.round((c / g.carbs) * 100), 100);
    const fPct = Math.min(Math.round((f / g.fat) * 100), 100);

    document.getElementById('protein-bar-fill').style.width = `${pPct}%`;
    document.getElementById('carbs-bar-fill').style.width = `${cPct}%`;
    document.getElementById('fats-bar-fill').style.width = `${fPct}%`;
  }

  // Render Water Glasses
  function renderWater(waterMl) {
    const container = document.getElementById('water-glasses-container');
    const textEl = document.getElementById('water-volume-text');
    if (!container || !textEl) return;

    const totalGlasses = 8;
    const filledGlasses = Math.min(Math.floor(waterMl / 250), totalGlasses);

    textEl.textContent = `${waterMl} / 2,000 ml (${filledGlasses} of ${totalGlasses} glasses)`;

    container.innerHTML = '';
    for (let i = 0; i < totalGlasses; i++) {
      const glass = document.createElement('div');
      glass.className = `glass-item ${i < filledGlasses ? 'filled' : ''}`;
      glass.title = `${(i + 1) * 250} ml`;
      glass.addEventListener('click', () => {
        const dayLog = getOrCreateDayLog(state.selectedDate);
        dayLog.water = (i + 1) * 250;
        saveStorageData();
        renderAll();
      });
      container.appendChild(glass);
    }
  }

  // Render Meal Categories & Items
  function renderMeals(items) {
    const categories = ['breakfast', 'lunch', 'dinner', 'snacks', 'exercise'];

    categories.forEach(cat => {
      const container = document.getElementById(`food-list-${cat}`);
      const badge = document.getElementById(`badge-${cat}`);
      if (!container) return;

      const catItems = items.filter(item => item.category === cat);
      let catCals = 0;

      container.innerHTML = '';

      if (catItems.length === 0) {
        container.innerHTML = `<div class="empty-food-state">No ${cat} entries logged yet.</div>`;
      } else {
        catItems.forEach(item => {
          const itemCals = Number(item.cals) || 0;
          catCals += itemCals;

          const itemEl = document.createElement('div');
          itemEl.className = 'food-item';

          const isExercise = cat === 'exercise';
          const macroPills = isExercise ? '' : `
            <span class="pill-macro">P: ${item.protein || 0}g</span>
            <span class="pill-macro">C: ${item.carbs || 0}g</span>
            <span class="pill-macro">F: ${item.fat || 0}g</span>
          `;

          itemEl.innerHTML = `
            <div class="food-main-info">
              <span class="food-name">${escapeHtml(item.name)}</span>
              <div class="food-tags">${macroPills}</div>
            </div>
            <div class="food-right">
              <span class="food-cals" style="color: ${isExercise ? 'var(--accent-rose)' : 'var(--text-main)'};">
                ${isExercise ? '-' : ''}${Math.abs(itemCals)} kcal
              </span>
              <button class="btn btn-secondary btn-icon-only edit-item-btn" data-id="${item.id}" title="Edit">
                <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
              </button>
              <button class="btn btn-danger btn-icon-only delete-item-btn" data-id="${item.id}" title="Delete">
                <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
              </button>
            </div>
          `;

          // Edit Action
          itemEl.querySelector('.edit-item-btn').addEventListener('click', () => openEditModal(item));
          // Delete Action
          itemEl.querySelector('.delete-item-btn').addEventListener('click', () => deleteItem(item.id));

          container.appendChild(itemEl);
        });
      }

      if (badge) {
        badge.textContent = `${cat === 'exercise' ? '-' : ''}${catCals} kcal`;
      }
    });
  }

  // HTML5 Canvas Charting Engine
  function renderCharts() {
    drawWeeklyChart();
    drawMacroChart();
  }

  // Canvas 1: 7-Day Calorie Bar Chart
  function drawWeeklyChart() {
    const canvas = document.getElementById('weekly-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Handle high DPI crisp rendering
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio || 600;
    canvas.height = rect.height * window.devicePixelRatio || 240;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const w = rect.width;
    const h = rect.height;
    ctx.clearRect(0, 0, w, h);

    // Collect 7 days keys
    const dates = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      dates.push(getFormattedDate(d));
    }

    const goal = state.goals.calories;
    const maxVal = Math.max(goal * 1.25, 2500);

    const paddingLeft = 40;
    const paddingBottom = 30;
    const paddingTop = 20;
    const chartWidth = w - paddingLeft - 20;
    const chartHeight = h - paddingBottom - paddingTop;

    // Draw Gridlines
    ctx.strokeStyle = state.theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)';
    ctx.lineWidth = 1;
    for (let step = 0; step <= 3; step++) {
      const y = paddingTop + (chartHeight / 3) * step;
      const val = Math.round(maxVal - (maxVal / 3) * step);
      ctx.beginPath();
      ctx.moveTo(paddingLeft, y);
      ctx.lineTo(w - 10, y);
      ctx.stroke();

      ctx.fillStyle = state.theme === 'dark' ? '#94a3b8' : '#64748b';
      ctx.font = '10px sans-serif';
      ctx.fillText(val, 5, y + 3);
    }

    // Draw Target Goal Dash Line
    const goalY = paddingTop + chartHeight - (goal / maxVal) * chartHeight;
    ctx.strokeStyle = '#6366f1';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(paddingLeft, goalY);
    ctx.lineTo(w - 10, goalY);
    ctx.stroke();
    ctx.setLineDash([]); // Reset line dash

    // Draw Bars
    const barGap = 12;
    const barWidth = (chartWidth - barGap * (dates.length - 1)) / dates.length;

    dates.forEach((dKey, idx) => {
      const dayData = state.logs[dKey] || { items: [] };
      let netCals = 0;
      (dayData.items || []).forEach(item => {
        if (item.category === 'exercise') netCals -= Math.abs(Number(item.cals) || 0);
        else netCals += Number(item.cals) || 0;
      });

      const barHeight = Math.max(0, (netCals / maxVal) * chartHeight);
      const x = paddingLeft + idx * (barWidth + barGap);
      const y = paddingTop + chartHeight - barHeight;

      // Highlight current selected date bar
      const isSelected = dKey === state.selectedDate;
      const gradient = ctx.createLinearGradient(0, y, 0, paddingTop + chartHeight);
      
      if (isSelected) {
        gradient.addColorStop(0, '#6366f1');
        gradient.addColorStop(1, '#8b5cf6');
      } else if (netCals > goal) {
        gradient.addColorStop(0, '#f43f5e');
        gradient.addColorStop(1, '#e11d48');
      } else {
        gradient.addColorStop(0, '#10b981');
        gradient.addColorStop(1, '#059669');
      }

      ctx.fillStyle = gradient;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(x, y, barWidth, barHeight, [4, 4, 0, 0]);
      } else {
        ctx.rect(x, y, barWidth, barHeight);
      }
      ctx.fill();

      // Label below bar
      const [yy, mm, dd] = dKey.split('-').map(Number);
      const dayLabel = new Date(yy, mm - 1, dd).toLocaleDateString('en-US', { weekday: 'narrow' });
      ctx.fillStyle = isSelected ? (state.theme === 'dark' ? '#ffffff' : '#0f172a') : '#94a3b8';
      ctx.font = isSelected ? 'bold 11px sans-serif' : '11px sans-serif';
      ctx.fillText(dayLabel, x + barWidth / 2 - 4, h - 10);
    });
  }

  // Canvas 2: Macro Split Donut Chart
  function drawMacroChart() {
    const canvas = document.getElementById('macro-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio || 300;
    canvas.height = rect.height * window.devicePixelRatio || 240;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const w = rect.width;
    const h = rect.height;
    ctx.clearRect(0, 0, w, h);

    const dayLog = getOrCreateDayLog(state.selectedDate);
    let p = 0, c = 0, f = 0;
    (dayLog.items || []).forEach(item => {
      if (item.category !== 'exercise') {
        p += Number(item.protein) || 0;
        c += Number(item.carbs) || 0;
        f += Number(item.fat) || 0;
      }
    });

    // Caloric equivalents: P=4, C=4, F=9
    const pCal = p * 4;
    const cCal = c * 4;
    const fCal = f * 9;
    const totalCal = pCal + cCal + fCal;

    const centerX = w / 2;
    const centerY = h / 2 - 10;
    const outerRadius = Math.min(w, h) / 3;
    const innerRadius = outerRadius * 0.65;

    if (totalCal === 0) {
      // Empty Ring Placeholder
      ctx.beginPath();
      ctx.arc(centerX, centerY, outerRadius, 0, 2 * Math.PI);
      ctx.strokeStyle = state.theme === 'dark' ? '#334155' : '#e2e8f0';
      ctx.lineWidth = outerRadius - innerRadius;
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No Macro Data', centerX, centerY + 4);
      return;
    }

    const segments = [
      { label: 'Protein', value: pCal, color: '#06b6d4', grams: p },
      { label: 'Carbs', value: cCal, color: '#f59e0b', grams: c },
      { label: 'Fats', value: fCal, color: '#ec4899', grams: f }
    ];

    let startAngle = -Math.PI / 2;

    segments.forEach(seg => {
      const sliceAngle = (seg.value / totalCal) * 2 * Math.PI;
      const endAngle = startAngle + sliceAngle;

      ctx.beginPath();
      ctx.arc(centerX, centerY, outerRadius, startAngle, endAngle);
      ctx.arc(centerX, centerY, innerRadius, endAngle, startAngle, true);
      ctx.closePath();

      ctx.fillStyle = seg.color;
      ctx.fill();

      startAngle = endAngle;
    });

    // Center Summary Text
    ctx.textAlign = 'center';
    ctx.fillStyle = state.theme === 'dark' ? '#f8fafc' : '#0f172a';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`${Math.round(totalCal)}`, centerX, centerY);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Macro kcal', centerX, centerY + 14);

    // Legend below chart
    const legendY = h - 15;
    ctx.textAlign = 'left';
    ctx.font = '11px sans-serif';

    const pPct = Math.round((pCal / totalCal) * 100);
    const cPct = Math.round((cCal / totalCal) * 100);
    const fPct = Math.round((fCal / totalCal) * 100);

    ctx.fillStyle = '#06b6d4';
    ctx.fillText(`● Protein ${pPct}%`, 15, legendY);

    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`● Carbs ${cPct}%`, w / 2 - 25, legendY);

    ctx.fillStyle = '#ec4899';
    ctx.fillText(`● Fats ${fPct}%`, w - 75, legendY);
  }

  // --- ACTIONS & MODALS ---
  function updateDateDisplay() {
    document.getElementById('date-label-text').textContent = getReadableDate(state.selectedDate);
    document.getElementById('date-picker').value = state.selectedDate;
  }

  function changeDate(daysOffset) {
    const [y, m, d] = state.selectedDate.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    dateObj.setDate(dateObj.getDate() + daysOffset);
    state.selectedDate = getFormattedDate(dateObj);
    updateDateDisplay();
    renderAll();
  }

  function openAddModal(category = 'breakfast') {
    document.getElementById('modal-item-title').textContent = 'Add Entry';
    document.getElementById('item-form').reset();
    document.getElementById('form-item-id').value = '';
    document.getElementById('form-category').value = category;
    showModal('item-modal');
  }

  function openEditModal(item) {
    document.getElementById('modal-item-title').textContent = 'Edit Entry';
    document.getElementById('form-item-id').value = item.id;
    document.getElementById('form-category').value = item.category;
    document.getElementById('form-name').value = item.name;
    document.getElementById('form-calories').value = item.cals;
    document.getElementById('form-protein').value = item.protein || 0;
    document.getElementById('form-carbs').value = item.carbs || 0;
    document.getElementById('form-fat').value = item.fat || 0;
    showModal('item-modal');
  }

  function saveItem(e) {
    e.preventDefault();
    const id = document.getElementById('form-item-id').value;
    const category = document.getElementById('form-category').value;
    const name = document.getElementById('form-name').value.trim();
    const cals = Number(document.getElementById('form-calories').value) || 0;
    const protein = Number(document.getElementById('form-protein').value) || 0;
    const carbs = Number(document.getElementById('form-carbs').value) || 0;
    const fat = Number(document.getElementById('form-fat').value) || 0;

    const dayLog = getOrCreateDayLog(state.selectedDate);

    if (id) {
      // Edit existing item
      const itemIdx = dayLog.items.findIndex(i => i.id === id);
      if (itemIdx !== -1) {
        dayLog.items[itemIdx] = { id, category, name, cals, protein, carbs, fat };
        showToast('Entry updated successfully', 'success');
      }
    } else {
      // Add new item
      const newItem = {
        id: Date.now().toString(),
        category,
        name,
        cals,
        protein,
        carbs,
        fat
      };
      dayLog.items.push(newItem);
      showToast('New entry logged!', 'success');
    }

    saveStorageData();
    hideModal('item-modal');
    renderAll();
  }

  function deleteItem(itemId) {
    const dayLog = getOrCreateDayLog(state.selectedDate);
    dayLog.items = dayLog.items.filter(i => i.id !== itemId);
    saveStorageData();
    renderAll();
    showToast('Entry removed', 'info');
  }

  function addPresetItem(presetData) {
    const dayLog = getOrCreateDayLog(state.selectedDate);
    const newItem = {
      id: Date.now().toString(),
      category: presetData.cat,
      name: presetData.name,
      cals: presetData.cals,
      protein: presetData.protein,
      carbs: presetData.carbs,
      fat: presetData.fat
    };
    dayLog.items.push(newItem);
    saveStorageData();
    renderAll();
    showToast(`Added ${presetData.name}`, 'success');
  }

  // TDEE & BMR Calculation
  function calculateAndApplyTDEE() {
    const gender = document.getElementById('calc-gender').value;
    const age = Number(document.getElementById('calc-age').value) || 25;
    const weight = Number(document.getElementById('calc-weight').value) || 70;
    const height = Number(document.getElementById('calc-height').value) || 175;
    const activity = Number(document.getElementById('calc-activity').value) || 1.375;

    // Mifflin-St Jeor Formula
    let bmr = (10 * weight) + (6.25 * height) - (5 * age);
    bmr += (gender === 'male') ? 5 : -161;

    const tdee = Math.round(bmr * activity);

    // Recommended Macro Split: 30% P, 45% C, 25% F
    const pGrams = Math.round((tdee * 0.30) / 4);
    const cGrams = Math.round((tdee * 0.45) / 4);
    const fGrams = Math.round((tdee * 0.25) / 9);

    document.getElementById('goal-calories').value = tdee;
    document.getElementById('goal-protein').value = pGrams;
    document.getElementById('goal-carbs').value = cGrams;
    document.getElementById('goal-fats').value = fGrams;

    showToast(`Calculated TDEE: ${tdee} kcal`, 'info');
  }

  function saveSettings(e) {
    e.preventDefault();
    state.goals.calories = Number(document.getElementById('goal-calories').value) || 2000;
    state.goals.protein = Number(document.getElementById('goal-protein').value) || 150;
    state.goals.carbs = Number(document.getElementById('goal-carbs').value) || 225;
    state.goals.fat = Number(document.getElementById('goal-fats').value) || 65;

    saveStorageData();
    hideModal('settings-modal');
    renderAll();
    showToast('Goals updated successfully!', 'success');
  }

  // Data Export & Import
  function exportBackupJSON() {
    const dataStr = JSON.stringify(state, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `nutripulse_backup_${state.selectedDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup file downloaded', 'success');
  }

  function importBackupJSON(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (event) {
      try {
        const importedData = JSON.parse(event.target.result);
        if (importedData && importedData.logs) {
          state.goals = importedData.goals || state.goals;
          state.logs = importedData.logs;
          if (importedData.theme) applyTheme(importedData.theme);

          saveStorageData();
          renderAll();
          hideModal('data-modal');
          showToast('Data imported successfully!', 'success');
        } else {
          showToast('Invalid backup file structure', 'warning');
        }
      } catch (err) {
        showToast('Error parsing JSON file', 'warning');
      }
    };
    reader.readAsText(file);
  }

  function resetAllData() {
    if (confirm('Are you sure you want to reset all log entries and goals? This action cannot be undone.')) {
      localStorage.clear();
      seedInitialDemoData();
      renderAll();
      hideModal('data-modal');
      showToast('All data reset to defaults', 'info');
    }
  }

  // --- MODAL UTILITIES ---
  function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add('active');
  }

  function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove('active');
  }

  // --- TOAST NOTIFICATIONS ---
  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${escapeHtml(message)}</span>`;

    container.appendChild(toast);
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 3000);
  }

  // Helper: HTML Sanitize
  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
    });
  }

  // --- EVENT LISTENERS REGISTRATION ---
  function setupEventListeners() {
    // Theme Toggle
    document.getElementById('theme-toggle-btn').addEventListener('click', () => {
      const newTheme = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme(newTheme);
      renderCharts();
    });

    // Date Navigation
    document.getElementById('prev-date-btn').addEventListener('click', () => changeDate(-1));
    document.getElementById('next-date-btn').addEventListener('click', () => changeDate(1));
    document.getElementById('date-picker').addEventListener('change', (e) => {
      if (e.target.value) {
        state.selectedDate = e.target.value;
        updateDateDisplay();
        renderAll();
      }
    });

    // Open Add Modal Buttons
    document.querySelectorAll('.btn-open-add-modal').forEach(btn => {
      btn.addEventListener('click', () => openAddModal(btn.getAttribute('data-category')));
    });

    // Preset Chip Click Handlers
    document.querySelectorAll('.chip-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        try {
          const preset = JSON.parse(btn.getAttribute('data-preset'));
          addPresetItem(preset);
        } catch (e) {
          console.error('Invalid preset data', e);
        }
      });
    });

    // Hydration +250ml Button
    document.getElementById('add-water-btn').addEventListener('click', () => {
      const dayLog = getOrCreateDayLog(state.selectedDate);
      dayLog.water = Math.min((dayLog.water || 0) + 250, 4000);
      saveStorageData();
      renderAll();
      showToast('Hydration updated (+250ml)', 'info');
    });

    // Forms
    document.getElementById('item-form').addEventListener('submit', saveItem);
    document.getElementById('settings-form').addEventListener('submit', saveSettings);

    // Settings Modal
    document.getElementById('open-settings-btn').addEventListener('click', () => {
      document.getElementById('goal-calories').value = state.goals.calories;
      document.getElementById('goal-protein').value = state.goals.protein;
      document.getElementById('goal-carbs').value = state.goals.carbs;
      document.getElementById('goal-fats').value = state.goals.fat;
      showModal('settings-modal');
    });
    document.getElementById('apply-tdee-btn').addEventListener('click', calculateAndApplyTDEE);

    // Data Modal
    document.getElementById('data-export-btn').addEventListener('click', () => showModal('data-modal'));
    document.getElementById('export-json-btn').addEventListener('click', exportBackupJSON);
    document.getElementById('import-file-input').addEventListener('change', importBackupJSON);
    document.getElementById('reset-all-data-btn').addEventListener('click', resetAllData);

    // Modal Close Buttons
    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => {
        const modalId = btn.getAttribute('data-close');
        hideModal(modalId);
      });
    });

    // Click outside modal overlay to close
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          overlay.classList.remove('active');
        }
      });
    });

    // Window Resize -> redraw charts
    window.addEventListener('resize', () => {
      renderCharts();
    });
  }

})();
