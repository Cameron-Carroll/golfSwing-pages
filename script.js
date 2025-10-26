// Initialize input values as JSON
let swingData = {
  faceAngle: 0,
  smashFactor: 1.0,
  attackAngle: 0,
  clubSpeed: 100,
  clubPath: 0
};

// Update JSON and visualization when sliders move
const sliders = ["faceAngle", "smashFactor", "attackAngle", "clubSpeed", "clubPath"];


// ...existing code...

// Replace the previous slider block with this DOM-ready, debounced handler:
document.addEventListener("DOMContentLoaded", () => {
  const debounce = (fn, wait = 150) => {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  };

  const requestPrediction = debounce(() => {
  console.log("Requesting prediction with", swingData);
  fetch("https://camerondatavs.pythonanywhere.com/predict-lr", {   // use this one for online deployment
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(swingData)
})
    .then(r => r.json())
    .then(pred => {
      console.log("Prediction response:", pred);

      const formatted = {
        total: Number(pred["Total"]),
        apexX: Number(pred["Max Height - Dist."]),
        apexY: Number(pred["Max Height - Height"]),
        carry: Number(pred["Carry Flat - Length"]),
        ballSpeed: Number(pred["Ball Speed"])
      };

      drawTrajectoryFromModel(formatted);
      updatePerformanceSummary(formatted);
    })
    .catch(err => {
      console.warn("Prediction failed:", err);

      // optional: still push zeros so the UI isn't stale
      const fallback = { total: 0, apexX: 0, apexY: 0, carry: 0, ballSpeed: 0 };
      drawTrajectoryFromModel(fallback);
      updatePerformanceSummary(fallback);
    });
}, 100); // 100 is the debounce delay (how much time to wait after last slider adjustment)



  sliders.forEach(id => {
    const slider = document.getElementById(id);
    const label = document.getElementById(id + "Val");
    if (!slider) {
      console.warn("Slider not found:", id);
      return;
    }
    slider.addEventListener("input", () => {
      const raw = slider.value;
      const val = id === "smashFactor" ? parseFloat(raw) : Number(raw);
      swingData[id] = val;
      if (label) label.textContent = raw;
      updateRadarChart();
      requestPrediction(); // PROBABLY DELETE THIS
    });
  });

  // initial request after DOM ready
  requestPrediction();
});

// ----------------------------------------------------------------RADIAL CHART------------------------------------------------------
// --- Radar Chart Setup ---
const svg = d3.select("#radarChart");
const width = +svg.attr("width");
const height = +svg.attr("height");
const center = { x: width / 2, y: height / 2 };
const radius = 100;

const angleSlice = (2 * Math.PI) / sliders.length;

// Scales for each variable
const scales = {
  faceAngle: d3.scaleLinear().domain([-40, 40]).range([0, radius]),
  smashFactor: d3.scaleLinear().domain([0, 1.5]).range([0, radius]),
  attackAngle: d3.scaleLinear().domain([-13, 13]).range([0, radius]),
  clubSpeed: d3.scaleLinear().domain([0, 130]).range([0, radius]),
  clubPath: d3.scaleLinear().domain([-20, 20]).range([0, radius])
};

// Draw circular grid
const levels = 5;
for (let i = 1; i <= levels; i++) {
  svg.append("circle")
    .attr("cx", center.x)
    .attr("cy", center.y)
    .attr("r", (radius / levels) * i)
    .attr("fill", "none")
    .attr("stroke", "#dfe6e9");
}

// Draw variable axes
sliders.forEach((key, i) => {
  const angle = angleSlice * i - Math.PI / 2;
  const lineX = center.x + Math.cos(angle) * radius;
  const lineY = center.y + Math.sin(angle) * radius;

  svg.append("line")
    .attr("x1", center.x)
    .attr("y1", center.y)
    .attr("x2", lineX)
    .attr("y2", lineY)
    .attr("stroke", "#636e72");

  svg.append("text")
    .attr("x", lineX + (Math.cos(angle) * 20))
    .attr("y", lineY + (Math.sin(angle) * 20))
    .attr("text-anchor", "middle")
    .attr("alignment-baseline", "middle")
    .text(key.replace(/([A-Z])/g, ' $1'));
});

// Draw radar area
let radarPath = svg.append("path")
  .attr("fill", "#74b9ff")
  .attr("stroke", "#0984e3")
  .attr("fill-opacity", 0.5);

function updateRadarChart() {
  const points = sliders.map((key, i) => {
    const angle = angleSlice * i - Math.PI / 2;
    const r = scales[key](swingData[key]);
    return [center.x + Math.cos(angle) * r, center.y + Math.sin(angle) * r];
  });
  radarPath.attr("d", d3.line().curve(d3.curveLinearClosed)(points));
}

// Initialize first chart render
updateRadarChart();

// ---------------------------------------------------------------- TRAJECTORY DRAWING -------------------------------------------------
const trajSvg = d3.select("#trajectoryPlot");

