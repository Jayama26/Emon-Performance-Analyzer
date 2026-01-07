# 🔬 EMON Performance Analyzer v3

A web-based tool for analyzing Intel® EMON (Event Monitor) performance data with interactive visualizations, TMA (Top-down Microarchitecture Analysis) support, and comprehensive export features.

## ✨ Features

- 📊 Upload and analyze EMON CSV/Excel files
- 🎯 TMA (Top-down Microarchitecture Analysis) visualization
- 📈 Interactive charts and comparisons
- 🔄 Cross-file and single-file comparison modes
- 🔍 Workload filtering and search
- 🏷️ Automatic workload categorization (MLC Bandwidth, MLC Latency, SPEC CPU, etc.)


### 🆕 New in v3: Enhanced Cross-Compiler Comparison

#### ⚙️ Compiler Configuration Modal
When compiler names are **not auto-detected** from your data, v3 allows you to:
- **View Detection Status** - See which compilers were auto-detected and which workloads have unknown compilers
- **Rename Compilers** - Give custom display names to detected compilers
- **Add Custom Mappings** - Define pattern-to-compiler mappings (e.g., "clang" → "Clang 15")
- **Manual Assignment** - Directly assign compilers to specific workloads when auto-detection fails

#### 🎯 Flexible Sub-Workload Selection
Instead of being limited to **SIR** (SPEC Integer Rate) or **SFR** (SPEC Floating Point Rate) groups:
- **Preset Mode** - Classic SIR/SFR toggle for standard SPEC CPU2017 analysis
- **Custom Mode** - Select individual sub-workloads for comparison:
  - Search/filter workloads by name
  - Quick actions: Select All, Clear All, Select SIR, Select SFR
  - Mix and match any workloads across benchmark suites
  - Real-time update of comparison tables and charts

#### 🔧 How to Use
1. Upload your EMON CSV/Excel file
2. Navigate to **Cross-Compiler Analysis** section
3. Click **⚙️ Configure Compilers** if compilers weren't detected
4. Switch to **🎯 Custom Selection** mode to pick specific workloads
5. Run analysis to see comparisons


### Features from v2

#### 🎨 Theme Support
- **Dark/Light Theme Toggle** - Switch between dark and light modes with the theme button in the header
- **Theme Persistence** - Your theme preference is saved in localStorage

#### 🔥 Heatmap View
- **Interactive Heatmap** - Visual comparison of metrics across all selected workloads
- **TMA Sub-Metrics** - Drill down into TMA categories:
  - 🔴 Frontend Bound Sub-metrics
  - 🟣 Backend Bound Sub-metrics
  - 🟡 Bad Speculation Sub-metrics
  - 🟢 Retiring Sub-metrics
- **Other Categories** - Cache, Memory, CPU metrics heatmaps
- **Color-Coded Cells** - Instantly identify high/low values with gradient colors
- **Sticky Headers** - Fixed header row while scrolling

#### 📄 PDF Export
Export comprehensive PDF reports with automatically generated charts:
- TMA Analysis - Stacked Column Chart
- IPC + TMA Analysis - Combination Chart
- Cache Hierarchy - MPI Comparison
- Backend Analysis - Memory vs Core Bound
- Cache Bound Breakdown - L1/L2/L3/Store
- Compiler Comparison Chart (when available)

#### 📊 Chart Downloads (Compiler Comparison)
- **PNG Export** - High-quality PNG images
- **JPG Export** - JPG with white background
- **SVG Export** - Scalable vector graphics

#### ℹ️ Metric Formula & Description Tooltips

Every metric in tables now has a small ℹ️ info icon. Click it to instantly view:
- The **formula** used to calculate the metric (in readable math format)
- A detailed **description** of what the metric means
- The **hardware events** (counters) used

This is powered by a new `metricsDatabase.js` file, which contains 100+ Intel EMON metric definitions, formulas, and descriptions. The tooltip works everywhere you see a metric name (tables, TMA, heatmap, etc.).

**How to use:**
1. Hover or click the ℹ️ icon next to any metric name in a table
2. A tooltip will appear with formula, description, and events
3. Click outside the tooltip or the × button to close

**Why it matters:**
- No more guessing what a metric means or how it's calculated
- Instantly see the math and hardware events behind every number
- Great for both beginners and advanced users

#### 📋 Summary Report
- Generate comparison summary with insights and recommendations
- TMA analysis averages
- Bottleneck detection
- Performance recommendations
- Export as Text or JSON

## 🚀 Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) (version 14 or higher)
- npm (comes with Node.js)

### Installation

1. **Clone the repository** (or download and extract the ZIP):
   ```bash
   git clone https://github.com/YOUR_USERNAME/emon-analyzer.git
   cd emon-analyzer
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the server**:
   ```bash
   npm start
   ```

4. **Open your browser** and go to:
   ```
   http://localhost:3000
   ```

## 📁 Project Structure

```
emon_analyzer_v2/
├── index.html      # Main HTML page with theme toggle and heatmap panel
├── styles.css      # Stylesheet with dark/light theme support
├── app.js          # Main application logic (export, heatmap, themes)
├── server.js       # Local development server
├── package.json    # Node.js dependencies
├── README.md       # This file
├── DOCUMENTATION.md # Technical documentation
└── BEGINNERS_GUIDE.md # Beginner-friendly code explanation
```

## 🔧 Alternative: Run Without Node.js

If you don't have Node.js, you can also run this using Python:

```bash
# Python 3
python -m http.server 3000

# Then open http://localhost:3000 in your browser
```

Or use VS Code's "Live Server" extension.

## 📤 Usage

1. Launch the application
2. Upload your EMON CSV or Excel files
3. Select event categories to analyze
4. Choose workloads for comparison
5. View interactive charts and analysis
6. **Toggle theme** using the 🌙/☀️ button in the header
7. **View heatmap** by clicking the 🔥 Heatmap button
8. **Export to PDF** for comprehensive reports
9. **Download charts** from the Compiler Comparison section

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

MIT License - feel free to use and modify for your needs.

## 📚 Documentation

- [DOCUMENTATION.md](DOCUMENTATION.md) - Detailed technical documentation
- [BEGINNERS_GUIDE.md](BEGINNERS_GUIDE.md) - Getting started guide
