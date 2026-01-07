# EMON Performance Analyzer - Technical Documentation

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [File Structure](#file-structure)
4. [New Features](#new-features)
5. [Data Structures](#data-structures)
6. [Core Modules](#core-modules)
7. [Function Reference](#function-reference)
8. [User Interface Components](#user-interface-components)
9. [Workflow](#workflow)
10. [Styling Guide](#styling-guide)

---

## Overview

The EMON Performance Analyzer is a web-based tool for analyzing Intel® Event Monitor (EMON) data collected from CPU performance profiling sessions. It provides:

- **CSV & Excel File Parsing**: Upload and parse EMON output files in CSV or Excel (.xlsx, .xls) formats
- **TMA Analysis**: Top-down Microarchitecture Analysis visualization
- **Multi-file Comparison**: Compare metrics across different files/workloads
- **Cross-Compiler Analysis**: Compare SPEC CPU2017 benchmarks across different compilers (ic18, gcc, ic23)
- **Interactive Visualizations**: Charts and tables for performance data
- **Custom Visualization Builder**: Create custom charts by selecting any metrics
- **Heatmap View**: Visual grid-based comparison of metrics across workloads
- **Theme Support**: Dark and light theme with persistence
- **PDF Export**: Comprehensive reports with auto-generated charts
- **Chart Downloads**: Export charts in PNG, JPG, and SVG formats
- **Enhanced Tooltips**: Hover over chart elements to see full workload and file names

---


## New Features

### ℹ️ Metric Formula & Description Tooltips

**What it is:**
Every metric in the UI now has a blue ℹ️ info icon. Clicking it opens a tooltip showing:
- The **exact formula** (in readable math notation)
- A detailed **description**
- The **hardware events** (PMU counters) used

**How it works:**
- Powered by `metricsDatabase.js` (100+ metrics, formulas, events, descriptions)
- Used by all table generators via `createMetricCellHTML()`
- Tooltip is styled for both dark/light themes
- Works in: TMA tables, category tables, heatmap, and more

**Key functions:**
- `showMetricTooltip(metricName, event)` — shows the tooltip
- `hideMetricTooltip()` — hides the tooltip
- `createMetricCellHTML(metric, displayName)` — generates metric cell with info icon
- `getMetricInfo(metricName)` — fetches formula/description/events from database

**User Experience:**
- Click ℹ️ to see formula, description, and events for any metric
- Tooltip auto-positions to avoid going off-screen
- Keyboard and mouse accessible

### 🎨 Dark/Light Theme Toggle

The application supports both dark and light themes with seamless switching.

**Key Functions:**
- `toggleTheme()` - Switches between dark and light themes
- `initializeTheme()` - Loads saved theme preference from localStorage
- `updateChartsForTheme()` - Updates Chart.js defaults for the active theme

**CSS Variables Used:**
```css
/* Dark theme (default) */
--bg-primary: #0d1117;
--bg-secondary: #161b22;
--text-primary: #e6edf3;
--text-secondary: #8b949e;

/* Light theme */
body.light-theme {
    --bg-primary: #ffffff;
    --bg-secondary: #f6f8fa;
    --text-primary: #24292f;
    --text-secondary: #57606a;
}
```

### 🔥 Heatmap View

Visual heatmap for comparing metrics across all selected workloads.

**Key Functions:**
- `showHeatmap()` - Shows the heatmap panel and hides chart container
- `closeHeatmap()` - Closes heatmap and restores chart container
- `updateHeatmap()` - Rebuilds heatmap based on selected category
- `getMetricsForHeatmap(category)` - Returns metric list for the selected category
- `buildHeatmapTableDirect(metrics, category)` - Generates the HTML table with color-coded cells
- `formatHeatmapValue(value)` - Formats numeric values for display

**Available Categories:**
- `all` - All available metrics
- `tma` - TMA Level 1 metrics (Frontend, Backend, Bad Spec, Retiring)
- `tma-frontend` - Frontend Bound sub-metrics
- `tma-backend` - Backend Bound sub-metrics
- `tma-badspec` - Bad Speculation sub-metrics
- `tma-retiring` - Retiring sub-metrics
- `cache` - Cache metrics (L1, L2, LLC MPI)
- `memory` - Memory bandwidth and latency metrics
- `cpu` - CPU frequency, utilization, IPC/CPI

**Color Classes:**
```css
.heatmap-cell.very-low   /* Green - values 0-10% */
.heatmap-cell.low        /* Light green - values 10-20% */
.heatmap-cell.medium-low /* Yellow-green - values 20-40% */
.heatmap-cell.medium     /* Yellow - values 40-60% */
.heatmap-cell.medium-high/* Orange - values 60-70% */
.heatmap-cell.high       /* Light red - values 70-85% */
.heatmap-cell.very-high  /* Red - values 85%+ */
.heatmap-cell.na         /* Gray - N/A values */
```

### 📄 PDF Export

Generates comprehensive PDF reports with auto-generated charts.

**Key Function:** `exportToPDF()`

**Charts Included in PDF:**
1. TMA Analysis - Stacked Column Chart
2. IPC + TMA Analysis - Combination Chart
3. Cache Hierarchy - MPI Comparison
4. Backend Analysis - Memory vs Core Bound
5. Cache Bound Breakdown - L1/L2/L3/Store
6. Compiler Comparison Chart (if visible)

**Implementation Details:**
- Uses jsPDF library for PDF generation
- Creates off-screen canvas for chart rendering
- Each chart is generated programmatically, not just captured from screen
- Charts use `responsive: false` and `animation: false` for PDF rendering

### 📊 Chart Download (Compiler Comparison)

Download compiler comparison charts in multiple formats.

**Key Function:** `downloadCompilerChart(format)`

**Supported Formats:**
- **PNG** - High-quality PNG with transparent background
- **JPG** - JPG with white background (0.95 quality)
- **SVG** - Vector graphics using `generateChartSVG()` function

**Usage:**
```javascript
downloadCompilerChart('png');  // Downloads as PNG
downloadCompilerChart('jpg');  // Downloads as JPG
downloadCompilerChart('svg');  // Downloads as SVG
```

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        User Interface                            │
│  ┌─────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────┐ │
│  │ File Upload │ │ Event Cats.  │ │ Workload Sel │ │ Analysis │ │
│  └─────────────┘ └──────────────┘ └──────────────┘ └──────────┘ │
├─────────────────────────────────────────────────────────────────┤
│                     Application Logic (app.js)                   │
│  ┌─────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────┐ │
│  │ CSV Parser  │ │ TMA Handler  │ │ Chart Engine │ │ Analyzer │ │
│  └─────────────┘ └──────────────┘ └──────────────┘ └──────────┘ │
├─────────────────────────────────────────────────────────────────┤
│                     Data Layer                                   │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │ filesData[] - Parsed file contents and metrics               ││
│  │ selectedWorkloads[] - User-selected workloads for analysis   ││
│  │ crossCompilerData - Cross-compiler comparison data           ││
│  └─────────────────────────────────────────────────────────────┘│
├─────────────────────────────────────────────────────────────────┤
│                     External Libraries                           │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │ Chart.js - Visualization library                             ││
│  │ Chart.js DataLabels Plugin - Data label annotations          ││
│  │ SheetJS (XLSX) - Excel file parsing library                  ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

---

## File Structure

```
emon_analyzer/
├── index.html          # Main HTML structure and UI layout
├── app.js              # Core application logic (5000+ lines)
├── styles.css          # Styling and theming (2500+ lines)
└── DOCUMENTATION.md    # This documentation file
```

### index.html
The main HTML file containing:
- File upload section
- EMON Event Categories panel
- Workload selection panel
- TMA Overview section
- Visualization/Charts section
- Side-by-Side Comparison tables
- Cross-Compiler Analysis panel

### app.js
The JavaScript application containing all logic for:
- File parsing and data extraction
- Event handling and UI updates
- Chart generation using Chart.js
- Analysis algorithms and calculations

### styles.css
CSS styling with:
- Dark theme with Intel color scheme
- Responsive layouts
- Animation effects
- Component-specific styling

---

## Data Structures

### Global Variables

```javascript
// Primary data storage
let filesData = [];              // Array of parsed file objects
let parsedMetrics = {};          // Cached parsed metrics
let selectedWorkloads = [];      // Currently selected workloads for analysis

// Configuration
let systemConfig = {
    l1Cache: 32,
    l2Cache: 256,
    l3Cache: 30,
    memorySpeed: 3200,
    numCores: 40,
    baseFreq: 2.9
};

// Comparison modes
let comparisonMode = 'cross-file';  // 'cross-file' or 'single-file'
let selectedFileIndex = 0;

// Compiler settings
let compilerComparisonEnabled = false;
let selectedCompilers = ['ic18', 'gcc', 'ic23'];

// Chart instances (for cleanup/updates)
let mainChart = null;
let comparisonChart = null;
let pieChart = null;
let radarChart = null;
let dynamicVizChart = null;  // Dynamic visualization chart

// Custom Visualization settings
let customVizChartType = 'clustered';  // 'clustered' or 'stacked'
let customSelectedMetrics = [];         // Array of selected metric names (max 10)
```

### filesData Structure

```javascript
filesData[i] = {
    name: "filename.csv",           // Original filename
    content: "...",                 // Raw CSV content (Excel files are converted to CSV)
    size: 12345,                    // File size in bytes
    isHopper: false,                // Whether file is Hopper format
    isExcel: false,                 // Whether file was uploaded as Excel (.xlsx/.xls)
    parsed: {
        workloads: ["workload1", "workload2", ...],  // Array of workload names
        metrics: {
            "metric_name": [val1, val2, ...]         // Values per workload
        }
    }
}
```

### selectedWorkloads Structure

```javascript
selectedWorkloads[i] = {
    fileIndex: 0,           // Index into filesData array
    workloadIndex: 0,       // Index into workloads array
    workloadName: "name",   // Display name
    fileName: "file.csv",   // Source file name
    compiler: "ic18"        // Detected compiler (ic18/gcc/ic23)
}
```

### getSelectedWorkloadsList() Return Structure

```javascript
workloadList[i] = {
    fileIndex: 0,              // Index into filesData array
    workloadIndex: 0,          // Index into workloads array
    displayName: "short_name", // Truncated display name for chart labels
    fullWorkloadName: "...",   // Full workload name (for tooltips)
    fullFileName: "...",       // Full file name (for tooltips)
    color: "#ff6b6b"           // Assigned color for the workload
}
```

### crossCompilerData Structure

```javascript
crossCompilerData = {
    compilers: ['ic18', 'gcc', 'ic23'],  // Detected compilers
    sirAvailability: {                    // SIR workload availability
        'ic18': { '500.perlbench_r': true, ... },
        'gcc': { '500.perlbench_r': true, ... }
    },
    sfrAvailability: { ... },            // SFR workload availability
    workloadMetrics: {                    // Quick lookup for workload data
        'ic18_500.perlbench_r': { fileIndex: 0, workloadIndex: 0 }
    }
}
```

---


### 8. Metric Info Tooltip System

**metricsDatabase.js**
- Contains a comprehensive database of Intel EMON metrics (100+ entries)
- Each entry: `formula`, `description`, `events[]`
- Used by all table generators to provide instant info

**Tooltip UI**
- HTML element: `<div id="metric-info-tooltip" ...>`
- CSS: `.metric-info-tooltip`, `.metric-info-icon`, etc. (see styles.css)
- JavaScript: see `showMetricTooltip`, `hideMetricTooltip`, `createMetricCellHTML`

**Integration**
- All metric tables now use `createMetricCellHTML()` for the metric name column
- Info icon only appears if info is available in the database
- Tooltip content is dynamically filled from the database

### 1. File Parsing Module

Handles parsing of EMON CSV and Excel output files in both standard and Hopper formats.

**Supported File Formats:**
- `.csv` - Standard CSV format (read as text)
- `.xlsx` - Modern Excel format (parsed via SheetJS)
- `.xls` - Legacy Excel format (parsed via SheetJS)

**Data Format Types:**

| Format | Structure | Workloads | Metrics |
|--------|-----------|-----------|---------|
| Standard CSV | Column-based | Column headers | Row names (metric_*) |
| Hopper Format | Row-based | Row values | Column headers with (socket X) suffix |

**Standard CSV Format:**
```
_tests,1-503.bwaves_r_,2-507.cactuBSSN_r_,...
Path,ServerCPU2017ic18_...,ServerCPU2017ic18_...,...
metric_CPI,4.47,0.98,0.48,...
metric_IPC,0.22,1.02,2.07,...
```

**Hopper Excel Format:**
```
Configuration,Workload,Subworkload,...,metric_CPI(socket 0),metric_IPC(socket 0)
default,ServerCPU2017ic18,503.bwaves_r,...,4.47,0.22
default,ServerCPU2017gcc,500.perlbench_r,...,0.53,1.89
```

**Excel Parsing Process:**
1. File is read as ArrayBuffer
2. SheetJS (`XLSX.read()`) parses the binary data
3. First worksheet is extracted
4. `XLSX.utils.sheet_to_csv()` converts to CSV format
5. Format auto-detection (Hopper vs Standard)
6. Appropriate parser is applied

**Hopper Format Parsing Process:**
1. Detect Hopper format by checking for "Configuration", "Workload", "Subworkload" columns
2. Find metric columns (those starting with `metric_`)
3. Clean metric names by removing `(socket X)` suffix
4. Parse each data row as a workload instance
5. Create unique workload names: `Workload_Subworkload`
6. Average multiple rows for same workload (if iterations exist)
7. Build output structure matching standard format

**Key Functions:**
- `handleFiles(files)` - Detects file type and routes to appropriate reader
- `parseCSV(content, isHopper)` - Main parsing function with format detection
- `parseHopperFormat(lines, headers)` - Parses row-based Hopper format
- `parseCSVLine(line)` - Parse individual CSV lines with quote handling
- `detectCompiler(text)` - Detect compiler from workload names

**SheetJS Library:**
- CDN: `https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js`
- Used for Excel file parsing only
- Excel files are converted to CSV internally for consistent processing

### 2. Event Categories Module

Manages EMON event category selection and filtering.

**Categories:**
| Category | Description | Keywords |
|----------|-------------|----------|
| TMA | Top-down Microarchitecture Analysis | TMA_, Frontend_Bound, Backend_Bound |
| Memory Bandwidth | Memory read/write metrics | memory bandwidth, DDR |
| Cache Performance | L1/L2/L3 cache metrics | L1D, L2, LLC, MPI |
| Memory Latency | Access latency metrics | latency, (ns) |
| TLB Performance | Translation buffer metrics | ITLB, DTLB, STLB |
| CPU Metrics | Core frequency, CPI/IPC | CPU, CPI, IPC |
| Power & Energy | Power consumption | power, watts |
| Uncore/CHA | Caching and Home Agent | CHA, SF, TOR |
| Interconnect | UPI, cross-socket | HA, UPI, B2CMI |
| Prefetching | Hardware prefetch | prefetch |

### 3. TMA Analysis Module

Implements Top-down Microarchitecture Analysis visualization.

**TMA Categories:**
- **Frontend Bound**: Instruction fetch/decode bottlenecks
- **Bad Speculation**: Branch misprediction penalties
- **Backend Bound**: Execution resource limitations
  - Memory Bound: Cache/memory access delays
  - Core Bound: Execution port saturation
- **Retiring**: Useful work being done

### 4. Visualization Module

Creates interactive charts using Chart.js.

**Chart Types:**
- TMA Stacked Bar Chart
- Cache Hierarchy Chart
- IPC + TMA Combo Chart
- Backend Analysis Chart
- Cache Bound Chart
- Cross-Compiler Comparison Chart
- Custom Visualization Chart (user-defined metrics)

**Enhanced Tooltips:**
All charts now include enhanced hover tooltips that display:
- Full workload name (not truncated)
- Full source file name
- Metric values with full precision

### 5. Cross-Compiler Analysis Module

Compares SPEC CPU2017 benchmarks across different compilers.

**SPEC Workloads:**
- **SIR (Integer Rate)**: 10 workloads (500.perlbench_r through 557.xz_r)
- **SFR (Floating Point Rate)**: 13 workloads (503.bwaves_r through 554.roms_r)

---

## Function Reference

### Initialization Functions

#### `initializeEventListeners()`
**Location:** Line 336  
**Purpose:** Sets up all event listeners when DOM is loaded  
**Events Handled:**
- File drag & drop
- File input change
- Button clicks
- Radio button changes
- Search input

---

### File Handling Functions

#### `handleFiles(files)`
**Location:** Line 394  
**Parameters:** `files` - FileList from input or drag/drop  
**Purpose:** Processes uploaded CSV and Excel files  
**Supported Formats:** `.csv`, `.xlsx`, `.xls`  
**Flow:**
1. Filter files by valid extensions (.csv, .xlsx, .xls)
2. For each file:
   - If Excel: Read as ArrayBuffer, parse with SheetJS, convert to CSV format
   - If CSV: Read as text
3. Parse content using parseCSV()
4. Add to filesData array with `isExcel` flag
5. Update UI with file list (different icons for Excel/CSV)
6. Show analysis controls

#### `parseCSV(content, isHopper = false)`
**Location:** Line 779  
**Parameters:**
- `content` - Raw CSV string
- `isHopper` - Boolean for Hopper format handling  
**Returns:** Object with `workloads` and `metrics`  
**Purpose:** Parse EMON CSV data into structured format  
**Algorithm:**
1. Split content into lines
2. Extract header row for workload names
3. Parse metric rows (name, values)
4. Handle quoted strings and special characters
5. Return structured data object

#### `detectCompiler(text)`
**Location:** Line 824  
**Parameters:** `text` - Workload name string  
**Returns:** Compiler identifier ('ic18', 'gcc', 'ic23', or 'unknown')  
**Purpose:** Detect compiler from naming conventions

---

### UI Update Functions

#### `updateFileList()`
**Location:** Line 861  
**Purpose:** Refresh the file list display in the upload panel  
**Updates:**
- File names with remove buttons
- File sizes
- Hopper format toggles

#### `populateEventCategories()`
**Location:** Line 916  
**Purpose:** Generate event category selection cards  
**Creates:** Clickable cards for each EMON event category

#### `updateSelectedCategories()`
**Location:** Line 986  
**Purpose:** Handle category selection changes  
**Actions:**
- Update selected categories list display
- Show/hide TMA overview based on selection
- Show/hide Charts section based on TMA selection
- Update comparison tables

#### `populateWorkloadGrid()`
**Location:** Line 1950  
**Purpose:** Generate workload selection UI  
**Creates:** File boxes containing checkable workload items

---

### TMA Functions

#### `toggleTMASubMetrics(category)`
**Location:** Line 1066  
**Parameters:** `category` - 'frontend', 'badspec', 'backend', or 'retiring'  
**Purpose:** Show/hide TMA sub-metrics panel for a category  
**Behavior:** Toggle between expanded and collapsed states

#### `refreshTMASubMetrics()`
**Location:** Line 1149  
**Purpose:** Update TMA sub-metrics display with current workload selection

#### `updateTMAComparisonTable()`
**Location:** Line 1736  
**Purpose:** Update the TMA metrics comparison table  
**Displays:** Major TMA metrics for selected workloads

#### `displayTMAOverviewWithSelection()`
**Location:** Line 3953  
**Purpose:** Update TMA overview with selected workloads  
**Requirements:** TMA category must be selected

---

### Cross-Compiler Analysis Functions

#### `runCrossCompilerAnalysis()`
**Location:** Line 1259  
**Purpose:** Execute cross-compiler comparison analysis  
**Flow:**
1. Get selected file index
2. Extract workloads grouped by compiler
3. Check SIR/SFR workload availability
4. Store results in crossCompilerData
5. Display availability and comparison sections

#### `updateCrossCompilerTable()`
**Location:** Line 1649  
**Purpose:** Generate cross-compiler comparison table  
**Parameters:** Uses selected benchmark type and TMA metric from UI  
**Output:** Single table with all workloads as rows, compilers as columns

#### `updateCrossCompilerChart()`
**Location:** Line 1468  
**Purpose:** Generate clustered column chart for cross-compiler comparison  
**Uses:** Chart.js bar chart with grouped bars per compiler

#### `showCrossCompilerAvailability()`
**Location:** Line 1384  
**Purpose:** Display workload availability status per compiler

---

### Chart Creation Functions

#### `createDynamicVisualization(vizType)`
**Location:** Line 2812  
**Parameters:** `vizType` - Type of visualization to create  
**Options:**
- 'tma-analysis': TMA stacked chart
- 'cache-hierarchy': Cache MPI chart
- 'ipc-tma': Combined IPC and TMA chart
- 'backend-analysis': Memory/Core bound breakdown
- 'cache-bound': Cache hierarchy bound chart

#### `createTMAStackedChart()`
**Location:** Line 2876  
**Purpose:** Create stacked bar chart for TMA breakdown  
**Data:** Frontend Bound, Bad Speculation, Memory Bound, Core Bound, Retiring

#### `createCacheHierarchyChart()`
**Location:** Line 2985  
**Purpose:** Create grouped bar chart for cache MPI values

#### `createIPCTMAComboChart()`
**Location:** Line 3073  
**Purpose:** Create combo chart with TMA bars and IPC line

#### `createBackendAnalysisChart()`
**Location:** Line 3221  
**Purpose:** Create stacked chart for backend bound breakdown

#### `createCacheBoundChart()`
**Location:** Line 3300  
**Purpose:** Create chart for cache hierarchy bound metrics

---

### Custom Visualization Functions

#### `openCustomVisualization()`
**Purpose:** Open the custom visualization builder panel  
**Actions:**
- Displays the custom viz panel
- Populates the metrics list from all loaded files
- Scrolls panel into view

#### `closeCustomVisualization()`
**Purpose:** Close the custom visualization panel  
**Actions:**
- Hides the panel
- Returns to default TMA visualization

#### `populateCustomMetricsList()`
**Purpose:** Populate the metrics list from all available metrics  
**Collects:** All unique metrics from all loaded files  
**Displays:** Sorted alphabetical list with checkboxes

#### `filterCustomMetrics()`
**Purpose:** Filter the metrics list based on search input  
**Triggered:** On input in the search field

#### `toggleCustomMetric(metric, isChecked)`
**Purpose:** Add or remove a metric from the selection  
**Limit:** Maximum 10 metrics can be selected

#### `removeCustomMetric(metric)`
**Purpose:** Remove a specific metric from the selection

#### `clearCustomMetrics()`
**Purpose:** Clear all selected metrics

#### `selectChartType(type)`
**Purpose:** Select chart type (clustered or stacked)  
**Options:** 'clustered', 'stacked'

#### `generateCustomChart()`
**Purpose:** Generate the custom chart with selected metrics  
**Validates:** At least one metric and one workload must be selected

#### `createCustomVisualizationChart()`
**Purpose:** Create the actual Chart.js chart  
**Features:**
- Supports up to 10 metrics simultaneously
- Clustered or stacked column layout
- Enhanced tooltips with full names
- Color-coded by metric

---

### Workload Selection Functions

#### `showWorkloadSelection()`
**Location:** Line 1891  
**Purpose:** Display workload selection panel  
**Shows:** Comparison mode options and workload grid

#### `updateWorkloadSelection()`
**Location:** Line 2066  
**Purpose:** Update selectedWorkloads array from UI selections  
**Triggers:** Table and chart updates

#### `selectAllWorkloads()`
**Location:** Line 2112  
**Purpose:** Select all visible workloads

#### `deselectAllWorkloads()`
**Location:** Line 2121  
**Purpose:** Deselect all workloads

#### `filterWorkloads()`
**Location:** Line 2130  
**Purpose:** Filter workload list by search term

---

### Analysis Functions

#### `applySelectionAndAnalyze()`
**Location:** Line 2281  
**Purpose:** Apply workload selection and run analysis  
**Flow:**
1. Validate selections
2. Minimize workload panel
3. Show analysis sections
4. Generate charts and tables

#### `showAllSections()`
**Location:** Line 2340  
**Purpose:** Show appropriate analysis sections based on category selection  
**Logic:**
- TMA selected → Show TMA overview and charts
- Any category → Show comparison table

#### `generateInsights()`
**Location:** Line 3553  
**Purpose:** Generate performance insights from data  
**Analyzes:** TMA metrics, cache performance, CPU utilization

#### `analyzeBottlenecks()`
**Location:** Line 3728  
**Purpose:** Identify performance bottlenecks  
**Output:** Priority-ranked list of bottlenecks

#### `generateRecommendations()`
**Location:** Line 3811  
**Purpose:** Generate optimization recommendations  
**Based on:** Detected bottlenecks and metric values

---

### Utility Functions

#### `getMetricValueForWorkload(fileIndex, workloadIndex, metricName)`
**Location:** Line 3923  
**Parameters:**
- `fileIndex` - Index into filesData
- `workloadIndex` - Index into workloads array
- `metricName` - Metric key string  
**Returns:** Numeric value or null

#### `formatValue(value, metric)`
**Location:** Line 3494  
**Purpose:** Format metric values for display  
**Handles:** Percentages, frequencies, latencies, counts

#### `isMetricHigherBetter(metric)`
**Location:** Line 3512  
**Purpose:** Determine if higher values are better  
**Returns:** Boolean

#### `getCompilerLabel(compiler, short = true)`
**Location:** Line 2048  
**Purpose:** Get display label for compiler  
**Returns:** Human-readable compiler name

---

### Table Functions

#### `createComparisonTableWithSelection()`
**Location:** Line 4217  
**Purpose:** Create side-by-side comparison tables per category  
**Excludes:** TMA category (has its own visualization)  
**Output:** Separate tables for each selected event category

#### `filterCategoryTables()`
**Location:** Line 4281  
**Purpose:** Filter comparison table rows by search term

---

### Panel Toggle Functions

#### `toggleWorkloadPanel()`
**Location:** Line 5024  
**Purpose:** Minimize/maximize workload selection panel

#### `toggleCrossCompilerPanel()`
**Location:** Line 5055  
**Purpose:** Minimize/maximize cross-compiler analysis panel

---

## User Interface Components

### 1. File Upload Panel
- Drag & drop zone
- File browse button
- File list with remove options

### 2. EMON Event Categories
- Clickable category cards
- Multi-select capability
- Selected categories display

### 3. Workload Selection Panel
- Collapsible panel
- Comparison mode toggle
- File-grouped workload boxes
- Search and filter options
- Select all/deselect all buttons

### 4. TMA Overview
- Four TMA category cards (Frontend, Bad Spec, Backend, Retiring)
- Expandable sub-metrics panel
- TMA comparison table

### 5. Visualization Section
- Visualization type selector (including Custom option)
- Dynamic chart container
- Chart.js powered visualizations
- Enhanced tooltips showing full workload and file names on hover

### 5a. Custom Visualization Builder
- Accessible via "Custom Visualization" button in visualization selector
- **Chart Type Selector**: Toggle between Clustered and Stacked column charts
- **Metric Search**: Filter available metrics by typing keywords
- **Metric Selection**: Checkbox list of all available metrics (max 10)
- **Selected Metrics Tags**: Visual display of selected metrics with remove buttons
- **Action Buttons**: Clear All and Generate Chart
- Creates custom charts comparing any metrics across selected workloads

### 6. Side-by-Side Comparison
- Category-separated tables
- Search/filter functionality
- Metric values per workload

### 7. Cross-Compiler Analysis
- Collapsible panel
- File selector
- Workload availability display
- TMA metric comparison table
- Clustered column chart visualization

---

## Workflow

### Standard Analysis Workflow

```
1. Upload Files
   └── handleFiles() → parseCSV() → updateFileList()

2. Select Event Categories
   └── populateEventCategories() → updateSelectedCategories()

3. Select Workloads
   └── showWorkloadSelection() → populateWorkloadGrid() → updateWorkloadSelection()

4. Apply & Analyze
   └── applySelectionAndAnalyze() → showAllSections()
       ├── displayTMAOverviewWithSelection()
       ├── createChartsWithSelection()
       └── createComparisonTableWithSelection()
```

### Cross-Compiler Analysis Workflow

```
1. Upload File with Multiple Compiler Data
   └── handleFiles() → parseCSV()

2. Run Cross-Compiler Analysis
   └── runCrossCompilerAnalysis()
       ├── Detect compilers
       ├── Check SIR workload availability
       ├── Check SFR workload availability
       └── Store in crossCompilerData

3. View Results
   ├── showCrossCompilerAvailability()
   ├── updateCrossCompilerTable()
   └── updateCrossCompilerChart()
```

---

## Styling Guide

### Color Scheme

```css
--primary-color: #0071c5;     /* Intel Blue */
--secondary-color: #00aeef;   /* Cyan accent */
--success-color: #28a745;     /* Green */
--warning-color: #ffc107;     /* Yellow */
--danger-color: #dc3545;      /* Red */
--gray-300: #adb5bd;
--gray-700: #495057;
```

### TMA Category Colors

| Category | Color | Hex |
|----------|-------|-----|
| Frontend Bound | Orange | #ff6b6b |
| Bad Speculation | Red | #ff5252 |
| Backend Bound | Blue | #4dabf7 |
| Memory Bound | Purple | #9c88ff |
| Core Bound | Teal | #26de81 |
| Retiring | Green | #20c997 |

### Compiler Colors

| Compiler | Color | Usage |
|----------|-------|-------|
| ic18 | Blue (#4dabf7) | Intel C++ 18 |
| gcc | Green (#26de81) | GCC |
| ic23 | Cyan (#00aeef) | Intel C++ 23 |

---

## SPEC CPU2017 Workloads

### SIR (SPEC Integer Rate) - 10 Workloads

| Workload | Description |
|----------|-------------|
| 500.perlbench_r | Perl interpreter |
| 502.gcc_r | C compiler |
| 505.mcf_r | Route planning |
| 520.omnetpp_r | Discrete event simulation |
| 523.xalancbmk_r | XML transformation |
| 525.x264_r | Video compression |
| 531.deepsjeng_r | AI game tree search |
| 541.leela_r | AI Go game |
| 548.exchange2_r | Artificial intelligence |
| 557.xz_r | Data compression |

### SFR (SPEC Floating Point Rate) - 13 Workloads

| Workload | Description |
|----------|-------------|
| 503.bwaves_r | Fluid dynamics |
| 507.cactuBSSN_r | Physics simulation |
| 508.namd_r | Molecular dynamics |
| 510.parest_r | Biomedical imaging |
| 511.povray_r | Ray tracing |
| 519.lbm_r | Fluid dynamics |
| 521.wrf_r | Weather prediction |
| 526.blender_r | 3D rendering |
| 527.cam4_r | Climate modeling |
| 538.imagick_r | Image manipulation |
| 544.nab_r | Molecular modeling |
| 549.fotonik3d_r | Computational electromagnetics |
| 554.roms_r | Ocean modeling |

---

## TMA Metrics Reference

### Level 1 (Top-Level)

| Metric | Key | Description |
|--------|-----|-------------|
| Frontend Bound | metric_TMA_Frontend_Bound(%) | Pipeline slots where frontend isn't delivering uops |
| Bad Speculation | metric_TMA_Bad_Speculation(%) | Slots wasted due to incorrect predictions |
| Backend Bound | metric_TMA_Backend_Bound(%) | Slots where backend cannot accept uops |
| Retiring | metric_TMA_Retiring(%) | Slots where useful work is done |

### Level 2 (Sub-Categories)

**Frontend Bound:**
- Fetch Latency
- Fetch Bandwidth

**Bad Speculation:**
- Branch Mispredicts
- Machine Clears

**Backend Bound:**
- Memory Bound
- Core Bound

**Retiring:**
- Light Operations
- Heavy Operations

---

## Dependencies

| Library | Version | Purpose |
|---------|---------|---------|
| Chart.js | Latest (CDN) | Charting and visualization |
| chartjs-plugin-datalabels | 2.0.0 | Data label annotations on charts |

---

## Browser Compatibility

- Chrome (recommended)
- Firefox
- Edge
- Safari

**Requirements:**
- ES6+ JavaScript support
- CSS Grid and Flexbox support
- File API support

---

## Performance Considerations

1. **Large Files**: Files with many workloads may take time to parse
2. **Chart Updates**: Destroying and recreating charts on each update
3. **DOM Updates**: Batch DOM operations where possible
4. **Memory**: filesData array stores all parsed data in memory

---

## Future Enhancements

Potential areas for improvement:
- Export analysis results to PDF/Excel
- Save/load analysis sessions
- Custom metric formula calculator
- Historical comparison tracking
- Performance regression detection
- Save custom visualization configurations
- Additional chart types (line, area, scatter)

---

## Recent Updates (December 31, 2025)

### New Features Added:

5. **Metric Formula & Description Tooltips**
    - Every metric in all tables now has a blue ℹ️ info icon
    - Click to view the exact formula, description, and hardware events
    - Powered by new `metricsDatabase.js` (100+ metrics)
    - Works in TMA, category, and comparison tables
    - Fully styled for dark/light themes

1. **Custom Visualization Builder**
   - Create custom charts by selecting any metrics from loaded data
   - Choose between Clustered Column and Stacked Column chart types
   - Search and filter through all available metrics
   - Select up to 10 metrics for simultaneous visualization
   - Visual tags showing selected metrics with easy removal

2. **Enhanced Chart Tooltips**
   - All charts now show full workload name on hover
   - Full source file name displayed in tooltip
   - No more truncated names - hover to see complete information
   - Applied to all 8 chart types (TMA, Cache, IPC, Backend, etc.)

3. **File Name in Chart Labels**
   - Chart labels now include both workload name and file name
   - Format: "workload_name (filename)"
   - Helps identify data sources when multiple files are loaded

4. **Improved Data Tracking**
   - `getSelectedWorkloadsList()` now returns `fullWorkloadName` and `fullFileName`
   - Better data association for complex multi-file analyses

---

*Documentation generated for EMON Performance Analyzer v1.0*
*Last updated: December 31, 2025*
