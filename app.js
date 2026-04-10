/**
 * ══════════════════════════════════════════════════════════════════
 * UIE Analyzer – Application Logic
 * User Interaction Entropy (UIE) Analyzer
 * A Data-Driven Usability Evaluation System
 * ══════════════════════════════════════════════════════════════════
 *
 * Architecture:
 *  1. captureEvent()        – Capture and route user interaction events
 *  2. logEvent()            – Log events to session store with metadata
 *  3. computeProbability()  – Compute probability distribution from counts
 *  4. calculateEntropy()    – Shannon entropy: H = -Σ p(x) log₂ p(x)
 *  5. classifyBehavior()    – Classify usability from entropy thresholds
 *  6. generateSimulation()  – Auto-generate realistic event sequences
 * ══════════════════════════════════════════════════════════════════
 */

"use strict";

/* ═══════════════════════════════════════════
   GLOBAL STATE
   ═══════════════════════════════════════════ */

/** All tracked event types */
const EVENT_TYPES = ["Click", "Scroll", "Navigation", "Hover"];

/** Component targets for realistic simulation data */
const COMPONENTS = {
    Click: ["Button.Primary", "Card.Header", "Link.Nav", "Tab.Active", "Dropdown.Item", "Icon.Action", "Checkbox.Input", "Avatar.Profile"],
    Scroll: ["Page.Content", "List.Feed", "Panel.Results", "Modal.Body", "Table.Data", "Sidebar.Menu"],
    Navigation: ["Route./dashboard", "Route./settings", "Route./profile", "Route./reports", "Link.External", "Breadcrumb.Back"],
    Hover: ["Tooltip.Info", "Card.Preview", "Menu.SubItem", "Button.Secondary", "Badge.Status", "Chart.DataPoint"]
};

/** Session state container */
const state = {
    sessionId: generateSessionId(),
    events: [],             // Array of {timestamp, type, component, session}
    counts: {},             // {eventType: count}
    entropyHistory: [],     // Array of {time, value}
    sessionStart: Date.now(),
    isSimulating: false
};

/* ═══════════════════════════════════════════
   CHART INSTANCES
   ═══════════════════════════════════════════ */
let barChart, lineChart, pieChart;
let barChartLarge, lineChartLarge, pieChartLarge;

/* ═══════════════════════════════════════════
   INITIALIZATION
   ═══════════════════════════════════════════ */

document.addEventListener("DOMContentLoaded", () => {
    initializeSession();
    initializeCharts();
    bindNavigation();
    bindEventButtons();
    startDurationTimer();
});

/**
 * Initialize a new tracking session.
 * Generates a unique session ID and resets all state.
 */
function initializeSession() {
    document.getElementById("sessionId").textContent = state.sessionId;
    EVENT_TYPES.forEach(type => { state.counts[type] = 0; });
}

/**
 * Generate a compact session identifier (hex format).
 * @returns {string} 8-char hex session ID
 */
function generateSessionId() {
    return "S-" + Math.random().toString(16).slice(2, 10).toUpperCase();
}

/**
 * Start a timer that updates the session duration KPI every second.
 */
function startDurationTimer() {
    setInterval(() => {
        const elapsed = Math.floor((Date.now() - state.sessionStart) / 1000);
        const mins = Math.floor(elapsed / 60);
        const secs = elapsed % 60;
        document.getElementById("kpiDurationVal").textContent =
            mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
    }, 1000);
}


/* ═══════════════════════════════════════════
   1. CAPTURE EVENT
   ═══════════════════════════════════════════ */

/**
 * captureEvent() – Main entry point for recording an interaction event.
 * Routes the event through the pipeline: Log → Probability → Entropy → Classify.
 *
 * @param {string} eventType  – One of: Click, Scroll, Navigation, Hover
 * @param {string} [component] – Optional target component identifier
 */
