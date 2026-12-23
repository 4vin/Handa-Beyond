(() => {
  const PIN_KEY = 'handa_world_globe_pins_v2';
  const tools = () => window.hubLessonTools || {};
  const T = (en, kh) => tools().T ? tools().T(en, kh) : en;
  const E = (value) => tools().E ? tools().E(value) : String(value ?? '');

  let countries = null;
  let areas = null;
  let loadError = '';
  let loadPromise = null;
  let pins = readPins();
  let lon0 = 104.9;
  let lat0 = 12.8;
  let scale = 1;
  let targetLon = lon0;
  let targetLat = lat0;
  let targetScale = 1;
  let panX = 0;
  let panY = 0;
  let targetPanX = 0;
  let targetPanY = 0;
  let velocityLon = 0;
  let velocityLat = 0;
  let drag = null;
  let pointers = new Map();
  let pinch = null;
  let frame = 0;
  let selected = null;
  let hoverName = '';
  const MIN_SCALE = 0.85;
  const MAX_SCALE = 6;

  function readPins() {
    try {
      const saved = JSON.parse(localStorage.getItem(PIN_KEY) || '[]');
      return Array.isArray(saved) ? saved.filter(pin => pin && Number.isFinite(pin.lat) && Number.isFinite(pin.lon)) : [];
    } catch (error) {
      return [];
    }
  }

  function savePins() {
    try { localStorage.setItem(PIN_KEY, JSON.stringify(pins)); } catch (error) {}
  }

  function loadMap() {
    if (countries && areas) return Promise.resolve();
    if (loadPromise) return loadPromise;
    loadPromise = Promise.all([
      fetch('world-countries.json').then(response => {
        if (!response.ok) throw new Error('countries');
        return response.json();
      }),
      fetch('world-areas.json').then(response => {
        if (!response.ok) throw new Error('areas');
        return response.json();
      })
    ]).then(([countryData, areaData]) => {
      countries = Array.isArray(countryData.countries) ? countryData.countries : [];
      areas = Array.isArray(areaData.areas) ? areaData.areas : [];
      loadError = countries.length ? '' : 'empty';
    }).catch(() => {
      loadError = 'failed';
      countries = [];
      areas = [];
    });
    return loadPromise;
  }

  function polygonsOf(feature) {
    if (feature.type === 'Polygon') return [feature.coordinates];
    if (feature.type === 'MultiPolygon') return feature.coordinates;
    return [];
  }

  function inBbox(lon, lat, bbox) {
    if (!bbox) return true;
    const crosses = bbox[2] - bbox[0] > 180;
    if (lat < bbox[1] || lat > bbox[3]) return false;
    if (!crosses) return lon >= bbox[0] && lon <= bbox[2];
    return lon >= bbox[0] || lon <= bbox[2];
  }

  function ringCrossesDateLine(ring) {
    let min = 180;
    let max = -180;
    ring.forEach(point => {
      min = Math.min(min, point[0]);
      max = Math.max(max, point[0]);
    });
    return max - min > 180;
  }

  function pointInRing(lon, lat, ring) {
    const crosses = ringCrossesDateLine(ring);
    const testLon = crosses && lon < 0 ? lon + 360 : lon;
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      let xi = ring[i][0];
      let yi = ring[i][1];
      let xj = ring[j][0];
      let yj = ring[j][1];
      if (crosses) {
        if (xi < 0) xi += 360;
        if (xj < 0) xj += 360;
      }
      const crossesLat = (yi > lat) !== (yj > lat);
      if (crossesLat && testLon < ((xj - xi) * (lat - yi)) / ((yj - yi) || 1e-12) + xi) inside = !inside;
    }
    return inside;
  }

  function featureAt(list, lon, lat) {
    if (!list) return null;
    for (const feature of list) {
      if (!inBbox(lon, lat, feature.bbox)) continue;
      for (const polygon of polygonsOf(feature)) {
        if (!polygon.length || !pointInRing(lon, lat, polygon[0])) continue;
        const inHole = polygon.slice(1).some(hole => pointInRing(lon, lat, hole));
        if (!inHole) return feature;
      }
    }
    return null;
  }

  function countryColor(name, emphasis) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = (hash * 33 + name.charCodeAt(i)) >>> 0;
    const hue = hash % 360;
    if (emphasis === 'selected') return 'hsl(' + hue + ' 52% 46%)';
    if (emphasis === 'hover') return 'hsl(' + hue + ' 50% 58%)';
    return 'hsl(' + hue + ' 42% 70%)';
  }

  function shortestLon(from, to) {
    let delta = to - from;
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    return delta;
  }

  function wrapLon(lon) {
    while (lon > 180) lon -= 360;
    while (lon < -180) lon += 360;
    return lon;
  }

  function project(lon, lat, radius, cx, cy) {
    const lambda = shortestLon(lon0, lon) * Math.PI / 180;
    const phi = lat * Math.PI / 180;
    const phi0 = lat0 * Math.PI / 180;
    const cosc = Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * Math.cos(phi) * Math.cos(lambda);
    if (cosc < 0.02) return null;
    const x = radius * Math.cos(phi) * Math.sin(lambda);
    const y = radius * (Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * Math.cos(phi) * Math.cos(lambda));
    return { x: cx + x, y: cy - y };
  }

  function unproject(px, py, radius, cx, cy) {
    const x = (px - cx) / radius;
    const y = (cy - py) / radius;
    const rho = Math.sqrt(x * x + y * y);
    if (rho > 1) return null;
    if (rho < 1e-6) return { lon: lon0, lat: lat0 };
    const c = Math.asin(Math.min(1, rho));
    const phi0 = lat0 * Math.PI / 180;
    const lat = Math.asin(Math.cos(c) * Math.sin(phi0) + (y * Math.sin(c) * Math.cos(phi0)) / rho);
    const lon = lon0 * Math.PI / 180 + Math.atan2(x * Math.sin(c), rho * Math.cos(c) * Math.cos(phi0) - y * Math.sin(c) * Math.sin(phi0));
    return { lon: wrapLon(lon * 180 / Math.PI), lat: lat * 180 / Math.PI };
  }

  function drawRing(ctx, ring, radius, cx, cy) {
    let drawing = false;
    ctx.beginPath();
    ring.forEach(point => {
      const projected = project(point[0], point[1], radius, cx, cy);
      if (!projected) {
        drawing = false;
        return;
      }
      if (!drawing) {
        ctx.moveTo(projected.x, projected.y);
        drawing = true;
      } else {
        ctx.lineTo(projected.x, projected.y);
      }
    });
    ctx.stroke();
  }

  function fillFeature(ctx, feature, radius, cx, cy, fill, stroke, width) {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    polygonsOf(feature).forEach(polygon => {
      const ring = polygon[0] || [];
      const projected = ring.map(point => project(point[0], point[1], radius, cx, cy));
      if (projected.length && projected.every(Boolean)) {
        ctx.beginPath();
        projected.forEach((point, index) => {
          if (index === 0) ctx.moveTo(point.x, point.y);
          else ctx.lineTo(point.x, point.y);
        });
        ctx.closePath();
        ctx.fill();
      }
      drawRing(ctx, ring, radius, cx, cy);
    });
  }

  function clampScale(value) {
    return Math.max(MIN_SCALE, Math.min(MAX_SCALE, value));
  }

  function clampPan(size) {
    const limit = Math.max(0, (scale - 1) * size * 0.28);
    panX = Math.max(-limit, Math.min(limit, panX));
    panY = Math.max(-limit, Math.min(limit, panY));
    targetPanX = Math.max(-limit, Math.min(limit, targetPanX));
    targetPanY = Math.max(-limit, Math.min(limit, targetPanY));
  }

  function canvasMetrics(canvas) {
    const size = canvas.width / (window.devicePixelRatio || 1);
    return { size, cx: size / 2 + panX, cy: size / 2 + panY, radius: size * 0.42 * scale };
  }

  function wheelDelta(event) {
    let delta = event.deltaY;
    if (event.deltaMode === 1) delta *= 16;
    if (event.deltaMode === 2) delta *= 400;
    if (event.ctrlKey) delta *= 1.35;
    return delta;
  }

  function zoomBy(factor) {
    targetScale = clampScale(targetScale * factor);
    if (targetScale <= 1.02) {
      targetPanX = 0;
      targetPanY = 0;
    }
    startAnimation();
  }

  function drawGlobe() {
    const canvas = document.getElementById('world-globe-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const ratio = window.devicePixelRatio || 1;
    const { size, cx, cy, radius } = canvasMetrics(canvas);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const ocean = ctx.createRadialGradient(cx - radius * 0.28, cy - radius * 0.32, radius * 0.08, cx, cy, radius);
    ocean.addColorStop(0, '#e7f2f8');
    ocean.addColorStop(1, '#7ea4bf');
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = ocean;
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(radius, size * 0.48), 0, Math.PI * 2);
    ctx.clip();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.strokeStyle = 'rgba(255,255,255,.38)';
    ctx.lineWidth = 1;
    for (let lon = -180; lon < 180; lon += 30) {
      ctx.beginPath();
      let started = false;
      for (let lat = -80; lat <= 80; lat += 4) {
        const point = project(lon, lat, radius, cx, cy);
        if (!point) { started = false; continue; }
        if (!started) { ctx.moveTo(point.x, point.y); started = true; }
        else ctx.lineTo(point.x, point.y);
      }
      ctx.stroke();
    }

    if (countries) {
      countries.forEach(country => {
        const emphasis = selected && selected.country === country.name ? 'selected' : hoverName === country.name ? 'hover' : '';
        fillFeature(ctx, country, radius, cx, cy, countryColor(country.name, emphasis), 'rgba(255,255,255,.82)', emphasis ? 1.6 : 0.8);
      });
    }

    if (areas && scale > 1.35 && selected && selected.country) {
      areas.forEach(area => {
        if (area.country !== selected.areaCountry && area.country !== selected.country) return;
        const active = selected.area === area.name;
        fillFeature(
          ctx,
          area,
          radius,
          cx,
          cy,
          active ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.04)',
          active ? '#102033' : 'rgba(16,32,51,.78)',
          active ? 2.2 : 1.15
        );
      });
    }

    pins.forEach(pin => {
      const point = project(pin.lon, pin.lat, radius, cx, cy);
      if (!point) return;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#9a3412';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
    });
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(radius, size * 0.48), 0, Math.PI * 2);
    ctx.strokeStyle = '#1f4e79';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function animate() {
    frame = 0;
    if (!document.getElementById('world-globe-canvas')) return;
    if (!drag) {
      lon0 = wrapLon(lon0 + velocityLon);
      lat0 = Math.max(-72, Math.min(72, lat0 + velocityLat));
      velocityLon *= 0.92;
      velocityLat *= 0.92;
      if (Math.abs(velocityLon) < 0.01) velocityLon = 0;
      if (Math.abs(velocityLat) < 0.01) velocityLat = 0;
      if (!velocityLon && !velocityLat && Math.abs(targetScale - scale) < 0.01) {
        targetLon = lon0;
        targetLat = lat0;
      }
    }
    const lonStep = shortestLon(lon0, targetLon);
    lon0 = wrapLon(lon0 + lonStep * 0.16);
    lat0 += (targetLat - lat0) * 0.16;
    scale += (targetScale - scale) * 0.16;
    panX += (targetPanX - panX) * 0.18;
    panY += (targetPanY - panY) * 0.18;
    const canvas = document.getElementById('world-globe-canvas');
    if (canvas) {
      canvas.dataset.globeScale = scale.toFixed(3);
      clampPan(canvas.width / (window.devicePixelRatio || 1));
    }
    drawGlobe();
    const moving = Math.abs(shortestLon(lon0, targetLon)) > 0.05 || Math.abs(targetLat - lat0) > 0.05 || Math.abs(targetScale - scale) > 0.008 || Math.abs(targetPanX - panX) > 0.2 || Math.abs(targetPanY - panY) > 0.2 || velocityLon || velocityLat;
    if (moving) frame = requestAnimationFrame(animate);
  }

  function startAnimation() {
    if (!frame) frame = requestAnimationFrame(animate);
  }

  function placeLabel(place) {
    if (!place || !place.country) return T('Open ocean', 'មហាសមុទ្រ');
    if (place.area) return place.area + ', ' + place.country;
    return place.country;
  }

  function renderPinList() {
    const list = document.getElementById('globe-pin-list');
    if (!list) return;
    if (!pins.length) {
      list.innerHTML = '<p class="globe-empty">' + E(T('No pins yet. Click the globe to drop one.', 'មិនទាន់មានម្ជុលទេ។ ចុចលើផែនដីដើម្បីដាក់ម្ជុល។')) + '</p>';
      return;
    }
    list.innerHTML = pins.map((pin, index) => {
      const area = pin.area ? '<span class="globe-pin-area">' + E(T('Area', 'តំបន់') + ': ' + pin.area) + '</span>' : '';
      return '<article class="globe-pin"><div><strong>' + E(pin.country || T('Open ocean', 'មហាសមុទ្រ')) + '</strong>' + area + '<span class="globe-pin-coord">' + E(pin.lat.toFixed(1) + '°, ' + pin.lon.toFixed(1) + '°') + '</span></div><button type="button" class="teach-btn" data-remove-pin="' + index + '">' + E(T('Remove', 'ដកចេញ')) + '</button></article>';
    }).join('');
    list.querySelectorAll('[data-remove-pin]').forEach(button => {
      button.onclick = () => {
        pins.splice(Number(button.dataset.removePin), 1);
        savePins();
        renderPinList();
        drawGlobe();
      };
    });
  }

  function showPlace(place) {
    const countryEl = document.getElementById('globe-country');
    const areaEl = document.getElementById('globe-area');
    if (!countryEl || !areaEl) return;
    if (!place) {
      countryEl.textContent = T('No place selected yet.', 'មិនទាន់បានជ្រើសកន្លែងទេ។');
      areaEl.textContent = T('The country and area will appear here.', 'ឈ្មោះប្រទេស និងតំបន់នឹងបង្ហាញនៅទីនេះ។');
      return;
    }
    countryEl.textContent = place.country || T('Open ocean', 'មហាសមុទ្រ');
    areaEl.textContent = place.area
      ? T('Area', 'តំបន់') + ': ' + place.area
      : place.country
        ? T('No smaller area is named for this spot.', 'មិនមានឈ្មោះតំបន់តូចសម្រាប់កន្លែងនេះទេ។')
        : T('This spot is in the ocean.', 'កន្លែងនេះនៅក្នុងមហាសមុទ្រ។');
  }

  function identify(lon, lat) {
    const country = featureAt(countries, lon, lat);
    const area = featureAt(areas, lon, lat);
    return {
      lon,
      lat,
      country: country ? country.name : '',
      area: area ? area.name : '',
      areaCountry: area ? area.country : ''
    };
  }

  function sizeCanvas() {
    const canvas = document.getElementById('world-globe-canvas');
    if (!canvas) return;
    const css = Math.max(180, Math.min(canvas.clientWidth || 500, 560));
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(css * ratio);
    canvas.height = Math.round(css * ratio);
  }

  function canvasPoint(canvas, event) {
    const rect = canvas.getBoundingClientRect();
    const { size } = canvasMetrics(canvas);
    return {
      x: (event.clientX - rect.left) * (size / rect.width),
      y: (event.clientY - rect.top) * (size / rect.height)
    };
  }

  function pointerDistance() {
    const points = [...pointers.values()];
    if (points.length < 2) return 0;
    return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
  }

  function pointerCenter() {
    const points = [...pointers.values()];
    if (!points.length) return { x: 0, y: 0 };
    return {
      x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
      y: points.reduce((sum, point) => sum + point.y, 0) / points.length
    };
  }

  function bindGlobe() {
    const canvas = document.getElementById('world-globe-canvas');
    if (!canvas) return;
    canvas.dataset.globeScale = scale.toFixed(3);
    if (canvas._wheelZoom) canvas.removeEventListener('wheel', canvas._wheelZoom);
    canvas._wheelZoom = event => {
      event.preventDefault();
      const delta = wheelDelta(event);
      if (!delta) return;
      zoomBy(Math.exp(-delta * 0.0016));
    };
    canvas.addEventListener('wheel', canvas._wheelZoom, { passive: false });
    canvas.onpointerdown = event => {
      canvas.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      velocityLon = 0;
      velocityLat = 0;
      if (pointers.size >= 2) {
        drag = null;
        pinch = { distance: pointerDistance(), scale: targetScale, panX: targetPanX, panY: targetPanY, center: pointerCenter() };
        return;
      }
      drag = { x: event.clientX, y: event.clientY, lon: lon0, lat: lat0, panX: targetPanX, panY: targetPanY, moved: false, lastX: event.clientX, lastY: event.clientY, lastT: performance.now(), pan: event.shiftKey || event.button === 1 };
    };
    canvas.onpointermove = event => {
      if (pointers.has(event.pointerId)) pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pinch && pointers.size >= 2) {
        const distance = pointerDistance();
        if (pinch.distance > 0 && distance > 0) {
          targetScale = clampScale(pinch.scale * (distance / pinch.distance));
          scale = targetScale;
        }
        const center = pointerCenter();
        targetPanX = pinch.panX + (center.x - pinch.center.x);
        targetPanY = pinch.panY + (center.y - pinch.center.y);
        panX = targetPanX;
        panY = targetPanY;
        clampPan(canvasMetrics(canvas).size);
        canvas.dataset.globeScale = scale.toFixed(3);
        drawGlobe();
        return;
      }
      const point = canvasPoint(canvas, event);
      const metrics = canvasMetrics(canvas);
      if (!drag) {
        const place = unproject(point.x, point.y, metrics.radius, metrics.cx, metrics.cy);
        const country = place ? featureAt(countries, place.lon, place.lat) : null;
        const next = country ? country.name : '';
        if (next !== hoverName) {
          hoverName = next;
          drawGlobe();
        }
        return;
      }
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (Math.hypot(dx, dy) > 4) drag.moved = true;
      if (!drag.moved) return;
      if (drag.pan) {
        targetPanX = drag.panX + dx;
        targetPanY = drag.panY + dy;
        panX = targetPanX;
        panY = targetPanY;
        clampPan(metrics.size);
      }
      if (!drag.pan) {
        const now = performance.now();
        const dt = Math.max(16, now - drag.lastT);
        lon0 = wrapLon(drag.lon - dx * 0.28 / Math.max(scale, 1));
        lat0 = Math.max(-72, Math.min(72, drag.lat + dy * 0.28 / Math.max(scale, 1)));
        velocityLon = -(event.clientX - drag.lastX) * 0.18 / Math.max(scale, 1) * (16 / dt) * 8;
        velocityLat = (event.clientY - drag.lastY) * 0.18 / Math.max(scale, 1) * (16 / dt) * 8;
        drag.lastX = event.clientX;
        drag.lastY = event.clientY;
        drag.lastT = now;
        targetLon = lon0;
        targetLat = lat0;
      }
      canvas.dataset.globeScale = scale.toFixed(3);
      drawGlobe();
    };
    const endPointer = event => {
      pointers.delete(event.pointerId);
      if (pointers.size < 2) pinch = null;
      if (pointers.size === 1) {
        const remaining = [...pointers.values()][0];
        drag = { x: remaining.x, y: remaining.y, lon: lon0, lat: lat0, panX: targetPanX, panY: targetPanY, moved: true, lastX: remaining.x, lastY: remaining.y, lastT: performance.now(), pan: false };
      }
    };
    canvas.onpointerup = event => {
      const wasPinch = !!pinch || pointers.size > 1;
      endPointer(event);
      if (wasPinch) {
        drag = null;
        startAnimation();
        return;
      }
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      if (moved) {
        startAnimation();
        return;
      }
      const point = canvasPoint(canvas, event);
      const metrics = canvasMetrics(canvas);
      const hit = unproject(point.x, point.y, metrics.radius, metrics.cx, metrics.cy);
      if (!hit) {
        showPlace(null);
        return;
      }
      const place = identify(hit.lon, hit.lat);
      selected = place;
      pins.push(place);
      savePins();
      showPlace(place);
      if (typeof window.haloAnnounceGlobe === 'function') window.haloAnnounceGlobe(place);
      renderPinList();
      targetLon = place.lon;
      targetLat = Math.max(-72, Math.min(72, place.lat));
      targetScale = place.country ? 3.1 : 1.6;
      startAnimation();
      const card = document.querySelector('.globe-place-card');
      if (card) card.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    canvas.onpointercancel = event => { endPointer(event); drag = null; pinch = null; };
    canvas.onpointerleave = () => {
      if (!drag && hoverName) {
        hoverName = '';
        drawGlobe();
      }
    };
  }

  window.renderHubGlobe = function (stage) {
    stage.innerHTML = '<section class="hub-page globe-page"><header class="wheel-page-head"><p class="wheel-kicker">' + E(T('Classroom tool', 'ឧបករណ៍ក្នុងថ្នាក់')) + '</p><h2>' + E(T('World Globe', 'ផែនដីពិភពលោក')) + '</h2><p>' + E(T('Drag to turn and move the globe. Scroll, pinch, or use a trackpad to zoom. Click a place to see the country, the area, and that country’s colour.', 'អូសដើម្បីបង្វិល និងផ្លាស់ទីផែនដី។ រំកិល ប្រើក្ដារប៉ះ ឬច្របាច់ដើម្បីពង្រីក។ ចុចកន្លែងមួយដើម្បីមើលប្រទេស តំបន់ និងពណ៌របស់ប្រទេសនោះ។')) + '</p><p class="globe-hint">' + E(T('Click the globe', 'ចុចលើផែនដី')) + '</p></header><div class="globe-layout"><div class="globe-board"><canvas id="world-globe-canvas" width="520" height="520" aria-label="' + E(T('World Globe', 'ផែនដីពិភពលោក')) + '"></canvas><button type="button" class="teach-btn" id="globe-reset">' + E(T('Whole globe', 'ផែនដីទាំងមូល')) + '</button></div><aside class="globe-pins"><div class="globe-place-card"><span>' + E(T('Country', 'ប្រទេស')) + '</span><p id="globe-country" role="status">' + E(T('Loading the map…', 'កំពុងផ្ទុកផែនទី…')) + '</p><p id="globe-area" class="globe-area">' + E(T('The country and area will appear here.', 'ឈ្មោះប្រទេស និងតំបន់នឹងបង្ហាញនៅទីនេះ។')) + '</p></div><div class="globe-pins-head"><h3>' + E(T('Dropped pins', 'ម្ជុលដែលបានដាក់')) + '</h3><button type="button" class="teach-btn" id="globe-clear">' + E(T('Clear pins', 'លុបម្ជុល')) + '</button></div><div id="globe-pin-list"></div><p class="globe-note">' + E(T('Pins stay on this device.', 'ម្ជុលនៅលើឧបករណ៍នេះ។')) + '</p></aside></div></section>';
    const clear = document.getElementById('globe-clear');
    const reset = document.getElementById('globe-reset');
    if (clear) clear.onclick = () => {
      pins = [];
      savePins();
      selected = null;
      showPlace(null);
      renderPinList();
      targetScale = 1;
      targetLon = 104.9;
      targetLat = 12.8;
      targetPanX = 0;
      targetPanY = 0;
      startAnimation();
      if (typeof window.haloSync === 'function') {
        const speech = document.getElementById('halo-speech');
        if (speech) speech.hidden = true;
        window.haloSync();
      }
    };
    if (reset) reset.onclick = () => {
      targetScale = 1;
      targetLon = 104.9;
      targetLat = 12.8;
      targetPanX = 0;
      targetPanY = 0;
      startAnimation();
    };
    renderPinList();
    sizeCanvas();
    bindGlobe();
    drawGlobe();
    loadMap().then(() => {
      if (!document.getElementById('world-globe-canvas')) return;
      if (loadError) {
        const countryEl = document.getElementById('globe-country');
        if (countryEl) countryEl.textContent = T('The map could not be loaded. Refresh the page and try again.', 'មិនអាចផ្ទុកផែនទីបានទេ។ សូមផ្ទុកទំព័រឡើងវិញ ហើយព្យាយាមម្តងទៀត។');
      } else {
        showPlace(selected);
      }
      sizeCanvas();
      drawGlobe();
    });
  };
})();
