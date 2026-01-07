# EMON Performance Analyzer v3 - Complete Code Explanation

## Table of Contents
1. [Overview](#overview)
2. [File Structure](#file-structure)
3. [Application Flow](#application-flow)
4. [Core Components Explained](#core-components-explained)
5. [Data Structures](#data-structures)
6. [Key Functions](#key-functions)
7. [Categorization Logic](#categorization-logic)
8. [Visualization System](#visualization-system)
9. [Cross-Compiler Analysis](#cross-compiler-analysis)
10. [Event Search System](#event-search-system)

---

## Overview

The EMON Performance Analyzer is a web-based tool for analyzing Intel EMON (Event Monitor) data. It helps engineers understand CPU performance by visualizing metrics like cache performance, memory bandwidth, and microarchitecture bottlenecks using Intel's TMA (Top-down Microarchitecture Analysis) methodology.

**What it does in simple terms:**
- Takes CSV/Excel files containing CPU performance data
- Parses the data and organizes it by workloads and metrics
- Shows visual charts, tables, and heatmaps
- Compares performance across different compilers (ic18, gcc, ic23)
- Identifies performance bottlenecks using TMA categories

---

## File Structure

```
emon_analyzer_v3/
├── server.js          → Simple web server (Express.js)
├── index.html         → Main HTML page (UI structure)
├── styles.css         → All styling (dark/light themes)
├── app.js             → Main application logic (9000+ lines)
├── metricsDatabase.js → EMON metric definitions & formulas
├── package.json       → Node.js dependencies
└── Documentation files (README, DOCUMENTATION, etc.)
```

### What Each File Does

#### 1. server.js (37 lines)
**Purpose:** Runs a local web server so you can access the tool in your browser.

```
How it works:
1. Uses Express.js (a Node.js web framework)
2. Serves all files from the current folder
3. Listens on port 3000
4. When you run "npm start", it starts the server
5. You access it at http://localhost:3000
```

#### 2. index.html (664 lines)
**Purpose:** Defines the page structure and UI elements.

```
Main Sections:
├── Header (logo, theme toggle, export buttons, search)
├── File Upload Panel
├── Workload Selection Panel
├── TMA Overview Panel (4 clickable cards)
├── Charts Section (visualization options)
├── Comparison Tables
├── Event Comparison Section
└── Cross-Compiler Analysis Panel
```

#### 3. styles.css (5700+ lines)
**Purpose:** Makes everything look good with colors, spacing, and animations.

```
Key Style Categories:
- Dark theme (default) with Intel blue accents
- Light theme (toggleable)
- Panel styling with borders and shadows
- Responsive grid layouts
- Chart and table formatting
- Heatmap color gradients
- Modal dialog styling
```

#### 4. app.js (9800+ lines)
**Purpose:** The brain of the application - handles all logic.

#### 5. metricsDatabase.js (735 lines)
**Purpose:** Contains definitions for EMON metrics including formulas and descriptions.

---

## Application Flow

Here's the step-by-step flow of how the application works:

```
┌─────────────────────────────────────────────────────────────────┐
│                     APPLICATION FLOW                             │
└─────────────────────────────────────────────────────────────────┘

Step 1: PAGE LOADS
    ↓
    └── DOMContentLoaded event fires
        └── initializeEventListeners() runs
            ├── Sets up drag-and-drop for files
            ├── Attaches button click handlers
            └── Prepares comparison mode radios

Step 2: USER UPLOADS FILE(S)
    ↓
    └── handleFiles(files) is called
        ├── Loops through each file
        ├── Reads file content (FileReader API)
        └── Calls processFileContent(content, filename)

Step 3: FILE IS PARSED
    ↓
    └── processFileContent()
        ├── Detects format (Standard CSV vs Hopper format)
        │   ├── Standard: Metrics as rows, workloads as columns
        │   └── Hopper: Each row is a workload instance
        ├── Calls parseCSV() or parseHopperFormat()
        └── Stores result in filesData[] array

Step 4: PARSING EXTRACTS DATA
    ↓
    └── parseCSV(content)
        ├── Finds header row with workload names
        ├── Extracts "Path" row for compiler detection
        ├── Reads all "metric_*" rows with values
        ├── Detects SPEC CPU workloads if no Path
        └── Returns structured data object

Step 5: UI UPDATES
    ↓
    └── updateFileList()
        ├── Shows uploaded files with stats
        ├── Detects compilers (ic18, gcc, ic23)
        └── Shows cross-compiler panel if applicable

Step 6: USER SELECTS WORKLOADS
    ↓
    └── showWorkloadSelection()
        ├── Displays all available workloads
        ├── Groups by category (MLC, SPEC, Stream, etc.)
        ├── User clicks to select/deselect
        └── "Apply Selection" button triggers analysis

Step 7: ANALYSIS RUNS
    ↓
    └── applySelectionAndAnalyze()
        ├── Stores selected workloads in selectedWorkloads[]
        ├── Shows TMA overview cards
        ├── Builds comparison tables
        ├── Creates visualizations
        └── Generates insights

Step 8: USER EXPLORES DATA
    ↓
    └── Various interactive features:
        ├── Click TMA cards → See sub-metrics
        ├── Select visualization type → See charts
        ├── Search events → Compare specific metrics
        ├── Run cross-compiler analysis
        └── Export to PDF
```

---

## Core Components Explained

### 1. Global Variables (lines 1-50)

```javascript
// Main data storage
let filesData = [];           // Array of all uploaded files with parsed data
let parsedMetrics = {};       // Aggregated metrics from all files
let selectedWorkloads = [];   // Workloads user selected for analysis

// Mode settings
let comparisonMode = 'cross-file';  // 'cross-file' or 'single-file'
let selectedFileIndex = 0;          // Which file is currently active

// Compiler settings
let selectedCompilers = ['ic18', 'gcc', 'ic23'];  // Active compilers
let compilerConfig = {
    mode: 'auto',              // 'auto' or 'manual'
    detectedCompilers: [],     // Compilers found automatically
    manualAssignments: {}      // User-assigned compilers
};
```

### 2. Workload Categories (lines 45-170)

The application categorizes workloads based on their names:

```javascript
const workloadCategories = {
    'MLC Bandwidth': {
        prefixes: ['R_', 'W2_', 'W3_', ...],    // Match workloads starting with these
        color: { bg: 'rgba(0, 113, 197, 0.8)' }, // Intel Blue
        description: 'Memory Bandwidth benchmarks'
    },
    'MLC Latency': {
        prefixes: ['ddr_latency_', 'latency_l3_'],
        color: { bg: 'rgba(255, 107, 107, 0.8)' }, // Red
        description: 'Memory Latency benchmarks'
    },
    'SPEC CPU': {
        compilers: ['ic18', 'ic23', 'gcc'],     // Match by compiler
        color: { bg: 'rgba(0, 174, 239, 0.8)' }, // Light Blue
        description: 'SPEC CPU 2017 Benchmark Suite'
    },
    // ... more categories
};
```

**How categorization works:**
1. Function `getWorkloadCategory(workloadName, compiler)` checks each workload
2. First checks if name starts with known prefixes (e.g., "R_" → MLC Bandwidth)
3. Then checks Hopper patterns (for different file format)
4. Finally checks compiler for SPEC CPU workloads
5. Returns category name or null (uncategorized)

### 3. TMA Sub-Metrics (lines 230-350)

TMA (Top-down Microarchitecture Analysis) organizes CPU metrics into 4 main categories:

```javascript
const tmaSubMetrics = {
    frontend: [
        'metric_TMA_Frontend_Bound(%)',
        'metric_TMA_..Fetch_Latency(%)',
        'metric_TMA_....ICache_Misses(%)',
        // ... more nested metrics
    ],
    badspec: [
        'metric_TMA_Bad_Speculation(%)',
        'metric_TMA_..Branch_Mispredicts(%)',
        // ...
    ],
    backend: [
        'metric_TMA_Backend_Bound(%)',
        'metric_TMA_..Memory_Bound(%)',
        'metric_TMA_....L1_Bound(%)',
        // ...
    ],
    retiring: [
        'metric_TMA_Retiring(%)',
        'metric_TMA_..Light_Operations(%)',
        // ...
    ]
};
```

**What these mean:**
- **Frontend Bound**: CPU is waiting for instructions to decode
- **Backend Bound**: CPU is waiting for data (memory/cache)
- **Bad Speculation**: CPU did work that was thrown away (mispredictions)
- **Retiring**: Useful work completed (higher is better!)

### 4. SPEC CPU Workload Lists (lines 400-440)

```javascript
// Integer Rate benchmarks
const SIR_WORKLOADS = [
    '500.perlbench_r', '502.gcc_r', '505.mcf_r', 
    '520.omnetpp_r', '523.xalancbmk_r', '525.x264_r',
    '531.deepsjeng_r', '541.leela_r', '548.exchange2_r', '557.xz_r'
];

// Floating Point Rate benchmarks
const SFR_WORKLOADS = [
    '503.bwaves_r', '507.cactuBSSN_r', '508.namd_r',
    '510.parest_r', '511.povray_r', '519.lbm_r',
    // ... more
];
```

---

## Data Structures

### File Data Structure (after parsing)

```javascript
filesData[i] = {
    name: "fullresults.csv",           // Original filename
    size: 245678,                       // File size in bytes
    content: "...",                     // Raw file content
    parsed: {
        workloads: [                    // Array of workload names
            "1-505.mcf_r",
            "2-520.omnetpp_r",
            // ...
        ],
        metrics: {                      // Object with metric arrays
            "metric_TMA_Frontend_Bound(%)": [15.2, 18.7, 12.3, ...],
            "metric_TMA_Backend_Bound(%)": [42.1, 38.9, 45.6, ...],
            "metric_L1D MPI": [0.0015, 0.0023, 0.0018, ...],
            // ... hundreds of metrics
        },
        compilers: ["ic18", "ic18", "gcc", "gcc", ...],  // Compiler per workload
        paths: ["/path/to/ic18/...", ...],              // Original paths
        hasPath: true,                  // Whether Path row existed
        specWorkloadsDetected: true,    // SPEC benchmarks found
        specSIRWorkloads: [...],        // SIR workload info
        specSFRWorkloads: [...]         // SFR workload info
    }
};
```

### Selected Workload Structure

```javascript
selectedWorkloads[i] = {
    fileIndex: 0,                    // Which file this workload is from
    workloadIndex: 5,                // Index within that file
    workloadName: "505.mcf_r",       // Display name
    compiler: "ic18"                 // Associated compiler
};
```

### Cross-Compiler Data Structure

```javascript
crossCompilerData = {
    compilers: ['ic18', 'gcc', 'ic23'],  // Active compilers
    sirAvailability: {                    // Which SIR workloads each compiler has
        'ic18': ['505.mcf_r', '520.omnetpp_r', ...],
        'gcc': ['505.mcf_r', '520.omnetpp_r', ...]
    },
    sfrAvailability: {                    // Which SFR workloads each compiler has
        'ic18': ['503.bwaves_r', ...],
        'gcc': ['503.bwaves_r', ...]
    },
    workloadMetrics: {                    // Quick lookup by compiler+workload
        'ic18_505.mcf_r': { fileIndex: 0, workloadIndex: 0 },
        'gcc_505.mcf_r': { fileIndex: 0, workloadIndex: 23 },
        // ...
    }
};
```

---

## Key Functions

### File Handling Functions

#### `handleFiles(files)` 
Processes uploaded files. Loops through each file and reads its content.

#### `processFileContent(content, filename)`
```
1. Splits content into lines
2. Detects file format:
   - If has "Workload" column header → Hopper format
   - Otherwise → Standard CSV format
3. Calls appropriate parser
4. Stores result in filesData[]
5. Updates UI
```

#### `parseCSV(content)`
Parses standard EMON CSV format:
```
1. Find header row (contains workload names)
2. Extract Path row (contains compiler paths)
3. For each metric row (starts with "metric_"):
   - Parse numeric values
   - Store in metrics object
4. Detect compilers from paths
5. Handle missing Path row (set compilers to 'unknown')
6. Return structured data object
```

#### `parseHopperFormat(lines, headers)`
Parses alternative row-based format:
```
1. Find column indices (Workload, Subworkload, Parameters, metrics)
2. For each data row:
   - Extract workload name
   - Extract traffic type from parameters (R, W2, W3, etc.)
   - Collect metric values
3. Aggregate by unique workload
4. Return data in standard structure
```

### Workload Selection Functions

#### `populateWorkloadGrid()`
```
1. Get workloads from selected file(s)
2. Group by category using getWorkloadCategory()
3. Create UI elements for each workload
4. Apply category colors
5. Set up click handlers for selection
```

#### `toggleWorkloadSelection(fileIndex, workloadIndex)`
```
1. Check if workload is already selected
2. If selected → Remove from selectedWorkloads[]
3. If not selected → Add to selectedWorkloads[]
4. Update UI (checkbox, highlight)
5. Update selected count display
```

#### `applySelectionAndAnalyze()`
```
1. Collect all selected workloads
2. Show analysis panels (TMA, charts, tables)
3. Call updateTMAOverview()
4. Call generateTMAComparisonTable()
5. Call selectVisualization() for default chart
6. Generate insights
```

### TMA Functions

#### `updateTMAOverview()`
```
1. For each TMA category (frontend, backend, badspec, retiring):
   - Get metric key (e.g., 'metric_TMA_Frontend_Bound(%)')
   - Calculate average across selected workloads
   - Update card display with percentage
   - Set color intensity based on value
```

#### `toggleTMASubMetrics(category)`
```
1. Get sub-metrics list for category
2. Build expandable panel with all sub-metrics
3. For each metric:
   - Get values for each selected workload
   - Display in table format
4. Show/hide panel on click
```

#### `generateTMAComparisonTable()`
```
1. Get Level 1 TMA metrics
2. Create table header with workload names
3. For each metric:
   - Get value for each workload
   - Apply color coding (high=red, low=green)
   - Add to table row
4. Display table
```

### Visualization Functions

#### `selectVisualization(vizType)`
```
Switch based on vizType:
├── 'tma-analysis' → createTMAChart()
├── 'cache-hierarchy' → createCacheChart()
├── 'ipc-tma' → createIPCTMAChart()
├── 'backend-analysis' → createBackendChart()
├── 'cache-bound' → createCacheBoundChart()
├── 'heatmap' → updateHeatmap()
└── 'custom' → openCustomVisualization()
```

#### `createTMAChart()`
```
1. Define metrics to show:
   - Frontend Bound, Backend Bound, Bad Speculation, Retiring
2. For each selected workload:
   - Get values for each metric
3. Create stacked bar chart using Chart.js
4. Apply TMA colors (frontend=blue, backend=purple, etc.)
```

#### `updateHeatmap()`
```
1. Get metrics based on selected category
2. Build table structure
3. For each cell:
   - Get metric value
   - Calculate normalized position (0-1)
   - Apply color gradient (green→yellow→red)
4. Display table
```

### Cross-Compiler Functions

#### `runCrossCompilerAnalysis()`
```
1. Get selected file
2. Find all unique compilers in file
3. Group workloads by compiler
4. Check availability of SIR/SFR workloads per compiler
5. Store in crossCompilerData
6. Display availability matrix
7. Build comparison table
```

#### `updateCrossCompilerTable()`
```
1. Get benchmark type (SIR or SFR)
2. Get selected TMA metric
3. For each workload that exists in all compilers:
   - Get value for each compiler
   - Display in table row
4. Highlight best/worst performers
```

### Event Search Functions

#### `performEventSearch()`
```
1. Get search query from input
2. Get all available metrics from files
3. Filter metrics that match query
4. Apply category filters (TMA, Cache, Memory, etc.)
5. Sort by relevance
6. Display results with click handlers
```

#### `showEventComparisonTable(metricName)`
```
1. Add metric to selectedEventsForComparison[]
2. Build table header with workload names
3. For each selected event:
   - Create row with event name
   - Get value for each workload
   - Display raw value (no calculations)
4. Add remove button for each row
5. Display table
```

---

## Categorization Logic

### How Workloads Get Categorized

```
                     ┌─────────────────┐
                     │   Workload Name │
                     └────────┬────────┘
                              │
              ┌───────────────┼───────────────┐
              ▼               ▼               ▼
        Check Prefix    Check Hopper    Check Compiler
              │          Patterns            │
              ▼               ▼               ▼
    ┌─────────────────────────────────────────────┐
    │   Examples:                                  │
    │                                              │
    │   "R_100"     → prefix "R_"                  │
    │                 → MLC Bandwidth              │
    │                                              │
    │   "ddr_lat_1" → prefix "ddr_latency_"        │
    │                 → MLC Latency                │
    │                                              │
    │   "505.mcf_r" → compiler "ic18"              │
    │                 → SPEC CPU                   │
    │                                              │
    │   "Stream_1"  → prefix "Stream_"             │
    │                 → Stream                     │
    │                                              │
    │   "unknown_x" → no match                     │
    │                 → Other (gray color)         │
    └─────────────────────────────────────────────┘
```

### How Metrics Get Categorized

```javascript
function getMetricCategory(metric) {
    const lowerMetric = metric.toLowerCase();
    
    // Check patterns in metric name
    if (contains 'frontend' or 'icache' or 'itlb') → 'frontend'
    if (contains 'backend' or 'memory' or 'core_bound') → 'backend'
    if (contains 'retiring') → 'retiring'
    if (contains 'bad_speculation' or 'mispred') → 'badspec'
    if (contains 'cpi' or 'ipc' or 'frequency') → 'core'
    if (contains 'cache' or 'l1' or 'l2' or 'l3') → 'cache'
    if (contains 'bandwidth' or 'dram') → 'memory'
    
    return 'other';
}
```

### How Compilers Get Detected

```javascript
function detectCompiler(text) {
    const lowerText = text.toLowerCase();
    
    // Check path or workload name for compiler hints
    if (contains 'ic18' or 'ic18.0') → return 'ic18'
    if (contains 'ic23' or 'ic2023') → return 'ic23'
    if (contains 'gcc') → return 'gcc'
    if (contains 'linpack') → return 'linpack'
    
    return 'unknown';
}
```

---

## Visualization System

### Chart Types Available

| Type | Description | Metrics Shown |
|------|-------------|---------------|
| TMA Analysis | Stacked bar chart | Frontend, Backend, BadSpec, Retiring |
| Cache Hierarchy | Grouped bar chart | L1D MPI, L2 MPI, LLC MPI |
| IPC + TMA | Combined chart | TMA bars + IPC line overlay |
| Backend Analysis | Stacked bar | Memory Bound, Core Bound breakdown |
| Cache Bound | Stacked bar | L1, L2, L3, Store, MEM Bound |
| Heatmap | Color-coded table | Any category of metrics |
| Custom | User-selected | Up to 10 user-chosen metrics |

### Chart.js Integration

```javascript
// Example: Creating a TMA chart
new Chart(ctx, {
    type: 'bar',
    data: {
        labels: workloadNames,           // X-axis: workload names
        datasets: [
            {
                label: 'Frontend Bound',
                data: frontendValues,    // Array of values
                backgroundColor: '#FF6384'
            },
            // ... more datasets
        ]
    },
    options: {
        scales: {
            x: { stacked: true },        // Stack bars horizontally
            y: { 
                stacked: true,
                max: 100                 // Percentage scale
            }
        }
    }
});
```

### Heatmap Color Logic

```javascript
function getHeatmapColorClass(value, range, metric) {
    // Normalize value to 0-1 range
    const normalized = (value - min) / (max - min);
    
    // Check if lower is better for this metric
    if (isLowerBetterMetric(metric)) {
        // Low values = green, High values = red
        return colorScale(1 - normalized);
    } else {
        // High values = green, Low values = red
        return colorScale(normalized);
    }
}
```

---

## Cross-Compiler Analysis

### How It Works

```
Step 1: Detect Compilers
    │
    ├── Read Path row from CSV
    │   └── Extract compiler from path: "/spec2017/ic18/505.mcf_r" → "ic18"
    │
    └── Or user assigns compilers manually via modal

Step 2: Group Workloads by Compiler
    │
    └── {
          'ic18': ['505.mcf_r', '520.omnetpp_r', ...],
          'gcc':  ['505.mcf_r', '520.omnetpp_r', ...],
          'ic23': ['505.mcf_r', '520.omnetpp_r', ...]
        }

Step 3: Check Availability
    │
    └── For SIR and SFR benchmark sets:
        - Mark which compilers have which workloads
        - Display availability matrix

Step 4: Build Comparison Table
    │
    └── For each workload that exists in all selected compilers:
        - Get metric value from each compiler
        - Display side by side
        - Highlight differences
```

### Compiler Assignment Modal

When a CSV file doesn't have the "Path" row:

1. **Bulk Mode**: Assign compiler to range of workloads
   - "Workloads 1-23: ic18"
   - "Workloads 24-46: gcc"

2. **Individual Mode**: Assign to each workload separately
   - "505.mcf_r: ic18"
   - "520.omnetpp_r: ic18"

---

## Event Search System

### Search Flow

```
User types "L1" in search box
         │
         ▼
performEventSearch()
         │
         ├── Get all metrics from loaded files
         │
         ├── Filter by search term:
         │   "metric_L1D MPI..."  ✓ contains "L1"
         │   "metric_L2 MPI..."   ✗ doesn't contain "L1"
         │
         ├── Apply category filters (TMA, Cache, Memory, CPU, Other)
         │
         └── Display results as clickable list

User clicks a result
         │
         ▼
showMetricFromSearch(metricName)
         │
         ├── Add to selectedEventsForComparison[]
         │
         └── showEventComparisonTable()
                  │
                  └── Build table:
                      ┌─────────────┬────────┬────────┬────────┐
                      │ Event       │ WL1    │ WL2    │ WL3    │
                      ├─────────────┼────────┼────────┼────────┤
                      │ L1D MPI     │ 0.0015 │ 0.0023 │ 0.0018 │
                      │ L1D Hit Rate│ 98.2%  │ 97.1%  │ 97.8%  │
                      └─────────────┴────────┴────────┴────────┘
```

### Accumulating Events

- Each searched event adds a new ROW to the table
- Users can add up to many events
- Each row shows values for all selected workloads
- "Clear All" button removes all events
- Individual "×" buttons remove specific events

---

## Summary

The EMON Performance Analyzer follows this architecture:

```
┌──────────────────────────────────────────────────────────────┐
│                        USER INTERFACE                         │
│  (index.html + styles.css)                                   │
│  ├── File Upload Area                                        │
│  ├── Workload Selection Grid                                 │
│  ├── TMA Cards (clickable)                                   │
│  ├── Visualization Options                                   │
│  ├── Comparison Tables                                       │
│  └── Cross-Compiler Panel                                    │
└──────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│                     APPLICATION LOGIC                         │
│  (app.js)                                                    │
│  ├── File Parsing (CSV, Hopper formats)                      │
│  ├── Data Organization (workloads, metrics, compilers)       │
│  ├── Categorization (workload types, metric types)           │
│  ├── Chart Generation (Chart.js)                             │
│  ├── Table Building (comparison, heatmap)                    │
│  ├── Cross-Compiler Analysis                                 │
│  └── Event Search                                            │
└──────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│                      DATA LAYER                               │
│  ├── filesData[] - Uploaded files with parsed content        │
│  ├── selectedWorkloads[] - User's workload selection         │
│  ├── crossCompilerData - Compiler comparison data            │
│  ├── tmaSubMetrics - TMA hierarchy definitions               │
│  └── metricsDatabase.js - Metric formulas & descriptions     │
└──────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│                        SERVER                                 │
│  (server.js - Express)                                       │
│  └── Serves static files on localhost:3000                   │
└──────────────────────────────────────────────────────────────┘
```

**Key Design Principles:**

1. **No Backend Calculations**: All processing happens in the browser
2. **Raw Data Display**: Values shown exactly as they appear in CSV
3. **Category-Based Organization**: Workloads and metrics grouped logically
4. **Interactive Exploration**: Click to drill down into details
5. **Multiple Views**: Charts, tables, heatmaps for different perspectives
6. **Compiler Comparison**: Side-by-side analysis across build configurations

---

## Mathematical Calculations Logic

This section documents all the mathematical formulas, calculations, and logic used throughout the EMON Analyzer application.

---

### 1. Average Calculation (Core Formula)

The most commonly used calculation in the application - computing averages across selected workloads or metric values.

**Formula:**
$$\text{Average} = \frac{\sum_{i=1}^{n} value_i}{n}$$

**JavaScript Implementation:**
```javascript
// Used in multiple places
const average = values.reduce((a, b) => a + b, 0) / values.length;

// getAvgForSelectedWorkloads() - Average metric across selected workloads
function getAvgForSelectedWorkloads(metricName) {
    const values = selectedWorkloads.map(sw => 
        getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, metricName)
    ).filter(v => v !== null && !isNaN(v));
    
    if (values.length === 0) return 0;
    return values.reduce((a, b) => a + b, 0) / values.length;
}

// getAvg() - Average metric across all workloads in a file
const getAvg = (metricName) => {
    const values = data.metrics[metricName]?.filter(v => v !== null) || [];
    if (values.length === 0) return 0;
    return values.reduce((a, b) => a + b, 0) / values.length;
};
```

**Used In:**
- TMA card displays
- File comparison charts
- Pie/radar charts
- Cross-compiler analysis
- Summary reports

---

### 2. Heatmap Normalization (Min-Max Scaling)

Values are normalized to [0, 1] range for color mapping.

**Formula:**
$$\text{normalized} = \frac{value - min}{max - min}$$

**JavaScript Implementation:**
```javascript
function getHeatmapColorClass(value, range, metric) {
    if (range.min === range.max) return 'medium';
    
    // Normalize to 0-1 range
    const normalized = (value - range.min) / (range.max - range.min);
    
    // Map to color levels based on metric type
    const lowerIsBetter = isLowerBetterMetric(metric);
    
    if (lowerIsBetter) {
        // For CPI, latency, miss rates (lower is better)
        if (normalized <= 0.15) return 'very-low';   // Green (best)
        else if (normalized <= 0.3) return 'low';
        else if (normalized <= 0.45) return 'medium-low';
        else if (normalized <= 0.6) return 'medium';
        else if (normalized <= 0.75) return 'medium-high';
        else if (normalized <= 0.9) return 'high';
        else return 'very-high';                      // Red (worst)
    } else {
        // For IPC, bandwidth, retiring (higher is better)
        if (normalized >= 0.85) return 'very-low';   // Green (best)
        else if (normalized >= 0.7) return 'low';
        // ... inverted scale
    }
}
```

**Color Mapping:**
| Level | Normalized Range (Lower Better) | Color |
|-------|--------------------------------|-------|
| very-low | 0 - 0.15 | 🟢 Green |
| low | 0.15 - 0.30 | Light Green |
| medium-low | 0.30 - 0.45 | Yellow-Green |
| medium | 0.45 - 0.60 | 🟡 Yellow |
| medium-high | 0.60 - 0.75 | Orange |
| high | 0.75 - 0.90 | Light Red |
| very-high | 0.90 - 1.00 | 🔴 Red |

---

### 3. Metric Classification (Lower vs Higher Better)

Determines whether lower or higher values are desirable for a metric.

**JavaScript Implementation:**
```javascript
function isLowerBetterMetric(metric) {
    const lowerMetric = metric.toLowerCase();
    
    // Lower values are BETTER for these patterns
    const lowerBetterPatterns = [
        'frontend_bound',  // TMA stall category
        'backend_bound',   // TMA stall category
        'bad_speculation', // Wasted work
        'cpi',             // Cycles per instruction
        'stall',           // Pipeline stalls
        'miss',            // Cache/TLB misses
        'mispred',         // Branch mispredictions
        'latency',         // Memory latency
        'l1_miss', 'l2_miss', 'l3_miss', 'tlb_miss'
    ];
    
    // Higher values are BETTER for these patterns
    const higherBetterPatterns = [
        'retiring',    // Useful work
        'ipc',         // Instructions per cycle
        'hit',         // Cache hits
        'bandwidth',   // Memory bandwidth
        'throughput'   // Processing throughput
    ];
    
    // Check higher-better first (more specific)
    for (const pattern of higherBetterPatterns) {
        if (lowerMetric.includes(pattern)) return false;
    }
    
    for (const pattern of lowerBetterPatterns) {
        if (lowerMetric.includes(pattern)) return true;
    }
    
    return true; // Default: assume lower is better
}
```

---

### 4. EMON Metric Formulas (from metricsDatabase.js)

The `metricsDatabase.js` file contains Intel's official metric formulas. These are **informational only** - the actual metric values are pre-calculated in the CSV files.

#### 4.1 TMA Level 1 Formulas

| Metric | Formula | Events Used |
|--------|---------|-------------|
| Frontend Bound | `100 * (a/(a+b+c+d) - e/f)` | PERF_METRICS.FRONTEND_BOUND, ..., INT_MISC.UOP_DROPPING |
| Backend Bound | `100 * (a/(b+c+d+a))` | PERF_METRICS.BACKEND_BOUND, ... |
| Bad Speculation | `100 * max(1-(a+b+c), 0)` | PERF_METRICS.FRONTEND_BOUND, BACKEND_BOUND, RETIRING |
| Retiring | `100 * (a/(b+c+a+d))` | PERF_METRICS.RETIRING, ... |

#### 4.2 CPU Performance Formulas

| Metric | Formula | Description |
|--------|---------|-------------|
| CPU Frequency (GHz) | `a/b/1000000000` | Unhalted cycles ÷ TSC ÷ 1B |
| CPU Utilization % | `100*a/b` | (REF_TSC ÷ TSC) × 100 |
| CPI | `a/b` | CPU_CLK_UNHALTED.THREAD ÷ INST_RETIRED.ANY |
| IPC | `b/a` | INST_RETIRED.ANY ÷ CPU_CLK_UNHALTED.THREAD |

#### 4.3 Cache Performance Formulas

| Metric | Formula | Events |
|--------|---------|--------|
| L1D MPI | `a/b` | L1D.REPLACEMENT ÷ INST_RETIRED.ANY |
| L2 MPI | `a/b` | L2_LINES_IN.ALL ÷ INST_RETIRED.ANY |
| LLC MPI | `(a+b)/c` | (CHA_TOR_INSERTS.IA_MISS_CRD + DRD) ÷ INST_RETIRED.ANY |
| L2 Hit Rate | `a/b` | MEM_LOAD_RETIRED.L2_HIT ÷ INST_RETIRED.ANY |

#### 4.4 Memory Bandwidth Formulas

| Metric | Formula | Description |
|--------|---------|-------------|
| Memory BW Read (MB/s) | `(a+b)*64/1000000` | CAS reads × 64 bytes ÷ 1M |
| Memory BW Write (MB/s) | `(a+b)*64/1000000` | CAS writes × 64 bytes ÷ 1M |
| Memory BW Total (MB/s) | `(a+b+c+d)*64/1000000` | (reads + writes) × 64 ÷ 1M |

#### 4.5 Latency Formulas

| Metric | Formula | Unit |
|--------|---------|------|
| LLC Miss Latency | `1000000000*(a/b)/(c/(d*socket_count))` | Nanoseconds |
| Load L2 Miss Latency | `a/b * (c/d/1e9*1e9)` | Nanoseconds |

---

### 5. Value Formatting Rules

The application displays raw CSV values without additional calculations. Only decimal place formatting is applied.

**JavaScript Implementation:**
```javascript
function formatMetricValue(value, metricName) {
    if (value === null || value === undefined || isNaN(value)) return 'N/A';
    
    const numValue = parseFloat(value);
    
    // Format based on magnitude
    if (Number.isInteger(numValue)) {
        return numValue.toString();           // 42 → "42"
    } else if (Math.abs(numValue) >= 1000) {
        return numValue.toFixed(2);           // 1234.567 → "1234.57"
    } else if (Math.abs(numValue) >= 1) {
        return numValue.toFixed(4);           // 15.234567 → "15.2346"
    } else if (Math.abs(numValue) >= 0.0001) {
        return numValue.toFixed(6);           // 0.001234 → "0.001234"
    } else if (numValue === 0) {
        return '0';
    } else {
        return numValue.toExponential(4);     // 0.0000001 → "1.0000e-7"
    }
}
```

**Formatting Rules Table:**
| Value Range | Decimal Places | Example |
|-------------|---------------|---------|
| Integer | 0 | 42 → "42" |
| ≥ 1000 | 2 | 1234.567 → "1234.57" |
| ≥ 1 | 4 | 15.234567 → "15.2346" |
| ≥ 0.0001 | 6 | 0.001234 → "0.001234" |
| = 0 | 0 | 0 → "0" |
| < 0.0001 | Scientific | 0.0000001 → "1.0000e-7" |

**Important:** Percentage values in CSV (e.g., `metric_TMA_Frontend_Bound(%)` = 15.23) are displayed as-is (15.2300), NOT multiplied by 100.

---

### 6. Hopper Format Aggregation

When parsing Hopper format files with multiple rows per workload, values are averaged.

**JavaScript Implementation:**
```javascript
// Collect all values for a workload/metric combination
entry.metricValues[metricName].push(val);

// When building output, average all collected values
data.metrics[metricName] = workloadEntries.map(entry => {
    const values = entry.metricValues[metricName];
    if (!values || values.length === 0) return null;
    
    // Return average of all values for this workload/metric
    return values.reduce((a, b) => a + b, 0) / values.length;
});
```

---

### 7. Min/Max Range Calculation

Used for heatmap color scaling and value normalization.

**JavaScript Implementation:**
```javascript
// Calculate min/max for each metric across selected workloads
const metricRanges = {};
metrics.forEach(metric => {
    let min = Infinity;
    let max = -Infinity;
    
    selectedWorkloads.forEach(sw => {
        const value = getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, metric);
        if (value !== null && !isNaN(value)) {
            min = Math.min(min, value);
            max = Math.max(max, value);
        }
    });
    
    metricRanges[metric] = { min, max };
});
```

---

### 8. Chart Value Rounding

For chart display, values are rounded to 2 decimal places.

```javascript
// In chart data preparation
data.push(value !== null && !isNaN(value) ? parseFloat(value.toFixed(2)) : null);
```

---

### 9. Cross-Compiler Comparison Calculations

When comparing workloads across compilers:

```javascript
// Group workloads by compiler
const compilerGroups = {
    'ic18': workloads.filter(w => w.compiler === 'ic18'),
    'gcc': workloads.filter(w => w.compiler === 'gcc'),
    'ic23': workloads.filter(w => w.compiler === 'ic23')
};

// Calculate average for each metric per compiler
compilerGroups.forEach((workloads, compiler) => {
    const avg = workloads
        .map(w => getMetricValue(w, metricName))
        .filter(v => !isNaN(v))
        .reduce((a, b) => a + b, 0) / workloads.length;
});
```

---

### 10. Summary Statistics

The summary report calculates these statistics:

**TMA Distribution:**
```javascript
const frontend = getAvgForSelectedWorkloads('metric_TMA_Frontend_Bound(%)');
const badSpec = getAvgForSelectedWorkloads('metric_TMA_Bad_Speculation(%)');
const backend = getAvgForSelectedWorkloads('metric_TMA_Backend_Bound(%)');
const retiring = getAvgForSelectedWorkloads('metric_TMA_Retiring(%)');
```

**Bottleneck Identification:**
```javascript
const backendBound = parseFloat(summary.tmaAnalysis.Backend_Bound?.average || 0);
const frontendBound = parseFloat(summary.tmaAnalysis.Frontend_Bound?.average || 0);
const badSpec = parseFloat(summary.tmaAnalysis.Bad_Speculation?.average || 0);
const retiring = parseFloat(summary.tmaAnalysis.Retiring?.average || 0);

// Highest value indicates primary bottleneck
const max = Math.max(backendBound, frontendBound, badSpec);
if (backendBound === max) primaryBottleneck = 'Backend';
else if (frontendBound === max) primaryBottleneck = 'Frontend';
else primaryBottleneck = 'Bad Speculation';
```

---

### Calculation Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     RAW CSV DATA                            │
│  metric_TMA_Frontend_Bound(%) = [15.2, 18.5, 12.3, ...]    │
└─────────────────────────────────┬───────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────┐
│              getMetricValueForWorkload()                     │
│  Returns single value: 15.2 for workload[0]                 │
└─────────────────────────────────┬───────────────────────────┘
                                  │
        ┌─────────────────────────┼─────────────────────────┐
        ▼                         ▼                         ▼
┌───────────────┐       ┌───────────────┐       ┌───────────────┐
│  formatValue  │       │   getAvg()    │       │ normalization │
│  15.2 → 15.20 │       │ [15,18,12]    │       │ (v-min)/(max) │
│               │       │ → avg=15.17   │       │ → 0.45        │
└───────┬───────┘       └───────┬───────┘       └───────┬───────┘
        │                       │                       │
        ▼                       ▼                       ▼
┌───────────────┐       ┌───────────────┐       ┌───────────────┐
│   Table       │       │   Charts      │       │   Heatmap     │
│   Display     │       │   Bar/Pie     │       │   Colors      │
└───────────────┘       └───────────────┘       └───────────────┘
```

---

## Workload Categories & EMON Event Separation

This section documents all workload categories and how EMON events/metrics are organized and separated.

---

### Part 1: Workload Categories

Workloads are categorized based on their prefix patterns, Hopper format patterns, or compiler assignment.

#### 1.1 Complete Workload Categories Table

| Category | Prefixes (Standard Format) | Hopper Patterns | Color | Short Label |
|----------|---------------------------|-----------------|-------|-------------|
| **MLC Bandwidth** | `R_`, `W2_`, `W3_`, `W5_`, `W6_`, `W7_`, `W8_`, `W9_`, `W10_`, `W11_` | `LoadedLatency_bw_l3`, `c2m_bw_lat_bw_R`, `c2m_bw_lat_bw_W*` | 🔵 Intel Blue | B/W |
| **MLC Latency** | `ddr_latency_`, `ddr_latency_random_`, `latency_l3_`, `latency_L3_`, `local_c2c_l2_hitm_`, `local_c2c_l2_hite_` | `IdleLatency_*`, `C2CLatency_*`, `Core2mem_IdleLatency_*` | 🔴 Red | Lat |
| **Inst Latency** | *(none)* | `InstLatency_latency_L1`, `InstLatency_latency_L2`, `Core2mem_InstLatency_*` | 🟠 Orange-Yellow | Lat |
| **AIGEMM** | `AIGEMM_`, `ServerAIGEMM_` | `ServerAIGEMM`, `TMUL_AI_BGEMM_AMX` | 🟣 Deep Purple | AIGEMM |
| **SpecJBB** | `Specjbb2015_`, `specjbb2015_`, `SPECjbb2015_` | `ServerSpecjbb_specjbb2015`, `ServerSpecjbb` | 🟢 Green | SpecJBB |
| **Stream** | `StreamOMP_AVX2_`, `streamomp_avx2_`, `Stream_`, `STREAM_` | `ServerStreamOMP_StreamOMP_AVX2`, `ServerStreamOMP` | 🟡 Yellow | Stream |
| **GEMM** | `MKL_DGEMM_OMP_`, `mkl_dgemm_omp_`, `DGEMM_`, `dgemm_` | `ServerGEMM_MKL_DGEMM_OMP`, `ServerGEMM` | 🟣 Purple | GEMM |
| **SPEC CPU** | *(compiler-based)* | `ServerCPU2017gcc818`, `ServerCPU2017ic18`, `ServerCPU2017ic23`, `ServerCPU2017gcc` | 🔵 Light Blue | IC18/GCC/IC23 |
| **Linpack** | `Linpack_`, `linpack_`, `HPL_` | `ServerLinpack_Linpack_Xeon`, `ServerLinpack` | 🟧 Orange | LINPACK |
| **Other** | *(no match)* | *(no match)* | ⚪ Gray | N/A |

---

#### 1.2 SPEC CPU Workload Classification

SPEC CPU workloads are further classified into **SIR (Integer Rate)** and **SFR (Floating Point Rate)**:

**SIR (SPEC Integer Rate) Workloads:**
```
500.perlbench_r    502.gcc_r         505.mcf_r
520.omnetpp_r      523.xalancbmk_r   525.x264_r
531.deepsjeng_r    541.leela_r       548.exchange2_r
557.xz_r
```

**SFR (SPEC Floating Point Rate) Workloads:**
```
503.bwaves_r       507.cactuBSSN_r   508.namd_r
510.parest_r       511.povray_r      519.lbm_r
521.wrf_r          526.blender_r     527.cam4_r
538.imagick_r      544.nab_r         549.fotonik3d_r
554.roms_r
```

---

#### 1.3 Category Detection Logic

```javascript
function getWorkloadCategory(workloadName, compiler = null) {
    // Step 1: Clean workload name (remove leading numbers: "1-R_" → "R_")
    const cleanName = workloadName.replace(/^\d+-/, '');
    
    // Step 2: Check prefix-based categories (non-SPEC CPU)
    for (const [categoryName, categoryData] of Object.entries(workloadCategories)) {
        if (categoryName === 'SPEC CPU') continue;
        
        // Check standard prefixes (exact prefix match)
        for (const prefix of categoryData.prefixes) {
            if (cleanName.toLowerCase().startsWith(prefix.toLowerCase())) {
                return categoryName;  // e.g., "MLC Bandwidth"
            }
        }
        
        // Check Hopper patterns (substring match)
        for (const pattern of categoryData.hopperPatterns) {
            if (workloadName.toLowerCase().includes(pattern.toLowerCase())) {
                return categoryName;
            }
        }
    }
    
    // Step 3: Check SPEC CPU by compiler
    if (compiler && ['ic18', 'ic23', 'gcc'].includes(compiler.toLowerCase())) {
        return 'SPEC CPU';
    }
    
    // Step 4: Check SPEC CPU by Hopper patterns
    for (const pattern of specCpuHopperPatterns) {
        if (workloadName.includes(pattern)) {
            return 'SPEC CPU';
        }
    }
    
    return null;  // Uncategorized
}
```

---

### Part 2: EMON Event Categories

EMON metrics are organized into categories for filtering and display.

#### 2.1 Event Categories Table

| Category ID | Name | Icon | Description | Keywords for Matching |
|------------|------|------|-------------|----------------------|
| `tma` | TMA Analysis | 🎯 | Top-down Microarchitecture Analysis metrics | `TMA_`, `Frontend_Bound`, `Backend_Bound`, `Bad_Speculation`, `Retiring` |
| `memory` | Memory Bandwidth | 📊 | Memory read/write bandwidth, DDR metrics | `memory bandwidth`, `DDR`, `memory avg entries`, `WPQ`, `RPQ` |
| `cache` | Cache Performance | 💾 | L1, L2, L3 cache hit/miss rates | `L1D`, `L2`, `LLC`, `cache`, `MPI`, `demand data read` |
| `latency` | Memory Latency | 🕐 | Memory access latencies | `latency`, `Latency`, `(ns)`, `miss latency`, `ORO` |
| `tlb` | TLB Performance | 📑 | Translation Lookaside Buffer metrics | `ITLB`, `DTLB`, `STLB`, `TLB`, `page walk` |
| `cpu` | CPU Metrics | ⚡ | Frequency, CPI/IPC, branch prediction | `CPU`, `frequency`, `CPI`, `IPC`, `utilization`, `branch mispredict` |
| `power` | Power & Energy | 🔋 | Power consumption metrics | `power`, `watts`, `DRAM power`, `package power` |
| `uncore` | Uncore/CHA | 🔗 | Caching and Home Agent metrics | `CHA`, `SF `, `TOR`, `OSB`, `snoop filter`, `directory` |
| `interconnect` | Interconnect | 🌐 | UPI, cross-socket communication | `HA `, `UPI`, `B2CMI`, `XPT`, `M3UPI` |
| `prefetch` | Prefetching | 🔄 | Hardware prefetch effectiveness | `prefetch`, `Prefetch`, `XPT prefetch` |

---

#### 2.2 Metrics Per Category

**TMA Analysis (`tma`):**
```
metric_TMA_Frontend_Bound(%)
metric_TMA_Bad_Speculation(%)
metric_TMA_Backend_Bound(%)
metric_TMA_Retiring(%)
metric_TMA_..Fetch_Latency(%)
metric_TMA_..Fetch_Bandwidth(%)
metric_TMA_..Branch_Mispredicts(%)
metric_TMA_..Machine_Clears(%)
metric_TMA_..Memory_Bound(%)
metric_TMA_..Core_Bound(%)
metric_TMA_....L1_Bound(%)
metric_TMA_....L2_Bound(%)
metric_TMA_....L3_Bound(%)
metric_TMA_....Store_Bound(%)
metric_TMA_....MEM_Bandwidth(%)
metric_TMA_....MEM_Latency(%)
```

**Memory Bandwidth (`memory`):**
```
metric_memory bandwidth read (MB/sec)
metric_memory bandwidth write (MB/sec)
metric_memory bandwidth total (MB/sec)
metric_DDR data rate (MT/sec)
metric_memory avg entries in RPQ
metric_memory avg entries in WPQ
metric_memory RPQ PCH0 read latency (ns)
metric_memory RPQ PCH1 read latency (ns)
metric_DRAM power (watts)
```

**Cache Performance (`cache`):**
```
metric_L1D MPI (includes data+rfo w/ prefetches)
metric_L2 MPI (includes code+data+rfo w/ prefetches)
metric_LLC MPI (includes code+data+rfo w/ prefetches)
metric_L1D demand data read hits per instr
metric_L2 demand data read hits per instr
metric_L2 demand data read MPI
metric_LLC data read MPI (demand+prefetch)
metric_Average LLC demand data read miss latency (in ns)
metric_Load_L2_Miss_Latency_using_ORO_events(ns)
metric_Load_L3_Miss_Latency_using_ORO_events(ns)
```

**CPU Metrics (`cpu`):**
```
metric_CPU operating frequency (in GHz)
metric_CPU utilization %
metric_CPU utilization% in kernel mode
metric_CPI
metric_TMA_Info_Core_CoreIPC
metric_core c6 residency %
metric_branch mispredict ratio
metric_loads per instr
metric_stores per instr
```

**Power (`power`):**
```
metric_package power (watts)
metric_DRAM power (watts)
```

---

#### 2.3 TMA Hierarchy (Sub-Metrics)

The TMA (Top-down Microarchitecture Analysis) has a hierarchical structure:

```
Level 1 (TMA Root):
├── Frontend_Bound (%)
│   ├── Level 2: Fetch_Latency (%)
│   │   ├── Level 3: ICache_Misses (%)
│   │   ├── Level 3: ITLB_Misses (%)
│   │   ├── Level 3: Branch_Resteers (%)
│   │   │   ├── Level 4: Mispredicts_Resteers (%)
│   │   │   └── Level 4: Clears_Resteers (%)
│   │   ├── Level 3: MS_Switches (%)
│   │   └── Level 3: LCP (%)
│   └── Level 2: Fetch_Bandwidth (%)
│       ├── Level 3: MITE (%)
│       ├── Level 3: DSB (%)
│       └── Level 3: LSD (%)
│
├── Bad_Speculation (%)
│   ├── Level 2: Branch_Mispredicts (%)
│   └── Level 2: Machine_Clears (%)
│
├── Backend_Bound (%)
│   ├── Level 2: Memory_Bound (%)
│   │   ├── Level 3: L1_Bound (%)
│   │   ├── Level 3: L2_Bound (%)
│   │   ├── Level 3: L3_Bound (%)
│   │   ├── Level 3: Store_Bound (%)
│   │   ├── Level 3: MEM_Bandwidth (%)
│   │   └── Level 3: MEM_Latency (%)
│   └── Level 2: Core_Bound (%)
│       ├── Level 3: Divider (%)
│       ├── Level 3: Ports_Utilization (%)
│       └── Level 3: Serializing_Operations (%)
│
└── Retiring (%)
    ├── Level 2: Light_Operations (%)
    │   ├── Level 3: FP_Arith (%)
    │   ├── Level 3: Memory_Operations (%)
    │   ├── Level 3: Branch_Instructions (%)
    │   └── Level 3: Nop_Instructions (%)
    └── Level 2: Heavy_Operations (%)
        ├── Level 3: Few_Uops_Instructions (%)
        ├── Level 3: Microcode_Sequencer (%)
        └── Level 3: AVX_Assists (%)
```

---

#### 2.4 Metric Naming Convention

EMON metric names follow a specific pattern:

```
metric_[CATEGORY]_[SUBCATEGORY]_...[DETAIL]([UNIT])

Examples:
├── metric_TMA_Frontend_Bound(%)           → TMA Level 1
├── metric_TMA_..Fetch_Latency(%)          → TMA Level 2 (2 dots)
├── metric_TMA_....ICache_Misses(%)        → TMA Level 3 (4 dots)
├── metric_TMA_......Mispredicts_Resteers(%) → TMA Level 4 (6 dots)
├── metric_L1D MPI                         → Cache metric
├── metric_memory bandwidth total (MB/sec) → Memory metric
└── metric_CPU operating frequency (in GHz) → CPU metric
```

**Dot Notation for TMA Levels:**
| Prefix | Level | Description |
|--------|-------|-------------|
| `metric_TMA_` | 1 | Root categories |
| `metric_TMA_..` | 2 | First-level breakdown |
| `metric_TMA_....` | 3 | Second-level breakdown |
| `metric_TMA_......` | 4 | Third-level breakdown |
| `metric_TMA_........` | 5 | Detailed metrics |

---

#### 2.5 Event Category Detection Logic

```javascript
function getMetricCategory(metricName) {
    const lowerMetric = metricName.toLowerCase();
    
    // Check each category's keywords
    for (const [categoryId, categoryData] of Object.entries(emonEventCategories)) {
        for (const keyword of categoryData.keywords) {
            if (lowerMetric.includes(keyword.toLowerCase())) {
                return categoryId;  // e.g., 'tma', 'memory', 'cache'
            }
        }
    }
    
    return 'other';  // Uncategorized
}

// Usage in filtering:
function getMetricsForCategory(category) {
    const metrics = new Set();
    
    filesData.forEach(file => {
        Object.keys(file.parsed.metrics).forEach(metric => {
            if (getMetricCategory(metric) === category) {
                metrics.add(metric);
            }
        });
    });
    
    return Array.from(metrics);
}
```

---

### Part 3: Cross-Compiler Analysis Metrics

For cross-compiler comparison, specific TMA metrics are used:

| Metric Key | Display Name | Category |
|------------|--------------|----------|
| `metric_TMA_Frontend_Bound(%)` | Frontend Bound | frontend |
| `metric_TMA_Backend_Bound(%)` | Backend Bound | backend |
| `metric_TMA_Retiring(%)` | Retiring | retiring |
| `metric_TMA_Bad_Speculation(%)` | Bad Speculation | badspec |
| `metric_TMA_..Core_Bound(%)` | Core Bound | backend |
| `metric_TMA_..Memory_Bound(%)` | Memory Bound | backend |

---

### Category Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    WORKLOAD NAME                             │
│                  e.g., "R_" or "503.bwaves_r"               │
└─────────────────────────────────┬───────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────┐
│               getWorkloadCategory()                          │
│  ├── Check prefix (R_ → MLC Bandwidth)                      │
│  ├── Check Hopper patterns                                  │
│  ├── Check compiler (ic18 → SPEC CPU)                       │
│  └── Return category name or null                           │
└─────────────────────────────────┬───────────────────────────┘
                                  │
        ┌─────────────────────────┴─────────────────────────┐
        ▼                                                   ▼
┌───────────────────┐                           ┌───────────────────┐
│  Workload Box     │                           │  Legend Badge     │
│  Color = Blue     │                           │  "B/W" label      │
│  Border = Intel   │                           │  Intel Blue       │
└───────────────────┘                           └───────────────────┘


┌─────────────────────────────────────────────────────────────┐
│                    METRIC NAME                               │
│       e.g., "metric_TMA_Frontend_Bound(%)"                  │
└─────────────────────────────────┬───────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────┐
│                getMetricCategory()                           │
│  ├── Check for "TMA_" → tma                                 │
│  ├── Check for "memory bandwidth" → memory                  │
│  ├── Check for "L1D", "L2", "LLC" → cache                  │
│  ├── Check for "latency" → latency                         │
│  └── Return category ID                                     │
└─────────────────────────────────┬───────────────────────────┘
                                  │
        ┌─────────────────────────┴─────────────────────────┐
        ▼                                                   ▼
┌───────────────────┐                           ┌───────────────────┐
│  Category Filter  │                           │  Display Section  │
│  [✓] TMA Analysis │                           │  🎯 TMA Analysis  │
│  [ ] Memory       │                           │  Show TMA cards   │
└───────────────────┘                           └───────────────────┘
```

---

## Data Files in Emon_Analysis Folder

The `Emon_analysis` folder contains several data files that can be loaded into the analyzer. Here's a detailed breakdown of each file and how the application uses them:

### Available Data Files

| File Name | Type | Workloads | Has Path Row | Compilers Detected |
|-----------|------|-----------|--------------|-------------------|
| `fullresults.csv` | CSV | 48 | ✅ Yes | ic18, gcc, ic23, linpack |
| `fullresults_C29_U23.csv` | CSV | 49 | ✅ Yes | ic18, gcc, ic23, linpack, GEMM |
| `fullresults_lat_bw.csv` | CSV | 15 | ✅ Yes | None (MLC benchmarks) |
| `fullresults_withoutcompilers.csv` | CSV | 48 | ❌ No | Requires manual assignment |
| `fullresults_all_hopper.xlsx` | Excel | Variable | Hopper format | Auto-detected |
| `fullresults_quad.xlsx` | Excel | Variable | - | - |
| `fullresults_snc.xlsx` | Excel | Variable | - | - |
| `Benchmark_analysis.xlsx` | Excel | Variable | - | - |

---

### Detailed File Breakdown

#### 1. fullresults.csv
**Description:** Main SPEC CPU2017 benchmark results with three compilers.

**Structure:**
```
Row 1: _tests     | 1-503.bwaves_r_ | 2-507.cactuBSSN_r_ | ... (48 workloads)
Row 2: id         | CT_ServerEmon_Thor | ...
Row 3: Path       | ServerCPU2017ic18_Config=... | ServerCPU2017gcc_Config=... | ...
Row 4+: metric_*  | value | value | value | ...
```

**Workload Breakdown:**
- **Columns 1-13 (ic18):** SFR workloads - 503.bwaves_r, 507.cactuBSSN_r, 508.namd_r, 510.parest_r, 511.povray_r, 519.lbm_r, 521.wrf_r, 526.blender_r, 527.cam4_r, 538.imagick_r, 544.nab_r, 549.fotonik3d_r, 554.roms_r
- **Columns 14-23 (gcc):** SIR workloads - 500.perlbench_r, 502.gcc_r, 505.mcf_r, 520.omnetpp_r, 523.xalancbmk_r, 525.x264_r, 531.deepsjeng_r, 541.leela_r, 548.exchange2_r, 557.xz_r
- **Columns 24-46 (ic23):** SIR + SFR workloads
- **Columns 47-48 (linpack):** Linpack_Xeon benchmarks

**How Compilers Are Detected:**
```
Path row contains: "ServerCPU2017ic18_Config=ic18.0-lin-core-avx2-rate..."
                          ↓
                   detectCompiler() extracts "ic18"
```

---

#### 2. fullresults_C29_U23.csv
**Description:** Extended SPEC CPU2017 results with additional GEMM benchmark.

**Workload Count:** 49 (same as fullresults.csv + MKL_DGEMM_OMP)

**Additional Workload:**
- Column 49: `MKL_DGEMM_OMP_` (Matrix multiplication benchmark)

**Compiler Distribution:**
- ic18: Workloads 1-13 (SFR)
- gcc: Workloads 14-23 (SIR)
- ic23: Workloads 24-46 (SIR + SFR)
- linpack: Workloads 47-48
- GEMM: Workload 49

---

#### 3. fullresults_lat_bw.csv
**Description:** Memory latency and bandwidth benchmarks using MLC (Memory Latency Checker) tool.

**Workloads (15 total):**
```
1. latency_L3_          → MLC Latency category
2. ddr_latency_         → MLC Latency category
3. ddr_latency_random_  → MLC Latency category
4. local_c2c_l2_hitm_   → MLC Latency category
5. local_c2c_l2_hite_   → MLC Latency category
6. R_                   → MLC Bandwidth (Read)
7. W2_                  → MLC Bandwidth (Write pattern 2)
8. W3_                  → MLC Bandwidth (Write pattern 3)
9. W5_                  → MLC Bandwidth
10. W6_                 → MLC Bandwidth
11. W7_                 → MLC Bandwidth
12. W8_                 → MLC Bandwidth
13. W9_                 → MLC Bandwidth
14. W10_                → MLC Bandwidth
15. W11_                → MLC Bandwidth
```

**Path Row Values:**
```
Core2mem_IdleLatency_0   → Latency tests
Core2mem_C2CLatency_1    → Cache-to-cache latency
Core2mem_BWLocal_2       → Bandwidth tests
```

**Categorization Logic:**
```javascript
// In getWorkloadCategory()
if (workloadName.startsWith('R_'))  → 'MLC Bandwidth'
if (workloadName.startsWith('W2_')) → 'MLC Bandwidth'
if (workloadName.startsWith('ddr_latency_')) → 'MLC Latency'
if (workloadName.startsWith('latency_l3_'))  → 'MLC Latency'
```

---

#### 4. fullresults_withoutcompilers.csv
**Description:** Same data as fullresults.csv but WITHOUT the Path row.

**Key Difference:**
```
Standard file:              File without Path:
─────────────              ──────────────────
Row 1: _tests              Row 1: _tests
Row 2: id                  Row 2: id
Row 3: Path   ← EXISTS     Row 3: EDP   ← NO PATH ROW!
Row 4: EDP                 Row 4: metric_*
Row 5: metric_*
```

**How Application Handles This:**
1. Parser detects missing "Path" row
2. Sets `data.hasPath = false`
3. Initializes all compilers as `'unknown'`
4. Detects SPEC workloads from names (503.bwaves_r, 505.mcf_r, etc.)
5. If SPEC workloads found, sets `pendingCompilerAssignment = true`
6. User must manually assign compilers via the "Configure Compilers" modal

**Manual Assignment Process:**
```
┌───────────────────────────────────────────────────────────┐
│  Compiler Assignment Modal                                 │
├───────────────────────────────────────────────────────────┤
│  Bulk Mode:                                               │
│    Workloads 1-13:  [ic18 ▼]                             │
│    Workloads 14-23: [gcc  ▼]                             │
│    Workloads 24-46: [ic23 ▼]                             │
│                                                           │
│  Individual Mode:                                         │
│    503.bwaves_r  [ic18 ▼]                                │
│    507.cactuBSSN_r [ic18 ▼]                              │
│    ...                                                    │
└───────────────────────────────────────────────────────────┘
```

---

#### 5. Hopper Format Files (Excel)

**Files:** `fullresults_all_hopper.xlsx`, `fullresults_quad.xlsx`, `fullresults_snc.xlsx`

**Format Difference:**
```
Standard CSV (Column-based):
┌────────────┬──────────┬──────────┬──────────┐
│ _tests     │ WL1      │ WL2      │ WL3      │
├────────────┼──────────┼──────────┼──────────┤
│ metric_CPI │ 0.5      │ 0.8      │ 0.6      │
│ metric_IPC │ 2.0      │ 1.25     │ 1.67     │
└────────────┴──────────┴──────────┴──────────┘

Hopper Format (Row-based):
┌──────────────┬────────────┬───────────┬────────────┬────────────┐
│ Configuration│ Workload   │ Subworkload│ metric_CPI│ metric_IPC │
├──────────────┼────────────┼───────────┼────────────┼────────────┤
│ Config1      │ ServerGEMM │ DGEMM     │ 0.5        │ 2.0        │
│ Config1      │ ServerGEMM │ SGEMM     │ 0.8        │ 1.25       │
│ Config2      │ ServerMLC  │ latency   │ 0.6        │ 1.67       │
└──────────────┴────────────┴───────────┴────────────┴────────────┘
```

**How Hopper Format is Detected:**
```javascript
// In processFileContent()
const headers = lines[0].split(',');
const hasWorkloadCol = headers.some(h => h.toLowerCase() === 'workload');

if (hasWorkloadCol) {
    // It's Hopper format
    return parseHopperFormat(lines, headers);
} else {
    // It's standard CSV format
    return parseCSV(content);
}
```

**Workload Name Construction (Hopper):**
```javascript
// Combines Workload + Subworkload + Traffic Type
workloadName = `${workload}_${subworkload}_${trafficType}`;

// Example:
// Workload: "ServerGEMM", Subworkload: "DGEMM" → "ServerGEMM_DGEMM"
// Workload: "c2m_bw_lat", Parameters: "-R" → "c2m_bw_lat_bw_R"
```

---

### Reference Files (Not Loaded by Application)

| File | Purpose |
|------|---------|
| `metrics.xml` | Intel EMON metric definitions (source for metricsDatabase.js) |
| `TMA Analysis.md` | Documentation on TMA methodology |
| `TMA analysis_file.docx` | Word document with TMA analysis |
| `Granite Rapids-D Platform*.xlsx` | Platform-specific performance monitoring info |
| `Lion Cove*.pdf` | Intel P-Core architecture documentation |

---

### How Data Selection Works

#### Step 1: File Upload
```javascript
handleFiles(files) {
    for (file of files) {
        // Read file content
        const content = await readFile(file);
        
        // Process and store
        processFileContent(content, file.name);
    }
}
```

#### Step 2: Format Detection & Parsing
```javascript
processFileContent(content, filename) {
    const lines = content.split('\n');
    const headers = parseCSVLine(lines[0]);
    
    // Check for Hopper format
    if (headers.includes('Workload')) {
        parsed = parseHopperFormat(lines, headers);
    } else {
        parsed = parseCSV(content);
    }
    
    // Store in global array
    filesData.push({
        name: filename,
        content: content,
        parsed: parsed
    });
}
```

#### Step 3: Data Extraction from CSV
```javascript
parseCSV(content) {
    data = { workloads: [], metrics: {}, compilers: [] };
    
    for (line of lines) {
        rowName = values[0];
        
        // First row: workload names
        if (rowName === '_tests') {
            data.workloads = values.slice(1);
        }
        
        // Path row: compiler detection
        if (rowName === 'Path') {
            data.paths = values.slice(1);
            data.compilers = data.paths.map(detectCompiler);
        }
        
        // Metric rows: numeric data
        if (rowName.startsWith('metric_')) {
            data.metrics[rowName] = values.slice(1).map(parseFloat);
        }
    }
    
    return data;
}
```

#### Step 4: Workload Selection by User
```javascript
// User clicks on workloads in the grid
toggleWorkloadSelection(fileIndex, workloadIndex) {
    selectedWorkloads.push({
        fileIndex: fileIndex,
        workloadIndex: workloadIndex,
        workloadName: filesData[fileIndex].parsed.workloads[workloadIndex],
        compiler: filesData[fileIndex].parsed.compilers[workloadIndex]
    });
}
```

#### Step 5: Data Retrieval for Display
```javascript
// When displaying a metric value
getMetricValueForWorkload(fileIndex, workloadIndex, metricKey) {
    return filesData[fileIndex].parsed.metrics[metricKey][workloadIndex];
}

// Example:
// getMetricValueForWorkload(0, 5, 'metric_TMA_Frontend_Bound(%)')
// → Returns Frontend Bound % for workload 6 in file 1
```

---

### Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    DATA FILES                                    │
│  fullresults.csv, fullresults_lat_bw.csv, etc.                  │
└─────────────────────────────────┬───────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                    FILE UPLOAD                                   │
│  User drags file → handleFiles() → processFileContent()         │
└─────────────────────────────────┬───────────────────────────────┘
                                  │
                    ┌─────────────┴─────────────┐
                    ▼                           ▼
        ┌───────────────────┐       ┌───────────────────┐
        │   Standard CSV    │       │   Hopper Format   │
        │   parseCSV()      │       │ parseHopperFormat│
        └─────────┬─────────┘       └─────────┬─────────┘
                  │                           │
                  └─────────────┬─────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                    filesData[] Array                             │
│  [{name, content, parsed: {workloads, metrics, compilers}}]     │
└─────────────────────────────────┬───────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                    WORKLOAD SELECTION                            │
│  User selects workloads → selectedWorkloads[]                   │
└─────────────────────────────────┬───────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                    DATA DISPLAY                                  │
│  ├── TMA Cards: getAvgForSelectedWorkloads()                    │
│  ├── Charts: createTMAChart(), createCacheChart()               │
│  ├── Tables: generateTMAComparisonTable()                       │
│  ├── Heatmap: updateHeatmap()                                   │
│  └── Cross-Compiler: runCrossCompilerAnalysis()                 │
└─────────────────────────────────────────────────────────────────┘
```

---

### Value Display: Raw vs Calculated

**Important:** The application displays raw values from CSV without modifications.

```javascript
// In formatMetricValue()
function formatMetricValue(value, metricName) {
    // NO multiplication by 100 for percentages
    // NO conversion to K/M for large numbers
    // Just formatting decimal places
    
    if (Number.isInteger(numValue)) {
        return numValue.toString();
    } else if (Math.abs(numValue) >= 1000) {
        return numValue.toFixed(2);
    } else {
        return numValue.toFixed(4);
    }
}
```

**Example:**
```
CSV contains: metric_TMA_Frontend_Bound(%) = 15.234567
Displayed as: 15.2346 (not 1523.46% or 15.23%)
```

---

*Document generated for EMON Performance Analyzer v3*