function captureEvent(eventType, component) {
    if (!EVENT_TYPES.includes(eventType)) return;

    // Choose a random realistic component if none specified
    const comp = component || randomFrom(COMPONENTS[eventType]);

    // Create the event record
    const event = {
        timestamp: new Date(),
        type: eventType,
        component: comp,
        session: state.sessionId
    };

    // Step 1: Log the event
    logEvent(event);

    // Step 2: Compute probabilities
    const probabilities = computeProbability();

    // Step 3: Calculate entropy
    const entropy = calculateEntropy(probabilities);

    // Step 4: Classify behavior
    const classification = classifyBehavior(entropy);

    // Update all UI panels
    updateKPIs(entropy, classification);
    updateEventStream(event);
    updateProbabilityTable(probabilities);
    updateEntropyBreakdown(probabilities, entropy);
    updateCharts(probabilities);
    updateBehaviorPanel(entropy, classification);
    updatePipeline();
}


/* ═══════════════════════════════════════════
   2. LOG EVENT
   ═══════════════════════════════════════════ */

/**
 * logEvent() – Append event to session store and update frequency counts.
 * Maintains session-based tracking with full metadata.
 *
 * @param {Object} event – Event object {timestamp, type, component, session}
 */
function logEvent(event) {
    state.events.push(event);
    state.counts[event.type] = (state.counts[event.type] || 0) + 1;

    // Update session log table (visible in "Session Logs" section)
    updateSessionLogTable(event);
}


/* ═══════════════════════════════════════════
   3. COMPUTE PROBABILITY
   ═══════════════════════════════════════════ */

/**
 * computeProbability() – Calculate probability distribution of event types.
 * Uses simple frequency-based estimation: P(x) = count(x) / total.
 *
 * @returns {Object} Map of {eventType: {count, probability}}
 */
function computeProbability() {
    const total = state.events.length;
    const result = {};

    EVENT_TYPES.forEach(type => {
        const count = state.counts[type] || 0;
        result[type] = {
            count: count,
            probability: total > 0 ? count / total : 0
        };
    });

    return result;
}


/* ═══════════════════════════════════════════
   4. CALCULATE ENTROPY
   ═══════════════════════════════════════════ */

/**
 * calculateEntropy() – Compute Shannon entropy from probability distribution.
 *
 * Formula:  H = -Σ p(x) × log₂(p(x))
 *
 * Shannon entropy measures the unpredictability of the event sequence.
 * Higher entropy = more random/unpredictable user behavior.
 *
 * @param {Object} probabilities – Output from computeProbability()
 * @returns {number} Entropy value in bits
 */
function calculateEntropy(probabilities) {
    let entropy = 0;

    for (const type of EVENT_TYPES) {
        const p = probabilities[type].probability;
        if (p > 0) {
            // Shannon's formula: -p × log₂(p)
            entropy -= p * Math.log2(p);
        }
    }

    // Record entropy over time for the timeline chart
    state.entropyHistory.push({
        time: state.events.length,
        value: entropy
    });

    return entropy;
}


/* ═══════════════════════════════════════════
   5. CLASSIFY BEHAVIOR
   ═══════════════════════════════════════════ */

/**
 * classifyBehavior() – Classify user behavior based on entropy thresholds.
 *
 * Thresholds:
 *   H < 1.5   → Deterministic – User follows a predictable pattern
 *   1.5 ≤ H ≤ 3 → Exploratory  – User is exploring the interface
 *   H > 3     → Disoriented   – User appears confused/lost
 *
 * @param {number} entropy – Shannon entropy value
 * @returns {Object} Classification {label, level, color, explanation, recommendation}
 */
function classifyBehavior(entropy) {
    if (entropy < 1.5) {
        return {
            label: "Deterministic",
            level: "low",
            color: "green",
            explanation: "User interactions follow a predictable, structured pattern. The interface navigation is clear and well-optimized.",
            recommendation: "UI is well-optimized. Navigation paths are clear and intuitive."
        };
    } else if (entropy <= 3.0) {
        return {
            label: "Exploratory",
            level: "medium",
            color: "yellow",
            explanation: "User shows moderate variation in interaction patterns. They are exploring the interface but maintaining some structure.",
            recommendation: "Minor usability improvements needed. Consider refining information hierarchy and visual cues."
        };
    } else {
        return {
            label: "Disoriented",
            level: "high",
            color: "red",
            explanation: "High randomness detected in user interactions. The user may be struggling to find what they need, indicating potential usability issues.",
            recommendation: "UI redesign recommended. Simplify navigation, improve visual hierarchy, and add contextual guidance."
        };
    }
}