function updatePerformanceSummary(pred) {
  // pred is expected to have:
  // total      -> Total distance
  // carry      -> Carry Flat - Length
  // apexY      -> Max Height - Height
  // apexX      -> Max Height - Dist.
  // plus Ball Speed from backend

  // grab spans by id
  const maxHeightHEl = document.getElementById("maxHeightH");
  const maxHeightDEl = document.getElementById("maxHeightD");
  const carryEl      = document.getElementById("carry");
  const totalEl      = document.getElementById("totalDistance");
  const ballSpeedEl  = document.getElementById("ballSpeed");

  // parse / sanitize
  const maxHeightH = Number(pred.apexY ?? pred["Max Height - Height"] ?? 0); // vertical height at apex
  const maxHeightD = Number(pred.apexX ?? pred["Max Height - Dist."] ?? 0);  // horizontal dist at apex
  const carryVal   = Number(pred.carry ?? pred["Carry Flat - Length"] ?? 0);
  const totalVal   = Number(pred.total ?? pred["Total"] ?? 0);
  const ballSpd    = Number(pred.ballSpeed ?? pred["Ball Speed"] ?? 0);

  // write text into DOM, fixed to 2 decimals
  if (maxHeightHEl) maxHeightHEl.textContent = maxHeightH.toFixed(2);
  if (maxHeightDEl) maxHeightDEl.textContent = maxHeightD.toFixed(2);
  if (carryEl)      carryEl.textContent      = carryVal.toFixed(2);
  if (totalEl)      totalEl.textContent      = totalVal.toFixed(2);
  if (ballSpeedEl)  ballSpeedEl.textContent  = ballSpd.toFixed(2);
}

function drawTrajectoryFromModel(pred) {
  const svg = trajSvg;
  const W = +svg.attr("width"), H = +svg.attr("height");
  const M = { top: 20, right: 24, bottom: 44, left: 54 };
  const iw = W - M.left - M.right, ih = H - M.top - M.bottom;

  svg.selectAll("*").remove();
  const g = svg.append("g").attr("transform", `translate(${M.left},${M.top})`);

  // read & sanitize model outputs (support both camelCase keys or full names)
  const total = Math.max(0, Number(pred.total ?? pred["Total"] ?? 0));
  const apexX = Math.max(0, Number(pred.apexX ?? pred["Max Height - Dist."] ?? 0));
  const apexY = Math.max(0, Number(pred.apexY ?? pred["Max Height - Height"] ?? 0));

  // fallback if model returned nonsense
  const eps = 1e-6;
  const R = (total > eps) ? total : Math.max(apexX + (apexX-0), 0);
  const h = Math.min(Math.max(apexX, eps), R - eps); // ensure 0 < h < R
  const k = Math.max(apexY, 0);

  // scales
  const xMax = R * 1.05;
  const yMax = Math.max(k, 5) * 1.3;
  const xScale = d3.scaleLinear().domain([0, xMax]).range([0, iw]);
  const yScale = d3.scaleLinear().domain([0, yMax]).range([ih, 0]);
fetch("https://camerondatavs.pythonanywhere.com/predict-lr", {   // use this one for online deployment
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(swingData)
})
  // axes
  g.append("g").attr("transform", `translate(0,${ih})`).call(d3.axisBottom(xScale));
  g.append("g").call(d3.axisLeft(yScale));
  g.append("text").attr("x", iw/2).attr("y", ih+36).attr("text-anchor", "middle").text("distance (yards)");
  g.append("text").attr("transform", "rotate(-90)").attr("x", -ih/2).attr("y", -40).attr("text-anchor", "middle").text("height (yards)");

  // piecewise quadratic that uses apex as vertex:
  // ascent (0..h):  y = k * (2*(x/h) - (x/h)^2)
  // descent (h..R): y = k * (1 - ((x - h)/(R - h))^2)
  const samples = 120;
  const points = [];
  for (let i = 0; i <= samples; i++) {
    const xs = (i / samples) * R;
    let ys;
    if (xs <= h) {
      const t = xs / (h + eps);
      ys = k * (2 * t - t * t);
    } else {
      const denom = (R - h) + eps;
      const u = (xs - h) / denom;
      ys = k * (1 - u * u);
    }
    ys = Math.max(0, ys); // clamp small negative rounding
    points.push([xScale(xs), yScale(ys)]);
  }

  // draw path
  const line = d3.line().curve(d3.curveNatural);
  g.append("path")
    .attr("d", line(points))
    .attr("fill", "none")
    .attr("stroke", "#2563eb")
    .attr("stroke-width", 3);

  // markers at start, apex, end
  const markerPts = [
    { x: 0, y: 0, color: "#111827" },
    { x: h, y: k, color: "#f59e0b" },
    { x: R, y: 0, color: "#111827" }
  ];
  g.selectAll(".pt").data(markerPts).enter().append("circle")
    .attr("class", "pt")
    .attr("cx", d => xScale(d.x))
    .attr("cy", d => yScale(d.y))
    .attr("r", 5.5)
    .attr("fill", d => d.color)
    .attr("stroke", "#fff")
    .attr("stroke-width", 1.5);
}

// initial request to draw trajectory with current default swingData


//fetch("http://localhost:5001/predict-lr", {  

// replace with line above for local deployment
fetch("https://camerondatavs.pythonanywhere.com/predict-lr", {   // use this one for online deployment
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(swingData)
})

  .then(r => r.json())
  .then(pred => {
    const formatted = {
      total: Number(pred["Total"]),
      apexX: Number(pred["Max Height - Dist."]),
      apexY: Number(pred["Max Height - Height"]),
      carry: Number(pred["Carry Flat - Length"]),
      ballSpeed: Number(pred["Ball Speed"])
    };

    drawTrajectoryFromModel(formatted);
    updatePerformanceSummary(formatted);
  })
  .catch(() => {
    // fallback if server not up yet
    const fallback = { total: 0, apexX: 0, apexY: 0, carry: 0, ballSpeed: 0 };
    drawTrajectoryFromModel(fallback);
    updatePerformanceSummary(fallback);
  });


// Performance summary ---------------------------------------------------------------------------------------------------------------------

