# 🔬 EMON Performance Analyzer

A web-based tool for analyzing Intel® EMON (Event Monitor) performance data with interactive visualizations and TMA (Top-down Microarchitecture Analysis) support.

## ✨ Features

- 📊 Upload and analyze EMON CSV/Excel files
- 🎯 TMA (Top-down Microarchitecture Analysis) visualization
- 📈 Interactive charts and comparisons
- 🔄 Cross-file and single-file comparison modes
- 🔍 Workload filtering and search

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
emon_analyzer/
├── index.html      # Main HTML page
├── styles.css      # Stylesheet
├── app.js          # Main application logic
├── server.js       # Local development server
├── package.json    # Node.js dependencies
└── README.md       # This file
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