/* ═══════════════════════════════════════════
   6. GENERATE SIMULATION
   ═══════════════════════════════════════════ */

/**
 * generateSimulation() – Auto-generate a realistic event sequence.
 * Three modes simulate different user behavior patterns.
 *
 * @param {string} mode – "structured" | "exploratory" | "disoriented"
 */
function generateSimulation(mode) {
    if (state.isSimulating) return;
    state.isSimulating = true;

    // Reset session for fresh simulation
    resetSession(true);

    // Define event distribution weights for each mode
    const patterns = {
        // Structured: heavily biased toward Click + Navigation (predictable workflow)
        structured: {
            weights: { Click: 50, Scroll: 5, Navigation: 40, Hover: 5 },
            eventCount: 75,
            label: "Structured"
        },
        // Exploratory: moderate variation across all types
        exploratory: {
            weights: { Click: 30, Scroll: 25, Navigation: 20, Hover: 25 },
            eventCount: 80,
            label: "Exploratory"
        },
        // Disoriented: nearly uniform distribution (high randomness)
        disoriented: {
            weights: { Click: 25, Scroll: 25, Navigation: 25, Hover: 25 },
            eventCount: 100,
            label: "Disoriented"
        }
    };

    const pattern = patterns[mode];
    if (!pattern) return;

    showToast(`Starting ${pattern.label} simulation (${pattern.eventCount} events)...`, "info");

    // Build weighted event pool
    const pool = [];
    for (const [type, weight] of Object.entries(pattern.weights)) {
        for (let i = 0; i < weight; i++) {
            pool.push(type);
        }
    }

    // Generate events with realistic random intervals
    let eventIndex = 0;
    const totalEvents = pattern.eventCount;

    function emitNext() {
        if (eventIndex >= totalEvents) {
            state.isSimulating = false;
            showToast(`${pattern.label} simulation complete. ${totalEvents} events generated.`, "success");
            return;
        }

        const eventType = randomFrom(pool);
        captureEvent(eventType);
        eventIndex++;

        // Random interval between 20-80ms for realistic feel
        const delay = 20 + Math.random() * 60;
        setTimeout(emitNext, delay);
    }

    // Start emitting events
    emitNext();
}


/* ═══════════════════════════════════════════
   SESSION MANAGEMENT
   ═══════════════════════════════════════════ */

/**
 * resetSession() – Clear all session data and reinitialize.
 * @param {boolean} [silent=false] – If true, suppress toast notification
 */
