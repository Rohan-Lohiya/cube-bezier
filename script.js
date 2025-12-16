// Main application
document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("bezierCanvas");
  const ctx = canvas.getContext("2d");

  // Canvas dimensions
  const CANVAS_WIDTH = canvas.width;
  const CANVAS_HEIGHT = canvas.height;

  // Control points for cubic Bézier curve
  const points = [
    { x: 150, y: 250, vx: 0, vy: 0, fixed: true }, // P0 (fixed)
    { x: 250, y: 150, vx: 0, vy: 0, fixed: false }, // P1 (dynamic)
    { x: 550, y: 150, vx: 0, vy: 0, fixed: false }, // P2 (dynamic)
    { x: 650, y: 250, vx: 0, vy: 0, fixed: true }, // P3 (fixed)
  ];

  // Initial backup for reset functionality
  const initialPoints = JSON.parse(JSON.stringify(points));

  // Mouse state
  const mouse = {
    x: 0,
    y: 0,
    isDown: false,
    activePoint: -1,
  };

  // Physics parameters
  let springStrength = parseFloat(document.getElementById("springStrength").value);
  let dampingFactor = parseFloat(document.getElementById("dampingFactor").value);
  let tangentLength = parseInt(document.getElementById("tangentLength").value);
  let physicsEnabled = true;
  let showTangents = true;

  // Animation variables
  let lastTime = 0;
  let fps = 60;
  let frameCount = 0;
  let lastFpsUpdate = 0;

  // UI elements
  const springValue = document.getElementById("springValue");
  const dampingValue = document.getElementById("dampingValue");
  const tangentValue = document.getElementById("tangentValue");
  const fpsCounter = document.getElementById("fpsCounter");
  const activePointDisplay = document.getElementById("activePoint");
  const physicsStatus = document.getElementById("physicsStatus");

  // Event listeners for controls
  document.getElementById("springStrength").addEventListener("input", (e) => {
    springStrength = parseFloat(e.target.value);
    springValue.textContent = springStrength.toFixed(2);
  });

  document.getElementById("dampingFactor").addEventListener("input", (e) => {
    dampingFactor = parseFloat(e.target.value);
    dampingValue.textContent = dampingFactor.toFixed(2);
  });

  document.getElementById("tangentLength").addEventListener("input", (e) => {
    tangentLength = parseInt(e.target.value);
    tangentValue.textContent = tangentLength;
  });

  document.getElementById("resetBtn").addEventListener("click", resetCurve);
  document.getElementById("togglePhysicsBtn").addEventListener("click", togglePhysics);
  document.getElementById("toggleTangentsBtn").addEventListener("click", toggleTangents);

  // Canvas mouse events
  canvas.addEventListener("mousemove", handleMouseMove);
  canvas.addEventListener("mousedown", handleMouseDown);
  canvas.addEventListener("mouseup", handleMouseUp);
  canvas.addEventListener("mouseleave", handleMouseUp);

  // Bézier curve calculations
  function cubicBezier(t, p0, p1, p2, p3) {
    // B(t) = (1−t)³P₀ + 3(1−t)²tP₁ + 3(1−t)t²P₂ + t³P₃
    const u = 1 - t;
    const u2 = u * u;
    const u3 = u2 * u;
    const t2 = t * t;
    const t3 = t2 * t;

    const x = u3 * p0.x + 3 * u2 * t * p1.x + 3 * u * t2 * p2.x + t3 * p3.x;
    const y = u3 * p0.y + 3 * u2 * t * p1.y + 3 * u * t2 * p2.y + t3 * p3.y;

    return { x, y };
  }

  // Bézier derivative for tangents
  function cubicBezierDerivative(t, p0, p1, p2, p3) {
    // B'(t) = 3(1−t)²(P₁−P₀) + 6(1−t)t(P₂−P₁) + 3t²(P₃−P₂)
    const u = 1 - t;

    const dx = 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x);
    const dy = 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y);

    return { dx, dy };
  }

  // Spring physics update
  function updatePhysics(dt) {
    if (!physicsEnabled) return;

    // Convert dt to seconds for consistent physics
    const dtSec = dt / 1000;

    // Apply spring physics to dynamic points (P1 and P2)
    for (let i = 1; i <= 2; i++) {
      if (points[i].fixed) continue;

      // If mouse is controlling this point directly, skip physics
      if (mouse.isDown && mouse.activePoint === i) {
        points[i].vx = 0;
        points[i].vy = 0;
        continue;
      }

      // Calculate distance to mouse (attraction force)
      const dx = mouse.x - points[i].x;
      const dy = mouse.y - points[i].y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // Only apply mouse attraction if within range
      const attractionRange = 200;
      if (distance < attractionRange && distance > 5) {
        // Normalize and scale by distance (closer = stronger)
        const force = 1 - distance / attractionRange;
        const ax = (dx / distance) * force * springStrength * 0.5;
        const ay = (dy / distance) * force * springStrength * 0.5;

        points[i].vx += ax * dtSec * 60;
        points[i].vy += ay * dtSec * 60;
      }

      // Add some return force toward original position
      const original = initialPoints[i];
      const returnDx = original.x - points[i].x;
      const returnDy = original.y - points[i].y;

      points[i].vx += returnDx * springStrength * dtSec * 60;
      points[i].vy += returnDy * springStrength * dtSec * 60;

      // Apply damping
      points[i].vx *= dampingFactor;
      points[i].vy *= dampingFactor;

      // Update position
      points[i].x += points[i].vx * dtSec * 60;
      points[i].y += points[i].vy * dtSec * 60;

      // Boundary constraints
      points[i].x = Math.max(50, Math.min(CANVAS_WIDTH - 50, points[i].x));
      points[i].y = Math.max(50, Math.min(CANVAS_HEIGHT - 50, points[i].y));
    }
  }

  // Check if mouse is near a control point
  function findActivePoint(x, y) {
    const threshold = 20; // Pixel radius for clicking

    for (let i = 0; i < points.length; i++) {
      const dx = x - points[i].x;
      const dy = y - points[i].y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < threshold && !points[i].fixed) {
        return i;
      }
    }

    return -1;
  }

  // Event handlers
  function handleMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;

    // If dragging a point, update its position directly
    if (mouse.isDown && mouse.activePoint >= 0) {
      points[mouse.activePoint].x = mouse.x;
      points[mouse.activePoint].y = mouse.y;

      // Reset velocity when dragging
      points[mouse.activePoint].vx = 0;
      points[mouse.activePoint].vy = 0;

      // Update display
      activePointDisplay.textContent = `P${mouse.activePoint}`;
    } else {
      // Check if mouse is near a point for highlighting
      const active = findActivePoint(mouse.x, mouse.y);
      if (active >= 0) {
        activePointDisplay.textContent = `P${active} (hover)`;
      } else {
        activePointDisplay.textContent = "None";
      }
    }
  }

  function handleMouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;

    mouse.activePoint = findActivePoint(mouse.x, mouse.y);
    mouse.isDown = mouse.activePoint >= 0;

    if (mouse.isDown) {
      activePointDisplay.textContent = `P${mouse.activePoint} (dragging)`;
    }
  }

  function handleMouseUp() {
    mouse.isDown = false;
    mouse.activePoint = -1;

    // If we were dragging, check if mouse is still hovering over a point
    const active = findActivePoint(mouse.x, mouse.y);
    if (active >= 0) {
      activePointDisplay.textContent = `P${active} (hover)`;
    } else {
      activePointDisplay.textContent = "None";
    }
  }

  // Control functions
  function resetCurve() {
    for (let i = 0; i < points.length; i++) {
      points[i].x = initialPoints[i].x;
      points[i].y = initialPoints[i].y;
      points[i].vx = 0;
      points[i].vy = 0;
    }
  }

  function togglePhysics() {
    physicsEnabled = !physicsEnabled;
    physicsStatus.textContent = physicsEnabled ? "Enabled" : "Disabled";
  }

  function toggleTangents() {
    showTangents = !showTangents;
  }

  // Draw functions
  function drawControlPoints() {
    for (let i = 0; i < points.length; i++) {
      const point = points[i];

      // Draw point
      ctx.beginPath();
      ctx.arc(point.x, point.y, point.fixed ? 6 : 8, 0, Math.PI * 2);
      ctx.fillStyle = point.fixed ? "#6a82fb" : "#fc5c7d";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();

      // Draw point label
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 16px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`P${i}`, point.x, point.y - 20);

      // Highlight active point
      if (mouse.activePoint === i) {
        ctx.beginPath();
        ctx.arc(point.x, point.y, 15, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffff00";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  function drawControlPolygon() {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);

    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }

    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawBezierCurve() {
    ctx.beginPath();

    // Move to the first point
    const firstPoint = cubicBezier(0, points[0], points[1], points[2], points[3]);
    ctx.moveTo(firstPoint.x, firstPoint.y);

    // Sample the curve at small t increments
    const steps = 100;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const point = cubicBezier(t, points[0], points[1], points[2], points[3]);
      ctx.lineTo(point.x, point.y);
    }

    // Draw the curve
    ctx.strokeStyle = "#6a82fb";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Draw gradient under the curve
    const gradient = ctx.createLinearGradient(0, 0, CANVAS_WIDTH, 0);
    gradient.addColorStop(0, "rgba(106, 130, 251, 0.2)");
    gradient.addColorStop(1, "rgba(252, 92, 125, 0.2)");

    // Close the path to fill under the curve
    ctx.lineTo(points[3].x, points[3].y);
    ctx.lineTo(points[0].x, points[0].y);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
  }

  function drawTangents() {
    if (!showTangents) return;

    // Draw tangents at several points along the curve
    const tangentPoints = 8;

    for (let i = 0; i <= tangentPoints; i++) {
      const t = i / tangentPoints;

      // Calculate point on curve
      const point = cubicBezier(t, points[0], points[1], points[2], points[3]);

      // Calculate derivative (tangent)
      const derivative = cubicBezierDerivative(t, points[0], points[1], points[2], points[3]);

      // Normalize tangent vector
      const magnitude = Math.sqrt(derivative.dx * derivative.dx + derivative.dy * derivative.dy);
      if (magnitude === 0) continue;

      const normalizedDx = derivative.dx / magnitude;
      const normalizedDy = derivative.dy / magnitude;

      // Draw tangent line
      ctx.beginPath();
      ctx.moveTo(point.x - normalizedDx * tangentLength, point.y - normalizedDy * tangentLength);
      ctx.lineTo(point.x + normalizedDx * tangentLength, point.y + normalizedDy * tangentLength);

      // Style based on tangent direction
      const hue = (t * 360) % 360;
      ctx.strokeStyle = `hsl(${hue}, 80%, 60%)`;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Draw tangent point
      ctx.beginPath();
      ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = `hsl(${hue}, 80%, 60%)`;
      ctx.fill();
    }
  }

  function drawMouseInfluence() {
    // Draw area of mouse influence
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, 200, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Draw mouse position indicator
    if (!mouse.isDown) {
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
      ctx.fill();
    }
  }

  // Animation loop
  function animate(timestamp) {
    // Calculate time delta
    const dt = timestamp - lastTime || 0;
    lastTime = timestamp;

    // Update FPS counter
    frameCount++;
    if (timestamp - lastFpsUpdate >= 1000) {
      fps = Math.round((frameCount * 1000) / (timestamp - lastFpsUpdate));
      fpsCounter.textContent = fps;
      frameCount = 0;
      lastFpsUpdate = timestamp;
    }

    // Clear canvas with a dark background
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw background grid
    drawGrid();

    // Update physics
    updatePhysics(dt);

    // Draw mouse influence area
    drawMouseInfluence();

    // Draw control polygon
    drawControlPolygon();

    // Draw Bézier curve
    drawBezierCurve();

    // Draw tangents
    drawTangents();

    // Draw control points (on top)
    drawControlPoints();

    // Continue animation
    requestAnimationFrame(animate);
  }

  function drawGrid() {
    const gridSize = 40;

    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 1;

    // Vertical lines
    for (let x = 0; x <= CANVAS_WIDTH; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_HEIGHT);
      ctx.stroke();
    }

    // Horizontal lines
    for (let y = 0; y <= CANVAS_HEIGHT; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }
  }

  // Start animation
  requestAnimationFrame(animate);
});
