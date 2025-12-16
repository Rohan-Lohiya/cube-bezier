# Interactive Bézier Curve with Physics & Mouse Control (Web)

## Overview

This project implements an **interactive cubic Bézier curve** that behaves like a **springy rope**.  
The curve responds in real time to **mouse interaction** and visualizes its **tangent vectors** using Bézier derivatives.

All Bézier math, tangent computation, and physics logic are implemented **from scratch**, without using any built-in Bézier, animation, or physics libraries.

---

## Features

- Cubic Bézier curve rendered using manual mathematical formulation
- Two **fixed endpoints** and two **dynamic control points**
- **Spring–damping physics** for smooth, rope-like motion
- **Mouse interaction**:
  - Drag control points directly
  - Influence nearby control points using mouse proximity
- **Tangent visualization** using Bézier derivatives
- Real-time animation (~60 FPS)
- UI controls to:
  - Adjust spring strength
  - Adjust damping factor
  - Toggle physics
  - Toggle tangent display
  - Reset curve

---

## Bézier Curve Mathematics

The curve is a **cubic Bézier curve** defined by four control points \(P_0, P_1, P_2, P_3\).

The curve equation is:

\[
B(t) = (1-t)^3 P_0 + 3(1-t)^2 t P_1 + 3(1-t) t^2 P_2 + t^3 P_3
\]

Where:

- \(t \in [0, 1]\)
- \(P_0\) and \(P_3\) are fixed endpoints
- \(P_1\) and \(P_2\) are dynamic control points

The curve is rendered by sampling the equation at small \(t\) intervals and connecting the resulting points.

---

## Tangent Computation (Derivative)

To visualize the direction of the curve, the **derivative of the cubic Bézier curve** is computed:

\[
B'(t) = 3(1-t)^2 (P_1 - P_0) + 6(1-t)t (P_2 - P_1) + 3t^2 (P_3 - P_2)
\]

Steps used:

1. Compute the derivative at selected values of \(t\)
2. Normalize the resulting vector
3. Draw a short line centered at \(B(t)\) in the tangent direction

This shows how the curve direction changes along its length.

---

## Spring–Damping Physics Model

The dynamic control points \(P_1\) and \(P_2\) move using a **spring–damper system** to create smooth motion.

Each frame:

- A spring force pulls the point toward:
  - The mouse (when nearby)
  - Its original position (restoring force)
- A damping factor reduces velocity to prevent oscillation

The physics model follows:

\[
v = (v + a) \times damping
\]
\[
x = x + v
\]

Where:

- Spring strength controls stiffness
- Damping controls energy loss
- Motion is frame-rate independent using delta time

This results in **natural, elastic movement** instead of abrupt jumps.

---

## Interaction Design

- **Mouse hover** highlights control points
- **Mouse drag** allows direct manipulation of control points
- When not dragging:
  - Control points are attracted toward the mouse within a radius
  - Physics smoothly interpolates their motion
- Endpoints remain fixed at all times

This separation of **input → physics → rendering** keeps the system stable and realistic.

---

## Rendering Pipeline

Each animation frame performs the following steps:

1. Clear canvas
2. Draw background grid
3. Update physics (spring–damping)
4. Draw mouse influence area
5. Draw control polygon
6. Draw Bézier curve
7. Draw tangent vectors
8. Draw control points and labels

Rendering is handled using the HTML5 Canvas API with `requestAnimationFrame`.

---

## Controls

- **Spring Strength Slider** – Adjusts curve stiffness
- **Damping Factor Slider** – Controls oscillation decay
- **Tangent Length Slider** – Adjusts tangent visualization size
- **Toggle Physics** – Enable/disable physics simulation
- **Toggle Tangents** – Show/hide tangent vectors
- **Reset** – Restore original curve configuration

---

## Technologies Used

- HTML5 Canvas
- Vanilla JavaScript
- Manual mathematical implementation (no external libraries)

---

## How to Run

1. Open `index.html` in a modern browser
2. Move the mouse or drag control points
3. Adjust parameters using the UI sliders

No build tools or dependencies are required.

---

## Live Demo

Visit the live demo at: https://cube-bezier.vercel.app/

---

## Conclusion

This project demonstrates:

- Mathematical understanding of Bézier curves
- Use of derivatives for tangent computation
- Real-time physics simulation
- Clean separation of logic (math, physics, rendering, input)

It fulfills all assignment requirements using a **fully manual and interactive approach**.