function resetSession(silent) {
    // Reset state
    state.events = [];
    state.entropyHistory = [];
    state.sessionId = generateSessionId();
    state.sessionStart = Date.now();
    EVENT_TYPES.forEach(type => { state.counts[type] = 0; });

    // Update session ID display
    document.getElementById("sessionId").textContent = state.sessionId;

    // Reset KPIs
    document.getElementById("kpiEventsVal").textContent = "0";
    document.getElementById("kpiEntropyVal").textContent = "0.000";
    document.getElementById("kpiBehaviorVal").textContent = "—";

    // Reset behavior panel
    const badge = document.getElementById("statusBadge");
    badge.textContent = "Awaiting Data";
    badge.className = "status-badge status-badge--neutral";
    document.getElementById("statusExplanation").textContent =
        "Trigger events or run a simulation to begin entropy analysis.";
    document.getElementById("gaugeValue").textContent = "0.00";
    document.getElementById("gaugeFill").style.strokeDashoffset = "534";
    document.getElementById("gaugeFill").style.stroke = "var(--accent-indigo)";

    // Reset event stream
    document.getElementById("eventStream").innerHTML =
        '<div class="stream-empty">No events captured yet. Use the event buttons or run a simulation.</div>';
    document.getElementById("eventCounter").textContent = "0 events";
    document.getElementById("logEventCounter").textContent = "0 events";

    // Reset session log table
    document.getElementById("sessionLogBody").innerHTML =
        '<tr><td colspan="5" class="empty-row">No events logged</td></tr>';

    // Reset probability table
    document.getElementById("probTableBody").innerHTML =
        '<tr><td colspan="4" class="empty-row">No data</td></tr>';

    // Reset entropy breakdown
    document.getElementById("entropyBreakdown").innerHTML =
        '<div class="breakdown-empty">Compute entropy by generating events.</div>';
    document.getElementById("entropyBreakdownAnalytics").innerHTML =
        '<div class="breakdown-empty">No data yet.</div>';

    // Reset pipeline
    document.querySelectorAll(".pipeline-step").forEach(step => {
        step.classList.remove("active", "completed");
    });

    // Reset charts
    resetCharts();

    // Reset report
    document.getElementById("reportTotalEvents").textContent = "0";
    document.getElementById("reportEntropy").textContent = "0.000";
    document.getElementById("reportClassification").textContent = "—";
    document.getElementById("reportRecommendation").textContent = "—";
    document.getElementById("reportDetail").innerHTML = "<p>Run a session to generate report data.</p>";
    document.getElementById("reportTimestamp").textContent = "—";

    if (!silent) {
        showToast("Session reset. Ready for new data collection.", "info");
    }
}


/* ═══════════════════════════════════════════
   UI UPDATE FUNCTIONS
   ═══════════════════════════════════════════ */

/**
 * Update KPI cards with current metrics.
 */
function updateKPIs(entropy, classification) {
    document.getElementById("kpiEventsVal").textContent = state.events.length;

    const entropyStr = entropy.toFixed(3);
    document.getElementById("kpiEntropyVal").textContent = entropyStr;
    document.getElementById("kpiBehaviorVal").textContent = classification.label;

    // Color the behavior KPI icon based on classification
    const behaviorIcon = document.querySelector(".kpi-icon--behavior");
    behaviorIcon.style.background =
        classification.color === "green"  ? "rgba(34,197,94,0.12)" :
        classification.color === "yellow" ? "rgba(234,179,8,0.12)" :
                                            "rgba(239,68,68,0.12)";
    behaviorIcon.style.color =
        classification.color === "green"  ? "var(--accent-green)" :
        classification.color === "yellow" ? "var(--accent-yellow)" :
                                            "var(--accent-red)";
}

/**
 * Add an event to the live event stream panel.
 */
function updateEventStream(event) {
    const stream = document.getElementById("eventStream");

    // Remove placeholder on first event
    const placeholder = stream.querySelector(".stream-empty");
    if (placeholder) placeholder.remove();

    const div = document.createElement("div");
    div.className = "stream-event";
    div.innerHTML = `
        <span class="se-time">${formatTime(event.timestamp)}</span>
        <span class="se-type se-type--${event.type}">${event.type}</span>
        <span class="se-comp">${event.component}</span>
    `;

    stream.prepend(div);

    // Keep only last 100 events in stream view for performance
    while (stream.children.length > 100) {
        stream.lastChild.remove();
    }

    // Update counter
    document.getElementById("eventCounter").textContent = `${state.events.length} events`;
}

/**
 * Update the session log table (Session Logs section).
 */
function updateSessionLogTable(event) {
    const body = document.getElementById("sessionLogBody");

    // Remove placeholder on first event
    const emptyRow = body.querySelector(".empty-row");
    if (emptyRow) emptyRow.parentElement.remove();

    const row = document.createElement("tr");
    row.innerHTML = `
        <td>${state.events.length}</td>
        <td>${formatTimeFull(event.timestamp)}</td>
        <td><span class="se-type se-type--${event.type}" style="font-weight:600">${event.type}</span></td>
        <td>${event.component}</td>
        <td style="color:var(--accent-indigo)">${event.session}</td>
    `;
    body.prepend(row);

    document.getElementById("logEventCounter").textContent = `${state.events.length} events`;
}

