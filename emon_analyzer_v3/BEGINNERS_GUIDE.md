# EMON Performance Analyzer - Beginner's Guide

## Welcome! 👋

This guide explains the code behind the EMON Performance Analyzer in simple terms. Even if you've never written code before, you'll understand how this web application works by the end of this guide.

---

## Table of Contents

1. [What Are These Files?](#what-are-these-files)
2. [New Features Overview](#new-features-overview)
3. [Understanding index.html](#understanding-indexhtml)
4. [Understanding styles.css](#understanding-stylescss)
5. [Understanding app.js](#understanding-appjs)
6. [How They Work Together](#how-they-work-together)
7. [Common Patterns Explained](#common-patterns-explained)
8. [Glossary of Terms](#glossary-of-terms)

---

## What Are These Files?

A web application is built using three main technologies:

| File | Technology | Purpose | Analogy |
|------|------------|---------|---------|
| `index.html` | HTML | Structure & Content | The skeleton/bones of a body |
| `styles.css` | CSS | Appearance & Design | The clothes and makeup |
| `app.js` | JavaScript | Behavior & Logic | The brain and muscles |

Think of building a house:
- **HTML** is the blueprint and building materials (walls, rooms, doors)
- **CSS** is the interior design (paint colors, furniture arrangement, decorations)
- **JavaScript** is the electrical system and plumbing (things that actually DO stuff)

---

## New Features Overview

### 🎨 Dark/Light Theme Toggle

**What it does:** Lets you switch between a dark background (easier on eyes at night) and light background (better in bright rooms).

**How to use:** Click the 🌙 (moon) or ☀️ (sun) button in the top-right header area.

**How it works:**
1. When you click the button, JavaScript adds or removes the class `light-theme` from the `<body>` element
2. CSS has different colors defined for `.light-theme` elements
3. Your preference is saved in `localStorage` so it remembers next time you visit

```javascript
// Simple explanation of theme toggle
function toggleTheme() {
    document.body.classList.toggle('light-theme');  // Add/remove the class
    localStorage.setItem('theme', ...);              // Save preference
}
```

### 🔥 Heatmap View

**What it does:** Shows all your metrics in a colorful table where colors indicate values - green for low, yellow for medium, red for high.

**How to use:**
1. Click the "🔥 Heatmap" button
2. Select a category from the dropdown (TMA, Cache, Memory, etc.)
3. Scroll through the color-coded table
4. Click "✕" to close

**TMA Sub-Metrics:** You can drill down into specific TMA categories:
- 🔴 Frontend Bound - Issues with instruction fetch and decode
- 🟣 Backend Bound - Issues with execution and memory
- 🟡 Bad Speculation - Branch mispredictions and clears
- 🟢 Retiring - Actually useful work being done

### 📄 PDF Export

**What it does:** Creates a professional PDF report with all your analysis charts.

**How to use:** Click "📄 Export PDF" button in the header.

**Charts included:**
1. TMA Analysis (stacked bars)
2. IPC + TMA Combo Chart
3. Cache Hierarchy (L1/L2/L3 misses)
4. Backend Analysis
5. Cache Bound Breakdown
6. Compiler Comparison (if visible)

### 📊 Chart Download Buttons

**What it does:** Download the compiler comparison chart as an image file.

**How to use:** In the Cross-Compiler Analysis section, after generating a chart:
- Click 📷 **PNG** for a regular image
- Click 🖼️ **JPG** for a JPEG image
- Click 📐 **SVG** for a vector image (scales without blur)

---

## Understanding index.html

### What is HTML?

HTML stands for **H**yper**T**ext **M**arkup **L**anguage. It uses "tags" to define elements on a page.

### Basic Structure

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <!-- Information ABOUT the page (not visible) -->
</head>
<body>
    <!-- Everything you SEE on the page -->
</body>
</html>
```

### Breaking Down Our index.html

#### 1. The Head Section (Lines 1-12)

```html
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>EMON Performance Analyzer</title>
    <link rel="stylesheet" href="styles.css">
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/chartjs-plugin-datalabels@2.0.0"></script>
    <script src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"></script>
</head>
```

**What each line does:**

| Line | What It Does | Plain English |
|------|--------------|---------------|
| `<meta charset="UTF-8">` | Sets character encoding | "Use standard text that includes special characters" |
| `<meta name="viewport"...>` | Makes page mobile-friendly | "Resize properly on phones and tablets" |
| `<title>` | Sets browser tab title | "The name shown in the browser tab" |
| `<link rel="stylesheet">` | Connects CSS file | "Get the design instructions from styles.css" |
| `<script src="...chart.js">` | Loads Chart.js library | "Download the charting tool from the internet" |
| `<script src="...xlsx...">` | Loads SheetJS library | "Download the Excel file reading tool" |

#### 2. The Header (Lines 14-19)

```html
<header>
    <div class="logo">
        <h1>🔬 EMON Performance Analyzer</h1>
        <p>Intel® Event Monitor Data Analysis Tool</p>
    </div>
</header>
```

This creates the blue bar at the top with the title.

- `<header>` - A semantic tag meaning "this is the top section"
- `<div class="logo">` - A container (div = division) with a class name for styling
- `<h1>` - The main heading (largest text)
- `<p>` - A paragraph of text

#### 3. Main Content Sections (Lines 21-300+)

The main content is divided into **panels** (sections):

```html
<section id="file-upload" class="panel">
    <!-- File upload area -->
</section>

<section id="event-categories" class="panel" style="display: none;">
    <!-- Event category selection -->
</section>

<section id="workload-selection" class="panel" style="display: none;">
    <!-- Workload checkboxes -->
</section>
```

**Key concepts:**

| Attribute | Purpose | Example |
|-----------|---------|---------|
| `id="..."` | Unique identifier | Like a person's Social Security Number |
| `class="..."` | Category/group | Like saying "this is a panel" |
| `style="display: none;"` | Hide element | Make it invisible until needed |

#### 4. Interactive Elements

**File Upload Button:**
```html
<input type="file" id="file-input" multiple accept=".csv,.xlsx,.xls" hidden>
<button class="upload-btn" onclick="document.getElementById('file-input').click()">
    Choose Files
</button>
```

- `<input type="file">` - Creates a file picker
- `multiple` - Allows selecting multiple files
- `accept=".csv,.xlsx,.xls"` - Only allows these file types
- `onclick="..."` - "When clicked, do this JavaScript"

**Checkboxes and Radio Buttons:**
```html
<input type="checkbox" id="workload-1">
<label for="workload-1">Workload Name</label>

<input type="radio" name="comparison-mode" value="cross-file">
<label>Cross-File Comparison</label>
```

- Checkbox: Can select multiple (☑️ ☑️ ☐)
- Radio: Can only select one in a group (⚪ 🔘 ⚪)

#### 5. Chart Containers

```html
<div class="chart-container">
    <canvas id="main-chart"></canvas>
</div>
```

- `<canvas>` - A blank drawing area where JavaScript draws charts
- Chart.js library draws on these canvases

---

## Understanding styles.css

### What is CSS?

CSS stands for **C**ascading **S**tyle **S**heets. It controls how HTML elements look.

### Basic Syntax

```css
selector {
    property: value;
}
```

Example:
```css
h1 {
    color: blue;
    font-size: 24px;
}
```
This says: "All `<h1>` elements should be blue and 24 pixels tall."

### Breaking Down Our styles.css

#### 1. CSS Variables (Lines 1-32)

```css
:root {
    --primary-color: #0071c5;
    --secondary-color: #00aeef;
    --success-color: #28a745;
    --danger-color: #dc3545;
    --dark-color: #1a1a2e;
}
```

**What this does:**
- `:root` means "apply to the entire document"
- `--primary-color` creates a reusable color variable
- `#0071c5` is a hex color code (Intel Blue)

**Why use variables?**
- Change `--primary-color` once, and it updates everywhere
- Like find-and-replace, but automatic

#### 2. Universal Reset (Lines 34-38)

```css
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}
```

- `*` means "select everything"
- Removes default spacing browsers add
- Makes sizing more predictable

#### 3. Body Styling (Lines 40-47)

```css
body {
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
    min-height: 100vh;
    color: var(--gray-100);
}
```

| Property | What It Does |
|----------|--------------|
| `font-family` | Sets the text font (with fallback options) |
| `background: linear-gradient(...)` | Creates a color fade from dark purple to dark blue |
| `min-height: 100vh` | At least as tall as the screen (vh = viewport height) |
| `color: var(--gray-100)` | Uses our variable for text color |

#### 4. Panel Styling (Lines 79-95)

```css
.panel {
    background: rgba(255, 255, 255, 0.08);
    border-radius: var(--border-radius);
    padding: 1.5rem 2rem;
    margin-bottom: 1.5rem;
    backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.1);
    box-shadow: var(--shadow-md);
    transition: var(--transition);
}
```

| Property | What It Does | Visual Effect |
|----------|--------------|---------------|
| `background: rgba(255,255,255,0.08)` | White at 8% opacity | Slightly transparent white |
| `border-radius` | Rounds the corners | Smooth, modern look |
| `padding` | Space inside the box | Content doesn't touch edges |
| `margin-bottom` | Space below the box | Separation from next panel |
| `backdrop-filter: blur(10px)` | Blurs background behind | "Frosted glass" effect |
| `box-shadow` | Adds shadow | Makes it look raised |
| `transition` | Animates changes | Smooth hover effects |

#### 5. Hover Effects

```css
.panel:hover {
    background: rgba(255, 255, 255, 0.1);
    box-shadow: var(--shadow-lg);
}
```

`:hover` means "when mouse is over this element" - it makes the panel brighter and shadow bigger.

#### 6. Button Styling (Lines 310-340)

```css
.primary-btn {
    padding: 0.75rem 2rem;
    background: var(--primary-color);
    color: white;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    transition: var(--transition);
}

.primary-btn:hover {
    background: var(--primary-dark);
    transform: translateY(-2px);
}
```

The hover effect:
- Darker background color
- Moves up 2 pixels (`translateY(-2px)`)
- Creates a "lift" effect when you hover

#### 7. TMA Card Colors (Lines 365-385)

```css
.tma-card.frontend { border-color: var(--frontend-color); }
.tma-card.bad-spec { border-color: var(--badspec-color); }
.tma-card.backend { border-color: var(--backend-color); }
.tma-card.retiring { border-color: var(--retiring-color); }
```

This uses **compound selectors**:
- `.tma-card.frontend` means "element with BOTH classes"
- Each TMA category gets its own border color

#### 8. Responsive Grid Layouts

```css
.tma-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1.5rem;
}
```

| Property | Meaning |
|----------|---------|
| `display: grid` | Use CSS Grid layout |
| `repeat(4, 1fr)` | Create 4 equal-width columns |
| `gap` | Space between grid items |

---

## Understanding app.js

### What is JavaScript?

JavaScript (JS) makes web pages interactive. It can:
- Respond to user actions (clicks, typing)
- Change what's displayed
- Process data
- Create charts and animations

### Basic Concepts

#### Variables (Storing Data)

```javascript
let filesData = [];           // A list (array) of files
let selectedWorkloads = [];   // A list of selected items
let comparisonMode = 'cross-file';  // A text string
```

| Keyword | Meaning |
|---------|---------|
| `let` | Create a variable that can change |
| `const` | Create a variable that stays the same |
| `[]` | An empty array (list) |
| `{}` | An empty object (like a dictionary) |

#### Objects (Grouping Related Data)

```javascript
let systemConfig = {
    l1Cache: 32,
    l2Cache: 256,
    l3Cache: 30,
    numCores: 40
};
```

Objects store related data together. Access with: `systemConfig.numCores` → returns `40`

#### Functions (Reusable Actions)

```javascript
function handleFiles(files) {
    // Code that processes files
}
```

A function is like a recipe:
- Has a name (`handleFiles`)
- Takes inputs (`files`)
- Does something with them

### Breaking Down Our app.js

#### 1. Global Variables (Lines 1-30)

```javascript
// Global data storage
let filesData = [];          // All uploaded files
let parsedMetrics = {};      // Processed metrics
let selectedWorkloads = [];  // User's selections
let comparisonMode = 'cross-file';
```

These are "global" because they can be accessed from anywhere in the code.

#### 2. Configuration Objects (Lines 31-150)

```javascript
const tmaSubMetrics = {
    frontend: [
        'metric_TMA_Frontend_Bound(%)',
        'metric_TMA_..Fetch_Latency(%)',
        // ... more metrics
    ],
    backend: [
        'metric_TMA_Backend_Bound(%)',
        // ... more metrics
    ]
};
```

This defines the structure of TMA metrics - which metrics belong to which category.

```javascript
const emonEventCategories = {
    tma: {
        name: 'TMA Analysis',
        description: 'Top-down Microarchitecture Analysis',
        icon: '🎯',
        keywords: ['TMA_', 'Frontend_Bound', 'Backend_Bound']
    },
    // ... more categories
};
```

This defines the event categories that appear as clickable cards.

#### 3. Event Listeners (Lines 330-395)

```javascript
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
});
```

This says: "When the page finishes loading, set up all the click handlers."

```javascript
function initializeEventListeners() {
    // File upload area
    const uploadArea = document.getElementById('upload-area');
    
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });
    
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        handleFiles(e.dataTransfer.files);
    });
}
```

| Code | What It Does |
|------|--------------|
| `document.getElementById('upload-area')` | Find the element with this ID |
| `addEventListener('dragover', ...)` | "When something is dragged over, do this" |
| `e.preventDefault()` | Stop the browser's default action |
| `uploadArea.classList.add('dragover')` | Add a CSS class (for styling) |
| `e.dataTransfer.files` | Get the files that were dropped |

#### 4. File Handling (Lines 395-450)

```javascript
function handleFiles(files) {
    const validExtensions = ['.csv', '.xlsx', '.xls'];
    const fileArray = Array.from(files).filter(file => 
        validExtensions.some(ext => file.name.toLowerCase().endsWith(ext))
    );
    
    fileArray.forEach(file => {
        const isExcel = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');
        const reader = new FileReader();
        
        reader.onload = (e) => {
            // Process the file content
            if (isExcel) {
                // Use SheetJS to parse Excel
                const workbook = XLSX.read(data, { type: 'array' });
                // Convert to CSV format
            } else {
                // It's already CSV text
            }
            
            filesData.push({
                name: file.name,
                content: content,
                parsed: parseCSV(content)
            });
        };
        
        reader.readAsText(file);  // or readAsArrayBuffer for Excel
    });
}
```

**Step by step:**
1. Filter to only valid file types
2. Loop through each file
3. Create a FileReader to read the file
4. When file is loaded (`onload`), process it
5. Add to the `filesData` array

#### 5. CSV Parsing (Lines 779-824)

```javascript
function parseCSV(content, isHopper = false) {
    const lines = content.split('\n');       // Split by line breaks
    const headers = parseCSVLine(lines[0]);  // First line is headers
    
    const metrics = {};
    
    for (let i = 1; i < lines.length; i++) {
        const values = parseCSVLine(lines[i]);
        const metricName = values[0];
        
        if (metricName.startsWith('metric_')) {
            metrics[metricName] = values.slice(1).map(v => parseFloat(v) || 0);
        }
    }
    
    return {
        workloads: headers.slice(1),  // Column names are workloads
        metrics: metrics               // Each metric has array of values
    };
}
```

This function:
1. Splits CSV text into lines
2. Extracts header row (workload names)
3. Loops through each line, extracting metric names and values
4. Returns structured data object

#### 6. DOM Manipulation (Updating the Page)

```javascript
function updateFileList() {
    const fileListEl = document.getElementById('file-list');
    fileListEl.innerHTML = '';  // Clear existing content
    
    filesData.forEach((file, index) => {
        const fileItem = document.createElement('div');
        fileItem.className = 'file-item';
        fileItem.innerHTML = `
            <span>${file.isExcel ? '📊' : '📄'} ${file.name}</span>
            <button onclick="removeFile(${index})">Remove</button>
        `;
        fileListEl.appendChild(fileItem);
    });
}
```

| Code | What It Does |
|------|--------------|
| `document.getElementById()` | Find an element by ID |
| `element.innerHTML = ''` | Clear all content inside |
| `document.createElement('div')` | Create a new `<div>` element |
| `element.className = '...'` | Set the CSS class |
| `element.innerHTML = \`...\`` | Set HTML content (template literal) |
| `parent.appendChild(child)` | Add element inside another |

#### 7. Chart Creation (Lines 2800-3500)

```javascript
function createTMAStackedChart() {
    const ctx = document.getElementById('dynamic-viz-chart').getContext('2d');
    
    // Destroy old chart if exists
    if (dynamicVizChart) dynamicVizChart.destroy();
    
    dynamicVizChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Workload 1', 'Workload 2'],  // X-axis labels
            datasets: [
                {
                    label: 'Frontend Bound',
                    data: [15, 20],
                    backgroundColor: '#ff6b6b'
                },
                {
                    label: 'Backend Bound', 
                    data: [40, 35],
                    backgroundColor: '#5f27cd'
                }
            ]
        },
        options: {
            responsive: true,
            scales: {
                x: { stacked: true },
                y: { stacked: true, max: 100 }
            }
        }
    });
}
```

Chart.js takes:
- A canvas element (`ctx`)
- Chart type (`'bar'`, `'line'`, `'pie'`, etc.)
- Data with labels and datasets
- Options for customization

#### 8. Custom Visualization Builder (Lines 2940-3200)

```javascript
function openCustomVisualization() {
    // Show the panel
    document.getElementById('custom-viz-panel').style.display = 'block';
    
    // Populate metrics list
    populateCustomMetricsList();
}

function populateCustomMetricsList() {
    const container = document.getElementById('custom-metrics-list');
    container.innerHTML = '';
    
    // Collect all unique metrics from all files
    const allMetrics = new Set();
    filesData.forEach(file => {
        Object.keys(file.parsed.metrics).forEach(m => allMetrics.add(m));
    });
    
    // Create checkbox for each metric
    allMetrics.forEach(metric => {
        const item = document.createElement('div');
        item.innerHTML = `
            <input type="checkbox" onchange="toggleCustomMetric('${metric}', this.checked)">
            <label>${metric}</label>
        `;
        container.appendChild(item);
    });
}

function generateCustomChart() {
    if (customSelectedMetrics.length === 0) {
        alert('Please select at least one metric');
        return;
    }
    createCustomVisualizationChart();
}
```

This allows users to:
1. Select any metrics from their data
2. Choose chart type (clustered or stacked)
3. Generate custom charts on demand

---

## How They Work Together

### The Flow

```
User Action → HTML Element → JavaScript Function → Update HTML/CSS
```

### Example: File Upload Flow

```
1. User drops file on upload area
   ↓
2. HTML: <div id="upload-area"> receives the drop event
   ↓
3. JavaScript: Event listener catches drop, calls handleFiles()
   ↓
4. JavaScript: Reads file, parses content, stores in filesData
   ↓
5. JavaScript: Calls updateFileList() to refresh display
   ↓
6. HTML: <div id="file-list"> gets new content
   ↓
7. CSS: .file-item styles make it look nice
```

### Example: Button Click Flow

```
HTML:
<button onclick="selectAllWorkloads()">Select All</button>

JavaScript:
function selectAllWorkloads() {
    // Find all checkboxes
    document.querySelectorAll('.workload-checkbox').forEach(cb => {
        cb.checked = true;  // Check each one
    });
    updateWorkloadSelection();  // Update the selection state
}

CSS:
.workload-checkbox:checked + label {
    background: var(--primary-color);  // Highlight when checked
}
```

---

## Common Patterns Explained

### Pattern 1: Show/Hide Elements

```javascript
// Show an element
document.getElementById('my-panel').style.display = 'block';

// Hide an element
document.getElementById('my-panel').style.display = 'none';
```

### Pattern 2: Loop Through Array

```javascript
const fruits = ['apple', 'banana', 'orange'];

// Method 1: forEach
fruits.forEach(fruit => {
    console.log(fruit);
});

// Method 2: for loop
for (let i = 0; i < fruits.length; i++) {
    console.log(fruits[i]);
}
```

### Pattern 3: Get Data from Input

```javascript
// Text input
const searchText = document.getElementById('search-input').value;

// Checkbox
const isChecked = document.getElementById('my-checkbox').checked;

// Select dropdown
const selectedValue = document.getElementById('my-select').value;
```

### Pattern 4: Add Event Handler

```javascript
// Method 1: In HTML
<button onclick="doSomething()">Click Me</button>

// Method 2: In JavaScript
document.getElementById('my-button').addEventListener('click', () => {
    doSomething();
});
```

### Pattern 5: Template Literals

```javascript
const name = "John";
const age = 25;

// Old way (concatenation)
const message = "Hello, " + name + "! You are " + age + " years old.";

// New way (template literal with backticks)
const message = `Hello, ${name}! You are ${age} years old.`;
```

### Pattern 6: Optional Chaining

```javascript
// Old way (can crash if element doesn't exist)
document.getElementById('maybe-exists').addEventListener('click', handleClick);

// New way (safe, won't crash)
document.getElementById('maybe-exists')?.addEventListener('click', handleClick);
```

The `?.` means "if this exists, continue; otherwise, just return undefined."

---

## Glossary of Terms

| Term | Definition |
|------|------------|
| **HTML** | Language for structuring web content |
| **CSS** | Language for styling web content |
| **JavaScript** | Language for adding interactivity |
| **DOM** | Document Object Model - the live representation of the HTML |
| **Element** | An HTML tag like `<div>`, `<p>`, `<button>` |
| **Selector** | A way to target elements (by tag, class, ID) |
| **Property** | A CSS characteristic like `color`, `padding` |
| **Function** | A reusable block of code |
| **Variable** | A named container for data |
| **Array** | A list of items `[1, 2, 3]` |
| **Object** | A collection of key-value pairs `{name: "John"}` |
| **Event** | Something that happens (click, hover, load) |
| **Event Listener** | Code that responds to events |
| **API** | Application Programming Interface - a set of functions |
| **Library** | Pre-written code you can use (Chart.js, SheetJS) |
| **CDN** | Content Delivery Network - servers that host libraries |
| **Canvas** | An HTML element for drawing graphics |
| **Responsive** | Adapts to different screen sizes |
| **Viewport** | The visible area of a web page |
| **Hex Color** | A color code like `#ff6b6b` |
| **RGBA** | Color with transparency `rgba(255, 0, 0, 0.5)` |
| **Callback** | A function passed to another function |
| **Template Literal** | String with backticks allowing `${variables}` |

---

## Quick Reference

### HTML Tags Used

| Tag | Purpose |
|-----|---------|
| `<div>` | Generic container |
| `<section>` | Logical section of content |
| `<header>` | Page header |
| `<footer>` | Page footer |
| `<h1>` to `<h6>` | Headings (1 is largest) |
| `<p>` | Paragraph |
| `<button>` | Clickable button |
| `<input>` | User input field |
| `<select>` | Dropdown menu |
| `<label>` | Label for form elements |
| `<canvas>` | Drawing surface |
| `<table>` | Data table |

### CSS Properties Used

| Property | Controls |
|----------|----------|
| `color` | Text color |
| `background` | Background color/image |
| `padding` | Space inside element |
| `margin` | Space outside element |
| `border` | Border around element |
| `font-size` | Text size |
| `display` | How element is displayed |
| `position` | Positioning method |
| `flex` | Flexbox layout |
| `grid` | Grid layout |
| `transition` | Animation on change |
| `transform` | Move/rotate/scale |

### JavaScript Methods Used

| Method | Purpose |
|--------|---------|
| `document.getElementById()` | Find element by ID |
| `document.querySelector()` | Find element by CSS selector |
| `document.querySelectorAll()` | Find all matching elements |
| `document.createElement()` | Create new element |
| `element.addEventListener()` | Attach event handler |
| `element.appendChild()` | Add child element |
| `element.innerHTML` | Get/set HTML content |
| `element.classList.add()` | Add CSS class |
| `element.classList.remove()` | Remove CSS class |
| `array.forEach()` | Loop through array |
| `array.map()` | Transform array |
| `array.filter()` | Filter array |
| `JSON.parse()` | Parse JSON string |
| `JSON.stringify()` | Convert to JSON string |

---

## Tips for Learning More

1. **Use Browser Developer Tools** (F12)
   - Inspect elements to see HTML structure
   - See applied CSS styles
   - Debug JavaScript with console

2. **Experiment**
   - Change values in the code and see what happens
   - Add `console.log()` to see values

3. **Online Resources**
   - [MDN Web Docs](https://developer.mozilla.org/) - Best reference
   - [W3Schools](https://www.w3schools.com/) - Tutorials
   - [JavaScript.info](https://javascript.info/) - Deep JS guide

4. **Practice**
   - Try modifying this application
   - Add a new button
   - Change colors in CSS
   - Create a new chart type

---

*This guide was created to help newcomers understand web development through the EMON Performance Analyzer codebase.*

*Last updated: December 29, 2025*