/**
 * Update the probability distribution table.
 */
function updateProbabilityTable(probabilities) {
    const body = document.getElementById("probTableBody");
    body.innerHTML = "";

    const total = state.events.length;

    EVENT_TYPES.forEach(type => {
        const data = probabilities[type];
        const pct = (data.probability * 100).toFixed(1);
        const barWidth = Math.max(data.probability * 100, 2);

        const row = document.createElement("tr");
        row.innerHTML = `
            <td><span class="se-type se-type--${type}" style="font-weight:600">${type}</span></td>
            <td style="font-family:'JetBrains Mono',monospace">${data.count}</td>
            <td style="font-family:'JetBrains Mono',monospace">${pct}%</td>
            <td>
                <div class="prob-bar-cell">
                    <div class="prob-bar prob-bar--${type}" style="width:${barWidth}%"></div>
                </div>
            </td>
        `;
        body.appendChild(row);
    });
}

/**
 * Update the entropy computation breakdown panel.
 */
function updateEntropyBreakdown(probabilities, totalEntropy) {
    const containers = [
        document.getElementById("entropyBreakdown"),
        document.getElementById("entropyBreakdownAnalytics")
    ];

    containers.forEach(container => {
        container.innerHTML = "";

        EVENT_TYPES.forEach(type => {
            const p = probabilities[type].probability;
            if (p <= 0) return;

            const contrib = -(p * Math.log2(p));
            const row = document.createElement("div");
            row.className = "breakdown-row";
            row.innerHTML = `
                <span class="br-event se-type--${type}">${type}</span>
                <span class="br-calc">p=${p.toFixed(4)} → −(${p.toFixed(4)} × log₂ ${p.toFixed(4)})</span>
                <span class="br-contrib">= ${contrib.toFixed(4)} bits</span>
            `;
            container.appendChild(row);
        });

        // Total row
        const totalRow = document.createElement("div");
        totalRow.className = "breakdown-row";
        totalRow.style.background = "rgba(99,102,241,0.08)";
        totalRow.style.borderLeft = "3px solid var(--accent-indigo)";
        totalRow.innerHTML = `
            <span class="br-event" style="color:var(--accent-indigo)">Total H</span>
            <span class="br-calc">Σ contributions</span>
            <span class="br-contrib" style="color:var(--accent-indigo);font-size:0.9rem">= ${totalEntropy.toFixed(4)} bits</span>
        `;
        container.appendChild(totalRow);
    });
}

/**
 * Update the behavior classification gauge and status panel.
 */
function updateBehaviorPanel(entropy, classification) {
    // Update gauge
    // Max displayable entropy for 4 events = 2.0 bits, but we'll scale to 4.0
    const maxEntropy = Math.log2(EVENT_TYPES.length); // 2.0 for 4 event types
    const scaledMax = 4.0;
    const ratio = Math.min(entropy / scaledMax, 1);
    const circumference = 534; // 2π × 85
    const offset = circumference * (1 - ratio);

    const gaugeFill = document.getElementById("gaugeFill");
    gaugeFill.style.strokeDashoffset = offset;

    // Gauge color
    const gaugeColors = {
        green: "var(--accent-green)",
        yellow: "var(--accent-yellow)",
        red: "var(--accent-red)"
    };
    gaugeFill.style.stroke = gaugeColors[classification.color];

    // Gauge value
    document.getElementById("gaugeValue").textContent = entropy.toFixed(2);

    // Status badge
    const badge = document.getElementById("statusBadge");
    badge.textContent = classification.label;
    badge.className = `status-badge status-badge--${classification.color}`;

    // Explanation
    document.getElementById("statusExplanation").textContent = classification.explanation;

    // Update report section too
    updateReport(entropy, classification);
}

/**
 * Animate the pipeline steps based on current state.
 */
function updatePipeline() {
    const steps = document.querySelectorAll(".pipeline-step");
    const totalEvents = state.events.length;

    steps.forEach((step, index) => {
        step.classList.remove("active", "completed");

        if (totalEvents === 0) return;

        // Light up pipeline steps progressively
        if (index < steps.length - 1) {
            step.classList.add("completed");
        } else {
            step.classList.add("active");
        }
    });
}

/**
 * Update the report preview data.
 */
function updateReport(entropy, classification) {
    document.getElementById("reportTimestamp").textContent = formatTimeFull(new Date());
    document.getElementById("reportTotalEvents").textContent = state.events.length;
    document.getElementById("reportEntropy").textContent = entropy.toFixed(3);
    document.getElementById("reportClassification").textContent = classification.label;
    document.getElementById("reportRecommendation").textContent = classification.recommendation;

    // Build detailed report text
    const detail = document.getElementById("reportDetail");
    detail.innerHTML = `
        <p><strong>Analysis Summary:</strong> Across ${state.events.length} captured interactions,
        the computed Shannon entropy is <strong>${entropy.toFixed(3)} bits</strong>.
        This classifies the user behavior as <strong>${classification.label}</strong>.</p>
        <p style="margin-top:8px"><strong>Recommendation:</strong> ${classification.recommendation}</p>
        <p style="margin-top:8px;color:var(--text-muted)">
            Event breakdown: ${EVENT_TYPES.map(t => `${t}: ${state.counts[t] || 0}`).join(" | ")}
        </p>
    `;
}


/* ═══════════════════════════════════════════
   CHART MANAGEMENT
   ═══════════════════════════════════════════ */

/** Chart.js global defaults for dark theme */
const chartDefaults = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
        legend: {
            labels: {
                color: "#8b949e",
                font: { family: "Inter", size: 11 },
                padding: 12,
                usePointStyle: true,
                pointStyleWidth: 8
            }
        },
        tooltip: {
            backgroundColor: "#1e2536",
            titleColor: "#e6edf3",
            bodyColor: "#8b949e",
            borderColor: "rgba(255,255,255,0.08)",
            borderWidth: 1,
            cornerRadius: 8,
            padding: 10,
            titleFont: { family: "Inter", weight: "600" },
            bodyFont: { family: "JetBrains Mono", size: 12 }
        }
    }
};

const eventColors = {
    Click:      { bg: "rgba(99,102,241,0.7)",  border: "#6366f1" },
    Scroll:     { bg: "rgba(6,182,212,0.7)",   border: "#06b6d4" },
    Navigation: { bg: "rgba(249,115,22,0.7)",  border: "#f97316" },
    Hover:      { bg: "rgba(236,72,153,0.7)",  border: "#ec4899" }
};

/**
 * Initialize all Chart.js chart instances.
 */
function initializeCharts() {
    const barConfig = makeBarConfig();
    const lineConfig = makeLineConfig();
    const pieConfig = makePieConfig();

    // Dashboard charts
    barChart  = new Chart(document.getElementById("barChart"), barConfig);
    lineChart = new Chart(document.getElementById("lineChart"), lineConfig);
    pieChart  = new Chart(document.getElementById("pieChart"), pieConfig);

    // Analytics page charts (duplicate instances with same data)
    barChartLarge  = new Chart(document.getElementById("barChartLarge"), makeBarConfig());
    lineChartLarge = new Chart(document.getElementById("lineChartLarge"), makeLineConfig());
    pieChartLarge  = new Chart(document.getElementById("pieChartLarge"), makePieConfig());
}

function makeBarConfig() {
    return {
        type: "bar",
        data: {
            labels: EVENT_TYPES,
            datasets: [{
                label: "Event Count",
                data: [0, 0, 0, 0],
                backgroundColor: EVENT_TYPES.map(t => eventColors[t].bg),
                borderColor: EVENT_TYPES.map(t => eventColors[t].border),
                borderWidth: 1,
                borderRadius: 6
            }]
        },
        options: {
            ...chartDefaults,
            scales: {
                x: {
                    grid: { color: "rgba(255,255,255,0.04)" },
                    ticks: { color: "#8b949e", font: { family: "Inter", size: 11 } }
                },
                y: {
                    beginAtZero: true,
                    grid: { color: "rgba(255,255,255,0.04)" },
                    ticks: { color: "#545d68", font: { family: "JetBrains Mono", size: 10 } }
                }
            },
            plugins: {
                ...chartDefaults.plugins,
                legend: { display: false }
            }
        }
    };
}

function makeLineConfig() {
    return {
        type: "line",
        data: {
            labels: [],
            datasets: [{
                label: "Entropy (H)",
                data: [],
                borderColor: "#06b6d4",
                backgroundColor: "rgba(6,182,212,0.1)",
                fill: true,
                tension: 0.4,
                pointRadius: 2,
                pointHoverRadius: 5,
                borderWidth: 2
            }]
        },
        options: {
            ...chartDefaults,
            scales: {
                x: {
                    grid: { color: "rgba(255,255,255,0.04)" },
                    ticks: { color: "#545d68", font: { family: "JetBrains Mono", size: 10 }, maxTicksLimit: 12 },
                    title: { display: true, text: "Events", color: "#545d68", font: { size: 10 } }
                },
                y: {
                    beginAtZero: true,
                    grid: { color: "rgba(255,255,255,0.04)" },
                    ticks: { color: "#545d68", font: { family: "JetBrains Mono", size: 10 } },
                    title: { display: true, text: "H (bits)", color: "#545d68", font: { size: 10 } }
                }
            }
        }
    };
}

function makePieConfig() {
    return {
        type: "doughnut",
        data: {
            labels: EVENT_TYPES,
            datasets: [{
                data: [25, 25, 25, 25],
                backgroundColor: EVENT_TYPES.map(t => eventColors[t].bg),
                borderColor: "#161b26",
                borderWidth: 3,
                hoverOffset: 8
            }]
        },
        options: {
            ...chartDefaults,
            cutout: "55%",
            plugins: {
                ...chartDefaults.plugins,
                legend: {
                    ...chartDefaults.plugins.legend,
                    position: "bottom"
                }
            }
        }
    };
}

/**
 * Update all charts with current probability data.
 */
function updateCharts(probabilities) {
    const counts = EVENT_TYPES.map(t => state.counts[t] || 0);
    const probs = EVENT_TYPES.map(t => probabilities[t].probability * 100);

    // Bar charts
    [barChart, barChartLarge].forEach(chart => {
        chart.data.datasets[0].data = counts;
        chart.update("none");
    });

    // Line charts
    const labels = state.entropyHistory.map(h => h.time);
    const values = state.entropyHistory.map(h => h.value);
    [lineChart, lineChartLarge].forEach(chart => {
        chart.data.labels = labels;
        chart.data.datasets[0].data = values;
        chart.update("none");
    });

    // Pie charts
    [pieChart, pieChartLarge].forEach(chart => {
        chart.data.datasets[0].data = probs;
        chart.update("none");
    });
}

/**
 * Reset all charts to empty state.
 */
function resetCharts() {
    [barChart, barChartLarge].forEach(chart => {
        chart.data.datasets[0].data = [0, 0, 0, 0];
        chart.update("none");
    });

    [lineChart, lineChartLarge].forEach(chart => {
        chart.data.labels = [];
        chart.data.datasets[0].data = [];
        chart.update("none");
    });

    [pieChart, pieChartLarge].forEach(chart => {
        chart.data.datasets[0].data = [25, 25, 25, 25];
        chart.update("none");
    });
}


/* ═══════════════════════════════════════════
   NAVIGATION
   ═══════════════════════════════════════════ */

/**
 * Bind sidebar navigation click handlers.
 */
function bindNavigation() {
    document.querySelectorAll(".nav-item").forEach(item => {
        item.addEventListener("click", (e) => {
            e.preventDefault();
            const section = item.dataset.section;

            // Update active nav
            document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
            item.classList.add("active");

            // Show target section
            document.querySelectorAll(".content-section").forEach(s => s.classList.remove("active"));
            document.getElementById(`section-${section}`).classList.add("active");

            // Close mobile sidebar
            document.getElementById("sidebar").classList.remove("open");
        });
    });

    // Mobile menu toggle
    document.getElementById("menuToggle").addEventListener("click", () => {
        document.getElementById("sidebar").classList.toggle("open");
    });
}


/* ═══════════════════════════════════════════
   EVENT BUTTON BINDING
   ═══════════════════════════════════════════ */

/**
 * Bind click handlers for manual event trigger buttons.
 */
function bindEventButtons() {
    document.querySelectorAll(".event-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const eventType = btn.dataset.event;
            captureEvent(eventType);

            // Visual feedback
            btn.style.transform = "scale(0.95)";
            setTimeout(() => { btn.style.transform = ""; }, 150);
        });
    });
}


/* ═══════════════════════════════════════════
   REPORT EXPORT
   ═══════════════════════════════════════════ */

/**
 * exportReport() – Generate and download a text-based report file.
 */
function exportReport() {
    if (state.events.length === 0) {
        showToast("No data to export. Run a simulation first.", "warning");
        return;
    }

    const probabilities = computeProbability();
    const entropy = calculateEntropy(probabilities);
    const classification = classifyBehavior(entropy);

    const reportText = `
════════════════════════════════════════════════════════
  UIE ANALYZER — USABILITY EVALUATION REPORT
  Generated: ${new Date().toISOString()}
  Session:   ${state.sessionId}
════════════════════════════════════════════════════════

1. SUMMARY
   Total Events Captured:  ${state.events.length}
   Shannon Entropy (H):    ${entropy.toFixed(4)} bits
   Behavior Classification: ${classification.label}

2. EVENT DISTRIBUTION
   ${EVENT_TYPES.map(t => {
       const p = probabilities[t];
       return `${t.padEnd(12)} Count: ${String(p.count).padStart(4)}   P(x): ${(p.probability * 100).toFixed(1).padStart(5)}%`;
   }).join("\n   ")}

3. ENTROPY COMPUTATION
   Formula: H = -Σ p(x) × log₂(p(x))
   ${EVENT_TYPES.filter(t => probabilities[t].probability > 0).map(t => {
       const p = probabilities[t].probability;
       const c = -(p * Math.log2(p));
       return `${t.padEnd(12)} −(${p.toFixed(4)} × log₂ ${p.toFixed(4)}) = ${c.toFixed(4)} bits`;
   }).join("\n   ")}
   ${"─".repeat(50)}
   Total Entropy: ${entropy.toFixed(4)} bits

4. CLASSIFICATION
   Level:          ${classification.label} (${classification.level})
   Threshold:      ${entropy < 1.5 ? "H < 1.5" : entropy <= 3.0 ? "1.5 ≤ H ≤ 3.0" : "H > 3.0"}

5. RECOMMENDATION
   ${classification.recommendation}

════════════════════════════════════════════════════════
  End of Report
════════════════════════════════════════════════════════
`.trim();

    // Download as text file
    const blob = new Blob([reportText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `UIE_Report_${state.sessionId}_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    showToast("Report exported successfully.", "success");
}


/* ═══════════════════════════════════════════
   UTILITIES
   ═══════════════════════════════════════════ */

/**
 * Select a random element from an array.
 * @param {Array} arr – Source array
 * @returns {*} Random element
 */
function randomFrom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Format a Date to a short time string (HH:MM:SS.mmm).
 * @param {Date} date
 * @returns {string}
 */
function formatTime(date) {
    return date.toTimeString().split(" ")[0] + "." + String(date.getMilliseconds()).padStart(3, "0");
}

/**
 * Format a Date to a full ISO-like string.
 * @param {Date} date
 * @returns {string}
 */
function formatTimeFull(date) {
    return date.toISOString().replace("T", " ").slice(0, 23);
}

/**
 * Show a toast notification.
 * @param {string} message – Toast text
 * @param {string} type    – "success" | "info" | "warning"
 */
function showToast(message, type) {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast toast--${type || "info"}`;
    toast.textContent = message;
    container.appendChild(toast);

    // Auto-remove after 3.5s
    setTimeout(() => {
        toast.classList.add("removing");
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}
