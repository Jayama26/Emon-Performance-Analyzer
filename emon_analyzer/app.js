// EMON Performance Analyzer - Main Application
// Global data storage
let filesData = [];
let parsedMetrics = {};
let systemConfig = {
    l1Cache: 32,
    l2Cache: 256,
    l3Cache: 30,
    memorySpeed: 3200,
    numCores: 40,
    baseFreq: 2.9
};

// Selected workloads for analysis
let selectedWorkloads = [];
let comparisonMode = 'cross-file'; // 'cross-file' or 'single-file'
let selectedFileIndex = 0;

// Compiler comparison mode
let compilerComparisonEnabled = false;
let selectedCompilers = ['ic18', 'gcc', 'ic23'];
let activeTMAFilter = null;

// Workload Categories Definition
// Categories based on workload prefix patterns
// Supports both standard format and Hopper format
const workloadCategories = {
    'MLC Bandwidth': {
        // EXACT prefixes only - must start with these
        // Standard format: R_, W2_, W3_, etc.
        // Hopper format: LoadedLatency_bw_l3, c2m_bw_lat_bw with -R/-W params
        prefixes: ['R_', 'W2_', 'W3_', 'W5_', 'W6_', 'W7_', 'W8_', 'W9_', 'W10_', 'W11_'],
        hopperPatterns: [
            'LoadedLatency_bw_l3', 'Core2mem_LoadedLatency_bw_l3', 'bw_l3',
            // c2m_bw_lat with traffic types (R, W2, W3, etc.) - parsed from Parameters column
            'c2m_bw_lat_bw_R', 'c2m_bw_lat_bw_W2', 'c2m_bw_lat_bw_W3', 'c2m_bw_lat_bw_W5',
            'c2m_bw_lat_bw_W6', 'c2m_bw_lat_bw_W7', 'c2m_bw_lat_bw_W8', 'c2m_bw_lat_bw_W9', 
            'c2m_bw_lat_bw_W10', 'c2m_bw_lat_bw_W11'
        ],
        exactMatch: true,
        color: { bg: 'rgba(0, 113, 197, 0.8)', border: 'rgb(0, 113, 197)' },  // Intel Blue
        shortLabel: 'B/W',
        description: 'Memory Bandwidth benchmarks using MLC tool'
    },
    'MLC Latency': {
        // Standard format: ddr_latency_, latency_l3_, etc.
        // Hopper format: Core2mem_IdleLatency_*, Core2mem_C2CLatency_*, IdleLatency_*
        prefixes: ['ddr_latency_', 'ddr_latency_random_', 'latency_l3_', 'latency_L3_', 
                   'local_c2c_l2_hitm_', 'local_c2c_l2_hite_'],
        hopperPatterns: [
            'C2CLatency_local_c2c_l2_hite', 'C2CLatency_local_c2c_l2_hitm',
            'IdleLatency_ddr_latency', 'IdleLatency_ddr_latency_random',
            'IdleLatency_Latency_L1_MLC', 'IdleLatency_Latency_L2_MLC', 'IdleLatency_latency_L3',
            'IdleLatency_latency_L1_MLC', 'IdleLatency_latency_L2_MLC',
            'Core2mem_IdleLatency_ddr_latency', 'Core2mem_IdleLatency_ddr_latency_random',
            'Core2mem_IdleLatency_latency_L3', 'Core2mem_IdleLatency_Latency_L3',
            'Core2mem_IdleLatency_latency_L1_MLC', 'Core2mem_IdleLatency_latency_L2_MLC',
            'Core2mem_C2CLatency_local_c2c_l2_hite', 'Core2mem_C2CLatency_local_c2c_l2_hitm'
        ],
        exactMatch: true,
        color: { bg: 'rgba(255, 107, 107, 0.8)', border: 'rgb(255, 107, 107)' },  // Red
        shortLabel: 'Lat',
        description: 'Memory Latency benchmarks using MLC tool'
    },
    'Inst Latency': {
        // Hopper format: Core2mem_InstLatency_latency_L1, Core2mem_InstLatency_latency_L2
        prefixes: [],
        hopperPatterns: [
            'InstLatency_latency_L1', 'InstLatency_latency_L2',
            'Core2mem_InstLatency_latency_L1', 'Core2mem_InstLatency_latency_L2'
        ],
        exactMatch: true,
        color: { bg: 'rgba(255, 159, 67, 0.8)', border: 'rgb(255, 159, 67)' },  // Orange-Yellow
        shortLabel: 'Lat',
        description: 'Instruction Latency benchmarks'
    },
    'AIGEMM': {
        // Hopper format: ServerAIGEMM_*
        prefixes: ['AIGEMM_', 'ServerAIGEMM_'],
        hopperPatterns: ['ServerAIGEMM', 'TMUL_AI_BGEMM_AMX'],
        exactMatch: true,
        color: { bg: 'rgba(156, 39, 176, 0.8)', border: 'rgb(156, 39, 176)' },  // Deep Purple
        shortLabel: 'AIGEMM',
        description: 'AI GEMM (AMX-based Matrix Multiplication)'
    },
    'SpecJBB': {
        prefixes: ['Specjbb2015_', 'specjbb2015_', 'SPECjbb2015_'],
        hopperPatterns: ['ServerSpecjbb_specjbb2015', 'ServerSpecjbb'],
        exactMatch: true,
        color: { bg: 'rgba(40, 167, 69, 0.8)', border: 'rgb(40, 167, 69)' },  // Green
        shortLabel: 'SpecJBB',
        description: 'SPECjbb2015 Java Business Benchmark'
    },
    'Stream': {
        prefixes: ['StreamOMP_AVX2_', 'streamomp_avx2_', 'Stream_', 'STREAM_'],
        hopperPatterns: ['ServerStreamOMP_StreamOMP_AVX2', 'ServerStreamOMP'],
        exactMatch: true,
        color: { bg: 'rgba(254, 202, 87, 0.8)', border: 'rgb(254, 202, 87)' },  // Yellow
        shortLabel: 'Stream',
        description: 'STREAM Memory Bandwidth Benchmark'
    },
    'GEMM': {
        prefixes: ['MKL_DGEMM_OMP_', 'mkl_dgemm_omp_', 'DGEMM_', 'dgemm_'],
        hopperPatterns: ['ServerGEMM_MKL_DGEMM_OMP', 'ServerGEMM'],
        exactMatch: true,
        color: { bg: 'rgba(95, 39, 205, 0.8)', border: 'rgb(95, 39, 205)' },  // Purple
        shortLabel: 'GEMM',
        description: 'Matrix Multiplication (DGEMM) Benchmark'
    },
    'SPEC CPU': {
        // SPEC CPU is identified by compiler or Hopper workload name
        prefixes: [],
        hopperPatterns: ['ServerCPU2017gcc818', 'ServerCPU2017ic18', 'ServerCPU2017ic23', 'ServerCPU2017gcc'],
        compilers: ['ic18', 'ic23', 'gcc'],  // Workloads with these compilers are SPEC CPU
        color: { bg: 'rgba(0, 174, 239, 0.8)', border: 'rgb(0, 174, 239)' },  // Light Blue
        shortLabel: null,  // For SPEC CPU, we show the compiler instead (IC18, GCC, IC23)
        description: 'SPEC CPU 2017 Benchmark Suite'
    },
    'Linpack': {
        prefixes: ['Linpack_', 'linpack_', 'HPL_'],
        hopperPatterns: ['ServerLinpack_Linpack_Xeon', 'ServerLinpack'],
        exactMatch: true,
        color: { bg: 'rgba(241, 144, 102, 0.8)', border: 'rgb(241, 144, 102)' },  // Orange
        shortLabel: 'LINPACK',
        description: 'Linpack/HPL Linear Algebra Benchmark'
    }
};

// Default color for uncategorized workloads
const defaultWorkloadColor = { bg: 'rgba(131, 149, 167, 0.8)', border: 'rgb(131, 149, 167)' };

// Function to get workload category
// Now accepts optional compiler parameter
// Supports both standard format and Hopper format
function getWorkloadCategory(workloadName, compiler = null) {
    if (!workloadName) return null;
    
    // Clean workload name - remove leading numbers and dashes (e.g., "1-R_" -> "R_")
    const cleanName = workloadName.replace(/^\d+-/, '');
    const lowerName = cleanName.toLowerCase();
    const fullLowerName = workloadName.toLowerCase();
    
    // First check prefix-based categories (MLC, Stream, GEMM, etc.)
    for (const [categoryName, categoryData] of Object.entries(workloadCategories)) {
        // Skip SPEC CPU here - it's compiler-based (check later)
        if (categoryName === 'SPEC CPU') continue;
        
        // Check standard prefixes
        if (categoryData.prefixes && categoryData.prefixes.length > 0) {
            for (const prefix of categoryData.prefixes) {
                // Use exact prefix match - workload must START with the prefix
                if (lowerName.startsWith(prefix.toLowerCase())) {
                    return categoryName;
                }
            }
        }
        
        // Check Hopper patterns (can be anywhere in the name)
        if (categoryData.hopperPatterns && categoryData.hopperPatterns.length > 0) {
            for (const pattern of categoryData.hopperPatterns) {
                if (fullLowerName.includes(pattern.toLowerCase())) {
                    return categoryName;
                }
            }
        }
    }
    
    // Check SPEC CPU by compiler
    if (compiler) {
        const specCpuCategory = workloadCategories['SPEC CPU'];
        if (specCpuCategory.compilers && specCpuCategory.compilers.includes(compiler.toLowerCase())) {
            return 'SPEC CPU';
        }
    }
    
    // Check SPEC CPU by Hopper patterns (when compiler not available)
    const specCpuCategory = workloadCategories['SPEC CPU'];
    if (specCpuCategory.hopperPatterns) {
        for (const pattern of specCpuCategory.hopperPatterns) {
            if (fullLowerName.includes(pattern.toLowerCase())) {
                return 'SPEC CPU';
            }
        }
    }
    
    return null;
}

// Function to get color for a workload based on its category
function getWorkloadColor(workloadName, compiler = null) {
    const category = getWorkloadCategory(workloadName, compiler);
    if (category && workloadCategories[category]) {
        return workloadCategories[category].color;
    }
    return defaultWorkloadColor;
}

// Function to get workload category info (icon, description)
function getWorkloadCategoryInfo(workloadName, compiler = null) {
    const category = getWorkloadCategory(workloadName, compiler);
    if (category && workloadCategories[category]) {
        return {
            name: category,
            ...workloadCategories[category]
        };
    }
    return {
        name: 'Other',
        icon: '📋',
        shortLabel: null,  // Will show N/A for truly uncategorized workloads
        description: 'Uncategorized workload',
        color: defaultWorkloadColor
    };
}

// Chart instances
let mainChart = null;
let comparisonChart = null;
let pieChart = null;
let radarChart = null;

// TMA Sub-metrics by category - Complete Hierarchy from TMA Analysis
const tmaSubMetrics = {
    frontend: [
        'metric_TMA_Frontend_Bound(%)',
        'metric_TMA_..Fetch_Latency(%)',
        'metric_TMA_....ICache_Misses(%)',
        'metric_TMA_....ITLB_Misses(%)',
        'metric_TMA_....Branch_Resteers(%)',
        'metric_TMA_......Mispredicts_Resteers(%)',
        'metric_TMA_......Clears_Resteers(%)',
        'metric_TMA_......Unknown_Branches(%)',
        'metric_TMA_....MS_Switches(%)',
        'metric_TMA_....LCP(%)',
        'metric_TMA_....DSB_Switches(%)',
        'metric_TMA_..Fetch_Bandwidth(%)',
        'metric_TMA_....MITE(%)',
        'metric_TMA_......Decoder0_Alone(%)',
        'metric_TMA_....DSB(%)'
    ],
    badspec: [
        'metric_TMA_Bad_Speculation(%)',
        'metric_TMA_..Branch_Mispredicts(%)',
        'metric_TMA_..Other_Mispredicts(%)',
        'metric_TMA_..Machine_Clears(%)',
        'metric_TMA_....Other_Nukes(%)'
    ],
    backend: [
        'metric_TMA_Backend_Bound(%)',
        // Memory Bound hierarchy
        'metric_TMA_..Memory_Bound(%)',
        'metric_TMA_....L1_Bound(%)',
        'metric_TMA_......DTLB_Load(%)',
        'metric_TMA_........Load_STLB_Hit(%)',
        'metric_TMA_........Load_STLB_Miss(%)',
        'metric_TMA_......Store_Fwd_Blk(%)',
        'metric_TMA_......Lock_Latency(%)',
        'metric_TMA_......Split_Loads(%)',
        'metric_TMA_......FB_Full(%)',
        'metric_TMA_....L2_Bound(%)',
        'metric_TMA_....L3_Bound(%)',
        'metric_TMA_......Contested_Accesses(%)',
        'metric_TMA_......Data_Sharing(%)',
        'metric_TMA_......L3_Hit_Latency(%)',
        'metric_TMA_......SQ_Full(%)',
        'metric_TMA_......MEM_Bandwidth(%)',
        'metric_TMA_......MBA_Stalls(%)',
        'metric_TMA_......MEM_Latency(%)',
        'metric_TMA_........Local_DRAM(%)',
        'metric_TMA_........Remote_DRAM(%)',
        'metric_TMA_........Remote_Cache(%)',
        'metric_TMA_....Store_Bound(%)',
        'metric_TMA_......Store_Latency(%)',
        'metric_TMA_......False_Sharing(%)',
        'metric_TMA_......Split_Stores(%)',
        'metric_TMA_......Streaming_Stores(%)',
        'metric_TMA_......DTLB_Store(%)',
        'metric_TMA_........Store_STLB_Hit(%)',
        'metric_TMA_........Store_STLB_Miss(%)',
        // Core Bound hierarchy
        'metric_TMA_..Core_Bound(%)',
        'metric_TMA_....Divider(%)',
        'metric_TMA_....Ports_Utilization(%)',
        'metric_TMA_......Ports_Utilized_0(%)',
        'metric_TMA_........Serializing_Operation(%)',
        'metric_TMA_..........Slow_Pause(%)',
        'metric_TMA_..........C01_WAIT(%)',
        'metric_TMA_..........C02_WAIT(%)',
        'metric_TMA_..........Memory_Fence(%)',
        'metric_TMA_........Mixing_Vectors(%)',
        'metric_TMA_........AMX_Busy(%)',
        'metric_TMA_......Ports_Utilized_1(%)',
        'metric_TMA_......Ports_Utilized_2(%)',
        'metric_TMA_......Ports_Utilized_3m(%)',
        'metric_TMA_........ALU_Op_Utilization(%)',
        'metric_TMA_..........Port_0(%)',
        'metric_TMA_..........Port_1(%)',
        'metric_TMA_..........Port_6(%)',
        'metric_TMA_..........Load_Op_Utilization(%)',
        'metric_TMA_..........Store_Op_Utilization(%)'
    ],
    retiring: [
        'metric_TMA_Retiring(%)',
        // Light Operations hierarchy
        'metric_TMA_..Light_Operations(%)',
        'metric_TMA_....FP_Arith(%)',
        'metric_TMA_......X87_Use(%)',
        'metric_TMA_......FP_Scalar(%)',
        'metric_TMA_......FP_Vector(%)',
        'metric_TMA_........FP_Vector_128b(%)',
        'metric_TMA_........FP_Vector_256b(%)',
        'metric_TMA_........FP_Vector_512b(%)',
        'metric_TMA_......FP_AMX(%)',
        'metric_TMA_....Int_Operations(%)',
        'metric_TMA_......Int_Vector_128b(%)',
        'metric_TMA_......Int_Vector_256b(%)',
        'metric_TMA_......Int_AMX(%)',
        'metric_TMA_......Shuffles_256b(%)',
        'metric_TMA_....Memory_Operations(%)',
        'metric_TMA_....Fused_Instructions(%)',
        'metric_TMA_....Non_Fused_Branches(%)',
        'metric_TMA_....Nop_Instructions(%)',
        'metric_TMA_....Other_Light_Ops(%)',
        // Heavy Operations hierarchy
        'metric_TMA_..Heavy_Operations(%)',
        'metric_TMA_....Few_Uops_Instructions(%)',
        'metric_TMA_....Microcode_Sequencer(%)',
        'metric_TMA_......Assists(%)',
        'metric_TMA_........Page_Faults(%)',
        'metric_TMA_........FP_Assists(%)',
        'metric_TMA_........AVX_Assists(%)',
        'metric_TMA_......CISC(%)'
    ]
};

// EMON Event Categories with descriptions
const emonEventCategories = {
    tma: {
        name: 'TMA Analysis',
        description: 'Top-down Microarchitecture Analysis metrics for CPU pipeline efficiency',
        icon: '🎯',
        keywords: ['TMA_', 'Frontend_Bound', 'Backend_Bound', 'Bad_Speculation', 'Retiring']
    },
    memory: {
        name: 'Memory Bandwidth',
        description: 'Memory read/write bandwidth, DDR data rates, and memory controller metrics',
        icon: '📊',
        keywords: ['memory bandwidth', 'DDR', 'memory avg entries', 'WPQ', 'RPQ']
    },
    cache: {
        name: 'Cache Performance',
        description: 'L1, L2, L3 cache hit rates, miss ratios (MPI), and cache latencies',
        icon: '💾',
        keywords: ['L1D', 'L2', 'LLC', 'cache', 'MPI', 'demand data read']
    },
    latency: {
        name: 'Memory Latency',
        description: 'Memory access latencies including LLC miss latency, load/store latencies',
        icon: '🕐',
        keywords: ['latency', 'Latency', '(ns)', 'miss latency', 'ORO']
    },
    tlb: {
        name: 'TLB Performance',
        description: 'Translation Lookaside Buffer metrics including ITLB/DTLB miss rates',
        icon: '📑',
        keywords: ['ITLB', 'DTLB', 'STLB', 'TLB', 'page walk']
    },
    cpu: {
        name: 'CPU Metrics',
        description: 'Core frequency, utilization, CPI/IPC, branch prediction, instruction counts',
        icon: '⚡',
        keywords: ['CPU', 'frequency', 'CPI', 'IPC', 'utilization', 'branch mispredict', 'loads per instr', 'stores per instr']
    },
    power: {
        name: 'Power & Energy',
        description: 'Package power, DRAM power consumption metrics',
        icon: '🔋',
        keywords: ['power', 'watts', 'DRAM power', 'package power']
    },
    uncore: {
        name: 'Uncore/CHA',
        description: 'Caching and Home Agent, snoop filter, directory metrics',
        icon: '🔗',
        keywords: ['CHA', 'SF ', 'TOR', 'OSB', 'snoop filter', 'directory']
    },
    interconnect: {
        name: 'Interconnect',
        description: 'UPI, HA (Home Agent), B2CMI, cross-socket communication metrics',
        icon: '🌐',
        keywords: ['HA ', 'UPI', 'B2CMI', 'XPT', 'M3UPI']
    },
    prefetch: {
        name: 'Prefetching',
        description: 'Hardware prefetch effectiveness and LLC prefetch metrics',
        icon: '🔄',
        keywords: ['prefetch', 'Prefetch', 'XPT prefetch']
    }
};

// SPEC CPU2017 benchmark detection patterns
const specBenchmarkPatterns = [
    '503.bwaves', '507.cactuBSSN', '508.namd', '510.parest', '511.povray',
    '519.lbm', '521.wrf', '526.blender', '527.cam4', '538.imagick',
    '544.nab', '549.fotonik3d', '554.roms', '557.xz', '600.perlbench',
    '602.gcc', '605.mcf', '620.omnetpp', '623.xalancbmk', '625.x264',
    '631.deepsjeng', '641.leela', '648.exchange2', '657.xz',
    'bwaves_r', 'cactuBSSN_r', 'namd_r', 'parest_r', 'povray_r',
    'lbm_r', 'wrf_r', 'blender_r', 'cam4_r', 'imagick_r',
    'nab_r', 'fotonik3d_r', 'roms_r', 'perlbench_r', 'gcc_r',
    'mcf_r', 'omnetpp_r', 'xalancbmk_r', 'x264_r', 'deepsjeng_r',
    'leela_r', 'exchange2_r'
];

// SPEC CPU2017 Integer Rate (SIR) workloads
const SIR_WORKLOADS = [
    '500.perlbench_r',
    '502.gcc_r',
    '505.mcf_r',
    '520.omnetpp_r',
    '523.xalancbmk_r',
    '525.x264_r',
    '531.deepsjeng_r',
    '541.leela_r',
    '548.exchange2_r',
    '557.xz_r'
];

// SPEC CPU2017 Floating Point Rate (SFR) workloads
const SFR_WORKLOADS = [
    '503.bwaves_r',
    '507.cactuBSSN_r',
    '508.namd_r',
    '510.parest_r',
    '511.povray_r',
    '519.lbm_r',
    '521.wrf_r',
    '526.blender_r',
    '527.cam4_r',
    '538.imagick_r',
    '544.nab_r',
    '549.fotonik3d_r',
    '554.roms_r'
];

// Cross-Compiler Analysis TMA Metrics
const CROSS_COMPILER_TMA_METRICS = [
    { key: 'metric_TMA_Frontend_Bound(%)', name: 'Frontend Bound', category: 'frontend' },
    { key: 'metric_TMA_Backend_Bound(%)', name: 'Backend Bound', category: 'backend' },
    { key: 'metric_TMA_Retiring(%)', name: 'Retiring', category: 'retiring' },
    { key: 'metric_TMA_Bad_Speculation(%)', name: 'Bad Speculation', category: 'badspec' },
    { key: 'metric_TMA_..Core_Bound(%)', name: 'Core Bound', category: 'backend' },
    { key: 'metric_TMA_..Memory_Bound(%)', name: 'Memory Bound', category: 'backend' }
];

// Store cross-compiler analysis results
let crossCompilerData = {
    compilers: [],
    sirAvailability: {},
    sfrAvailability: {},
    workloadMetrics: {}
};

// Metric categories for organization
const metricCategories = {
    tma: [
        'metric_TMA_Frontend_Bound(%)',
        'metric_TMA_Bad_Speculation(%)',
        'metric_TMA_Backend_Bound(%)',
        'metric_TMA_Retiring(%)',
        'metric_TMA_..Fetch_Latency(%)',
        'metric_TMA_..Fetch_Bandwidth(%)',
        'metric_TMA_..Branch_Mispredicts(%)',
        'metric_TMA_..Machine_Clears(%)',
        'metric_TMA_..Memory_Bound(%)',
        'metric_TMA_..Core_Bound(%)',
        'metric_TMA_....L1_Bound(%)',
        'metric_TMA_....L2_Bound(%)',
        'metric_TMA_....L3_Bound(%)',
        'metric_TMA_....Store_Bound(%)',
        'metric_TMA_....MEM_Bandwidth(%)',
        'metric_TMA_....MEM_Latency(%)'
    ],
    memory: [
        'metric_memory bandwidth read (MB/sec)',
        'metric_memory bandwidth write (MB/sec)',
        'metric_memory bandwidth total (MB/sec)',
        'metric_DDR data rate (MT/sec)',
        'metric_memory avg entries in RPQ',
        'metric_memory avg entries in WPQ',
        'metric_memory RPQ PCH0 read latency (ns)',
        'metric_memory RPQ PCH1 read latency (ns)',
        'metric_DRAM power (watts)'
    ],
    cache: [
        'metric_L1D MPI (includes data+rfo w/ prefetches)',
        'metric_L2 MPI (includes code+data+rfo w/ prefetches)',
        'metric_LLC MPI (includes code+data+rfo w/ prefetches)',
        'metric_L1D demand data read hits per instr',
        'metric_L2 demand data read hits per instr',
        'metric_L2 demand data read MPI',
        'metric_LLC data read MPI (demand+prefetch)',
        'metric_Average LLC demand data read miss latency (in ns)',
        'metric_Load_L2_Miss_Latency_using_ORO_events(ns)',
        'metric_Load_L3_Miss_Latency_using_ORO_events(ns)'
    ],
    cpu: [
        'metric_CPU operating frequency (in GHz)',
        'metric_CPU utilization %',
        'metric_CPU utilization% in kernel mode',
        'metric_CPI',
        'metric_TMA_Info_Core_CoreIPC',
        'metric_core c6 residency %',
        'metric_branch mispredict ratio',
        'metric_loads per instr',
        'metric_stores per instr'
    ],
    power: [
        'metric_package power (watts)',
        'metric_DRAM power (watts)'
    ]
};

// Initialize application
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
});

function initializeEventListeners() {
    // File upload handlers
    const uploadArea = document.getElementById('upload-area');
    const fileInput = document.getElementById('file-input');
    
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });
    
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });
    
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        handleFiles(e.dataTransfer.files);
    });
    
    fileInput.addEventListener('change', (e) => {
        handleFiles(e.target.files);
    });
    
    // Analysis controls - use optional chaining since these buttons may not exist
    document.getElementById('analyze-btn')?.addEventListener('click', showWorkloadSelection);
    document.getElementById('compare-btn')?.addEventListener('click', showWorkloadSelection);
    
    // Workload selection controls
    document.getElementById('select-all-btn')?.addEventListener('click', selectAllWorkloads);
    document.getElementById('deselect-all-btn')?.addEventListener('click', deselectAllWorkloads);
    document.getElementById('workload-search')?.addEventListener('input', filterWorkloads);
    document.getElementById('apply-selection-btn')?.addEventListener('click', applySelectionAndAnalyze);
    
    // Category legend click handlers are now added dynamically in updateCategoryLegend()
    
    // Compiler comparison toggle
    document.getElementById('compiler-comparison-toggle')?.addEventListener('change', handleCompilerComparisonToggle);
    
    // Compiler checkbox listeners
    document.querySelectorAll('.compiler-checkbox input[type="checkbox"]').forEach(checkbox => {
        checkbox.addEventListener('change', handleCompilerSelection);
    });
    
    // Comparison mode radio buttons
    document.querySelectorAll('input[name="comparison-mode"]').forEach(radio => {
        radio.addEventListener('change', handleComparisonModeChange);
    });
    
    document.getElementById('selected-file')?.addEventListener('change', (e) => {
        selectedFileIndex = parseInt(e.target.value);
        populateWorkloadGrid();
    });
    
    // Table search
    document.getElementById('table-search')?.addEventListener('input', filterTable);
    document.getElementById('table-filter')?.addEventListener('change', filterTable);
}

function handleFiles(files) {
    const validExtensions = ['.csv', '.xlsx', '.xls'];
    const fileArray = Array.from(files).filter(file => 
        validExtensions.some(ext => file.name.toLowerCase().endsWith(ext))
    );
    
    if (fileArray.length === 0) return;
    
    let loadedCount = 0;
    const totalFiles = fileArray.length;
    
    fileArray.forEach(file => {
        const isExcel = file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls');
        const reader = new FileReader();
        
        reader.onload = (e) => {
            const isHopper = file.name.toLowerCase().includes('hopper');
            let content;
            let parsed;
            
            if (isExcel) {
                // Parse Excel file using SheetJS
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                // Convert first sheet to CSV format
                const firstSheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[firstSheetName];
                content = XLSX.utils.sheet_to_csv(worksheet);
                parsed = parseCSV(content, isHopper);
            } else {
                // CSV file
                content = e.target.result;
                parsed = parseCSV(content, isHopper);
            }
            
            filesData.push({
                name: file.name,
                size: file.size,
                content: content,
                isHopper: isHopper,
                isExcel: isExcel,
                parsed: parsed
            });
            
            updateFileList();
            
            loadedCount++;
            
            // Only show panel after ALL files are loaded
            if (loadedCount === totalFiles) {
                showWorkloadDetectionPanel();
            }
        };
        
        if (isExcel) {
            reader.readAsArrayBuffer(file);
        } else {
            reader.readAsText(file);
        }
    });
}

// Show workload detection panel after file upload
function showWorkloadDetectionPanel() {
    // Show event categories
    document.getElementById('event-categories').style.display = 'block';
    populateEventCategories();
    
    // Show workload selection
    const workloadSection = document.getElementById('workload-selection');
    workloadSection.style.display = 'block';
    
    // Show file comparison options if multiple files
    const comparisonModeContainer = document.getElementById('comparison-mode-container');
    const fileSelectorContainer = document.getElementById('file-selector-container');
    
    if (filesData.length > 1) {
        comparisonModeContainer.style.display = 'block';
        populateFileSelector();
        
        // Default to cross-file comparison when multiple files
        comparisonMode = 'cross-file';
        const crossFileRadio = document.querySelector('input[name="comparison-mode"][value="cross-file"]');
        if (crossFileRadio) crossFileRadio.checked = true;
        fileSelectorContainer.style.display = 'none';
    } else {
        comparisonModeContainer.style.display = 'none';
        comparisonMode = 'single-file';
        selectedFileIndex = 0;
    }
    
    populateWorkloadGrid();
    
    // Update category legend immediately after files are loaded
    updateCategoryLegend();
    
    // Expand the workload panel to ensure content is visible
    expandWorkloadPanel();
    
    // Check for SPEC benchmarks and show cross-compiler analysis option
    checkForSPECBenchmarksAndShowPanel();
    
    // Scroll to event categories
    document.getElementById('event-categories').scrollIntoView({ behavior: 'smooth' });
}

// Check for SPEC benchmarks and show the cross-compiler analysis panel
function checkForSPECBenchmarksAndShowPanel() {
    let hasMultipleCompilers = false;
    const detectedCompilers = new Set();
    
    filesData.forEach(file => {
        file.parsed.compilers.forEach(compiler => {
            if (compiler !== 'unknown' && compiler !== 'linpack') {
                detectedCompilers.add(compiler);
            }
        });
    });
    
    if (detectedCompilers.size >= 2) {
        // Show cross-compiler analysis panel
        document.getElementById('cross-compiler-analysis').style.display = 'block';
        
        // Populate the file selector for cross-compiler analysis
        populateCrossCompilerFileSelector();
    }
}

// Show popup when multiple files are detected
function showMultiFileDetectionPopup() {
    // Remove any existing popup
    document.querySelector('.multi-file-popup')?.remove();
    document.querySelector('.multi-file-backdrop')?.remove();
    
    const popup = document.createElement('div');
    popup.className = 'multi-file-popup';
    popup.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(145deg, #1a1a2e, #16213e);
        padding: 2rem;
        border-radius: 16px;
        z-index: 1001;
        box-shadow: 0 20px 60px rgba(0,0,0,0.5);
        border: 1px solid rgba(0, 174, 239, 0.3);
        max-width: 550px;
        animation: popupFadeIn 0.3s ease;
    `;
    
    const filesList = filesData.map((f, i) => `
        <div style="display: flex; align-items: center; gap: 0.75rem; padding: 0.5rem; background: rgba(0,0,0,0.2); border-radius: 6px; margin: 0.25rem 0;">
            <span style="font-size: 1.2rem;">📄</span>
            <div>
                <div style="color: #fff; font-size: 0.9rem;">${f.name}</div>
                <div style="color: #888; font-size: 0.75rem;">${f.parsed.workloads.length} workloads detected</div>
            </div>
        </div>
    `).join('');
    
    popup.innerHTML = `
        <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1.5rem;">
            <span style="font-size: 2.5rem;">📊</span>
            <div>
                <h3 style="margin: 0; color: #00aeef; font-size: 1.3rem;">Multiple Files Detected!</h3>
                <p style="margin: 0.5rem 0 0; color: #aaa; font-size: 0.9rem;">
                    Found ${filesData.length} files with ${filesData.reduce((a, f) => a + f.parsed.workloads.length, 0)} total workloads
                </p>
            </div>
        </div>
        
        <div style="margin-bottom: 1.5rem;">
            ${filesList}
        </div>
        
        <p style="color: #ddd; font-size: 0.95rem; line-height: 1.6; margin-bottom: 1.5rem;">
            How would you like to compare workloads?
        </p>
        
        <div style="display: flex; flex-direction: column; gap: 0.75rem; margin-bottom: 1.5rem;">
            <button onclick="selectComparisonMode('cross-file')" style="
                padding: 1rem 1.5rem;
                border: 1px solid rgba(0, 174, 239, 0.3);
                border-radius: 8px;
                background: rgba(0, 174, 239, 0.1);
                color: white;
                cursor: pointer;
                text-align: left;
            ">
                <strong style="color: #00aeef;">🔄 Cross-File Comparison</strong><br>
                <small style="color: #aaa;">Compare same workloads across different files</small>
            </button>
            <button onclick="selectComparisonMode('single-file')" style="
                padding: 1rem 1.5rem;
                border: 1px solid rgba(255,255,255,0.2);
                border-radius: 8px;
                background: rgba(255,255,255,0.05);
                color: white;
                cursor: pointer;
                text-align: left;
            ">
                <strong>📁 Single-File Comparison</strong><br>
                <small style="color: #aaa;">Compare workloads within one file only</small>
            </button>
        </div>
        
        <div style="text-align: right;">
            <button onclick="dismissMultiFilePopup()" style="
                padding: 0.5rem 1rem;
                border: 1px solid rgba(255,255,255,0.2);
                border-radius: 6px;
                background: transparent;
                color: #aaa;
                cursor: pointer;
            ">Decide Later</button>
        </div>
    `;
    
    const backdrop = document.createElement('div');
    backdrop.className = 'multi-file-backdrop';
    backdrop.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.6);
        z-index: 1000;
    `;
    backdrop.onclick = dismissMultiFilePopup;
    
    document.body.appendChild(backdrop);
    document.body.appendChild(popup);
}

function dismissMultiFilePopup() {
    document.querySelector('.multi-file-popup')?.remove();
    document.querySelector('.multi-file-backdrop')?.remove();
}

function selectComparisonMode(mode) {
    dismissMultiFilePopup();
    comparisonMode = mode;
    
    // Update radio button
    const radio = document.querySelector(`input[name="comparison-mode"][value="${mode}"]`);
    if (radio) radio.checked = true;
    
    const fileSelectorContainer = document.getElementById('file-selector-container');
    if (mode === 'single-file' && filesData.length > 1) {
        fileSelectorContainer.style.display = 'block';
    } else {
        fileSelectorContainer.style.display = 'none';
    }
    
    populateWorkloadGrid();
}

// Detect SPEC CPU2017 benchmarks and show compiler analysis popup
function checkForSPECBenchmarks() {
    const allWorkloads = [];
    const compilerCounts = { ic18: 0, gcc: 0, ic23: 0, other: 0 };
    let specWorkloadCount = 0;
    
    filesData.forEach(file => {
        file.parsed.workloads.forEach((workload, idx) => {
            const compiler = file.parsed.compilers[idx] || 'unknown';
            const isSpec = specBenchmarkPatterns.some(pattern => 
                workload.toLowerCase().includes(pattern.toLowerCase())
            );
            
            if (isSpec) {
                specWorkloadCount++;
                if (compiler === 'ic18') compilerCounts.ic18++;
                else if (compiler === 'gcc') compilerCounts.gcc++;
                else if (compiler === 'ic23') compilerCounts.ic23++;
                else compilerCounts.other++;
            }
            
            allWorkloads.push({ workload, compiler, isSpec });
        });
    });
    
    // If SPEC benchmarks detected with multiple compilers, show popup
    const activeCompilers = Object.entries(compilerCounts).filter(([k, v]) => v > 0 && k !== 'other');
    
    if (specWorkloadCount >= 3 && activeCompilers.length >= 2) {
        showSPECCompilerAnalysisPopup(specWorkloadCount, compilerCounts, activeCompilers);
    }
}

function showSPECCompilerAnalysisPopup(specCount, compilerCounts, activeCompilers) {
    // Remove any existing popup
    document.querySelector('.spec-analysis-popup')?.remove();
    
    const popup = document.createElement('div');
    popup.className = 'spec-analysis-popup';
    popup.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(145deg, #1a1a2e, #16213e);
        padding: 2rem;
        border-radius: 16px;
        z-index: 1001;
        box-shadow: 0 20px 60px rgba(0,0,0,0.5);
        border: 1px solid rgba(0, 174, 239, 0.3);
        max-width: 500px;
        animation: popupFadeIn 0.3s ease;
    `;
    
    const compilerBadges = activeCompilers.map(([compiler, count]) => `
        <span class="compiler-badge ${compiler}" style="margin: 0 0.25rem; padding: 0.25rem 0.75rem;">
            ${getCompilerLabel(compiler)} (${count})
        </span>
    `).join('');
    
    popup.innerHTML = `
        <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1.5rem;">
            <span style="font-size: 2.5rem;">🔬</span>
            <div>
                <h3 style="margin: 0; color: #00aeef; font-size: 1.3rem;">SPEC CPU2017 Benchmarks Detected!</h3>
                <p style="margin: 0.5rem 0 0; color: #aaa; font-size: 0.9rem;">
                    Found ${specCount} SPEC workloads with multiple compilers
                </p>
            </div>
        </div>
        
        <div style="background: rgba(0,0,0,0.2); padding: 1rem; border-radius: 8px; margin-bottom: 1.5rem;">
            <div style="color: #ccc; margin-bottom: 0.5rem;">Detected Compilers:</div>
            <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
                ${compilerBadges}
            </div>
        </div>
        
        <p style="color: #ddd; font-size: 0.95rem; line-height: 1.6; margin-bottom: 1.5rem;">
            Would you like to enable <strong style="color: #00aeef;">Compiler-to-Compiler Comparison</strong> analysis?
            This will compare performance metrics across different compilers for the same benchmarks.
        </p>
        
        <div style="display: flex; gap: 1rem; justify-content: flex-end;">
            <button onclick="dismissSPECPopup()" style="
                padding: 0.75rem 1.5rem;
                border: 1px solid rgba(255,255,255,0.2);
                border-radius: 8px;
                background: transparent;
                color: #aaa;
                cursor: pointer;
                font-size: 0.95rem;
            ">Maybe Later</button>
            <button onclick="enableCompilerAnalysisFromPopup()" style="
                padding: 0.75rem 1.5rem;
                border: none;
                border-radius: 8px;
                background: linear-gradient(135deg, #0071c5, #00aeef);
                color: white;
                cursor: pointer;
                font-size: 0.95rem;
                font-weight: 500;
            ">✨ Enable Compiler Analysis</button>
        </div>
    `;
    
    // Add backdrop
    const backdrop = document.createElement('div');
    backdrop.className = 'spec-popup-backdrop';
    backdrop.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.6);
        z-index: 1000;
    `;
    backdrop.onclick = dismissSPECPopup;
    
    document.body.appendChild(backdrop);
    document.body.appendChild(popup);
}

function dismissSPECPopup() {
    document.querySelector('.spec-analysis-popup')?.remove();
    document.querySelector('.spec-popup-backdrop')?.remove();
}

function enableCompilerAnalysisFromPopup() {
    dismissSPECPopup();
    
    // Enable compiler comparison
    const toggle = document.getElementById('compiler-comparison-toggle');
    if (toggle) {
        toggle.checked = true;
        compilerComparisonEnabled = true;
        document.getElementById('compiler-selection').style.display = 'block';
    }
    
    // Show workload selection
    showWorkloadSelection();
    
    // Auto-filter to show only SPEC workloads
    setTimeout(() => {
        const searchInput = document.getElementById('workload-search');
        if (searchInput) {
            // Filter to show SPEC benchmarks
            document.querySelectorAll('.workload-item').forEach(item => {
                const workloadName = item.dataset.workloadName;
                const isSpec = specBenchmarkPatterns.some(pattern => 
                    workloadName.includes(pattern.toLowerCase())
                );
                item.classList.toggle('hidden', !isSpec);
            });
        }
    }, 100);
}

function parseCSV(content, isHopper = false) {
    const lines = content.split('\n');
    const headers = parseCSVLine(lines[0]);
    const data = {};
    
    // Detect Hopper format: check if first column header indicates row-based format
    // Hopper format has "Configuration", "Workload", "Subworkload" as first columns
    const firstHeader = headers[0]?.trim().toLowerCase();
    const isHopperFormat = isHopper || firstHeader === 'configuration' || 
                           (headers[1]?.trim().toLowerCase() === 'workload' && 
                            headers[2]?.trim().toLowerCase() === 'subworkload');
    
    if (isHopperFormat) {
        return parseHopperFormat(lines, headers);
    }
    
    // Get workload names (first row)
    const workloads = headers.slice(1).map(h => h.trim().replace(/^"|"$/g, ''));
    data.workloads = workloads;
    data.metrics = {};
    data.isHopper = isHopper;
    data.paths = [];
    data.compilers = [];
    
    // Parse each row
    for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;
        
        const values = parseCSVLine(lines[i]);
        const rowName = values[0]?.trim();
        
        // Extract Path row for compiler information
        if (rowName === 'Path') {
            data.paths = values.slice(1).map(v => v.trim());
            // Detect compiler from path
            data.compilers = data.paths.map(path => detectCompiler(path));
        }
        
        if (rowName && rowName.startsWith('metric_')) {
            const metricValues = values.slice(1).map(v => {
                const num = parseFloat(v);
                return isNaN(num) ? null : num;
            });
            data.metrics[rowName] = metricValues;
        }
    }
    
    // If no Path row found, try to detect from workload names
    if (data.compilers.length === 0) {
        data.compilers = data.workloads.map(w => detectCompiler(w));
    }
    
    return data;
}

// Parse Hopper format (row-based Excel/CSV format)
// Hopper format has columns: Configuration, Workload, Subworkload, Parameters, ... metric columns
// Each row represents a workload instance with metrics as columns
function parseHopperFormat(lines, headers) {
    const data = {
        workloads: [],
        metrics: {},
        isHopper: true,
        paths: [],
        compilers: []
    };
    
    // Find column indices
    let workloadCol = -1;
    let subworkloadCol = -1;
    let parametersCol = -1;  // For c2m_bw_lat traffic type extraction
    const metricColumns = {}; // metricName -> columnIndex
    
    headers.forEach((header, idx) => {
        const h = header?.trim();
        if (!h) return;
        
        const hLower = h.toLowerCase();
        if (hLower === 'workload') {
            workloadCol = idx;
        } else if (hLower === 'subworkload') {
            subworkloadCol = idx;
        } else if (hLower === 'parameters') {
            parametersCol = idx;
        } else if (h.startsWith('metric_')) {
            // Clean metric name: remove (socket X) suffix
            let metricName = h.replace(/\(socket \d+\)/gi, '').trim();
            metricColumns[metricName] = idx;
        }
    });
    
    if (workloadCol === -1) {
        console.warn('Hopper format: Workload column not found');
        return data;
    }
    
    // Parse data rows and aggregate by unique workload+subworkload+trafficType
    const workloadMap = new Map(); // "workload|subworkload|trafficType" -> { values for each metric }
    
    for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;
        
        const values = parseCSVLine(lines[i]);
        const workload = values[workloadCol]?.trim() || '';
        const subworkload = subworkloadCol >= 0 ? (values[subworkloadCol]?.trim() || '') : '';
        const parameters = parametersCol >= 0 ? (values[parametersCol]?.trim() || '') : '';
        
        if (!workload) continue;
        
        // Extract traffic type from Parameters for c2m_bw_lat workloads
        // Parameters like: "./mlc_internal_3_11a --loaded_latency -d0 -T -b500m -t5 -R"
        // or: "./mlc_internal_3_11a --loaded_latency -d0 -T -b500m -t5 -K1 -W2"
        let trafficType = '';
        if ((workload.toLowerCase().includes('c2m_bw_lat') || subworkload.toLowerCase() === 'bw') && parameters) {
            // Look for -R (read) or -W followed by number (write patterns)
            const rMatch = parameters.match(/-R\b/);
            const wMatch = parameters.match(/-W(\d+)/);
            
            if (rMatch) {
                trafficType = 'R';
            } else if (wMatch) {
                trafficType = `W${wMatch[1]}`;
            }
        }
        
        // Create unique key - include traffic type for c2m_bw_lat workloads
        let workloadName;
        if (trafficType) {
            // For c2m_bw_lat with traffic type, use format like "c2m_bw_lat_R" or "c2m_bw_lat_W2"
            workloadName = subworkload ? `${workload}_${subworkload}_${trafficType}` : `${workload}_${trafficType}`;
        } else {
            workloadName = subworkload ? `${workload}_${subworkload}` : workload;
        }
        
        if (!workloadMap.has(workloadName)) {
            workloadMap.set(workloadName, {
                workload: workload,
                subworkload: subworkload,
                trafficType: trafficType,
                name: workloadName,
                metricValues: {},
                count: 0
            });
        }
        
        const entry = workloadMap.get(workloadName);
        entry.count++;
        
        // Collect metric values (for averaging if multiple rows)
        Object.entries(metricColumns).forEach(([metricName, colIdx]) => {
            const val = parseFloat(values[colIdx]);
            if (!isNaN(val)) {
                if (!entry.metricValues[metricName]) {
                    entry.metricValues[metricName] = [];
                }
                entry.metricValues[metricName].push(val);
            }
        });
    }
    
    // Build output structure matching standard CSV format
    const workloadEntries = Array.from(workloadMap.values());
    
    // Sort workloads for consistent ordering
    workloadEntries.sort((a, b) => a.name.localeCompare(b.name));
    
    data.workloads = workloadEntries.map(e => e.name);
    data.compilers = workloadEntries.map(e => detectCompiler(e.workload + '_' + e.subworkload));
    
    // Build metrics object with averaged values
    Object.keys(metricColumns).forEach(metricName => {
        data.metrics[metricName] = workloadEntries.map(entry => {
            const values = entry.metricValues[metricName];
            if (!values || values.length === 0) return null;
            // Return average of all values for this workload/metric
            return values.reduce((a, b) => a + b, 0) / values.length;
        });
    });
    
    console.log(`Hopper format parsed: ${data.workloads.length} workloads, ${Object.keys(data.metrics).length} metrics`);
    
    return data;
}

// Detect compiler from path or workload name
function detectCompiler(text) {
    const lowerText = text.toLowerCase();
    
    if (lowerText.includes('ic18') || lowerText.includes('ic18.0')) {
        return 'ic18';
    } else if (lowerText.includes('ic23') || lowerText.includes('ic2023')) {
        return 'ic23';
    } else if (lowerText.includes('gcc')) {
        return 'gcc';
    } else if (lowerText.includes('linpack')) {
        return 'linpack';
    }
    return 'unknown';
}

function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            result.push(current.trim());
            current = '';
        } else {
            current += char;
        }
    }
    result.push(current.trim());
    
    return result;
}

function updateFileList() {
    const fileList = document.getElementById('file-list');
    fileList.innerHTML = '';
    
    filesData.forEach((file, index) => {
        const fileItem = document.createElement('div');
        fileItem.className = 'file-item';
        // Use different icons for Excel vs CSV files
        const fileIcon = file.isExcel ? '📊' : '📄';
        const fileType = file.isExcel ? 'Excel' : 'CSV';
        fileItem.innerHTML = `
            <div class="file-info">
                <span class="file-icon">${fileIcon}</span>
                <div>
                    <div class="file-name">${file.name}</div>
                    <div class="file-size">${formatFileSize(file.size)} | ${fileType} | ${file.parsed.workloads.length} workloads</div>
                </div>
            </div>
            <div class="file-options">
                <label class="hopper-toggle">
                    <input type="checkbox" ${file.isHopper ? 'checked' : ''} 
                           onchange="toggleHopper(${index}, this.checked)">
                    Hopper Format
                </label>
                <button class="remove-file" onclick="removeFile(${index})">Remove</button>
            </div>
        `;
        fileList.appendChild(fileItem);
    });
}

function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function toggleHopper(index, isHopper) {
    filesData[index].isHopper = isHopper;
    filesData[index].parsed = parseCSV(filesData[index].content, isHopper);
}

function removeFile(index) {
    filesData.splice(index, 1);
    updateFileList();
    
    if (filesData.length === 0) {
        // Reset entire page when all files are removed
        resetPage();
    } else {
        // Refresh workload selector with remaining files
        populateWorkloadGrid();
        updateCategoryLegend();
    }
}

// Reset the entire page to initial state
function resetPage() {
    // Clear selected workloads
    selectedWorkloads = [];
    selectedEventCategories = [];
    
    // Hide all analysis sections
    hideAnalysisControls();
    
    // Hide workload selection
    const workloadSection = document.getElementById('workload-selection');
    if (workloadSection) workloadSection.style.display = 'none';
    
    // Hide event categories
    const eventCategories = document.getElementById('event-categories');
    if (eventCategories) eventCategories.style.display = 'none';
    
    // Hide comparison table
    const comparisonTable = document.getElementById('comparison-table');
    if (comparisonTable) comparisonTable.style.display = 'none';
    
    // Hide charts section
    const chartsSection = document.getElementById('charts-section');
    if (chartsSection) chartsSection.style.display = 'none';
    
    // Hide TMA overview
    const tmaOverview = document.getElementById('tma-overview');
    if (tmaOverview) tmaOverview.style.display = 'none';
    
    // Reset category legend
    updateCategoryLegend();
    
    // Reset selected count
    updateSelectedCount();
    
    console.log('Page reset to initial state');
}

function showAnalysisControls() {
    document.getElementById('event-categories').style.display = 'block';
    populateEventCategories();
}

// Populate EMON Event Categories UI
function populateEventCategories() {
    const grid = document.getElementById('event-category-grid');
    if (!grid) return;
    
    grid.innerHTML = '';
    
    Object.entries(emonEventCategories).forEach(([key, category]) => {
        const card = document.createElement('div');
        card.className = 'event-category-card';
        card.dataset.category = key;
        
        // Count matching metrics in current data
        let metricCount = 0;
        if (filesData.length > 0) {
            const allMetrics = Object.keys(filesData[0].parsed.metrics);
            metricCount = allMetrics.filter(m => 
                category.keywords.some(kw => m.toLowerCase().includes(kw.toLowerCase()))
            ).length;
        }
        
        card.innerHTML = `
            <div class="category-header">
                <h4>${category.name}</h4>
            </div>
            <p class="category-description">${category.description}</p>
            <div class="category-footer">
                <span class="metric-count">${metricCount} metrics</span>
                <input type="checkbox" class="category-checkbox">
            </div>
        `;
        
        const checkbox = card.querySelector('.category-checkbox');
        
        card.addEventListener('click', (e) => {
            if (e.target !== checkbox) {
                checkbox.checked = !checkbox.checked;
            }
            card.classList.toggle('selected', checkbox.checked);
            updateSelectedCategories();
            // Only show category details if it's being selected (checked)
            if (checkbox.checked) {
                showCategoryDetails(key);
            } else {
                // If deselected, hide the details panel or show first selected category
                const firstSelected = document.querySelector('.event-category-card.selected');
                if (firstSelected) {
                    showCategoryDetails(firstSelected.dataset.category);
                } else {
                    document.getElementById('event-details-panel').style.display = 'none';
                }
            }
        });
        
        checkbox.addEventListener('change', () => {
            card.classList.toggle('selected', checkbox.checked);
            updateSelectedCategories();
        });
        
        // Not selected by default - user must select manually
        
        grid.appendChild(card);
    });
    
    updateSelectedCategories();
}

// Update selected categories display
let selectedEventCategories = [];

function updateSelectedCategories() {
    selectedEventCategories = [];
    document.querySelectorAll('.event-category-card.selected').forEach(card => {
        selectedEventCategories.push(card.dataset.category);
    });
    
    console.log('Updated selectedEventCategories:', selectedEventCategories);
    
    const infoPanel = document.getElementById('selected-categories-info');
    const listEl = document.getElementById('selected-categories-list');
    
    if (selectedEventCategories.length > 0) {
        infoPanel.style.display = 'block';
        listEl.innerHTML = selectedEventCategories.map(key => {
            const cat = emonEventCategories[key];
            return `<span class="selected-category-tag">${cat.name}</span>`;
        }).join('');
    } else {
        infoPanel.style.display = 'block';
        listEl.innerHTML = '<span class="no-selection-hint">Please select at least one category above</span>';
    }
    
    // Show/hide TMA Overview based on TMA category selection
    const tmaOverview = document.getElementById('tma-overview');
    if (tmaOverview) {
        if (selectedEventCategories.includes('tma')) {
            tmaOverview.style.display = 'block';
            if (selectedWorkloads.length > 0) {
                displayTMAOverviewWithSelection();
                updateTMAComparisonTable();
            }
        } else {
            tmaOverview.style.display = 'none';
        }
    }
    
    // Show/hide Charts section based on TMA category selection
    const chartsSection = document.getElementById('charts-section');
    if (chartsSection) {
        if (selectedEventCategories.includes('tma')) {
            // Charts section will be shown, update if workloads are selected
            if (selectedWorkloads.length > 0) {
                chartsSection.style.display = 'block';
                createChartsWithSelection();
            }
        } else {
            chartsSection.style.display = 'none';
        }
    }
    
    // Update the main comparison table if workloads are selected
    const comparisonTable = document.getElementById('comparison-table');
    const isTableVisible = comparisonTable && window.getComputedStyle(comparisonTable).display !== 'none';
    console.log('Comparison table visible:', isTableVisible, 'Selected workloads:', selectedWorkloads.length);
    
    if (selectedWorkloads.length > 0 && selectedEventCategories.length > 0) {
        // If table is visible, update it
        if (isTableVisible) {
            console.log('Updating comparison table with categories:', selectedEventCategories);
            console.log('Calling getMetricsForSelectedCategories...');
            const metrics = getMetricsForSelectedCategories();
            console.log('Metrics returned:', metrics.length);
            if (metrics.length > 0) {
                console.log('First 5 metrics:', metrics.slice(0, 5));
            }
            createComparisonTableWithSelection();
        }
    } else if (selectedEventCategories.length === 0 && isTableVisible) {
        // Clear the table if no categories selected
        const tableBody = document.getElementById('table-body');
        if (tableBody) {
            tableBody.innerHTML = '<tr><td colspan="10" style="text-align: center; color: #888; padding: 2rem;">Please select at least one EMON Event Category to see metrics.</td></tr>';
        }
    }
}

// Track active TMA sub-metrics category
let activeTMACategory = null;

// TMA Sub-metrics toggle function (click-based)
function toggleTMASubMetrics(category) {
    const panel = document.getElementById('tma-submetrics-panel');
    const title = document.getElementById('tma-submetrics-title');
    const content = document.getElementById('tma-submetrics-content');
    
    if (!panel || !tmaSubMetrics[category]) return;
    
    // If clicking the same category, close it
    if (activeTMACategory === category && panel.style.display !== 'none') {
        closeTMASubMetrics();
        return;
    }
    
    activeTMACategory = category;
    
    // Update active card styling
    document.querySelectorAll('.tma-card').forEach(card => {
        card.classList.remove('active');
    });
    document.querySelector(`[data-tma-category="${category}"]`)?.classList.add('active');
    
    const categoryNames = {
        'frontend': '🔵 Frontend Bound Sub-Metrics',
        'badspec': '🟡 Bad Speculation Sub-Metrics',
        'backend': '🔴 Backend Bound Sub-Metrics',
        'retiring': '🟢 Retiring Sub-Metrics'
    };
    
    title.textContent = categoryNames[category] || 'Sub-Metrics';
    
    const subMetrics = tmaSubMetrics[category];
    let html = '';
    
    // Create a table for better readability
    html = '<table class="submetrics-table"><thead><tr><th>Metric</th>';
    
    // Add headers for each selected workload
    if (selectedWorkloads.length > 0) {
        selectedWorkloads.forEach(sw => {
            const shortName = sw.workloadName.length > 12 ? sw.workloadName.substring(0, 9) + '...' : sw.workloadName;
            html += `<th title="${sw.workloadName}">${shortName}</th>`;
        });
    } else {
        html += '<th>Value</th>';
    }
    html += '</tr></thead><tbody>';
    
    subMetrics.forEach(metric => {
        // Determine indentation level from leading dots
        const dots = metric.match(/\.+/);
        const level = dots ? Math.floor(dots[0].length / 2) : 0;
        const indent = '&nbsp;'.repeat(level * 4);
        
        // Clean metric name - remove prefix and dots
        let displayName = metric.replace('metric_TMA_', '').replace(/^\.+/g, '');
        
        // Create info icon for the metric
        const escapedMetric = metric.replace(/'/g, "\\'");
        const infoIcon = `<span class="metric-info-icon" onclick="showMetricTooltip('${escapedMetric}', event)" title="Click for details">ℹ</span>`;
        
        html += `<tr class="level-${level} tma-submetric-row"><td class="metric-name">${indent}<span class="metric-name-with-info">${displayName} ${infoIcon}</span></td>`;
        
        // Get values for all selected workloads
        if (selectedWorkloads.length > 0) {
            selectedWorkloads.forEach(sw => {
                const value = getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, metric);
                const valueDisplay = (value !== null && !isNaN(value)) ? value.toFixed(1) + '%' : 'N/A';
                const valueClass = getValueColorClass(value, metric);
                html += `<td class="${valueClass}">${valueDisplay}</td>`;
            });
        } else {
            html += '<td>--%</td>';
        }
        
        html += '</tr>';
    });
    
    html += '</tbody></table>';
    
    content.innerHTML = html;
    panel.style.display = 'block';
    
    // Scroll to panel
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Refresh sub-metrics without toggling (for when selections change)
function refreshTMASubMetrics() {
    if (!activeTMACategory) return;
    
    const panel = document.getElementById('tma-submetrics-panel');
    const content = document.getElementById('tma-submetrics-content');
    
    if (!panel || panel.style.display === 'none' || !tmaSubMetrics[activeTMACategory]) return;
    
    const subMetrics = tmaSubMetrics[activeTMACategory];
    let html = '';
    
    // Create a table for better readability
    html = '<table class="submetrics-table"><thead><tr><th>Metric</th>';
    
    // Add headers for each selected workload
    if (selectedWorkloads.length > 0) {
        selectedWorkloads.forEach(sw => {
            const shortName = sw.workloadName.length > 12 ? sw.workloadName.substring(0, 9) + '...' : sw.workloadName;
            html += `<th title="${sw.workloadName}">${shortName}</th>`;
        });
    } else {
        html += '<th>Value</th>';
    }
    html += '</tr></thead><tbody>';
    
    subMetrics.forEach(metric => {
        // Determine indentation level from leading dots
        const dots = metric.match(/\.+/);
        const level = dots ? Math.floor(dots[0].length / 2) : 0;
        const indent = '&nbsp;'.repeat(level * 4);
        
        // Clean metric name - remove prefix and dots
        let displayName = metric.replace('metric_TMA_', '').replace(/^\.+/g, '');
        
        // Create info icon for the metric
        const escapedMetric = metric.replace(/'/g, "\\'");
        const infoIcon = `<span class="metric-info-icon" onclick="showMetricTooltip('${escapedMetric}', event)" title="Click for details">ℹ</span>`;
        
        html += `<tr class="level-${level} tma-submetric-row"><td class="metric-name">${indent}<span class="metric-name-with-info">${displayName} ${infoIcon}</span></td>`;
        
        // Get values for all selected workloads
        if (selectedWorkloads.length > 0) {
            selectedWorkloads.forEach(sw => {
                const value = getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, metric);
                const valueDisplay = (value !== null && !isNaN(value)) ? value.toFixed(1) + '%' : 'N/A';
                const valueClass = getValueColorClass(value, metric);
                html += `<td class="${valueClass}">${valueDisplay}</td>`;
            });
        } else {
            html += '<td>--%</td>';
        }
        
        html += '</tr>';
    });
    
    html += '</tbody></table>';
    
    content.innerHTML = html;
}

function closeTMASubMetrics() {
    const panel = document.getElementById('tma-submetrics-panel');
    if (panel) {
        panel.style.display = 'none';
    }
    activeTMACategory = null;
    
    // Remove active styling from cards
    document.querySelectorAll('.tma-card').forEach(card => {
        card.classList.remove('active');
    });
}

// Keep these for backwards compatibility
function showTMASubMetrics(category) {
    toggleTMASubMetrics(category);
}

function hideTMASubMetrics() {
    // No-op for click-based approach
}

// ============================================
// CROSS-COMPILER ANALYSIS FUNCTIONS
// ============================================

// Selected file index for cross-compiler analysis
let crossCompilerSelectedFileIndex = 0;

// Populate the file selector for cross-compiler analysis
function populateCrossCompilerFileSelector() {
    const select = document.getElementById('cross-compiler-file-select');
    if (!select) return;
    
    select.innerHTML = '';
    
    filesData.forEach((file, index) => {
        const option = document.createElement('option');
        option.value = index;
        option.textContent = `${file.name} (${file.parsed.workloads.length} workloads)`;
        option.selected = index === crossCompilerSelectedFileIndex;
        select.appendChild(option);
    });
}

// Handle file selection change for cross-compiler analysis
function updateCrossCompilerFileSelection() {
    const select = document.getElementById('cross-compiler-file-select');
    if (select) {
        crossCompilerSelectedFileIndex = parseInt(select.value, 10);
    }
}

// Run cross-compiler analysis
function runCrossCompilerAnalysis() {
    if (filesData.length === 0) {
        alert('Please upload EMON files first');
        return;
    }
    
    // Get the selected file index
    const selectedFileIndex = crossCompilerSelectedFileIndex;
    const selectedFile = filesData[selectedFileIndex];
    
    if (!selectedFile) {
        alert('Please select a valid file for analysis');
        return;
    }
    
    // Reset cross-compiler data
    crossCompilerData = {
        compilers: [],
        sirAvailability: {},
        sfrAvailability: {},
        workloadMetrics: {},
        selectedFileName: selectedFile.name
    };
    
    // Build workload-compiler mapping from the SELECTED file only
    const workloadByCompiler = {};
    
    selectedFile.parsed.workloads.forEach((workload, idx) => {
        const compiler = selectedFile.parsed.compilers[idx] || 'unknown';
        const workloadLower = workload.toLowerCase();
        
        // Extract base workload name (remove numeric prefix like "14-")
        let baseWorkload = workload;
        const prefixMatch = workload.match(/^\d+-(.+)/);
        if (prefixMatch) {
            baseWorkload = prefixMatch[1];
        }
        
        if (!workloadByCompiler[compiler]) {
            workloadByCompiler[compiler] = {};
        }
        
        // Store workload info with file/index references (use selectedFileIndex)
        workloadByCompiler[compiler][baseWorkload.toLowerCase()] = {
            workloadName: workload,
            baseWorkload: baseWorkload,
            fileIndex: selectedFileIndex,
            workloadIndex: idx
        };
        
        if (!crossCompilerData.compilers.includes(compiler)) {
            crossCompilerData.compilers.push(compiler);
        }
    });
    
    // Filter out 'unknown' and 'linpack' compilers
    crossCompilerData.compilers = crossCompilerData.compilers.filter(
        c => c !== 'unknown' && c !== 'linpack'
    );
    
    // Check SIR workload availability for each compiler
    crossCompilerData.compilers.forEach(compiler => {
        crossCompilerData.sirAvailability[compiler] = {};
        crossCompilerData.sfrAvailability[compiler] = {};
        
        // Check SIR workloads
        SIR_WORKLOADS.forEach(sirWorkload => {
            const found = findWorkloadForCompiler(workloadByCompiler, compiler, sirWorkload);
            crossCompilerData.sirAvailability[compiler][sirWorkload] = found;
            
            // Store metrics if found
            if (found) {
                const key = `${compiler}_${sirWorkload}`;
                crossCompilerData.workloadMetrics[key] = {
                    fileIndex: found.fileIndex,
                    workloadIndex: found.workloadIndex,
                    workloadName: found.workloadName
                };
            }
        });
        
        // Check SFR workloads
        SFR_WORKLOADS.forEach(sfrWorkload => {
            const found = findWorkloadForCompiler(workloadByCompiler, compiler, sfrWorkload);
            crossCompilerData.sfrAvailability[compiler][sfrWorkload] = found;
            
            // Store metrics if found
            if (found) {
                const key = `${compiler}_${sfrWorkload}`;
                crossCompilerData.workloadMetrics[key] = {
                    fileIndex: found.fileIndex,
                    workloadIndex: found.workloadIndex,
                    workloadName: found.workloadName
                };
            }
        });
    });
    
    // Show results
    showCrossCompilerAvailability();
    showCrossCompilerAnalysisSection();
    updateCrossCompilerTable('SIR');
}

// Find workload for a specific compiler
function findWorkloadForCompiler(workloadByCompiler, compiler, targetWorkload) {
    const compilerWorkloads = workloadByCompiler[compiler];
    if (!compilerWorkloads) return null;
    
    // Extract workload identifier (e.g., "500.perlbench_r" -> "perlbench_r")
    const targetLower = targetWorkload.toLowerCase();
    const targetParts = targetWorkload.split('.');
    const targetSuffix = targetParts.length > 1 ? targetParts[1].toLowerCase() : targetLower;
    
    // Search for matching workload
    for (const [key, info] of Object.entries(compilerWorkloads)) {
        if (key.includes(targetSuffix) || key.includes(targetLower)) {
            return info;
        }
    }
    
    return null;
}

// Show workload availability status
function showCrossCompilerAvailability() {
    const container = document.getElementById('availability-status-container');
    if (!container) return;
    
    // Show which file is being analyzed
    let html = `<div class="selected-file-info">
        <span class="file-icon">📄</span>
        <span>Analyzing: <strong>${crossCompilerData.selectedFileName || 'Unknown'}</strong></span>
    </div>`;
    
    html += '<div class="availability-grid">';
    
    crossCompilerData.compilers.forEach(compiler => {
        const sirTotal = SIR_WORKLOADS.length;
        const sfrTotal = SFR_WORKLOADS.length;
        const sirFound = Object.values(crossCompilerData.sirAvailability[compiler] || {}).filter(v => v !== null).length;
        const sfrFound = Object.values(crossCompilerData.sfrAvailability[compiler] || {}).filter(v => v !== null).length;
        
        const compilerLabel = getCompilerLabel(compiler);
        
        html += `
            <div class="compiler-availability-card ${compiler}">
                <div class="compiler-header">
                    <span class="compiler-badge ${compiler}">${compilerLabel}</span>
                </div>
                
                <div class="availability-section">
                    <h4>📊 SIR (Integer Rate) - ${sirFound}/${sirTotal}</h4>
                    <div class="progress-bar">
                        <div class="progress-fill ${sirFound === sirTotal ? 'complete' : ''}" style="width: ${(sirFound/sirTotal)*100}%"></div>
                    </div>
                    <div class="workload-status-list">
                        ${SIR_WORKLOADS.map(w => {
                            const found = crossCompilerData.sirAvailability[compiler][w];
                            return `<span class="workload-status ${found ? 'found' : 'missing'}" title="${w}">
                                ${found ? '✓' : '✗'} ${w.split('.')[1] || w}
                            </span>`;
                        }).join('')}
                    </div>
                </div>
                
                <div class="availability-section">
                    <h4>🔬 SFR (Floating Point Rate) - ${sfrFound}/${sfrTotal}</h4>
                    <div class="progress-bar">
                        <div class="progress-fill ${sfrFound === sfrTotal ? 'complete' : ''}" style="width: ${(sfrFound/sfrTotal)*100}%"></div>
                    </div>
                    <div class="workload-status-list">
                        ${SFR_WORKLOADS.map(w => {
                            const found = crossCompilerData.sfrAvailability[compiler][w];
                            return `<span class="workload-status ${found ? 'found' : 'missing'}" title="${w}">
                                ${found ? '✓' : '✗'} ${w.split('.')[1] || w}
                            </span>`;
                        }).join('')}
                    </div>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
    
    document.getElementById('workload-availability-section').style.display = 'block';
}

// Show cross-compiler analysis section
function showCrossCompilerAnalysisSection() {
    document.getElementById('cross-compiler-analysis').style.display = 'block';
    document.getElementById('cross-compiler-comparison-section').style.display = 'block';
    document.getElementById('cross-compiler-visualization-section').style.display = 'block';
}

// Cross-compiler chart instance
let crossCompilerChartInstance = null;

// Compiler colors for chart
const compilerColors = {
    'ic18': { bg: 'rgba(0, 113, 197, 0.7)', border: 'rgba(0, 113, 197, 1)' },
    'gcc': { bg: 'rgba(40, 167, 69, 0.7)', border: 'rgba(40, 167, 69, 1)' },
    'ic23': { bg: 'rgba(0, 174, 239, 0.7)', border: 'rgba(0, 174, 239, 1)' },
    'default': { bg: 'rgba(108, 117, 125, 0.7)', border: 'rgba(108, 117, 125, 1)' }
};

// Update cross-compiler visualization chart
function updateCrossCompilerChart() {
    const benchmarkType = document.getElementById('viz-benchmark-type')?.value || 'SIR';
    const metricKey = document.getElementById('viz-tma-metric')?.value || 'metric_TMA_Frontend_Bound(%)';
    
    const workloads = benchmarkType === 'SIR' ? SIR_WORKLOADS : SFR_WORKLOADS;
    const availability = benchmarkType === 'SIR' ? crossCompilerData.sirAvailability : crossCompilerData.sfrAvailability;
    
    // Find compilers with data
    const validCompilers = crossCompilerData.compilers.filter(compiler => {
        const avail = availability[compiler] || {};
        return Object.values(avail).some(v => v !== null);
    });
    
    if (validCompilers.length === 0) {
        const container = document.getElementById('cross-compiler-chart-container');
        if (container) {
            container.innerHTML = '<div class="no-data-message">No data available for the selected options.</div>';
        }
        return;
    }
    
    // Prepare data for chart
    const labels = [];
    const datasets = [];
    
    // Get workloads that have data in at least one compiler
    const availableWorkloads = workloads.filter(workload => {
        return validCompilers.some(compiler => 
            availability[compiler] && availability[compiler][workload]
        );
    });
    
    // Create labels from workload names (short form)
    availableWorkloads.forEach(workload => {
        const shortName = workload.split('.')[1]?.replace('_r', '') || workload;
        labels.push(shortName);
    });
    
    // Create dataset for each compiler
    validCompilers.forEach(compiler => {
        const data = [];
        
        availableWorkloads.forEach(workload => {
            const key = `${compiler}_${workload}`;
            const info = crossCompilerData.workloadMetrics[key];
            
            if (info) {
                const value = getMetricValueForWorkload(info.fileIndex, info.workloadIndex, metricKey);
                data.push(value !== null && !isNaN(value) ? parseFloat(value.toFixed(2)) : null);
            } else {
                data.push(null);
            }
        });
        
        const colors = compilerColors[compiler] || compilerColors['default'];
        
        datasets.push({
            label: getCompilerLabel(compiler),
            data: data,
            backgroundColor: colors.bg,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: 4,
            barPercentage: 0.8,
            categoryPercentage: 0.9
        });
    });
    
    // Get metric display name
    const metricDisplayName = getMetricDisplayName(metricKey);
    
    // Destroy existing chart if any
    if (crossCompilerChartInstance) {
        crossCompilerChartInstance.destroy();
    }
    
    // Restore canvas if needed
    const container = document.getElementById('cross-compiler-chart-container');
    if (!document.getElementById('cross-compiler-chart')) {
        container.innerHTML = '<canvas id="cross-compiler-chart"></canvas>';
    }
    
    const ctx = document.getElementById('cross-compiler-chart')?.getContext('2d');
    if (!ctx) return;
    
    crossCompilerChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: `${metricDisplayName} - ${benchmarkType} Workloads`,
                    color: '#fff',
                    font: {
                        size: 16,
                        weight: 'bold'
                    },
                    padding: { bottom: 20 }
                },
                legend: {
                    position: 'top',
                    labels: {
                        color: '#ddd',
                        font: { size: 12 },
                        padding: 15,
                        usePointStyle: true,
                        pointStyle: 'rectRounded'
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: '#fff',
                    bodyColor: '#ddd',
                    borderColor: 'rgba(0, 174, 239, 0.5)',
                    borderWidth: 1,
                    padding: 12,
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: ${context.parsed.y?.toFixed(2) || 'N/A'}%`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    },
                    ticks: {
                        color: '#aaa',
                        font: { size: 10 },
                        maxRotation: 45,
                        minRotation: 45
                    }
                },
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    },
                    ticks: {
                        color: '#aaa',
                        callback: function(value) {
                            return value + '%';
                        }
                    },
                    title: {
                        display: true,
                        text: metricDisplayName + ' (%)',
                        color: '#aaa'
                    }
                }
            },
            interaction: {
                intersect: false,
                mode: 'index'
            }
        }
    });
}

// Get display name for metric
function getMetricDisplayName(metricKey) {
    const names = {
        'metric_TMA_Frontend_Bound(%)': 'Frontend Bound',
        'metric_TMA_Backend_Bound(%)': 'Backend Bound',
        'metric_TMA_Bad_Speculation(%)': 'Bad Speculation',
        'metric_TMA_Retiring(%)': 'Retiring',
        'metric_TMA_..Core_Bound(%)': 'Core Bound',
        'metric_TMA_..Memory_Bound(%)': 'Memory Bound'
    };
    return names[metricKey] || metricKey.replace('metric_TMA_', '').replace(/[()%]/g, '');
}

// Update cross-compiler comparison table
function updateCrossCompilerTable() {
    const container = document.getElementById('cross-compiler-table-container');
    if (!container) return;
    
    // Get selected benchmark type from radio buttons
    const benchmarkTypeRadio = document.querySelector('input[name="benchmark-type"]:checked');
    const benchmarkType = benchmarkTypeRadio ? benchmarkTypeRadio.value : 'SIR';
    
    // Get selected TMA metric from dropdown
    const metricSelect = document.getElementById('tma-metric-select');
    const selectedMetricKey = metricSelect ? metricSelect.value : 'metric_TMA_Frontend_Bound(%)';
    const selectedMetric = CROSS_COMPILER_TMA_METRICS.find(m => m.key === selectedMetricKey) || CROSS_COMPILER_TMA_METRICS[0];
    
    const workloads = benchmarkType === 'SIR' ? SIR_WORKLOADS : SFR_WORKLOADS;
    const availability = benchmarkType === 'SIR' ? crossCompilerData.sirAvailability : crossCompilerData.sfrAvailability;
    
    // Find compilers that have at least some workloads
    const validCompilers = crossCompilerData.compilers.filter(compiler => {
        const avail = availability[compiler] || {};
        return Object.values(avail).some(v => v !== null);
    });
    
    if (validCompilers.length < 2) {
        container.innerHTML = `
            <div class="no-comparison-message">
                <p>⚠️ Need at least 2 compilers with ${benchmarkType} workloads for comparison.</p>
                <p>Found ${validCompilers.length} compiler(s) with ${benchmarkType} data: ${validCompilers.map(c => getCompilerLabel(c)).join(', ') || 'None'}</p>
            </div>
        `;
        return;
    }
    
    // Build single table with all workloads as rows and compilers as columns
    let html = `
        <div class="unified-comparison-block">
            <h4 class="comparison-title">${selectedMetric.name} - ${benchmarkType} Workloads</h4>
            <table class="cross-compiler-table unified-table">
                <thead>
                    <tr>
                        <th>Workload</th>
                        ${validCompilers.map(c => `<th class="${c}">${getCompilerLabel(c)}</th>`).join('')}
                    </tr>
                </thead>
                <tbody>
    `;
    
    // Add a row for each workload
    workloads.forEach(workload => {
        // Check if this workload is available in at least one compiler
        const hasData = validCompilers.some(compiler => 
            availability[compiler] && availability[compiler][workload]
        );
        
        if (!hasData) return; // Skip workloads with no data
        
        html += `<tr class="workload-row">`;
        html += `<td class="workload-name">${workload}</td>`;
        
        validCompilers.forEach(compiler => {
            const key = `${compiler}_${workload}`;
            const info = crossCompilerData.workloadMetrics[key];
            
            if (info && availability[compiler] && availability[compiler][workload]) {
                const value = getMetricValueForWorkload(info.fileIndex, info.workloadIndex, selectedMetricKey);
                
                const formatted = value !== null && !isNaN(value) ? value.toFixed(2) + '%' : 'N/A';
                const valueClass = getValueColorClass(value, selectedMetricKey);
                html += `<td class="${valueClass}">${formatted}</td>`;
            } else {
                html += `<td class="na">N/A</td>`;
            }
        });
        
        html += '</tr>';
    });
    
    html += `
                </tbody>
            </table>
        </div>
    `;
    
    container.innerHTML = html;
}


// Update TMA comparison table with major metrics only
function updateTMAComparisonTable() {
    const tableHeader = document.getElementById('tma-table-header');
    const tableBody = document.getElementById('tma-table-body');
    
    if (!tableHeader || !tableBody) return;
    
    tableHeader.innerHTML = '<th>Metric</th>';
    tableBody.innerHTML = '';
    
    // Major TMA metrics only
    const majorTMAMetrics = [
        'metric_TMA_Frontend_Bound(%)',
        'metric_TMA_Bad_Speculation(%)',
        'metric_TMA_Backend_Bound(%)',
        'metric_TMA_..Memory_Bound(%)',
        'metric_TMA_..Core_Bound(%)',
        'metric_TMA_Retiring(%)'
    ];
    
    if (selectedWorkloads.length === 0) return;
    
    // Add headers for each selected workload
    selectedWorkloads.forEach(sw => {
        const shortName = sw.workloadName.length > 12 ? sw.workloadName.substring(0, 9) + '...' : sw.workloadName;
        tableHeader.innerHTML += `<th title="${sw.workloadName} (${sw.fileName})">${shortName}</th>`;
    });
    
    // Add rows for each major TMA metric
    majorTMAMetrics.forEach(metric => {
        const row = document.createElement('tr');
        row.className = 'tma-metric-row';
        row.setAttribute('data-metric', metric);
        
        // Clean metric name
        let displayName = metric.replace('metric_TMA_', '').replace(/^\.+/g, '');
        
        // Create info icon for the metric
        const escapedMetric = metric.replace(/'/g, "\\'");
        const infoIcon = `<span class="metric-info-icon" onclick="showMetricTooltip('${escapedMetric}', event)" title="Click for details">ℹ</span>`;
        
        row.innerHTML = `<td class="metric-name"><span class="metric-name-with-info">${displayName} ${infoIcon}</span></td>`;
        
        // Values from each selected workload
        selectedWorkloads.forEach(sw => {
            const value = getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, metric);
            
            const formatted = value !== null && !isNaN(value) ? value.toFixed(1) + '%' : 'N/A';
            const valueClass = getValueColorClass(value, metric);
            row.innerHTML += `<td class="${valueClass}">${formatted}</td>`;
        });
        
        tableBody.appendChild(row);
    });
}

// Show details for a specific category
function showCategoryDetails(categoryKey) {
    const panel = document.getElementById('event-details-panel');
    const content = document.getElementById('event-details-content');
    const category = emonEventCategories[categoryKey];
    
    // Only show details for selected categories
    if (!category || !filesData.length || !selectedEventCategories.includes(categoryKey)) {
        panel.style.display = 'none';
        return;
    }
    
    panel.style.display = 'block';
    
    // Find matching metrics
    const allMetrics = Object.keys(filesData[0].parsed.metrics);
    const matchingMetrics = allMetrics.filter(m => 
        category.keywords.some(kw => m.toLowerCase().includes(kw.toLowerCase()))
    );
    
    content.innerHTML = `
        <div class="category-detail-header">
            <div>
                <h4>${category.name}</h4>
                <p>${category.description}</p>
            </div>
        </div>
        <div class="category-metrics-list">
            <h5>📋 Available Events/Metrics (${matchingMetrics.length} total)</h5>
            <div class="metrics-scroll-list-full">
                ${matchingMetrics.map(m => {
                    const cleanName = m.replace('metric_', '').replace('TMA_', '').replace(/^\.+/g, '');
                    const desc = getMetricDescription(m);
                    return `
                        <div class="metric-item-preview" title="${m}">
                            <div class="metric-name-short">${cleanName}</div>
                            <div class="metric-desc-short">${desc}</div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

// Filter metrics by selected categories - uses same logic as showCategoryDetails
function getMetricsForSelectedCategories() {
    if (!filesData.length || selectedEventCategories.length === 0) {
        return [];
    }
    
    const allMetrics = Object.keys(filesData[0].parsed.metrics);
    const filteredMetrics = [];
    
    // For each selected category, find matching metrics (same logic as showCategoryDetails)
    selectedEventCategories.forEach(catKey => {
        const category = emonEventCategories[catKey];
        if (category) {
            const matching = allMetrics.filter(m => 
                category.keywords.some(kw => m.toLowerCase().includes(kw.toLowerCase()))
            );
            matching.forEach(m => {
                if (!filteredMetrics.includes(m)) {
                    filteredMetrics.push(m);
                }
            });
        }
    });
    
    console.log(`getMetricsForSelectedCategories: Found ${filteredMetrics.length} metrics`);
    return filteredMetrics;
}

function hideAnalysisControls() {
    document.getElementById('event-categories').style.display = 'none';
    document.getElementById('workload-selection').style.display = 'none';
    document.getElementById('cross-compiler-analysis').style.display = 'none';
    document.getElementById('tma-overview').style.display = 'none';
    document.getElementById('charts-section').style.display = 'none';
    document.getElementById('comparison-table').style.display = 'none';
}

function updateWorkloadSelector() {
    // This function is no longer needed since workload-select dropdown was removed
    // Workloads are now selected via the file-based workload grid
    return;
}

function updateMetricSelection() {
    // This function is no longer needed since metric-category dropdown was removed
    // The event category cards now directly control selection
    updateSelectedCategories();
    
    // If analysis is already running, refresh the table
    if (selectedWorkloads.length > 0 && document.getElementById('comparison-table').style.display !== 'none') {
        createComparisonTableWithSelection();
    }
}

// ============================================
// WORKLOAD SELECTION FUNCTIONS
// ============================================

function showWorkloadSelection() {
    console.log('showWorkloadSelection called, filesData.length:', filesData.length);
    
    if (filesData.length === 0) {
        alert('Please upload EMON files first');
        return;
    }
    
    const workloadSection = document.getElementById('workload-selection');
    const comparisonModeContainer = document.getElementById('comparison-mode-container');
    const content = document.getElementById('workload-selection-content');
    
    console.log('workloadSection element:', workloadSection);
    
    workloadSection.style.display = 'block';
    
    // Show comparison mode options only when multiple files are uploaded
    if (filesData.length > 1) {
        comparisonModeContainer.style.display = 'block';
        populateFileSelector();
        // For multiple files, default to cross-file mode
        comparisonMode = 'cross-file';
    } else {
        comparisonModeContainer.style.display = 'none';
        comparisonMode = 'single-file';
        selectedFileIndex = 0;
    }
    
    // Populate workload grid first
    populateWorkloadGrid();
    
    // Then update category legend (this adds content to the DOM)
    updateCategoryLegend();
    
    // Expand the panel AFTER content is populated so maxHeight is calculated correctly
    expandWorkloadPanel();
    
    // Scroll to workload selection
    workloadSection.scrollIntoView({ behavior: 'smooth' });
}

function populateFileSelector() {
    const selector = document.getElementById('selected-file');
    selector.innerHTML = '';
    
    filesData.forEach((file, index) => {
        const option = document.createElement('option');
        option.value = index;
        option.textContent = file.name;
        selector.appendChild(option);
    });
}

function handleComparisonModeChange() {
    const mode = document.querySelector('input[name="comparison-mode"]:checked')?.value || 'cross-file';
    comparisonMode = mode;
    
    const fileSelectorContainer = document.getElementById('file-selector-container');
    
    if (mode === 'single-file' && filesData.length > 1) {
        fileSelectorContainer.style.display = 'block';
    } else {
        fileSelectorContainer.style.display = 'none';
    }
    
    populateWorkloadGrid();
    updateCategoryLegend();
}

// Update the category legend to only show categories that have workloads
function updateCategoryLegend() {
    console.log('updateCategoryLegend called, filesData.length:', filesData.length);
    
    const legendGrid = document.querySelector('.category-legend-grid');
    if (!legendGrid) {
        console.log('legendGrid not found');
        return;
    }
    
    // Clear existing legend
    legendGrid.innerHTML = '';
    
    // If no files loaded, hide the legend
    const legendContainer = document.getElementById('workload-category-legend');
    if (filesData.length === 0) {
        if (legendContainer) legendContainer.style.display = 'none';
        console.log('No files, hiding legend');
        return;
    }
    
    // Count workloads per category
    const categoryCounts = {};
    
    filesData.forEach(file => {
        file.parsed.workloads.forEach((workload, index) => {
            const workloadName = typeof workload === 'string' ? workload : workload.name;
            // Get compiler from the compilers array by index
            const compiler = file.parsed.compilers ? file.parsed.compilers[index] : null;
            const category = getWorkloadCategory(workloadName, compiler);
            const categoryName = category || 'Other';
            
            if (!categoryCounts[categoryName]) {
                categoryCounts[categoryName] = 0;
            }
            categoryCounts[categoryName]++;
        });
    });
    
    console.log('categoryCounts:', categoryCounts);
    
    // Only show categories that have workloads
    const categoriesToShow = Object.keys(categoryCounts).filter(cat => categoryCounts[cat] > 0);
    
    console.log('categoriesToShow:', categoriesToShow);
    
    if (categoriesToShow.length === 0) {
        if (legendContainer) legendContainer.style.display = 'none';
        console.log('No categories to show, hiding legend');
        return;
    }
    
    // Show the legend container
    if (legendContainer) {
        legendContainer.style.display = 'block';
        console.log('Showing legend container');
    }
    
    // Create legend items for each category with workloads
    categoriesToShow.forEach(categoryName => {
        const categoryDef = workloadCategories[categoryName] || {
            color: defaultWorkloadColor,
            description: 'Other workloads'
        };
        
        const item = document.createElement('div');
        item.className = 'category-legend-item';
        item.dataset.category = categoryName;
        item.style.borderLeftColor = categoryDef.color.border;
        
        item.innerHTML = `
            <span class="category-label">${categoryName}</span>
            <span class="category-count">(${categoryCounts[categoryName]})</span>
        `;
        
        // Add click handler for filtering
        item.addEventListener('click', () => {
            if (item.classList.contains('active')) {
                clearCategoryFilter();
            } else {
                filterWorkloadsByCategory(categoryName);
            }
        });
        
        legendGrid.appendChild(item);
    });
}

function populateWorkloadGrid() {
    const container = document.getElementById('workload-files-container');
    container.innerHTML = '';
    
    selectedWorkloads = [];
    
    if (comparisonMode === 'cross-file') {
        // Show workloads from all files, each file in its own box
        filesData.forEach((file, fileIndex) => {
            const fileBox = createFileWorkloadBox(file, fileIndex);
            container.appendChild(fileBox);
        });
    } else {
        // Show workloads from selected file only
        const file = filesData[selectedFileIndex];
        if (file) {
            const fileBox = createFileWorkloadBox(file, selectedFileIndex);
            container.appendChild(fileBox);
        }
    }
    
    updateSelectedCount();
}

function createFileWorkloadBox(file, fileIndex) {
    const box = document.createElement('div');
    box.className = 'file-workloads-box';
    
    const header = document.createElement('div');
    header.className = 'file-workloads-header';
    
    const shortFileName = file.name.length > 35 ? file.name.substring(0, 32) + '...' : file.name;
    
    header.innerHTML = `
        <h4>
            <span class="file-icon">📁</span>
            <span title="${file.name}">${shortFileName}</span>
        </h4>
        <span class="workload-count">${file.parsed.workloads.length} workloads</span>
    `;
    
    const grid = document.createElement('div');
    grid.className = 'file-workload-grid';
    
    file.parsed.workloads.forEach((workload, workloadIndex) => {
        const item = createWorkloadItem(workload, file.name, fileIndex, workloadIndex);
        grid.appendChild(item);
    });
    
    box.appendChild(header);
    box.appendChild(grid);
    
    return box;
}

function createWorkloadItem(workloadName, fileName, fileIndex, workloadIndex) {
    const div = document.createElement('div');
    div.className = 'workload-item';
    div.dataset.fileIndex = fileIndex;
    div.dataset.workloadIndex = workloadIndex;
    div.dataset.workloadName = workloadName.toLowerCase();
    div.dataset.fileName = fileName.toLowerCase();
    
    // Get compiler info
    const file = filesData[fileIndex];
    const compiler = file.parsed.compilers[workloadIndex] || 'unknown';
    div.dataset.compiler = compiler;
    
    // Get workload category info - pass compiler for SPEC CPU detection
    const categoryInfo = getWorkloadCategoryInfo(workloadName, compiler);
    div.dataset.workloadCategory = categoryInfo.name;
    
    const shortFileName = fileName.length > 20 ? fileName.substring(0, 17) + '...' : fileName;
    
    // Determine badge label and class:
    // - For SPEC CPU (ic18, gcc, ic23): show compiler label
    // - For other categories with shortLabel: show category short label
    // - Fallback: show N/A
    let badgeLabel, badgeClass;
    if (compiler !== 'unknown' && ['ic18', 'ic23', 'gcc', 'linpack'].includes(compiler.toLowerCase())) {
        badgeLabel = getCompilerLabel(compiler);
        badgeClass = compiler;
    } else if (categoryInfo.shortLabel) {
        badgeLabel = categoryInfo.shortLabel;
        badgeClass = 'category-' + categoryInfo.name.toLowerCase().replace(/\s+/g, '-');
    } else {
        badgeLabel = 'N/A';
        badgeClass = 'unknown';
    }
    
    // Apply category-based border color
    div.style.borderLeftColor = categoryInfo.color.border;
    div.style.borderLeftWidth = '4px';
    div.style.borderLeftStyle = 'solid';
    
    div.innerHTML = `
        <input type="checkbox" id="wl-${fileIndex}-${workloadIndex}">
        <div class="workload-info">
            <div class="workload-name" title="${workloadName}">${workloadName}</div>
            <div class="workload-source" title="${fileName}">📁 ${shortFileName}</div>
            <div class="workload-category" title="${categoryInfo.description}">
                <span class="category-name">${categoryInfo.name}</span>
            </div>
        </div>
        <span class="compiler-badge ${badgeClass}" style="background-color: ${categoryInfo.color.border};">${badgeLabel}</span>
    `;
    
    const checkbox = div.querySelector('input[type="checkbox"]');
    
    div.addEventListener('click', (e) => {
        if (e.target !== checkbox) {
            checkbox.checked = !checkbox.checked;
        }
        div.classList.toggle('selected', checkbox.checked);
        updateWorkloadSelection();
    });
    
    checkbox.addEventListener('change', () => {
        div.classList.toggle('selected', checkbox.checked);
        updateWorkloadSelection();
    });
    
    return div;
}

function getCompilerLabel(compiler, short = true) {
    const shortLabels = {
        'ic18': 'IC18',
        'ic23': 'IC23',
        'gcc': 'GCC',
        'linpack': 'LINPACK',
        'unknown': 'N/A'
    };
    const longLabels = {
        'ic18': 'Intel C++ 18',
        'ic23': 'Intel C++ 23',
        'gcc': 'GCC',
        'linpack': 'LINPACK',
        'unknown': 'Unknown'
    };
    return short ? (shortLabels[compiler] || compiler.toUpperCase()) : (longLabels[compiler] || compiler.toUpperCase());
}

function updateWorkloadSelection() {
    selectedWorkloads = [];
    
    document.querySelectorAll('.workload-item.selected').forEach(item => {
        selectedWorkloads.push({
            fileIndex: parseInt(item.dataset.fileIndex),
            workloadIndex: parseInt(item.dataset.workloadIndex),
            workloadName: item.querySelector('.workload-name').textContent,
            fileName: filesData[parseInt(item.dataset.fileIndex)].name,
            compiler: item.dataset.compiler
        });
    });
    
    console.log('Updated selectedWorkloads:', selectedWorkloads);
    
    updateSelectedCount();
    
    // If TMA overview is visible AND TMA is in selected categories, update it live
    const tmaOverview = document.getElementById('tma-overview');
    if (tmaOverview && tmaOverview.style.display !== 'none' && selectedWorkloads.length > 0 && selectedEventCategories.includes('tma')) {
        displayTMAOverviewWithSelection();
    }
    
    // If sub-metrics panel is open, refresh it
    if (activeTMACategory) {
        refreshTMASubMetrics();
    }
    
    // If comparison table is visible, update it
    const comparisonTable = document.getElementById('comparison-table');
    if (comparisonTable && comparisonTable.style.display !== 'none' && selectedWorkloads.length > 0) {
        createComparisonTableWithSelection();
    }
    
    // If charts section is visible, refresh visualization
    const chartsSection = document.getElementById('charts-section');
    if (chartsSection && chartsSection.style.display !== 'none' && selectedWorkloads.length > 0) {
        createDynamicVisualization(currentVisualization);
    }
}

function updateSelectedCount() {
    const countEl = document.getElementById('selected-count');
    
    // Count total workloads across all files
    let totalWorkloads = 0;
    filesData.forEach(file => {
        totalWorkloads += file.parsed.workloads.length;
    });
    
    // Show selected/total format
    countEl.textContent = `${selectedWorkloads.length}/${totalWorkloads} workloads selected`;
}

function selectAllWorkloads() {
    document.querySelectorAll('.workload-item:not(.hidden)').forEach(item => {
        const checkbox = item.querySelector('input[type="checkbox"]');
        checkbox.checked = true;
        item.classList.add('selected');
    });
    updateWorkloadSelection();
}

function deselectAllWorkloads() {
    document.querySelectorAll('.workload-item').forEach(item => {
        const checkbox = item.querySelector('input[type="checkbox"]');
        checkbox.checked = false;
        item.classList.remove('selected');
    });
    updateWorkloadSelection();
}

function filterWorkloads() {
    const searchTerm = document.getElementById('workload-search').value.toLowerCase();
    
    document.querySelectorAll('.workload-item').forEach(item => {
        const workloadName = item.dataset.workloadName;
        const fileName = item.dataset.fileName;
        const compiler = item.dataset.compiler;
        const matches = workloadName.includes(searchTerm) || fileName.includes(searchTerm) || compiler.includes(searchTerm);
        item.classList.toggle('hidden', !matches);
    });
}

// Compiler comparison functions
function handleCompilerComparisonToggle() {
    compilerComparisonEnabled = document.getElementById('compiler-comparison-toggle').checked;
    const selectionDiv = document.getElementById('compiler-selection');
    
    if (compilerComparisonEnabled) {
        selectionDiv.style.display = 'block';
    } else {
        selectionDiv.style.display = 'none';
    }
}

function handleCompilerSelection() {
    selectedCompilers = [];
    document.querySelectorAll('.compiler-checkbox input[type="checkbox"]:checked').forEach(cb => {
        selectedCompilers.push(cb.value);
    });
}

function showCompilerFilterMenu() {
    const compilers = ['ic18', 'gcc', 'ic23', 'linpack'];
    const menu = document.createElement('div');
    menu.className = 'compiler-filter-menu';
    menu.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: #1a1a2e;
        padding: 1.5rem;
        border-radius: 12px;
        z-index: 1000;
        box-shadow: 0 10px 40px rgba(0,0,0,0.5);
        border: 1px solid rgba(255,255,255,0.2);
    `;
    
    menu.innerHTML = `
        <h3 style="margin-bottom: 1rem; color: #00aeef;">Filter by Compiler</h3>
        <div style="display: flex; flex-direction: column; gap: 0.5rem;">
            ${compilers.map(c => `
                <button onclick="filterWorkloadsByCompiler('${c}')" 
                        style="padding: 0.75rem 1.5rem; border: none; border-radius: 6px; cursor: pointer; 
                               background: rgba(255,255,255,0.1); color: white; text-align: left;
                               display: flex; align-items: center; gap: 0.5rem;">
                    <span class="compiler-badge ${c}">${getCompilerLabel(c)}</span>
                    Show only ${getCompilerLabel(c)} workloads
                </button>
            `).join('')}
            <button onclick="clearCompilerFilter()" 
                    style="padding: 0.75rem 1.5rem; border: none; border-radius: 6px; cursor: pointer;
                           background: #0071c5; color: white; margin-top: 0.5rem;">
                Show All Compilers
            </button>
            <button onclick="this.parentElement.parentElement.remove()" 
                    style="padding: 0.5rem 1rem; border: 1px solid rgba(255,255,255,0.2); border-radius: 6px; 
                           cursor: pointer; background: transparent; color: white; margin-top: 0.5rem;">
                Cancel
            </button>
        </div>
    `;
    
    document.body.appendChild(menu);
}

function filterWorkloadsByCompiler(compiler) {
    document.querySelectorAll('.workload-item').forEach(item => {
        const itemCompiler = item.dataset.compiler;
        item.classList.toggle('hidden', itemCompiler !== compiler);
    });
    
    // Remove the menu
    document.querySelector('.compiler-filter-menu')?.remove();
}

function clearCompilerFilter() {
    document.querySelectorAll('.workload-item').forEach(item => {
        item.classList.remove('hidden');
    });
    document.querySelector('.compiler-filter-menu')?.remove();
}

// Workload Category Filter Functions
function showCategoryFilterMenu() {
    const categories = Object.keys(workloadCategories);
    const menu = document.createElement('div');
    menu.className = 'category-filter-menu';
    menu.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: #1a1a2e;
        padding: 1.5rem;
        border-radius: 12px;
        z-index: 1000;
        box-shadow: 0 10px 40px rgba(0,0,0,0.5);
        border: 1px solid rgba(255,255,255,0.2);
        max-height: 80vh;
        overflow-y: auto;
    `;
    
    menu.innerHTML = `
        <h3 style="margin-bottom: 1rem; color: #00aeef;">📊 Filter by Workload Category</h3>
        <div style="display: flex; flex-direction: column; gap: 0.5rem;">
            ${categories.map(cat => {
                const catData = workloadCategories[cat];
                return `
                <button onclick="filterWorkloadsByCategory('${cat}')" 
                        style="padding: 0.75rem 1.5rem; border: none; border-radius: 6px; cursor: pointer; 
                               background: rgba(255,255,255,0.1); color: white; text-align: left;
                               display: flex; align-items: center; gap: 0.75rem;
                               border-left: 4px solid ${catData.color.border};">
                    <span style="font-size: 1.2rem;">${catData.icon}</span>
                    <div>
                        <div style="font-weight: 600;">${cat}</div>
                        <div style="font-size: 0.75rem; opacity: 0.7;">${catData.description}</div>
                    </div>
                </button>
            `}).join('')}
            <button onclick="filterWorkloadsByCategory('Other')" 
                    style="padding: 0.75rem 1.5rem; border: none; border-radius: 6px; cursor: pointer; 
                           background: rgba(255,255,255,0.1); color: white; text-align: left;
                           display: flex; align-items: center; gap: 0.75rem;
                           border-left: 4px solid rgb(131, 149, 167);">
                <span style="font-size: 1.2rem;">📋</span>
                <div>
                    <div style="font-weight: 600;">Other</div>
                    <div style="font-size: 0.75rem; opacity: 0.7;">Uncategorized workloads</div>
                </div>
            </button>
            <button onclick="clearCategoryFilter()" 
                    style="padding: 0.75rem 1.5rem; border: none; border-radius: 6px; cursor: pointer;
                           background: #0071c5; color: white; margin-top: 0.5rem;">
                Show All Categories
            </button>
            <button onclick="this.parentElement.parentElement.remove()" 
                    style="padding: 0.5rem 1rem; border: 1px solid rgba(255,255,255,0.2); border-radius: 6px; 
                           cursor: pointer; background: transparent; color: white; margin-top: 0.5rem;">
                Cancel
            </button>
        </div>
    `;
    
    document.body.appendChild(menu);
}

function filterWorkloadsByCategory(category) {
    document.querySelectorAll('.workload-item').forEach(item => {
        const itemCategory = item.dataset.workloadCategory || 'Other';
        item.classList.toggle('hidden', itemCategory !== category);
    });
    
    // Update legend styling
    document.querySelectorAll('.category-legend-item').forEach(legendItem => {
        legendItem.classList.toggle('active', legendItem.dataset.category === category);
    });
    
    // Remove the menu if it exists
    document.querySelector('.category-filter-menu')?.remove();
}

function clearCategoryFilter() {
    document.querySelectorAll('.workload-item').forEach(item => {
        item.classList.remove('hidden');
    });
    
    // Clear legend active states
    document.querySelectorAll('.category-legend-item').forEach(legendItem => {
        legendItem.classList.remove('active');
    });
    
    document.querySelector('.category-filter-menu')?.remove();
}

// TMA Filter Functions
function filterTableByTMA(category) {
    activeTMAFilter = category;
    
    // Update active card styling
    document.querySelectorAll('.tma-card').forEach(card => {
        card.classList.remove('active');
    });
    document.querySelector(`.tma-card[data-tma-category="${category}"]`)?.classList.add('active');
    
    // Filter the table
    filterTableRowsByTMA(category);
    
    // Scroll to table
    document.getElementById('comparison-table').scrollIntoView({ behavior: 'smooth' });
}

function clearTMAFilter() {
    activeTMAFilter = null;
    
    // Remove active styling from cards
    document.querySelectorAll('.tma-card').forEach(card => {
        card.classList.remove('active');
    });
    
    // Show all rows
    document.querySelectorAll('#table-body tr').forEach(row => {
        row.style.display = '';
    });
}

function filterTableRowsByTMA(category) {
    const subMetrics = tmaSubMetrics[category] || [];
    
    document.querySelectorAll('#table-body tr').forEach(row => {
        const metricName = row.querySelector('.metric-name')?.title || '';
        
        // Check if this metric belongs to the selected TMA category
        const belongsToCategory = subMetrics.some(m => 
            metricName.toLowerCase().includes(m.replace('metric_', '').toLowerCase()) ||
            metricName === m
        );
        
        // Also match any TMA metric that contains the category keywords
        const categoryKeywords = {
            'frontend': ['frontend', 'fetch', 'icache', 'itlb', 'dsb', 'lcp', 'ms_switch'],
            'badspec': ['bad_speculation', 'branch_mispredict', 'machine_clear'],
            'backend': ['backend', 'memory_bound', 'core_bound', 'l1_bound', 'l2_bound', 'l3_bound', 'store_bound', 'mem_bandwidth', 'mem_latency', 'dram', 'divider', 'ports'],
            'retiring': ['retiring', 'light_operations', 'heavy_operations', 'fp_arith', 'microcode']
        };
        
        const keywords = categoryKeywords[category] || [];
        const matchesKeyword = keywords.some(kw => metricName.toLowerCase().includes(kw));
        
        row.style.display = (belongsToCategory || matchesKeyword) ? '' : 'none';
    });
}

function applySelectionAndAnalyze() {
    if (selectedWorkloads.length === 0) {
        alert('Please select at least one workload to analyze');
        return;
    }
    
    if (selectedEventCategories.length === 0) {
        alert('Please select at least one EMON Event Category to analyze');
        return;
    }
    
    // Minimize workload selection panel instead of hiding it
    minimizeWorkloadPanel();
    
    // Run analysis with selected workloads
    runAnalysisWithSelection();
}

function runAnalysisWithSelection() {
    showAllSections();
    
    // Run all analyses with selected workloads
    // Note: displayTMAOverviewWithSelection checks for TMA category internally
    if (selectedEventCategories.includes('tma')) {
        displayTMAOverviewWithSelection();
    }
    createChartsWithSelection();
    createComparisonTableWithSelection();
}

function runAnalysis() {
    if (filesData.length === 0) {
        alert('Please upload EMON files first');
        return;
    }
    
    showAllSections();
    
    // Run all analyses
    displayTMAOverview();
    createCharts();
    createComparisonTable();
    generateInsights();
    analyzeBottlenecks();
    generateRecommendations();
}

function compareFiles() {
    if (filesData.length < 2) {
        alert('Please upload at least 2 files for comparison');
        return;
    }
    
    showAllSections();
    createComparisonCharts();
    createComparisonTable();
    generateComparativeInsights();
}

function showAllSections() {
    // Show TMA overview only if TMA category is selected
    if (selectedEventCategories.includes('tma')) {
        document.getElementById('tma-overview').style.display = 'block';
        displayTMAOverviewWithSelection();
        updateTMAComparisonTable();
    } else {
        document.getElementById('tma-overview').style.display = 'none';
    }
    
    // Show charts section only if TMA category is selected
    if (selectedEventCategories.includes('tma')) {
        document.getElementById('charts-section').style.display = 'block';
    } else {
        document.getElementById('charts-section').style.display = 'none';
    }
    
    // Show comparison table if any category is selected
    if (selectedEventCategories.length > 0) {
        document.getElementById('comparison-table').style.display = 'block';
    } else {
        document.getElementById('comparison-table').style.display = 'none';
    }
}

function displayTMAOverview() {
    if (filesData.length === 0) return;
    
    // TMA cards now just show category names - no calculations needed
    // Users click on cards to see the actual metrics
    
    // Update TMA comparison table
    updateTMAComparisonTable();
}

// createTMADrilldown removed - now using hover-based sub-metrics panel

function createCharts() {
    createMainChart();
    createComparisonChart();
    createPieChart();
    createRadarChart();
    createStackedTMAChart();
}

// Enhanced color palette for better visualizations
const chartColorPalette = [
    'rgba(255, 107, 107, 0.8)',   // Red
    'rgba(78, 205, 196, 0.8)',    // Teal
    'rgba(69, 183, 209, 0.8)',    // Light Blue
    'rgba(150, 206, 180, 0.8)',   // Light Green
    'rgba(254, 202, 87, 0.8)',    // Yellow
    'rgba(95, 39, 205, 0.8)',     // Purple
    'rgba(29, 209, 161, 0.8)',    // Green
    'rgba(241, 144, 102, 0.8)',   // Orange
    'rgba(131, 149, 167, 0.8)',   // Gray Blue
    'rgba(214, 48, 49, 0.8)',     // Dark Red
];

const chartBorderColors = [
    'rgb(255, 107, 107)',
    'rgb(78, 205, 196)',
    'rgb(69, 183, 209)',
    'rgb(150, 206, 180)',
    'rgb(254, 202, 87)',
    'rgb(95, 39, 205)',
    'rgb(29, 209, 161)',
    'rgb(241, 144, 102)',
    'rgb(131, 149, 167)',
    'rgb(214, 48, 49)',
];

function createMainChart() {
    const ctx = document.getElementById('main-chart').getContext('2d');
    const category = selectedEventCategories.includes('tma') ? 'tma' : (selectedEventCategories[0] || 'tma');
    const chartType = 'bar';
    const metrics = metricCategories[category] || metricCategories.tma;
    
    if (mainChart) mainChart.destroy();
    
    const data = filesData[0].parsed;
    const labels = metrics.map(m => m.replace('metric_', '').replace('TMA_', '').substring(0, 30));
    const datasets = [];
    
    data.workloads.slice(0, 8).forEach((workload, wIndex) => {
        const values = metrics.map(m => {
            const metricValues = data.metrics[m];
            return metricValues ? metricValues[wIndex] : null;
        });
        
        // Use workload category-based colors - pass compiler for SPEC CPU detection
        const compiler = data.compilers ? data.compilers[wIndex] : null;
        const workloadColor = getWorkloadColor(workload, compiler);
        
        datasets.push({
            label: workload.substring(0, 20),
            data: values,
            backgroundColor: workloadColor.bg,
            borderColor: workloadColor.border,
            borderWidth: 2,
            tension: 0.3, // For line charts
            fill: chartType === 'line' ? false : true,
            pointRadius: chartType === 'line' ? 4 : 0,
            pointHoverRadius: chartType === 'line' ? 6 : 0
        });
    });
    
    mainChart = new Chart(ctx, {
        type: chartType === 'line' ? 'line' : 'bar',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                title: {
                    display: true,
                    text: `${getCategoryDisplayName(category)} - Performance Comparison`,
                    color: '#fff',
                    font: { size: 16, weight: 'bold' }
                },
                legend: {
                    position: 'top',
                    labels: { 
                        color: '#ccc',
                        usePointStyle: true,
                        padding: 15
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: '#fff',
                    bodyColor: '#ccc',
                    borderColor: 'rgba(0, 174, 239, 0.5)',
                    borderWidth: 1,
                    cornerRadius: 8,
                    displayColors: true
                }
            },
            scales: {
                x: {
                    ticks: { color: '#aaa', maxRotation: 45, font: { size: 10 } },
                    grid: { color: 'rgba(255,255,255,0.05)' }
                },
                y: {
                    ticks: { color: '#aaa' },
                    grid: { color: 'rgba(255,255,255,0.1)' },
                    beginAtZero: true
                }
            }
        }
    });
}

function getCategoryDisplayName(category) {
    const names = {
        'tma': 'TMA Analysis',
        'memory': 'Memory Performance',
        'cache': 'Cache Performance',
        'cpu': 'CPU Metrics',
        'power': 'Power Consumption'
    };
    return names[category] || category.toUpperCase();
}

function createComparisonChart() {
    if (filesData.length < 2) return;
    
    const ctx = document.getElementById('comparison-chart').getContext('2d');
    if (comparisonChart) comparisonChart.destroy();
    
    const labels = ['Frontend Bound', 'Bad Speculation', 'Backend Bound', 'Retiring'];
    const datasets = [];
    const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4'];
    
    filesData.forEach((file, index) => {
        const data = file.parsed;
        const getAvg = (metricName) => {
            const values = data.metrics[metricName]?.filter(v => v !== null) || [];
            if (values.length === 0) return 0;
            return values.reduce((a, b) => a + b, 0) / values.length;
        };
        
        datasets.push({
            label: file.name.substring(0, 30),
            data: [
                getAvg('metric_TMA_Frontend_Bound(%)'),
                getAvg('metric_TMA_Bad_Speculation(%)'),
                getAvg('metric_TMA_Backend_Bound(%)'),
                getAvg('metric_TMA_Retiring(%)')
            ],
            backgroundColor: colors[index] + '80',
            borderColor: colors[index],
            borderWidth: 2
        });
    });
    
    comparisonChart = new Chart(ctx, {
        type: 'bar',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'TMA Level 1 Comparison Across Files',
                    color: '#fff',
                    font: { size: 16 }
                },
                legend: {
                    labels: { color: '#ccc' }
                }
            },
            scales: {
                x: {
                    ticks: { color: '#aaa' },
                    grid: { color: 'rgba(255,255,255,0.1)' }
                },
                y: {
                    ticks: { color: '#aaa' },
                    grid: { color: 'rgba(255,255,255,0.1)' }
                }
            }
        }
    });
}

function createPieChart() {
    const ctx = document.getElementById('pie-chart').getContext('2d');
    if (pieChart) pieChart.destroy();
    
    const data = filesData[0].parsed;
    const getAvg = (metricName) => {
        const values = data.metrics[metricName]?.filter(v => v !== null) || [];
        if (values.length === 0) return 0;
        return values.reduce((a, b) => a + b, 0) / values.length;
    };
    
    pieChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Frontend Bound', 'Bad Speculation', 'Backend Bound', 'Retiring'],
            datasets: [{
                data: [
                    getAvg('metric_TMA_Frontend_Bound(%)'),
                    getAvg('metric_TMA_Bad_Speculation(%)'),
                    getAvg('metric_TMA_Backend_Bound(%)'),
                    getAvg('metric_TMA_Retiring(%)')
                ],
                backgroundColor: [
                    'rgba(255, 107, 107, 0.8)',
                    'rgba(254, 202, 87, 0.8)',
                    'rgba(95, 39, 205, 0.8)',
                    'rgba(29, 209, 161, 0.8)'
                ],
                borderColor: [
                    'rgb(255, 107, 107)',
                    'rgb(254, 202, 87)',
                    'rgb(95, 39, 205)',
                    'rgb(29, 209, 161)'
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'TMA Level 1 Distribution',
                    color: '#fff',
                    font: { size: 14 }
                },
                legend: {
                    position: 'bottom',
                    labels: { color: '#ccc' }
                }
            }
        }
    });
}

function createRadarChart() {
    const ctx = document.getElementById('radar-chart').getContext('2d');
    if (radarChart) radarChart.destroy();
    
    const data = filesData[0].parsed;
    const getAvg = (metricName) => {
        const values = data.metrics[metricName]?.filter(v => v !== null) || [];
        if (values.length === 0) return 0;
        return values.reduce((a, b) => a + b, 0) / values.length;
    };
    
    radarChart = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: ['Memory Bound', 'Core Bound', 'L1 Bound', 'L2 Bound', 'L3 Bound', 'Store Bound'],
            datasets: [{
                label: 'Average Bottleneck %',
                data: [
                    getAvg('metric_TMA_..Memory_Bound(%)'),
                    getAvg('metric_TMA_..Core_Bound(%)'),
                    getAvg('metric_TMA_....L1_Bound(%)'),
                    getAvg('metric_TMA_....L2_Bound(%)'),
                    getAvg('metric_TMA_....L3_Bound(%)'),
                    getAvg('metric_TMA_....Store_Bound(%)')
                ],
                fill: true,
                backgroundColor: 'rgba(0, 174, 239, 0.2)',
                borderColor: 'rgb(0, 174, 239)',
                pointBackgroundColor: 'rgb(0, 174, 239)',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: 'rgb(0, 174, 239)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Backend Bound Breakdown',
                    color: '#fff',
                    font: { size: 14 }
                },
                legend: {
                    labels: { color: '#ccc' }
                }
            },
            scales: {
                r: {
                    angleLines: { color: 'rgba(255,255,255,0.2)' },
                    grid: { color: 'rgba(255,255,255,0.2)' },
                    pointLabels: { color: '#ccc' },
                    ticks: { color: '#aaa', backdropColor: 'transparent' }
                }
            }
        }
    });
}

// New Stacked TMA Chart for comprehensive view
let stackedTMAChart = null;

function createStackedTMAChart() {
    // Create a canvas if it doesn't exist
    let container = document.querySelector('.stacked-chart-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'chart-container stacked-chart-container';
        container.innerHTML = '<canvas id="stacked-tma-chart"></canvas>';
        document.getElementById('charts-section').insertBefore(
            container, 
            document.getElementById('charts-section').querySelector('.chart-row')
        );
    }
    
    const ctx = document.getElementById('stacked-tma-chart').getContext('2d');
    if (stackedTMAChart) stackedTMAChart.destroy();
    
    const data = filesData[0].parsed;
    const workloads = data.workloads.slice(0, 12);
    
    const getValueForWorkload = (metricName, index) => {
        const values = data.metrics[metricName];
        return values ? (values[index] || 0) : 0;
    };
    
    stackedTMAChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: workloads.map(w => w.substring(0, 15)),
            datasets: [
                {
                    label: 'Frontend Bound',
                    data: workloads.map((_, i) => getValueForWorkload('metric_TMA_Frontend_Bound(%)', i)),
                    backgroundColor: 'rgba(255, 107, 107, 0.85)',
                    borderColor: 'rgb(255, 107, 107)',
                    borderWidth: 1,
                    stack: 'tma'
                },
                {
                    label: 'Bad Speculation',
                    data: workloads.map((_, i) => getValueForWorkload('metric_TMA_Bad_Speculation(%)', i)),
                    backgroundColor: 'rgba(254, 202, 87, 0.85)',
                    borderColor: 'rgb(254, 202, 87)',
                    borderWidth: 1,
                    stack: 'tma'
                },
                {
                    label: 'Backend Bound',
                    data: workloads.map((_, i) => getValueForWorkload('metric_TMA_Backend_Bound(%)', i)),
                    backgroundColor: 'rgba(95, 39, 205, 0.85)',
                    borderColor: 'rgb(95, 39, 205)',
                    borderWidth: 1,
                    stack: 'tma'
                },
                {
                    label: 'Retiring',
                    data: workloads.map((_, i) => getValueForWorkload('metric_TMA_Retiring(%)', i)),
                    backgroundColor: 'rgba(29, 209, 161, 0.85)',
                    borderColor: 'rgb(29, 209, 161)',
                    borderWidth: 1,
                    stack: 'tma'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: 'y',
            plugins: {
                title: {
                    display: true,
                    text: 'TMA Level 1 - Stacked View per Workload',
                    color: '#fff',
                    font: { size: 16, weight: 'bold' }
                },
                legend: {
                    position: 'top',
                    labels: { color: '#ccc', usePointStyle: true }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: ${context.raw.toFixed(1)}%`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    stacked: true,
                    max: 100,
                    ticks: { color: '#aaa', callback: value => value + '%' },
                    grid: { color: 'rgba(255,255,255,0.1)' },
                    title: {
                        display: true,
                        text: 'Pipeline Slots (%)',
                        color: '#aaa'
                    }
                },
                y: {
                    stacked: true,
                    ticks: { color: '#ccc', font: { size: 10 } },
                    grid: { display: false }
                }
            }
        }
    });
}

// Dynamic Visualization Chart
let dynamicVizChart = null;
let currentVisualization = 'tma-analysis';

// Custom Visualization Settings
let customVizChartType = 'clustered'; // 'clustered' or 'stacked'
let customSelectedMetrics = [];

// Select visualization type and create appropriate chart
function selectVisualization(vizType) {
    currentVisualization = vizType;
    
    // Update button states
    document.querySelectorAll('.viz-option-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-viz="${vizType}"]`)?.classList.add('active');
    
    // Hide custom viz panel when selecting other visualizations
    if (vizType !== 'custom') {
        document.getElementById('custom-viz-panel').style.display = 'none';
    }
    
    // Create the appropriate chart
    createDynamicVisualization(vizType);
}

// Open Custom Visualization Panel
function openCustomVisualization() {
    // Update button states
    document.querySelectorAll('.viz-option-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector('[data-viz="custom"]')?.classList.add('active');
    
    // Show custom viz panel
    const panel = document.getElementById('custom-viz-panel');
    panel.style.display = 'block';
    
    // Populate metrics list
    populateCustomMetricsList();
    
    // Scroll to panel
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Close Custom Visualization Panel
function closeCustomVisualization() {
    document.getElementById('custom-viz-panel').style.display = 'none';
    
    // Reset to previous visualization
    selectVisualization('tma-analysis');
}

// Populate the metrics list from all available metrics
function populateCustomMetricsList() {
    const container = document.getElementById('custom-metrics-list');
    container.innerHTML = '';
    
    // Collect all unique metrics from all files
    const allMetrics = new Set();
    filesData.forEach(file => {
        if (file.parsed && file.parsed.metrics) {
            Object.keys(file.parsed.metrics).forEach(m => allMetrics.add(m));
        }
    });
    
    // Sort metrics alphabetically
    const sortedMetrics = Array.from(allMetrics).sort();
    
    sortedMetrics.forEach(metric => {
        const displayName = metric.replace('metric_', '').substring(0, 60);
        const isSelected = customSelectedMetrics.includes(metric);
        
        const item = document.createElement('div');
        item.className = `metric-checkbox-item ${isSelected ? 'selected' : ''}`;
        item.dataset.metric = metric;
        item.innerHTML = `
            <input type="checkbox" id="cm_${metric.replace(/[^a-zA-Z0-9]/g, '_')}" 
                   ${isSelected ? 'checked' : ''} 
                   onchange="toggleCustomMetric('${metric.replace(/'/g, "\\'")}', this.checked)">
            <label for="cm_${metric.replace(/[^a-zA-Z0-9]/g, '_')}" title="${metric}">${displayName}</label>
        `;
        container.appendChild(item);
    });
    
    updateSelectedMetricsTags();
}

// Filter metrics based on search
function filterCustomMetrics() {
    const searchTerm = document.getElementById('custom-metric-search').value.toLowerCase();
    const items = document.querySelectorAll('.metric-checkbox-item');
    
    items.forEach(item => {
        const metric = item.dataset.metric.toLowerCase();
        if (metric.includes(searchTerm)) {
            item.classList.remove('hidden');
        } else {
            item.classList.add('hidden');
        }
    });
}

// Toggle metric selection
function toggleCustomMetric(metric, isChecked) {
    if (isChecked) {
        if (customSelectedMetrics.length >= 10) {
            // Max 10 metrics
            alert('Maximum 10 metrics can be selected');
            // Uncheck the checkbox
            const item = document.querySelector(`[data-metric="${metric}"]`);
            if (item) {
                item.querySelector('input').checked = false;
            }
            return;
        }
        if (!customSelectedMetrics.includes(metric)) {
            customSelectedMetrics.push(metric);
        }
    } else {
        customSelectedMetrics = customSelectedMetrics.filter(m => m !== metric);
    }
    
    // Update UI
    const item = document.querySelector(`[data-metric="${metric}"]`);
    if (item) {
        item.classList.toggle('selected', isChecked);
    }
    
    updateSelectedMetricsTags();
}

// Update selected metrics tags display
function updateSelectedMetricsTags() {
    const container = document.getElementById('selected-metrics-tags');
    const countSpan = document.getElementById('selected-metrics-count');
    
    container.innerHTML = '';
    countSpan.textContent = customSelectedMetrics.length;
    
    customSelectedMetrics.forEach(metric => {
        const displayName = metric.replace('metric_', '').substring(0, 25);
        const tag = document.createElement('span');
        tag.className = 'metric-tag';
        tag.innerHTML = `
            ${displayName}
            <span class="remove-tag" onclick="removeCustomMetric('${metric.replace(/'/g, "\\'")}')">×</span>
        `;
        container.appendChild(tag);
    });
}

// Remove a metric from selection
function removeCustomMetric(metric) {
    customSelectedMetrics = customSelectedMetrics.filter(m => m !== metric);
    
    // Update checkbox
    const item = document.querySelector(`[data-metric="${metric}"]`);
    if (item) {
        item.classList.remove('selected');
        item.querySelector('input').checked = false;
    }
    
    updateSelectedMetricsTags();
}

// Clear all selected metrics
function clearCustomMetrics() {
    customSelectedMetrics = [];
    
    document.querySelectorAll('.metric-checkbox-item').forEach(item => {
        item.classList.remove('selected');
        item.querySelector('input').checked = false;
    });
    
    updateSelectedMetricsTags();
}

// Select chart type
function selectChartType(type) {
    customVizChartType = type;
    
    document.querySelectorAll('.chart-type-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-type="${type}"]`)?.classList.add('active');
}

// Generate the custom chart
function generateCustomChart() {
    if (customSelectedMetrics.length === 0) {
        alert('Please select at least one metric');
        return;
    }
    
    if (selectedWorkloads.length === 0) {
        alert('Please select at least one workload');
        return;
    }
    
    currentVisualization = 'custom';
    createCustomVisualizationChart();
}

// Create the custom visualization chart
function createCustomVisualizationChart() {
    const ctx = document.getElementById('dynamic-viz-chart').getContext('2d');
    if (dynamicVizChart) dynamicVizChart.destroy();
    
    const workloadList = getSelectedWorkloadsList();
    if (workloadList.length === 0) return;
    
    const labels = workloadList.map(w => w.displayName.substring(0, 20));
    
    // Color palette for metrics
    const colors = [
        '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57',
        '#5f27cd', '#a55eea', '#26de81', '#fd9644', '#2bcbba'
    ];
    
    const datasets = customSelectedMetrics.map((metric, index) => {
        const color = colors[index % colors.length];
        const displayName = metric.replace('metric_', '').substring(0, 30);
        
        return {
            label: displayName,
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics[metric]?.[w.workloadIndex] || 0;
            }),
            backgroundColor: color + (customVizChartType === 'stacked' ? 'CC' : '80'),
            borderColor: color,
            borderWidth: 2,
            // Store full metric name for tooltip
            fullMetricName: metric
        };
    });
    
    dynamicVizChart = new Chart(ctx, {
        type: 'bar',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: `Custom Visualization - ${customVizChartType === 'stacked' ? 'Stacked' : 'Clustered'} Column Chart`,
                    color: '#fff',
                    font: { size: 16, weight: 'bold' }
                },
                legend: {
                    position: 'top',
                    labels: { 
                        color: '#ccc', 
                        usePointStyle: true,
                        font: { size: 11 }
                    }
                },
                tooltip: {
                    callbacks: {
                        title: function(context) {
                            const idx = context[0].dataIndex;
                            return `Workload: ${workloadList[idx].fullWorkloadName}`;
                        },
                        afterTitle: function(context) {
                            const idx = context[0].dataIndex;
                            return `File: ${workloadList[idx].fullFileName}`;
                        },
                        label: function(context) {
                            const dataset = context.dataset;
                            const value = context.raw;
                            return `${dataset.fullMetricName}: ${value !== null ? value.toFixed(4) : 'N/A'}`;
                        }
                    },
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    titleColor: '#00aeef',
                    bodyColor: '#fff',
                    borderColor: '#00aeef',
                    borderWidth: 1,
                    padding: 12
                }
            },
            scales: {
                x: {
                    stacked: customVizChartType === 'stacked',
                    ticks: { color: '#aaa', maxRotation: 45 },
                    grid: { color: 'rgba(255,255,255,0.05)' }
                },
                y: {
                    stacked: customVizChartType === 'stacked',
                    ticks: { color: '#aaa' },
                    grid: { color: 'rgba(255,255,255,0.1)' },
                    title: {
                        display: true,
                        text: 'Value',
                        color: '#aaa'
                    }
                }
            }
        }
    });
}

function createDynamicVisualization(vizType) {
    if (filesData.length === 0 || selectedWorkloads.length === 0) return;
    
    switch(vizType) {
        case 'tma-analysis':
            createTMAStackedChart();
            break;
        case 'cache-hierarchy':
            createCacheHierarchyChart();
            break;
        case 'ipc-tma':
            createIPCTMAComboChart();
            break;
        case 'backend-analysis':
            createBackendAnalysisChart();
            break;
        case 'cache-bound':
            createCacheBoundChart();
            break;
        default:
            createTMAStackedChart();
    }
}

// Helper function to get workload data
function getWorkloadData(metricName, workloadList) {
    const results = [];
    
    workloadList.forEach(workloadInfo => {
        const { fileIndex, workloadIndex, displayName } = workloadInfo;
        const fileData = filesData[fileIndex]?.parsed;
        
        if (fileData && fileData.metrics[metricName]) {
            const value = fileData.metrics[metricName][workloadIndex];
            results.push({
                label: displayName,
                value: value !== null && value !== undefined ? value : 0
            });
        } else {
            results.push({
                label: displayName,
                value: 0
            });
        }
    });
    
    return results;
}

// Get selected workloads with their file context
function getSelectedWorkloadsList() {
    // The selectedWorkloads array already contains the proper structure
    // with fileIndex, workloadIndex, workloadName, fileName, and compiler
    return selectedWorkloads.map(sw => {
        const shortFileName = sw.fileName.replace(/\.(csv|xlsx|xls)$/i, '').substring(0, 12);
        const shortWorkloadName = sw.workloadName.length > 15 ? sw.workloadName.substring(0, 12) + '...' : sw.workloadName;
        return {
            fileIndex: sw.fileIndex,
            workloadIndex: sw.workloadIndex,
            workloadName: sw.workloadName,
            fileName: sw.fileName,
            displayName: `${shortWorkloadName} (${shortFileName})`,
            // Full names for tooltip
            fullWorkloadName: sw.workloadName,
            fullFileName: sw.fileName
        };
    });
}

// 1. TMA Analysis - Stacked Column Chart
function createTMAStackedChart() {
    const ctx = document.getElementById('dynamic-viz-chart').getContext('2d');
    if (dynamicVizChart) dynamicVizChart.destroy();
    
    const workloadList = getSelectedWorkloadsList();
    if (workloadList.length === 0) return;
    
    const labels = workloadList.map(w => w.displayName.substring(0, 20));
    
    const datasets = [
        {
            label: 'Frontend Bound',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_TMA_Frontend_Bound(%)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(255, 107, 107, 0.85)',
            borderColor: 'rgb(255, 107, 107)',
            borderWidth: 1
        },
        {
            label: 'Memory Bound',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_TMA_..Memory_Bound(%)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(54, 162, 235, 0.85)',
            borderColor: 'rgb(54, 162, 235)',
            borderWidth: 1
        },
        {
            label: 'Core Bound',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_TMA_..Core_Bound(%)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(153, 102, 255, 0.85)',
            borderColor: 'rgb(153, 102, 255)',
            borderWidth: 1
        },
        {
            label: 'Bad Speculation',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_TMA_Bad_Speculation(%)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(254, 202, 87, 0.85)',
            borderColor: 'rgb(254, 202, 87)',
            borderWidth: 1
        },
        {
            label: 'Retiring',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_TMA_Retiring(%)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(29, 209, 161, 0.85)',
            borderColor: 'rgb(29, 209, 161)',
            borderWidth: 1
        }
    ];
    
    dynamicVizChart = new Chart(ctx, {
        type: 'bar',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'TMA Analysis - Stacked Column Chart',
                    color: '#fff',
                    font: { size: 16, weight: 'bold' }
                },
                legend: {
                    position: 'top',
                    labels: { color: '#ccc', usePointStyle: true }
                },
                tooltip: {
                    callbacks: {
                        title: function(context) {
                            const idx = context[0].dataIndex;
                            return `Workload: ${workloadList[idx].fullWorkloadName}`;
                        },
                        afterTitle: function(context) {
                            const idx = context[0].dataIndex;
                            return `File: ${workloadList[idx].fullFileName}`;
                        },
                        label: function(context) {
                            return `${context.dataset.label}: ${context.raw.toFixed(2)}%`;
                        }
                    },
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    titleColor: '#00aeef',
                    bodyColor: '#fff',
                    borderColor: '#00aeef',
                    borderWidth: 1,
                    padding: 12
                }
            },
            scales: {
                x: {
                    stacked: true,
                    ticks: { color: '#aaa', maxRotation: 45 },
                    grid: { color: 'rgba(255,255,255,0.05)' }
                },
                y: {
                    stacked: true,
                    ticks: { color: '#aaa', callback: value => value + '%' },
                    grid: { color: 'rgba(255,255,255,0.1)' },
                    title: {
                        display: true,
                        text: 'Percentage (%)',
                        color: '#aaa'
                    }
                }
            }
        }
    });
}

// 2. Cache Hierarchy - Clustered Column Chart
function createCacheHierarchyChart() {
    const ctx = document.getElementById('dynamic-viz-chart').getContext('2d');
    if (dynamicVizChart) dynamicVizChart.destroy();
    
    const workloadList = getSelectedWorkloadsList();
    if (workloadList.length === 0) return;
    
    const labels = workloadList.map(w => w.displayName.substring(0, 20));
    
    const datasets = [
        {
            label: 'L1D MPI',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_L1D MPI (includes data+rfo w/ prefetches)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(255, 99, 132, 0.8)',
            borderColor: 'rgb(255, 99, 132)',
            borderWidth: 2
        },
        {
            label: 'L2 MPI',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_L2 MPI (includes code+data+rfo w/ prefetches)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(54, 162, 235, 0.8)',
            borderColor: 'rgb(54, 162, 235)',
            borderWidth: 2
        },
        {
            label: 'LLC MPI',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_LLC MPI (includes code+data+rfo w/ prefetches)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(75, 192, 192, 0.8)',
            borderColor: 'rgb(75, 192, 192)',
            borderWidth: 2
        }
    ];
    
    dynamicVizChart = new Chart(ctx, {
        type: 'bar',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Cache Hierarchy - MPI Comparison (Clustered Column Chart)',
                    color: '#fff',
                    font: { size: 16, weight: 'bold' }
                },
                legend: {
                    position: 'top',
                    labels: { color: '#ccc', usePointStyle: true }
                },
                tooltip: {
                    callbacks: {
                        title: function(context) {
                            const idx = context[0].dataIndex;
                            return `Workload: ${workloadList[idx].fullWorkloadName}`;
                        },
                        afterTitle: function(context) {
                            const idx = context[0].dataIndex;
                            return `File: ${workloadList[idx].fullFileName}`;
                        },
                        label: function(context) {
                            return `${context.dataset.label}: ${context.raw.toFixed(4)}`;
                        }
                    },
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    titleColor: '#00aeef',
                    bodyColor: '#fff',
                    borderColor: '#00aeef',
                    borderWidth: 1,
                    padding: 12
                }
            },
            scales: {
                x: {
                    ticks: { color: '#aaa', maxRotation: 45 },
                    grid: { color: 'rgba(255,255,255,0.05)' }
                },
                y: {
                    ticks: { color: '#aaa' },
                    grid: { color: 'rgba(255,255,255,0.1)' },
                    title: {
                        display: true,
                        text: 'Misses Per Instruction (MPI)',
                        color: '#aaa'
                    },
                    beginAtZero: true
                }
            }
        }
    });
}

// 3. IPC + TMA Analysis - Combination Chart
function createIPCTMAComboChart() {
    const ctx = document.getElementById('dynamic-viz-chart').getContext('2d');
    if (dynamicVizChart) dynamicVizChart.destroy();
    
    const workloadList = getSelectedWorkloadsList();
    if (workloadList.length === 0) return;
    
    const labels = workloadList.map(w => w.displayName.substring(0, 20));
    
    // TMA stacked bar datasets
    const datasets = [
        {
            label: 'Frontend Bound',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_TMA_Frontend_Bound(%)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(255, 107, 107, 0.85)',
            borderColor: 'rgb(255, 107, 107)',
            borderWidth: 1,
            stack: 'tma',
            yAxisID: 'y'
        },
        {
            label: 'Backend Bound',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_TMA_Backend_Bound(%)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(95, 39, 205, 0.85)',
            borderColor: 'rgb(95, 39, 205)',
            borderWidth: 1,
            stack: 'tma',
            yAxisID: 'y'
        },
        {
            label: 'Bad Speculation',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_TMA_Bad_Speculation(%)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(254, 202, 87, 0.85)',
            borderColor: 'rgb(254, 202, 87)',
            borderWidth: 1,
            stack: 'tma',
            yAxisID: 'y'
        },
        {
            label: 'Retiring',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_TMA_Retiring(%)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(29, 209, 161, 0.85)',
            borderColor: 'rgb(29, 209, 161)',
            borderWidth: 1,
            stack: 'tma',
            yAxisID: 'y'
        },
        // IPC Line
        {
            label: 'IPC',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                // Try different IPC metric names
                const ipc = fileData?.metrics['metric_TMA_Info_Core_CoreIPC']?.[w.workloadIndex] ||
                           fileData?.metrics['metric_CoreIPC']?.[w.workloadIndex] ||
                           (fileData?.metrics['metric_CPI']?.[w.workloadIndex] ? 
                            1 / fileData.metrics['metric_CPI'][w.workloadIndex] : 0);
                return ipc || 0;
            }),
            type: 'line',
            borderColor: 'rgb(0, 255, 255)',
            backgroundColor: 'rgba(0, 255, 255, 0.1)',
            borderWidth: 3,
            pointRadius: 6,
            pointBackgroundColor: 'rgb(0, 255, 255)',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            tension: 0.3,
            yAxisID: 'y1',
            order: 0
        }
    ];
    
    dynamicVizChart = new Chart(ctx, {
        type: 'bar',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'IPC + TMA Analysis - Combination Chart',
                    color: '#fff',
                    font: { size: 16, weight: 'bold' }
                },
                legend: {
                    position: 'top',
                    labels: { color: '#ccc', usePointStyle: true }
                },
                tooltip: {
                    callbacks: {
                        title: function(context) {
                            const idx = context[0].dataIndex;
                            return `Workload: ${workloadList[idx].fullWorkloadName}`;
                        },
                        afterTitle: function(context) {
                            const idx = context[0].dataIndex;
                            return `File: ${workloadList[idx].fullFileName}`;
                        },
                        label: function(context) {
                            if (context.dataset.label === 'IPC') {
                                return `${context.dataset.label}: ${context.raw.toFixed(3)}`;
                            }
                            return `${context.dataset.label}: ${context.raw.toFixed(2)}%`;
                        }
                    },
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    titleColor: '#00aeef',
                    bodyColor: '#fff',
                    borderColor: '#00aeef',
                    borderWidth: 1,
                    padding: 12
                }
            },
            scales: {
                x: {
                    stacked: true,
                    ticks: { color: '#aaa', maxRotation: 45 },
                    grid: { color: 'rgba(255,255,255,0.05)' }
                },
                y: {
                    stacked: true,
                    position: 'left',
                    ticks: { color: '#aaa', callback: value => value + '%' },
                    grid: { color: 'rgba(255,255,255,0.1)' },
                    title: {
                        display: true,
                        text: 'TMA Percentage (%)',
                        color: '#aaa'
                    },
                    max: 100
                },
                y1: {
                    position: 'right',
                    ticks: { color: '#0ff' },
                    grid: { display: false },
                    title: {
                        display: true,
                        text: 'IPC (Instructions Per Cycle)',
                        color: '#0ff'
                    },
                    beginAtZero: true
                }
            }
        }
    });
}

// 4. Backend Analysis - Stacked Column Chart
function createBackendAnalysisChart() {
    const ctx = document.getElementById('dynamic-viz-chart').getContext('2d');
    if (dynamicVizChart) dynamicVizChart.destroy();
    
    const workloadList = getSelectedWorkloadsList();
    if (workloadList.length === 0) return;
    
    const labels = workloadList.map(w => w.displayName.substring(0, 20));
    
    const datasets = [
        {
            label: 'Memory Bound',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_TMA_..Memory_Bound(%)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(54, 162, 235, 0.85)',
            borderColor: 'rgb(54, 162, 235)',
            borderWidth: 1
        },
        {
            label: 'Core Bound',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_TMA_..Core_Bound(%)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(153, 102, 255, 0.85)',
            borderColor: 'rgb(153, 102, 255)',
            borderWidth: 1
        }
    ];
    
    dynamicVizChart = new Chart(ctx, {
        type: 'bar',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Backend Analysis - Memory Bound vs Core Bound',
                    color: '#fff',
                    font: { size: 16, weight: 'bold' }
                },
                legend: {
                    position: 'top',
                    labels: { color: '#ccc', usePointStyle: true }
                },
                tooltip: {
                    callbacks: {
                        title: function(context) {
                            const idx = context[0].dataIndex;
                            return `Workload: ${workloadList[idx].fullWorkloadName}`;
                        },
                        afterTitle: function(context) {
                            const idx = context[0].dataIndex;
                            return `File: ${workloadList[idx].fullFileName}`;
                        },
                        label: function(context) {
                            return `${context.dataset.label}: ${context.raw.toFixed(2)}%`;
                        }
                    },
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    titleColor: '#00aeef',
                    bodyColor: '#fff',
                    borderColor: '#00aeef',
                    borderWidth: 1,
                    padding: 12
                }
            },
            scales: {
                x: {
                    stacked: true,
                    ticks: { color: '#aaa', maxRotation: 45 },
                    grid: { color: 'rgba(255,255,255,0.05)' }
                },
                y: {
                    stacked: true,
                    ticks: { color: '#aaa', callback: value => value + '%' },
                    grid: { color: 'rgba(255,255,255,0.1)' },
                    title: {
                        display: true,
                        text: 'Percentage (%)',
                        color: '#aaa'
                    }
                }
            }
        }
    });
}

// 5. Cache Hierarchy Bound - Stacked Column Chart
function createCacheBoundChart() {
    const ctx = document.getElementById('dynamic-viz-chart').getContext('2d');
    if (dynamicVizChart) dynamicVizChart.destroy();
    
    const workloadList = getSelectedWorkloadsList();
    if (workloadList.length === 0) return;
    
    const labels = workloadList.map(w => w.displayName.substring(0, 20));
    
    const datasets = [
        {
            label: 'L1 Bound',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_TMA_....L1_Bound(%)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(255, 99, 132, 0.85)',
            borderColor: 'rgb(255, 99, 132)',
            borderWidth: 1
        },
        {
            label: 'L2 Bound',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_TMA_....L2_Bound(%)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(54, 162, 235, 0.85)',
            borderColor: 'rgb(54, 162, 235)',
            borderWidth: 1
        },
        {
            label: 'L3 Bound',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_TMA_....L3_Bound(%)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(75, 192, 192, 0.85)',
            borderColor: 'rgb(75, 192, 192)',
            borderWidth: 1
        },
        {
            label: 'Store Bound',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_TMA_....Store_Bound(%)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(255, 206, 86, 0.85)',
            borderColor: 'rgb(255, 206, 86)',
            borderWidth: 1
        },
        {
            label: 'Memory Bound',
            data: workloadList.map(w => {
                const fileData = filesData[w.fileIndex]?.parsed;
                return fileData?.metrics['metric_TMA_..Memory_Bound(%)']?.[w.workloadIndex] || 0;
            }),
            backgroundColor: 'rgba(153, 102, 255, 0.85)',
            borderColor: 'rgb(153, 102, 255)',
            borderWidth: 1
        }
    ];
    
    dynamicVizChart = new Chart(ctx, {
        type: 'bar',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Cache Hierarchy Bound Analysis',
                    color: '#fff',
                    font: { size: 16, weight: 'bold' }
                },
                legend: {
                    position: 'top',
                    labels: { color: '#ccc', usePointStyle: true }
                },
                tooltip: {
                    callbacks: {
                        title: function(context) {
                            const idx = context[0].dataIndex;
                            return `Workload: ${workloadList[idx].fullWorkloadName}`;
                        },
                        afterTitle: function(context) {
                            const idx = context[0].dataIndex;
                            return `File: ${workloadList[idx].fullFileName}`;
                        },
                        label: function(context) {
                            return `${context.dataset.label}: ${context.raw.toFixed(2)}%`;
                        }
                    },
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    titleColor: '#00aeef',
                    bodyColor: '#fff',
                    borderColor: '#00aeef',
                    borderWidth: 1,
                    padding: 12
                }
            },
            scales: {
                x: {
                    stacked: true,
                    ticks: { color: '#aaa', maxRotation: 45 },
                    grid: { color: 'rgba(255,255,255,0.05)' }
                },
                y: {
                    stacked: true,
                    ticks: { color: '#aaa', callback: value => value + '%' },
                    grid: { color: 'rgba(255,255,255,0.1)' },
                    title: {
                        display: true,
                        text: 'Percentage (%)',
                        color: '#aaa'
                    }
                }
            }
        }
    });
}

// Function to refresh visualization when workload selection changes
function refreshVisualization() {
    if (document.getElementById('charts-section').style.display !== 'none') {
        createDynamicVisualization(currentVisualization);
    }
}

function createComparisonCharts() {
    createMainChart();
    createComparisonChart();
    createPieChart();
    createRadarChart();
    createStackedTMAChart();
    // Also create the dynamic visualization
    createDynamicVisualization(currentVisualization);
}

function createComparisonTable() {
    const tableHeader = document.getElementById('table-header');
    const tableBody = document.getElementById('table-body');
    
    tableHeader.innerHTML = '<th>Metric</th>';
    tableBody.innerHTML = '';
    
    // Add file/workload headers
    filesData.forEach(file => {
        // For simplicity, show average values per file
        tableHeader.innerHTML += `<th>${file.name.substring(0, 20)}</th>`;
    });
    
    if (filesData.length >= 2) {
        tableHeader.innerHTML += '<th>Difference</th>';
    }
    
    // Get all unique metrics
    const allMetrics = new Set();
    filesData.forEach(file => {
        Object.keys(file.parsed.metrics).forEach(m => allMetrics.add(m));
    });
    
    // Add rows for each metric
    allMetrics.forEach(metric => {
        if (!metric.startsWith('metric_')) return;
        
        const row = document.createElement('tr');
        
        // Metric name
        const displayName = metric.replace('metric_', '').replace('TMA_', '');
        row.innerHTML = `<td class="metric-name" title="${metric}">${displayName.substring(0, 40)}${displayName.length > 40 ? '...' : ''}</td>`;
        
        const values = [];
        
        // Values from each file
        filesData.forEach(file => {
            const metricValues = file.parsed.metrics[metric]?.filter(v => v !== null) || [];
            let avg = 0;
            if (metricValues.length > 0) {
                avg = metricValues.reduce((a, b) => a + b, 0) / metricValues.length;
            }
            values.push(avg);
            
            const formatted = formatValue(avg, metric);
            row.innerHTML += `<td class="value-neutral">${formatted}</td>`;
        });
        
        // Difference calculation
        if (filesData.length >= 2 && values.length >= 2) {
            const diff = values[1] - values[0];
            const pctDiff = values[0] !== 0 ? ((diff / values[0]) * 100) : 0;
            
            const isHigherBetter = isMetricHigherBetter(metric);
            const isBetter = isHigherBetter ? diff > 0 : diff < 0;
            
            const badgeClass = isBetter ? 'diff-better' : 'diff-worse';
            const sign = diff > 0 ? '+' : '';
            
            row.innerHTML += `<td>
                ${formatValue(diff, metric)} 
                <span class="diff-badge ${badgeClass}">${sign}${pctDiff.toFixed(1)}%</span>
            </td>`;
        }
        
        tableBody.appendChild(row);
    });
}

function formatValue(value, metric) {
    if (value === null || value === undefined || isNaN(value)) return '-';
    
    if (metric.includes('%') || metric.includes('utilization')) {
        return value.toFixed(2) + '%';
    } else if (metric.includes('(ns)') || metric.includes('latency')) {
        return value.toFixed(2) + ' ns';
    } else if (metric.includes('(MB/sec)') || metric.includes('bandwidth')) {
        return value.toFixed(2) + ' MB/s';
    } else if (metric.includes('(GHz)')) {
        return value.toFixed(3) + ' GHz';
    } else if (metric.includes('(watts)')) {
        return value.toFixed(2) + ' W';
    } else {
        return value.toFixed(4);
    }
}

function isMetricHigherBetter(metric) {
    // Metrics where higher values are better
    const higherBetter = [
        'Retiring', 'IPC', 'hits', 'bandwidth', 'frequency', 'utilization'
    ];
    
    // Metrics where lower values are better  
    const lowerBetter = [
        'Bound', 'Miss', 'MPI', 'latency', 'CPI', 'mispredict', 'power'
    ];
    
    for (const term of higherBetter) {
        if (metric.toLowerCase().includes(term.toLowerCase())) return true;
    }
    
    return false;
}

function filterTable() {
    const searchTerm = document.getElementById('table-search')?.value.toLowerCase() || '';
    const filterCategory = document.getElementById('table-filter')?.value || 'all';
    
    const rows = document.querySelectorAll('#table-body tr');
    
    rows.forEach(row => {
        const metricName = row.querySelector('.metric-name')?.textContent.toLowerCase() || '';
        const fullMetric = row.querySelector('.metric-name')?.title.toLowerCase() || '';
        
        let matchesSearch = metricName.includes(searchTerm) || fullMetric.includes(searchTerm);
        let matchesFilter = true;
        
        if (filterCategory !== 'all') {
            matchesFilter = metricCategories[filterCategory]?.some(m => 
                fullMetric.includes(m.replace('metric_', '').toLowerCase())
            );
        }
        
        row.style.display = matchesSearch && matchesFilter ? '' : 'none';
    });
}

function generateInsights() {
    const analysisContent = document.getElementById('analysis-content');
    analysisContent.innerHTML = '';
    
    if (filesData.length === 0) return;
    
    const data = filesData[0].parsed;
    const getAvg = (metricName) => {
        const values = data.metrics[metricName]?.filter(v => v !== null) || [];
        if (values.length === 0) return 0;
        return values.reduce((a, b) => a + b, 0) / values.length;
    };
    
    // TMA Analysis
    const frontend = getAvg('metric_TMA_Frontend_Bound(%)');
    const badSpec = getAvg('metric_TMA_Bad_Speculation(%)');
    const backend = getAvg('metric_TMA_Backend_Bound(%)');
    const retiring = getAvg('metric_TMA_Retiring(%)');
    
    // Determine major bottleneck
    const bottlenecks = [
        { name: 'Frontend Bound', value: frontend },
        { name: 'Bad Speculation', value: badSpec },
        { name: 'Backend Bound', value: backend }
    ];
    
    const majorBottleneck = bottlenecks.reduce((a, b) => a.value > b.value ? a : b);
    
    // Generate insights
    let insights = [];
    
    // TMA Level 1 insight
    insights.push({
        title: '🎯 TMA Level 1 Analysis',
        text: `Your workloads spend an average of <span class="analysis-highlight">${retiring.toFixed(1)}%</span> 
               of pipeline slots on actual useful work (Retiring). The primary bottleneck is 
               <span class="analysis-highlight">${majorBottleneck.name}</span> at ${majorBottleneck.value.toFixed(1)}%.`
    });
    
    // Cache efficiency insight
    const l1mpi = getAvg('metric_L1D MPI (includes data+rfo w/ prefetches)');
    const l2mpi = getAvg('metric_L2 MPI (includes code+data+rfo w/ prefetches)');
    const llcmpi = getAvg('metric_LLC MPI (includes code+data+rfo w/ prefetches)');
    
    insights.push({
        title: '💾 Cache Efficiency',
        text: `L1D MPI: <span class="analysis-highlight">${l1mpi.toFixed(4)}</span>, 
               L2 MPI: <span class="analysis-highlight">${l2mpi.toFixed(4)}</span>, 
               LLC MPI: <span class="analysis-highlight">${llcmpi.toFixed(4)}</span>. 
               ${llcmpi > 0.01 ? 'High LLC miss rate indicates memory pressure - consider data layout optimization.' : 
               'Cache utilization appears efficient.'}`
    });
    
    // Memory bandwidth insight
    const memBwRead = getAvg('metric_memory bandwidth read (MB/sec)');
    const memBwWrite = getAvg('metric_memory bandwidth write (MB/sec)');
    const memBwTotal = memBwRead + memBwWrite;
    const theoreticalBw = systemConfig.memorySpeed * 8 * 2; // Approximate theoretical bandwidth
    const bwUtilization = (memBwTotal / theoreticalBw) * 100;
    
    insights.push({
        title: '📊 Memory Bandwidth',
        text: `Average memory bandwidth: <span class="analysis-highlight">${(memBwTotal/1000).toFixed(1)} GB/s</span> 
               (Read: ${(memBwRead/1000).toFixed(1)} GB/s, Write: ${(memBwWrite/1000).toFixed(1)} GB/s). 
               ${bwUtilization > 70 ? 'High bandwidth utilization - may benefit from memory optimization.' : 
               'Memory bandwidth is not a primary bottleneck.'}`
    });
    
    // CPI insight
    const cpi = getAvg('metric_CPI');
    const ipc = getAvg('metric_TMA_Info_Core_CoreIPC');
    
    insights.push({
        title: '⚡ CPU Efficiency',
        text: `Average CPI: <span class="analysis-highlight">${cpi.toFixed(2)}</span>, 
               IPC: <span class="analysis-highlight">${ipc.toFixed(2)}</span>. 
               ${cpi > 2 ? 'High CPI indicates significant stalls - investigate memory latency and branch prediction.' : 
               'CPU efficiency appears reasonable.'}`
    });
    
    // Power insight
    const pkgPower = getAvg('metric_package power (watts)');
    const dramPower = getAvg('metric_DRAM power (watts)');
    
    insights.push({
        title: '🔋 Power Analysis',
        text: `Package Power: <span class="analysis-highlight">${pkgPower.toFixed(1)} W</span>, 
               DRAM Power: <span class="analysis-highlight">${dramPower.toFixed(1)} W</span>. 
               Performance per watt is an important efficiency metric for sustainable computing.`
    });
    
    // Branch prediction insight
    const branchMispredict = getAvg('metric_branch mispredict ratio');
    
    if (branchMispredict > 0.02) {
        insights.push({
            title: '🔄 Branch Prediction',
            text: `Branch mispredict ratio: <span class="analysis-highlight">${(branchMispredict * 100).toFixed(2)}%</span>. 
                   Consider profile-guided optimization or restructuring conditional code to improve prediction.`
        });
    }
    
    // Render insights
    insights.forEach(insight => {
        analysisContent.innerHTML += `
            <div class="analysis-item">
                <div class="analysis-title">${insight.title}</div>
                <div class="analysis-text">${insight.text}</div>
            </div>
        `;
    });
}

function generateComparativeInsights() {
    const analysisContent = document.getElementById('analysis-content');
    analysisContent.innerHTML = '';
    
    if (filesData.length < 2) {
        generateInsights();
        return;
    }
    
    const getAvg = (data, metricName) => {
        const values = data.metrics[metricName]?.filter(v => v !== null) || [];
        if (values.length === 0) return 0;
        return values.reduce((a, b) => a + b, 0) / values.length;
    };
    
    const file1 = filesData[0];
    const file2 = filesData[1];
    
    const metrics = [
        { name: 'IPC', metric: 'metric_TMA_Info_Core_CoreIPC', higher: true },
        { name: 'CPI', metric: 'metric_CPI', higher: false },
        { name: 'Retiring', metric: 'metric_TMA_Retiring(%)', higher: true },
        { name: 'Backend Bound', metric: 'metric_TMA_Backend_Bound(%)', higher: false },
        { name: 'Memory Bandwidth', metric: 'metric_memory bandwidth total (MB/sec)', higher: true }
    ];
    
    let insights = [];
    
    insights.push({
        title: '📊 Comparative Analysis',
        text: `Comparing <span class="analysis-highlight">${file1.name}</span> vs 
               <span class="analysis-highlight">${file2.name}</span>`
    });
    
    metrics.forEach(m => {
        const val1 = getAvg(file1.parsed, m.metric);
        const val2 = getAvg(file2.parsed, m.metric);
        const diff = val2 - val1;
        const pctDiff = val1 !== 0 ? ((diff / val1) * 100) : 0;
        
        const better = m.higher ? diff > 0 : diff < 0;
        const betterFile = better ? file2.name : file1.name;
        
        insights.push({
            title: `📈 ${m.name}`,
            text: `File 1: <span class="analysis-highlight">${val1.toFixed(2)}</span>, 
                   File 2: <span class="analysis-highlight">${val2.toFixed(2)}</span> 
                   (${pctDiff > 0 ? '+' : ''}${pctDiff.toFixed(1)}% difference). 
                   <strong>${betterFile}</strong> performs better for this metric.`
        });
    });
    
    insights.forEach(insight => {
        analysisContent.innerHTML += `
            <div class="analysis-item">
                <div class="analysis-title">${insight.title}</div>
                <div class="analysis-text">${insight.text}</div>
            </div>
        `;
    });
}

function analyzeBottlenecks() {
    const bottleneckContent = document.getElementById('bottleneck-content');
    bottleneckContent.innerHTML = '';
    
    if (filesData.length === 0) return;
    
    const data = filesData[0].parsed;
    const getAvg = (metricName) => {
        const values = data.metrics[metricName]?.filter(v => v !== null) || [];
        if (values.length === 0) return 0;
        return values.reduce((a, b) => a + b, 0) / values.length;
    };
    
    const bottlenecks = [
        {
            name: 'Memory Latency',
            value: getAvg('metric_TMA_....MEM_Latency(%)'),
            icon: '🕐',
            description: 'Pipeline stalls waiting for memory operations'
        },
        {
            name: 'Memory Bandwidth',
            value: getAvg('metric_TMA_....MEM_Bandwidth(%)'),
            icon: '📊',
            description: 'Bandwidth saturation limiting performance'
        },
        {
            name: 'L3 Cache Bound',
            value: getAvg('metric_TMA_....L3_Bound(%)'),
            icon: '💾',
            description: 'Stalls due to L3 cache access latency'
        },
        {
            name: 'Branch Misprediction',
            value: getAvg('metric_TMA_..Branch_Mispredicts(%)'),
            icon: '🔄',
            description: 'Pipeline flushes due to branch misprediction'
        },
        {
            name: 'L1 Cache Bound',
            value: getAvg('metric_TMA_....L1_Bound(%)'),
            icon: '⚡',
            description: 'L1 data cache access causing stalls'
        },
        {
            name: 'Store Bound',
            value: getAvg('metric_TMA_....Store_Bound(%)'),
            icon: '📝',
            description: 'Store buffer capacity or forwarding issues'
        }
    ];
    
    // Sort by severity
    bottlenecks.sort((a, b) => b.value - a.value);
    
    bottlenecks.forEach(b => {
        if (b.value < 0.1) return; // Skip negligible bottlenecks
        
        let severity, severityClass;
        if (b.value > 20) {
            severity = 'HIGH';
            severityClass = 'severity-high';
        } else if (b.value > 10) {
            severity = 'MEDIUM';
            severityClass = 'severity-medium';
        } else {
            severity = 'LOW';
            severityClass = 'severity-low';
        }
        
        bottleneckContent.innerHTML += `
            <div class="bottleneck-indicator">
                <span class="bottleneck-icon">${b.icon}</span>
                <div class="bottleneck-info">
                    <h4>${b.name}: ${b.value.toFixed(1)}%</h4>
                    <p>${b.description}</p>
                </div>
                <span class="bottleneck-severity ${severityClass}">${severity}</span>
            </div>
        `;
    });
}

function generateRecommendations() {
    const recommendationsContent = document.getElementById('recommendations-content');
    recommendationsContent.innerHTML = '';
    
    if (filesData.length === 0) return;
    
    const data = filesData[0].parsed;
    const getAvg = (metricName) => {
        const values = data.metrics[metricName]?.filter(v => v !== null) || [];
        if (values.length === 0) return 0;
        return values.reduce((a, b) => a + b, 0) / values.length;
    };
    
    const recommendations = [];
    
    // Memory latency recommendations
    const memLatency = getAvg('metric_TMA_....MEM_Latency(%)');
    if (memLatency > 15) {
        recommendations.push({
            title: '🎯 Optimize Data Locality',
            text: `Memory latency is ${memLatency.toFixed(1)}% - restructure data access patterns to improve spatial and temporal locality. Consider array-of-structures to structure-of-arrays transformation.`,
            impact: 'high'
        });
    }
    
    // Memory bandwidth recommendations
    const memBw = getAvg('metric_TMA_....MEM_Bandwidth(%)');
    if (memBw > 30) {
        recommendations.push({
            title: '📊 Reduce Memory Traffic',
            text: `Memory bandwidth bound at ${memBw.toFixed(1)}%. Consider using compression, blocking/tiling techniques, or reducing data precision where possible.`,
            impact: 'high'
        });
    }
    
    // Branch prediction recommendations
    const branchMispredict = getAvg('metric_TMA_..Branch_Mispredicts(%)');
    if (branchMispredict > 5) {
        recommendations.push({
            title: '🔄 Improve Branch Prediction',
            text: `Branch misprediction at ${branchMispredict.toFixed(1)}%. Use profile-guided optimization, reduce conditional branches with branchless code, or use lookup tables.`,
            impact: 'medium'
        });
    }
    
    // L3 bound recommendations
    const l3Bound = getAvg('metric_TMA_....L3_Bound(%)');
    if (l3Bound > 10) {
        recommendations.push({
            title: '💾 Optimize for L3 Cache',
            text: `L3 bound at ${l3Bound.toFixed(1)}%. Your L3 size is ${systemConfig.l3Cache}MB. Consider cache-blocking with block sizes that fit in L3, or using software prefetching.`,
            impact: 'medium'
        });
    }
    
    // IPC recommendations
    const ipc = getAvg('metric_TMA_Info_Core_CoreIPC');
    if (ipc < 1.5) {
        recommendations.push({
            title: '⚡ Improve Instruction-Level Parallelism',
            text: `Low IPC of ${ipc.toFixed(2)} suggests potential for better instruction-level parallelism. Consider loop unrolling, software pipelining, or vectorization.`,
            impact: 'medium'
        });
    }
    
    // DTLB recommendations
    const dtlbMiss = getAvg('metric_DTLB (2nd level) load MPI');
    if (dtlbMiss > 0.001) {
        recommendations.push({
            title: '📄 Consider Huge Pages',
            text: `DTLB miss rate is elevated (${dtlbMiss.toExponential(2)}). Consider using 2MB or 1GB huge pages to reduce TLB pressure.`,
            impact: 'low'
        });
    }
    
    // Retiring recommendations
    const retiring = getAvg('metric_TMA_Retiring(%)');
    if (retiring < 30) {
        recommendations.push({
            title: '🎯 Focus on Reducing Stalls',
            text: `Only ${retiring.toFixed(1)}% of pipeline slots retire useful work. Prioritize addressing the top bottlenecks identified above.`,
            impact: 'high'
        });
    }
    
    // Sort by impact
    const impactOrder = { high: 0, medium: 1, low: 2 };
    recommendations.sort((a, b) => impactOrder[a.impact] - impactOrder[b.impact]);
    
    recommendations.forEach(rec => {
        recommendationsContent.innerHTML += `
            <div class="recommendation-card ${rec.impact}-impact">
                <h4>${rec.title}</h4>
                <p>${rec.text}</p>
            </div>
        `;
    });
    
    if (recommendations.length === 0) {
        recommendationsContent.innerHTML = `
            <div class="recommendation-card">
                <h4>✅ Good Performance Profile</h4>
                <p>No major bottlenecks detected. Continue monitoring and consider micro-optimizations for further improvements.</p>
            </div>
        `;
    }
}

// ============================================
// SELECTION-BASED ANALYSIS FUNCTIONS
// ============================================

function getMetricValueForWorkload(fileIndex, workloadIndex, metricName) {
    const file = filesData[fileIndex];
    if (!file) {
        console.log('File not found at index:', fileIndex, 'filesData length:', filesData.length);
        return null;
    }
    
    if (!file.parsed || !file.parsed.metrics) {
        console.log('File parsed data not found for file:', file.name);
        return null;
    }
    
    const metricValues = file.parsed.metrics[metricName];
    if (!metricValues) {
        return null;
    }
    
    const value = metricValues[workloadIndex];
    return value;
}

function getAvgForSelectedWorkloads(metricName) {
    const values = selectedWorkloads.map(sw => 
        getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, metricName)
    ).filter(v => v !== null && !isNaN(v));
    
    if (values.length === 0) return 0;
    return values.reduce((a, b) => a + b, 0) / values.length;
}

function displayTMAOverviewWithSelection() {
    // Only display TMA if TMA category is selected
    if (!selectedEventCategories.includes('tma')) {
        console.log('TMA category not selected, skipping TMA display');
        return;
    }
    
    if (selectedWorkloads.length === 0) {
        console.log('No workloads selected');
        return;
    }
    
    console.log('Selected workloads:', selectedWorkloads);
    console.log('filesData:', filesData.length, 'files');
    
    // TMA cards now just show category names - no calculations needed for the cards
    // Users click on cards to see the actual metrics in the sub-metrics panel
    
    // Update TMA comparison table
    updateTMAComparisonTable();
}

// createTMADrilldownWithSelection removed - now using hover-based sub-metrics panel

function createChartsWithSelection() {
    createMainChartWithSelection();
    createComparisonChartWithSelection();
    createPieChartWithSelection();
    createRadarChartWithSelection();
    // Also create the dynamic visualization with current selection
    createDynamicVisualization(currentVisualization);
}

function createMainChartWithSelection() {
    const ctx = document.getElementById('main-chart').getContext('2d');
    const category = selectedEventCategories.includes('tma') ? 'tma' : (selectedEventCategories[0] || 'tma');
    const metrics = metricCategories[category] || metricCategories.tma;
    
    if (mainChart) mainChart.destroy();
    
    const labels = metrics.map(m => m.replace('metric_', '').replace('TMA_', '').substring(0, 30));
    const datasets = [];
    
    const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57', '#5f27cd', '#a55eea', '#26de81', '#fd9644', '#2bcbba'];
    
    // Store full names for tooltip
    const workloadFullInfo = selectedWorkloads.map(sw => ({
        workload: sw.workloadName,
        file: sw.fileName
    }));
    
    selectedWorkloads.forEach((sw, index) => {
        const values = metrics.map(m => getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, m));
        const colorIndex = index % colors.length;
        
        // Create a short label for display
        const shortWorkload = sw.workloadName.length > 12 ? sw.workloadName.substring(0, 10) + '...' : sw.workloadName;
        const shortFile = sw.fileName.replace(/\.(csv|xlsx|xls)$/i, '').substring(0, 8);
        const label = `${shortWorkload} (${shortFile})`;
        
        datasets.push({
            label: label,
            data: values,
            backgroundColor: colors[colorIndex] + '80',
            borderColor: colors[colorIndex],
            borderWidth: 2,
            // Store full info for tooltip
            fullWorkloadName: sw.workloadName,
            fullFileName: sw.fileName
        });
    });
    
    mainChart = new Chart(ctx, {
        type: 'bar',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: `${category.toUpperCase()} Metrics - Selected Workloads Comparison`,
                    color: '#fff',
                    font: { size: 16 }
                },
                legend: {
                    labels: { color: '#ccc' }
                },
                tooltip: {
                    callbacks: {
                        title: function(context) {
                            const dataset = context[0].dataset;
                            return `Workload: ${dataset.fullWorkloadName}`;
                        },
                        afterTitle: function(context) {
                            const dataset = context[0].dataset;
                            return `File: ${dataset.fullFileName}`;
                        },
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed.y;
                            return `${label}: ${value !== null ? value.toFixed(4) : 'N/A'}`;
                        }
                    },
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    titleColor: '#00aeef',
                    bodyColor: '#fff',
                    borderColor: '#00aeef',
                    borderWidth: 1,
                    padding: 12
                }
            },
            scales: {
                x: {
                    ticks: { color: '#aaa', maxRotation: 45 },
                    grid: { color: 'rgba(255,255,255,0.1)' }
                },
                y: {
                    ticks: { color: '#aaa' },
                    grid: { color: 'rgba(255,255,255,0.1)' }
                }
            }
        }
    });
}

function createComparisonChartWithSelection() {
    const ctx = document.getElementById('comparison-chart').getContext('2d');
    if (comparisonChart) comparisonChart.destroy();
    
    // Store full info for tooltips
    const workloadFullInfo = selectedWorkloads.map(sw => ({
        workload: sw.workloadName,
        file: sw.fileName
    }));
    
    const labels = selectedWorkloads.map(sw => {
        const shortName = sw.workloadName.length > 15 ? sw.workloadName.substring(0, 12) + '...' : sw.workloadName;
        const shortFileName = sw.fileName.replace(/\.(csv|xlsx|xls)$/i, '').substring(0, 10);
        return `${shortName} (${shortFileName})`;
    });
    
    const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57', '#5f27cd', '#a55eea', '#26de81'];
    
    const tmaMetrics = [
        { name: 'Frontend Bound', metric: 'metric_TMA_Frontend_Bound(%)', color: '#ff6b6b' },
        { name: 'Bad Speculation', metric: 'metric_TMA_Bad_Speculation(%)', color: '#feca57' },
        { name: 'Backend Bound', metric: 'metric_TMA_Backend_Bound(%)', color: '#5f27cd' },
        { name: 'Retiring', metric: 'metric_TMA_Retiring(%)', color: '#1dd1a1' }
    ];
    
    const datasets = tmaMetrics.map(tma => ({
        label: tma.name,
        data: selectedWorkloads.map(sw => getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, tma.metric)),
        backgroundColor: tma.color + '80',
        borderColor: tma.color,
        borderWidth: 2
    }));
    
    comparisonChart = new Chart(ctx, {
        type: 'bar',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'TMA Level 1 Comparison - Selected Workloads',
                    color: '#fff',
                    font: { size: 16 }
                },
                legend: {
                    labels: { color: '#ccc' }
                },
                tooltip: {
                    callbacks: {
                        title: function(context) {
                            const idx = context[0].dataIndex;
                            return `Workload: ${workloadFullInfo[idx].workload}`;
                        },
                        afterTitle: function(context) {
                            const idx = context[0].dataIndex;
                            return `File: ${workloadFullInfo[idx].file}`;
                        },
                        label: function(context) {
                            const label = context.dataset.label || '';
                            const value = context.parsed.y;
                            return `${label}: ${value !== null ? value.toFixed(2) : 'N/A'}%`;
                        }
                    },
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    titleColor: '#00aeef',
                    bodyColor: '#fff',
                    borderColor: '#00aeef',
                    borderWidth: 1,
                    padding: 12
                }
            },
            scales: {
                x: {
                    ticks: { color: '#aaa', maxRotation: 45 },
                    grid: { color: 'rgba(255,255,255,0.1)' }
                },
                y: {
                    ticks: { color: '#aaa' },
                    grid: { color: 'rgba(255,255,255,0.1)' },
                    stacked: false
                }
            }
        }
    });
}

function createPieChartWithSelection() {
    const ctx = document.getElementById('pie-chart').getContext('2d');
    if (pieChart) pieChart.destroy();
    
    pieChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Frontend Bound', 'Bad Speculation', 'Backend Bound', 'Retiring'],
            datasets: [{
                data: [
                    getAvgForSelectedWorkloads('metric_TMA_Frontend_Bound(%)'),
                    getAvgForSelectedWorkloads('metric_TMA_Bad_Speculation(%)'),
                    getAvgForSelectedWorkloads('metric_TMA_Backend_Bound(%)'),
                    getAvgForSelectedWorkloads('metric_TMA_Retiring(%)')
                ],
                backgroundColor: [
                    'rgba(255, 107, 107, 0.8)',
                    'rgba(254, 202, 87, 0.8)',
                    'rgba(95, 39, 205, 0.8)',
                    'rgba(29, 209, 161, 0.8)'
                ],
                borderColor: [
                    'rgb(255, 107, 107)',
                    'rgb(254, 202, 87)',
                    'rgb(95, 39, 205)',
                    'rgb(29, 209, 161)'
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: `TMA Distribution (${selectedWorkloads.length} workloads avg)`,
                    color: '#fff',
                    font: { size: 14 }
                },
                legend: {
                    position: 'bottom',
                    labels: { color: '#ccc' }
                }
            }
        }
    });
}

function createRadarChartWithSelection() {
    const ctx = document.getElementById('radar-chart').getContext('2d');
    if (radarChart) radarChart.destroy();
    
    const colors = ['#00aeef', '#ff6b6b', '#4ecdc4', '#feca57', '#5f27cd'];
    
    // Store full info for tooltips
    const workloadFullInfo = selectedWorkloads.slice(0, 5).map(sw => ({
        workload: sw.workloadName,
        file: sw.fileName
    }));
    
    // Create datasets for each selected workload (max 5 for readability)
    const datasets = selectedWorkloads.slice(0, 5).map((sw, index) => {
        const shortName = sw.workloadName.length > 12 ? sw.workloadName.substring(0, 10) + '...' : sw.workloadName;
        const shortFileName = sw.fileName.replace(/\.(csv|xlsx|xls)$/i, '').substring(0, 8);
        return {
            label: `${shortName} (${shortFileName})`,
            data: [
                getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, 'metric_TMA_..Memory_Bound(%)'),
                getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, 'metric_TMA_..Core_Bound(%)'),
                getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, 'metric_TMA_....L1_Bound(%)'),
                getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, 'metric_TMA_....L2_Bound(%)'),
                getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, 'metric_TMA_....L3_Bound(%)'),
                getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, 'metric_TMA_....Store_Bound(%)')
            ],
            fill: true,
            backgroundColor: colors[index] + '30',
            borderColor: colors[index],
            pointBackgroundColor: colors[index],
            pointBorderColor: '#fff',
            // Store full info for tooltip
            fullWorkloadName: sw.workloadName,
            fullFileName: sw.fileName
        };
    });
    
    radarChart = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: ['Memory Bound', 'Core Bound', 'L1 Bound', 'L2 Bound', 'L3 Bound', 'Store Bound'],
            datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Backend Bound Breakdown - Selected Workloads',
                    color: '#fff',
                    font: { size: 14 }
                },
                legend: {
                    labels: { color: '#ccc' }
                },
                tooltip: {
                    callbacks: {
                        title: function(context) {
                            const dataset = context[0].dataset;
                            return `Workload: ${dataset.fullWorkloadName}`;
                        },
                        afterTitle: function(context) {
                            const dataset = context[0].dataset;
                            return `File: ${dataset.fullFileName}`;
                        },
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed.r;
                            return `${label}: ${value !== null ? value.toFixed(2) : 'N/A'}%`;
                        }
                    },
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    titleColor: '#00aeef',
                    bodyColor: '#fff',
                    borderColor: '#00aeef',
                    borderWidth: 1,
                    padding: 12
                }
            },
            scales: {
                r: {
                    angleLines: { color: 'rgba(255,255,255,0.2)' },
                    grid: { color: 'rgba(255,255,255,0.2)' },
                    pointLabels: { color: '#ccc' },
                    ticks: { color: '#aaa', backdropColor: 'transparent' }
                }
            }
        }
    });
}

function createComparisonTableWithSelection() {
    console.log('=== createComparisonTableWithSelection START ===');
    console.log('Selected categories:', selectedEventCategories);
    console.log('Selected workloads:', selectedWorkloads.length);
    
    const container = document.getElementById('category-tables-container');
    
    if (!container) {
        console.log('ERROR: Category tables container not found');
        return;
    }
    
    // Clear the container
    container.innerHTML = '';
    
    // Filter out TMA category - it has its own dedicated visualization section
    const categoriesToShow = selectedEventCategories.filter(cat => cat !== 'tma');
    
    if (categoriesToShow.length === 0) {
        container.innerHTML = '<div class="no-data-message">Please select at least one non-TMA event category to display metrics. TMA metrics are shown in the TMA Analysis section above.</div>';
        console.log('=== createComparisonTableWithSelection END (no non-TMA categories) ===');
        return;
    }
    
    // Create a separate table for each selected category (excluding TMA)
    categoriesToShow.forEach(catKey => {
        const category = emonEventCategories[catKey];
        if (!category) return;
        
        // Get metrics for this specific category
        const allMetrics = Object.keys(filesData[0].parsed.metrics);
        const categoryMetrics = allMetrics.filter(m => 
            category.keywords.some(kw => m.toLowerCase().includes(kw.toLowerCase()))
        );
        
        if (categoryMetrics.length === 0) return;
        
        // Create table wrapper for this category
        const tableWrapper = document.createElement('div');
        tableWrapper.className = 'category-table-wrapper';
        tableWrapper.dataset.category = catKey;
        
        // Create table header with category name
        const tableHtml = `
            <div class="category-table-header">
                <span class="category-icon">${category.icon}</span>
                <h3>${category.name}</h3>
                <span class="metric-count">${categoryMetrics.length} metrics</span>
            </div>
            <div class="table-wrapper">
                <table class="category-metrics-table" data-category="${catKey}">
                    <thead>
                        <tr class="table-header-row">
                            <th>Metric</th>
                            ${selectedWorkloads.map(sw => {
                                const shortName = sw.workloadName.length > 15 ? sw.workloadName.substring(0, 12) + '...' : sw.workloadName;
                                return `<th title="${sw.workloadName} (${sw.fileName})">${shortName}</th>`;
                            }).join('')}
                        </tr>
                    </thead>
                    <tbody></tbody>
                </table>
            </div>
        `;
        
        tableWrapper.innerHTML = tableHtml;
        container.appendChild(tableWrapper);
        
        // Populate table body
        const tbody = tableWrapper.querySelector('tbody');
        
        categoryMetrics.forEach(metric => {
            const row = document.createElement('tr');
            row.dataset.metric = metric.toLowerCase();
            
            // Clean metric name
            let displayName = metric.replace('metric_', '').replace('TMA_', '').replace(/^\.+/g, '');
            
            // Use enhanced metric cell with info icon and formula badge
            row.innerHTML = `<td class="metric-name">${createMetricCellHTML(metric, displayName)}</td>`;
            
            // Values from each selected workload
            selectedWorkloads.forEach(sw => {
                const value = getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, metric);
                const formatted = formatValue(value, metric);
                row.innerHTML += `<td>${formatted}</td>`;
            });
            
            tbody.appendChild(row);
        });
        
        console.log(`Created table for ${category.name} with ${categoryMetrics.length} metrics`);
    });
    
    console.log('=== createComparisonTableWithSelection END (tables created: ' + categoriesToShow.length + ') ===');
}

// Filter function for searching across all category tables
function filterCategoryTables() {
    const searchTerm = document.getElementById('table-search').value.toLowerCase();
    const tables = document.querySelectorAll('.category-metrics-table tbody');
    
    tables.forEach(tbody => {
        const rows = tbody.querySelectorAll('tr');
        rows.forEach(row => {
            const metricName = row.dataset.metric || '';
            const metricText = row.querySelector('.metric-name')?.textContent.toLowerCase() || '';
            const matches = metricName.includes(searchTerm) || metricText.includes(searchTerm);
            row.style.display = matches ? '' : 'none';
        });
    });
}

window.filterCategoryTables = filterCategoryTables;

// Get color class for value based on metric type
function getValueColorClass(value, metric) {
    if (value === null || isNaN(value)) return 'value-neutral';
    
    // For percentage metrics, color based on threshold
    if (metric.includes('%')) {
        if (metric.includes('Retiring')) {
            return value > 50 ? 'value-good' : value > 30 ? 'value-medium' : 'value-low';
        } else if (metric.includes('Bound') || metric.includes('Speculation')) {
            return value < 10 ? 'value-good' : value < 30 ? 'value-medium' : 'value-high';
        }
    }
    return 'value-neutral';
}

// Get metric description from predefined descriptions
function getMetricDescription(metric) {
    const descriptions = {
        // TMA Level 1 metrics
        'metric_TMA_Frontend_Bound(%)': 'Pipeline slots where frontend isn\'t delivering uops to backend. Indicates instruction fetch/decode bottlenecks',
        'metric_TMA_Backend_Bound(%)': 'Pipeline slots where backend cannot accept uops from frontend. Indicates execution resource or memory bottlenecks',
        'metric_TMA_Bad_Speculation(%)': 'Pipeline slots wasted due to incorrect branch predictions or pipeline flushes',
        'metric_TMA_Retiring(%)': 'Pipeline slots where useful work is being done. Higher is better (indicates efficiency)',
        
        // Frontend Bound sub-metrics
        'metric_TMA_..Fetch_Latency(%)': 'Frontend cycles with no instruction fetch due to various latency issues (ICache miss, ITLB miss, branch resteers)',
        'metric_TMA_....ICache_Misses(%)': 'Cycles lost due to instruction cache misses requiring fetch from L2/L3',
        'metric_TMA_....ITLB_Misses(%)': 'Cycles lost due to instruction TLB misses requiring page table walks',
        'metric_TMA_....Branch_Resteers(%)': 'Cycles lost due to frontend restarts from branch mispredictions and other events',
        'metric_TMA_......Mispredicts_Resteers(%)': 'Frontend restarts specifically due to branch mispredictions',
        'metric_TMA_......Clears_Resteers(%)': 'Frontend restarts due to pipeline clears from various events',
        'metric_TMA_......Unknown_Branches(%)': 'Frontend restarts from branches not yet in prediction tables',
        'metric_TMA_....MS_Switches(%)': 'Cycles spent switching to/from microcode sequencer for complex instructions',
        'metric_TMA_....LCP(%)': 'Length Changing Prefix stalls from instructions crossing boundaries',
        'metric_TMA_....DSB_Switches(%)': 'Cycles spent switching between Decoded Stream Buffer and MITE decode',
        'metric_TMA_..Fetch_Bandwidth(%)': 'Frontend bandwidth limitations from decode/fetch throughput constraints',
        'metric_TMA_....MITE(%)': 'Instructions decoded through legacy decode path (MITE) instead of DSB',
        'metric_TMA_......Decoder0_Alone(%)': 'Instructions requiring complex decode using only decoder 0',
        'metric_TMA_....DSB(%)': 'Instructions delivered from Decoded Stream Buffer (uop cache)',
        
        // Bad Speculation sub-metrics
        'metric_TMA_..Branch_Mispredicts(%)': 'Slots wasted specifically due to branch mispredictions',
        'metric_TMA_..Other_Mispredicts(%)': 'Slots wasted due to other speculation failures',
        'metric_TMA_..Machine_Clears(%)': 'Slots wasted due to pipeline flushes from machine clears',
        'metric_TMA_....Other_Nukes(%)': 'Pipeline flushes from various events (memory ordering, FP assists, etc)',
        
        // Backend Bound - Memory Bound sub-metrics
        'metric_TMA_..Memory_Bound(%)': 'Backend stalls due to memory subsystem (cache misses, DTLB, store operations)',
        'metric_TMA_....L1_Bound(%)': 'Stalls from L1 data cache issues (DTLB miss, store forwarding blocks, split loads)',
        'metric_TMA_......DTLB_Load(%)': 'Load operations stalled on data TLB misses',
        'metric_TMA_........Load_STLB_Hit(%)': 'DTLB load misses that hit in second-level TLB',
        'metric_TMA_........Load_STLB_Miss(%)': 'DTLB load misses requiring full page table walk',
        'metric_TMA_......Store_Fwd_Blk(%)': 'Loads blocked waiting for older store address/data to be ready',
        'metric_TMA_......Lock_Latency(%)': 'Cycles stalled on locked memory operations',
        'metric_TMA_......Split_Loads(%)': 'Load operations split across cache line boundaries',
        'metric_TMA_......FB_Full(%)': 'Stalls when Fill Buffer is full (outstanding L1 misses)',
        'metric_TMA_....L2_Bound(%)': 'Stalls from L2 cache misses going to L3',
        'metric_TMA_....L3_Bound(%)': 'Stalls from L3 cache misses going to memory',
        'metric_TMA_......Contested_Accesses(%)': 'Memory accesses with cross-core contention',
        'metric_TMA_......Data_Sharing(%)': 'Stalls from cache line sharing between cores',
        'metric_TMA_......L3_Hit_Latency(%)': 'Cycles waiting for L3 hits',
        'metric_TMA_......SQ_Full(%)': 'Stalls when Store Queue is full',
        'metric_TMA_......MEM_Bandwidth(%)': 'Stalls from memory bandwidth saturation',
        'metric_TMA_......MBA_Stalls(%)': 'Stalls from Memory Bandwidth Allocation throttling',
        'metric_TMA_......MEM_Latency(%)': 'Stalls from main memory access latency',
        'metric_TMA_........Local_DRAM(%)': 'Memory accesses to local DRAM',
        'metric_TMA_........Remote_DRAM(%)': 'Memory accesses to remote socket DRAM (NUMA)',
        'metric_TMA_........Remote_Cache(%)': 'Memory accesses hitting remote socket cache',
        'metric_TMA_....Store_Bound(%)': 'Stalls from store operations',
        'metric_TMA_......Store_Latency(%)': 'Store operation latency stalls',
        'metric_TMA_......False_Sharing(%)': 'Performance loss from false sharing between threads',
        'metric_TMA_......Split_Stores(%)': 'Store operations split across cache line boundaries',
        'metric_TMA_......Streaming_Stores(%)': 'Non-temporal store operations',
        'metric_TMA_......DTLB_Store(%)': 'Store operations stalled on DTLB misses',
        'metric_TMA_........Store_STLB_Hit(%)': 'DTLB store misses that hit in second-level TLB',
        'metric_TMA_........Store_STLB_Miss(%)': 'DTLB store misses requiring full page table walk',
        
        // Backend Bound - Core Bound sub-metrics
        'metric_TMA_..Core_Bound(%)': 'Backend stalls due to core execution resource limitations',
        'metric_TMA_....Divider(%)': 'Stalls from divide/sqrt operations blocking execution',
        'metric_TMA_....Ports_Utilization(%)': 'Execution port utilization and starvation',
        'metric_TMA_......Ports_Utilized_0(%)': 'Cycles with no execution ports utilized',
        'metric_TMA_........Serializing_Operation(%)': 'Stalls from serializing operations',
        'metric_TMA_..........Slow_Pause(%)': 'Stalls from PAUSE instructions',
        'metric_TMA_..........C01_WAIT(%)': 'Stalls from C0.1 wait states',
        'metric_TMA_..........C02_WAIT(%)': 'Stalls from C0.2 wait states',
        'metric_TMA_..........Memory_Fence(%)': 'Stalls from memory fence instructions',
        'metric_TMA_........Mixing_Vectors(%)': 'Performance loss from mixing AVX/SSE instructions',
        'metric_TMA_........AMX_Busy(%)': 'Stalls while AMX (Advanced Matrix Extensions) is busy',
        'metric_TMA_......Ports_Utilized_1(%)': 'Cycles with exactly one execution port utilized',
        'metric_TMA_......Ports_Utilized_2(%)': 'Cycles with exactly two execution ports utilized',
        'metric_TMA_......Ports_Utilized_3m(%)': 'Cycles with three or more execution ports utilized',
        'metric_TMA_........ALU_Op_Utilization(%)': 'Arithmetic/Logic unit utilization',
        'metric_TMA_..........Port_0(%)': 'Utilization of execution port 0',
        'metric_TMA_..........Port_1(%)': 'Utilization of execution port 1',
        'metric_TMA_..........Port_6(%)': 'Utilization of execution port 6',
        'metric_TMA_..........Load_Op_Utilization(%)': 'Load operation throughput',
        'metric_TMA_..........Store_Op_Utilization(%)': 'Store operation throughput',
        
        // Retiring sub-metrics
        'metric_TMA_..Light_Operations(%)': 'Lightweight 1-2 uop instructions retiring',
        'metric_TMA_....FP_Arith(%)': 'Floating-point arithmetic operations retiring',
        'metric_TMA_......X87_Use(%)': 'Legacy x87 FP instructions',
        'metric_TMA_......FP_Scalar(%)': 'Scalar floating-point operations',
        'metric_TMA_......FP_Vector(%)': 'Vector floating-point operations',
        'metric_TMA_........FP_Vector_128b(%)': '128-bit vector FP operations (SSE)',
        'metric_TMA_........FP_Vector_256b(%)': '256-bit vector FP operations (AVX/AVX2)',
        'metric_TMA_........FP_Vector_512b(%)': '512-bit vector FP operations (AVX-512)',
        'metric_TMA_......FP_AMX(%)': 'AMX tile-based FP operations',
        'metric_TMA_....Int_Operations(%)': 'Integer operations',
        'metric_TMA_......Int_Vector_128b(%)': '128-bit vector integer operations',
        'metric_TMA_......Int_Vector_256b(%)': '256-bit vector integer operations',
        'metric_TMA_......Int_AMX(%)': 'AMX tile-based integer operations',
        'metric_TMA_......Shuffles_256b(%)': '256-bit vector shuffle operations',
        'metric_TMA_....Memory_Operations(%)': 'Memory load/store operations',
        'metric_TMA_....Fused_Instructions(%)': 'Macro-fused instructions (e.g., cmp+branch)',
        'metric_TMA_....Non_Fused_Branches(%)': 'Branch instructions that couldn\'t be fused',
        'metric_TMA_....Nop_Instructions(%)': 'No-operation instructions',
        'metric_TMA_....Other_Light_Ops(%)': 'Other lightweight operations',
        'metric_TMA_..Heavy_Operations(%)': 'Complex multi-uop instructions',
        'metric_TMA_....Few_Uops_Instructions(%)': 'Instructions decoded to few uops',
        'metric_TMA_....Microcode_Sequencer(%)': 'Instructions requiring microcode sequencer',
        'metric_TMA_......Assists(%)': 'Instructions requiring microcode assists',
        'metric_TMA_........Page_Faults(%)': 'Page fault handling overhead',
        'metric_TMA_........FP_Assists(%)': 'Floating-point assists (denormals, etc)',
        'metric_TMA_........AVX_Assists(%)': 'AVX state transition assists',
        'metric_TMA_......CISC(%)': 'Complex CISC instructions using microcode',
        
        // Memory bandwidth metrics
        'metric_memory bandwidth read (MB/sec)': 'System memory read bandwidth in megabytes per second',
        'metric_memory bandwidth write (MB/sec)': 'System memory write bandwidth in megabytes per second',
        'metric_memory bandwidth total (MB/sec)': 'Total system memory bandwidth (read + write) in MB/sec',
        'metric_DDR data rate (MT/sec)': 'DDR memory data transfer rate in megatransfers per second',
        'metric_memory avg entries in RPQ': 'Average number of outstanding read requests in read pending queue',
        'metric_memory avg entries in WPQ': 'Average number of outstanding write requests in write pending queue',
        'metric_memory RPQ PCH0 read latency (ns)': 'Memory controller read latency for PCH0 channel in nanoseconds',
        'metric_memory RPQ PCH1 read latency (ns)': 'Memory controller read latency for PCH1 channel in nanoseconds',
        
        // Cache metrics
        'metric_L1D MPI (includes data+rfo w/ prefetches)': 'L1 Data cache misses per instruction (lower is better)',
        'metric_L2 MPI (includes code+data+rfo w/ prefetches)': 'L2 cache misses per instruction including code/data (lower is better)',
        'metric_LLC MPI (includes code+data+rfo w/ prefetches)': 'Last Level Cache misses per instruction (lower is better)',
        'metric_L1D demand data read hits per instr': 'L1D cache hits per instruction for demand data reads',
        'metric_L2 demand data read hits per instr': 'L2 cache hits per instruction for demand data reads',
        'metric_L2 demand data read MPI': 'L2 cache misses per instruction for demand data reads',
        'metric_LLC data read MPI (demand+prefetch)': 'LLC misses per instruction for all data reads',
        'metric_Average LLC demand data read miss latency (in ns)': 'Average latency for LLC demand data read misses in nanoseconds',
        'metric_Load_L2_Miss_Latency_using_ORO_events(ns)': 'Load latency for L2 misses measured with ORO events',
        'metric_Load_L3_Miss_Latency_using_ORO_events(ns)': 'Load latency for L3 misses measured with ORO events',
        
        // CPU metrics
        'metric_CPU operating frequency (in GHz)': 'Average CPU operating frequency in GHz',
        'metric_CPU utilization %': 'Percentage of time CPU is actively executing (not idle)',
        'metric_CPU utilization% in kernel mode': 'Percentage of CPU time spent executing kernel code',
        'metric_CPI': 'Cycles Per Instruction - average cycles needed per instruction (lower is better)',
        'metric_TMA_Info_Core_CoreIPC': 'Instructions Per Cycle - instructions executed per cycle (higher is better)',
        'metric_core c6 residency %': 'Percentage of time core spent in C6 power saving state',
        'metric_branch mispredict ratio': 'Ratio of mispredicted branches to total branches',
        'metric_loads per instr': 'Average number of load operations per instruction',
        'metric_stores per instr': 'Average number of store operations per instruction',
        
        // Power metrics
        'metric_package power (watts)': 'CPU package power consumption in watts',
        'metric_DRAM power (watts)': 'DRAM power consumption in watts',
        
        // TLB metrics
        'metric_ITLB (2nd level) MPI': 'Instruction TLB second-level misses per instruction',
        'metric_DTLB (2nd level) load MPI': 'Data TLB second-level load misses per instruction',
        'metric_DTLB (2nd level) store MPI': 'Data TLB second-level store misses per instruction',
    };
    
    // Try to get description from metricsDatabase first
    if (typeof getMetricDescriptionFromDB === 'function') {
        const dbDescription = getMetricDescriptionFromDB(metric);
        if (dbDescription) return dbDescription;
    }
    
    return descriptions[metric] || 'Performance metric - see Intel documentation for details';
}

// Enhanced tooltip functions using metricsDatabase
let activeTooltipMetric = null;

function showMetricTooltip(metricName, event) {
    const tooltip = document.getElementById('metric-tooltip');
    if (!tooltip) return;
    
    // Get metric info from database
    const metricInfo = typeof getMetricInfo === 'function' ? getMetricInfo(metricName) : null;
    
    // Set tooltip content
    const titleEl = tooltip.querySelector('.tooltip-title');
    const descEl = tooltip.querySelector('.tooltip-description');
    const formulaEl = tooltip.querySelector('.tooltip-formula');
    const eventsEl = tooltip.querySelector('.tooltip-events');
    const formulaSection = tooltip.querySelector('.tooltip-formula-section');
    const eventsSection = tooltip.querySelector('.tooltip-events-section');
    
    // Clean metric name for display
    let displayName = metricName.replace('metric_', '').replace('TMA_', 'TMA: ').replace(/\.\./g, ' › ');
    titleEl.textContent = displayName;
    
    if (metricInfo) {
        descEl.textContent = metricInfo.description || 'No description available';
        
        // Format and display formula
        if (metricInfo.formula) {
            formulaSection.style.display = 'block';
            const formattedFormula = typeof formatFormulaForDisplay === 'function' 
                ? formatFormulaForDisplay(metricInfo.formula) 
                : metricInfo.formula;
            formulaEl.textContent = formattedFormula;
        } else {
            formulaSection.style.display = 'none';
        }
        
        // Display events
        if (metricInfo.events && metricInfo.events.length > 0) {
            eventsSection.style.display = 'block';
            eventsEl.innerHTML = metricInfo.events.map(e => 
                `<span class="tooltip-event-tag">${e}</span>`
            ).join('');
        } else {
            eventsSection.style.display = 'none';
        }
    } else {
        // Fallback to basic description
        descEl.textContent = getMetricDescription(metricName);
        formulaSection.style.display = 'none';
        eventsSection.style.display = 'none';
    }
    
    // Position tooltip
    const rect = event.target.getBoundingClientRect();
    const tooltipWidth = 400;
    const tooltipHeight = 250;
    
    let left = rect.right + 10;
    let top = rect.top;
    
    // Check if tooltip would go off screen to the right
    if (left + tooltipWidth > window.innerWidth) {
        left = rect.left - tooltipWidth - 10;
    }
    
    // Check if tooltip would go off screen at the bottom
    if (top + tooltipHeight > window.innerHeight) {
        top = window.innerHeight - tooltipHeight - 20;
    }
    
    // Ensure it doesn't go above the viewport
    if (top < 10) top = 10;
    
    tooltip.style.left = left + 'px';
    tooltip.style.top = top + 'px';
    tooltip.style.display = 'block';
    
    activeTooltipMetric = metricName;
}

function hideMetricTooltip() {
    const tooltip = document.getElementById('metric-tooltip');
    if (tooltip) {
        tooltip.style.display = 'none';
    }
    activeTooltipMetric = null;
}

// Close tooltip when clicking outside
document.addEventListener('click', function(event) {
    const tooltip = document.getElementById('metric-tooltip');
    if (tooltip && tooltip.style.display !== 'none') {
        const isClickInsideTooltip = tooltip.contains(event.target);
        const isClickOnInfoIcon = event.target.classList.contains('metric-info-icon');
        if (!isClickInsideTooltip && !isClickOnInfoIcon) {
            hideMetricTooltip();
        }
    }
});

// Make functions available globally
window.showMetricTooltip = showMetricTooltip;
window.hideMetricTooltip = hideMetricTooltip;

// Helper function to create metric cell with info icon
function createMetricCellHTML(metric, displayName) {
    const hasInfo = typeof getMetricInfo === 'function' && getMetricInfo(metric);
    const shortFormula = hasInfo && hasInfo.formula ? hasInfo.formula.substring(0, 25) + (hasInfo.formula.length > 25 ? '...' : '') : '';
    
    let html = `<div class="metric-name-with-info">
        <span class="metric-text" title="${metric}">${displayName.substring(0, 40)}${displayName.length > 40 ? '...' : ''}</span>
        <span class="metric-info-icon" onclick="showMetricTooltip('${metric.replace(/'/g, "\\'")}', event)" title="Click for details">ℹ</span>`;
    
    if (shortFormula) {
        html += `<span class="metric-formula-badge" onclick="showMetricTooltip('${metric.replace(/'/g, "\\'")}', event)" title="${hasInfo.formula}">${shortFormula}</span>`;
    }
    
    html += '</div>';
    return html;
}

function generateInsightsWithSelection() {
    const analysisContent = document.getElementById('analysis-content');
    analysisContent.innerHTML = '';
    
    if (selectedWorkloads.length === 0) return;
    
    // TMA Analysis
    const frontend = getAvgForSelectedWorkloads('metric_TMA_Frontend_Bound(%)');
    const badSpec = getAvgForSelectedWorkloads('metric_TMA_Bad_Speculation(%)');
    const backend = getAvgForSelectedWorkloads('metric_TMA_Backend_Bound(%)');
    const retiring = getAvgForSelectedWorkloads('metric_TMA_Retiring(%)');
    
    const bottlenecks = [
        { name: 'Frontend Bound', value: frontend },
        { name: 'Bad Speculation', value: badSpec },
        { name: 'Backend Bound', value: backend }
    ];
    
    const majorBottleneck = bottlenecks.reduce((a, b) => a.value > b.value ? a : b);
    
    let insights = [];
    
    // Selected workloads summary
    const workloadNames = selectedWorkloads.map(sw => sw.workloadName).join(', ');
    insights.push({
        title: '📋 Analysis Scope',
        text: `Analyzing <span class="analysis-highlight">${selectedWorkloads.length}</span> selected workloads: 
               ${workloadNames.length > 100 ? workloadNames.substring(0, 100) + '...' : workloadNames}`
    });
    
    // TMA Level 1 insight
    insights.push({
        title: '🎯 TMA Level 1 Analysis',
        text: `Average across selected workloads: <span class="analysis-highlight">${retiring.toFixed(1)}%</span> Retiring. 
               Primary bottleneck: <span class="analysis-highlight">${majorBottleneck.name}</span> at ${majorBottleneck.value.toFixed(1)}%.`
    });
    
    // Per-workload comparison
    if (selectedWorkloads.length >= 2) {
        const retiringValues = selectedWorkloads.map(sw => ({
            name: sw.workloadName,
            value: getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, 'metric_TMA_Retiring(%)')
        })).filter(v => v.value !== null);
        
        if (retiringValues.length > 0) {
            const best = retiringValues.reduce((a, b) => a.value > b.value ? a : b);
            const worst = retiringValues.reduce((a, b) => a.value < b.value ? a : b);
            
            insights.push({
                title: '📊 Workload Comparison',
                text: `Best performing: <span class="analysis-highlight">${best.name}</span> (${best.value?.toFixed(1)}% Retiring). 
                       Worst performing: <span class="analysis-highlight">${worst.name}</span> (${worst.value?.toFixed(1)}% Retiring).`
            });
        }
    }
    
    // Cache efficiency
    const l1mpi = getAvgForSelectedWorkloads('metric_L1D MPI (includes data+rfo w/ prefetches)');
    const l2mpi = getAvgForSelectedWorkloads('metric_L2 MPI (includes code+data+rfo w/ prefetches)');
    const llcmpi = getAvgForSelectedWorkloads('metric_LLC MPI (includes code+data+rfo w/ prefetches)');
    
    insights.push({
        title: '💾 Cache Efficiency',
        text: `L1D MPI: <span class="analysis-highlight">${l1mpi.toFixed(4)}</span>, 
               L2 MPI: <span class="analysis-highlight">${l2mpi.toFixed(4)}</span>, 
               LLC MPI: <span class="analysis-highlight">${llcmpi.toFixed(4)}</span>. 
               ${llcmpi > 0.01 ? 'High LLC miss rate indicates memory pressure.' : 'Cache utilization appears efficient.'}`
    });
    
    // CPI insight
    const cpi = getAvgForSelectedWorkloads('metric_CPI');
    const ipc = getAvgForSelectedWorkloads('metric_TMA_Info_Core_CoreIPC');
    
    insights.push({
        title: '⚡ CPU Efficiency',
        text: `Average CPI: <span class="analysis-highlight">${cpi.toFixed(2)}</span>, 
               IPC: <span class="analysis-highlight">${ipc.toFixed(2)}</span>. 
               ${cpi > 2 ? 'High CPI indicates significant stalls.' : 'CPU efficiency appears reasonable.'}`
    });
    
    // Render insights
    insights.forEach(insight => {
        analysisContent.innerHTML += `
            <div class="analysis-item">
                <div class="analysis-title">${insight.title}</div>
                <div class="analysis-text">${insight.text}</div>
            </div>
        `;
    });
}

function analyzeBottlenecksWithSelection() {
    const bottleneckContent = document.getElementById('bottleneck-content');
    bottleneckContent.innerHTML = '';
    
    if (selectedWorkloads.length === 0) return;
    
    const bottlenecks = [
        {
            name: 'Memory Latency',
            value: getAvgForSelectedWorkloads('metric_TMA_....MEM_Latency(%)'),
            icon: '🕐',
            description: 'Pipeline stalls waiting for memory operations'
        },
        {
            name: 'Memory Bandwidth',
            value: getAvgForSelectedWorkloads('metric_TMA_....MEM_Bandwidth(%)'),
            icon: '📊',
            description: 'Bandwidth saturation limiting performance'
        },
        {
            name: 'L3 Cache Bound',
            value: getAvgForSelectedWorkloads('metric_TMA_....L3_Bound(%)'),
            icon: '💾',
            description: 'Stalls due to L3 cache access latency'
        },
        {
            name: 'Branch Misprediction',
            value: getAvgForSelectedWorkloads('metric_TMA_..Branch_Mispredicts(%)'),
            icon: '🔄',
            description: 'Pipeline flushes due to branch misprediction'
        },
        {
            name: 'L1 Cache Bound',
            value: getAvgForSelectedWorkloads('metric_TMA_....L1_Bound(%)'),
            icon: '⚡',
            description: 'L1 data cache access causing stalls'
        },
        {
            name: 'Store Bound',
            value: getAvgForSelectedWorkloads('metric_TMA_....Store_Bound(%)'),
            icon: '📝',
            description: 'Store buffer capacity or forwarding issues'
        }
    ];
    
    bottlenecks.sort((a, b) => b.value - a.value);
    
    bottlenecks.forEach(b => {
        if (b.value < 0.1) return;
        
        let severity, severityClass;
        if (b.value > 20) {
            severity = 'HIGH';
            severityClass = 'severity-high';
        } else if (b.value > 10) {
            severity = 'MEDIUM';
            severityClass = 'severity-medium';
        } else {
            severity = 'LOW';
            severityClass = 'severity-low';
        }
        
        bottleneckContent.innerHTML += `
            <div class="bottleneck-indicator">
                <span class="bottleneck-icon">${b.icon}</span>
                <div class="bottleneck-info">
                    <h4>${b.name}: ${b.value.toFixed(1)}%</h4>
                    <p>${b.description}</p>
                </div>
                <span class="bottleneck-severity ${severityClass}">${severity}</span>
            </div>
        `;
    });
}

function generateRecommendationsWithSelection() {
    const recommendationsContent = document.getElementById('recommendations-content');
    recommendationsContent.innerHTML = '';
    
    if (selectedWorkloads.length === 0) return;
    
    const recommendations = [];
    
    const memLatency = getAvgForSelectedWorkloads('metric_TMA_....MEM_Latency(%)');
    if (memLatency > 15) {
        recommendations.push({
            title: '🎯 Optimize Data Locality',
            text: `Memory latency is ${memLatency.toFixed(1)}% - restructure data access patterns.`,
            impact: 'high'
        });
    }
    
    const memBw = getAvgForSelectedWorkloads('metric_TMA_....MEM_Bandwidth(%)');
    if (memBw > 30) {
        recommendations.push({
            title: '📊 Reduce Memory Traffic',
            text: `Memory bandwidth bound at ${memBw.toFixed(1)}%. Consider compression or blocking.`,
            impact: 'high'
        });
    }
    
    const branchMispredict = getAvgForSelectedWorkloads('metric_TMA_..Branch_Mispredicts(%)');
    if (branchMispredict > 5) {
        recommendations.push({
            title: '🔄 Improve Branch Prediction',
            text: `Branch misprediction at ${branchMispredict.toFixed(1)}%. Use PGO or branchless code.`,
            impact: 'medium'
        });
    }
    
    const l3Bound = getAvgForSelectedWorkloads('metric_TMA_....L3_Bound(%)');
    if (l3Bound > 10) {
        recommendations.push({
            title: '💾 Optimize for L3 Cache',
            text: `L3 bound at ${l3Bound.toFixed(1)}%. Consider cache-blocking with blocks fitting in ${systemConfig.l3Cache}MB L3.`,
            impact: 'medium'
        });
    }
    
    const ipc = getAvgForSelectedWorkloads('metric_TMA_Info_Core_CoreIPC');
    if (ipc < 1.5) {
        recommendations.push({
            title: '⚡ Improve ILP',
            text: `Low IPC of ${ipc.toFixed(2)} - consider loop unrolling or vectorization.`,
            impact: 'medium'
        });
    }
    
    const retiring = getAvgForSelectedWorkloads('metric_TMA_Retiring(%)');
    if (retiring < 30) {
        recommendations.push({
            title: '🎯 Focus on Reducing Stalls',
            text: `Only ${retiring.toFixed(1)}% of slots retire useful work. Address top bottlenecks.`,
            impact: 'high'
        });
    }
    
    const impactOrder = { high: 0, medium: 1, low: 2 };
    recommendations.sort((a, b) => impactOrder[a.impact] - impactOrder[b.impact]);
    
    recommendations.forEach(rec => {
        recommendationsContent.innerHTML += `
            <div class="recommendation-card ${rec.impact}-impact">
                <h4>${rec.title}</h4>
                <p>${rec.text}</p>
            </div>
        `;
    });
    
    if (recommendations.length === 0) {
        recommendationsContent.innerHTML = `
            <div class="recommendation-card">
                <h4>✅ Good Performance Profile</h4>
                <p>No major bottlenecks detected in selected workloads.</p>
            </div>
        `;
    }
}

// ============================================
// COMPILER COMPARISON ANALYSIS
// ============================================

function generateCompilerComparisonAnalysis() {
    // Group selected workloads by compiler
    const workloadsByCompiler = {};
    
    selectedWorkloads.forEach(sw => {
        const compiler = sw.compiler || 'unknown';
        if (!workloadsByCompiler[compiler]) {
            workloadsByCompiler[compiler] = [];
        }
        workloadsByCompiler[compiler].push(sw);
    });
    
    const compilers = Object.keys(workloadsByCompiler).filter(c => selectedCompilers.includes(c));
    
    if (compilers.length < 2) {
        return; // Need at least 2 compilers to compare
    }
    
    // Add compiler comparison section to analysis
    const analysisContent = document.getElementById('analysis-content');
    
    let compilerHTML = `
        <div class="analysis-item compiler-analysis-section">
            <div class="analysis-title">🔧 Compiler-to-Compiler Comparison</div>
            <div class="compiler-comparison-grid">
    `;
    
    const keyMetrics = [
        { name: 'IPC', metric: 'metric_TMA_Info_Core_CoreIPC', higher: true },
        { name: 'CPI', metric: 'metric_CPI', higher: false },
        { name: 'Retiring %', metric: 'metric_TMA_Retiring(%)', higher: true },
        { name: 'Backend Bound %', metric: 'metric_TMA_Backend_Bound(%)', higher: false },
        { name: 'Frontend Bound %', metric: 'metric_TMA_Frontend_Bound(%)', higher: false },
        { name: 'Branch Mispredict %', metric: 'metric_TMA_..Branch_Mispredicts(%)', higher: false }
    ];
    
    compilers.forEach(compiler => {
        const compilerWorkloads = workloadsByCompiler[compiler];
        const stats = {};
        
        keyMetrics.forEach(m => {
            const values = compilerWorkloads.map(sw => 
                getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, m.metric)
            ).filter(v => v !== null && !isNaN(v));
            
            if (values.length > 0) {
                stats[m.name] = values.reduce((a, b) => a + b, 0) / values.length;
            } else {
                stats[m.name] = null;
            }
        });
        
        compilerHTML += `
            <div class="compiler-card ${compiler}">
                <h4><span class="compiler-badge ${compiler}">${getCompilerLabel(compiler)}</span> ${compilerWorkloads.length} workloads</h4>
                <div class="compiler-stats">
                    ${keyMetrics.map(m => `
                        <div class="compiler-stat">
                            <span class="compiler-stat-label">${m.name}</span>
                            <span class="compiler-stat-value">${stats[m.name] !== null ? stats[m.name].toFixed(3) : 'N/A'}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    });
    
    compilerHTML += `</div>`;
    
    // Add comparison summary
    const compilerStats = {};
    compilers.forEach(compiler => {
        const workloads = workloadsByCompiler[compiler];
        compilerStats[compiler] = {
            ipc: getAvgForCompilerWorkloads(workloads, 'metric_TMA_Info_Core_CoreIPC'),
            retiring: getAvgForCompilerWorkloads(workloads, 'metric_TMA_Retiring(%)'),
            backend: getAvgForCompilerWorkloads(workloads, 'metric_TMA_Backend_Bound(%)')
        };
    });
    
    // Find best compiler for each metric
    const bestIPC = compilers.reduce((best, c) => 
        compilerStats[c].ipc > compilerStats[best].ipc ? c : best, compilers[0]);
    const bestRetiring = compilers.reduce((best, c) => 
        compilerStats[c].retiring > compilerStats[best].retiring ? c : best, compilers[0]);
    const lowestBackend = compilers.reduce((best, c) => 
        compilerStats[c].backend < compilerStats[best].backend ? c : best, compilers[0]);
    
    compilerHTML += `
        <div class="analysis-text" style="margin-top: 1rem;">
            <p><strong>Summary:</strong></p>
            <ul style="margin-left: 1.5rem; margin-top: 0.5rem;">
                <li><span class="compiler-badge ${bestIPC}">${getCompilerLabel(bestIPC)}</span> has the highest average IPC (${compilerStats[bestIPC].ipc.toFixed(2)})</li>
                <li><span class="compiler-badge ${bestRetiring}">${getCompilerLabel(bestRetiring)}</span> has the best Retiring rate (${compilerStats[bestRetiring].retiring.toFixed(1)}%)</li>
                <li><span class="compiler-badge ${lowestBackend}">${getCompilerLabel(lowestBackend)}</span> has the lowest Backend Bound (${compilerStats[lowestBackend].backend.toFixed(1)}%)</li>
            </ul>
        </div>
    </div>`;
    
    analysisContent.innerHTML += compilerHTML;
    
    // Create compiler comparison chart
    createCompilerComparisonChart(workloadsByCompiler, compilers);
}

function getAvgForCompilerWorkloads(workloads, metricName) {
    const values = workloads.map(sw => 
        getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, metricName)
    ).filter(v => v !== null && !isNaN(v));
    
    if (values.length === 0) return 0;
    return values.reduce((a, b) => a + b, 0) / values.length;
}

function createCompilerComparisonChart(workloadsByCompiler, compilers) {
    // Find or create a canvas for compiler chart
    let compilerCanvas = document.getElementById('compiler-comparison-chart');
    
    if (!compilerCanvas) {
        const chartsSection = document.getElementById('charts-section');
        const chartContainer = document.createElement('div');
        chartContainer.className = 'chart-container';
        chartContainer.innerHTML = '<canvas id="compiler-comparison-chart"></canvas>';
        chartsSection.appendChild(chartContainer);
        compilerCanvas = document.getElementById('compiler-comparison-chart');
    }
    
    const ctx = compilerCanvas.getContext('2d');
    
    const compilerColors = {
        'ic18': '#0071c5',
        'gcc': '#f34b7d',
        'ic23': '#00a3e0',
        'linpack': '#6c757d',
        'unknown': '#495057'
    };
    
    const labels = ['IPC', 'Retiring %', 'Frontend Bound %', 'Backend Bound %', 'Bad Speculation %'];
    const metrics = [
        'metric_TMA_Info_Core_CoreIPC',
        'metric_TMA_Retiring(%)',
        'metric_TMA_Frontend_Bound(%)',
        'metric_TMA_Backend_Bound(%)',
        'metric_TMA_Bad_Speculation(%)'
    ];
    
    const datasets = compilers.map(compiler => {
        const workloads = workloadsByCompiler[compiler];
        const data = metrics.map(m => getAvgForCompilerWorkloads(workloads, m));
        
        return {
            label: getCompilerLabel(compiler),
            data: data,
            backgroundColor: compilerColors[compiler] + '80',
            borderColor: compilerColors[compiler],
            borderWidth: 2
        };
    });
    
    // Destroy existing chart if any
    if (window.compilerChart) {
        window.compilerChart.destroy();
    }
    
    window.compilerChart = new Chart(ctx, {
        type: 'bar',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Compiler Performance Comparison',
                    color: '#fff',
                    font: { size: 16 }
                },
                legend: {
                    labels: { color: '#ccc' }
                }
            },
            scales: {
                x: {
                    ticks: { color: '#aaa' },
                    grid: { color: 'rgba(255,255,255,0.1)' }
                },
                y: {
                    ticks: { color: '#aaa' },
                    grid: { color: 'rgba(255,255,255,0.1)' }
                }
            }
        }
    });
}

// Export functionality
function exportAnalysis() {
    const analysis = {
        systemConfig,
        files: filesData.map(f => ({
            name: f.name,
            isHopper: f.isHopper,
            metrics: f.parsed.metrics
        })),
        timestamp: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(analysis, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'emon_analysis_export.json';
    a.click();
    URL.revokeObjectURL(url);
}

// Make functions available globally
window.toggleHopper = toggleHopper;
window.removeFile = removeFile;
window.exportAnalysis = exportAnalysis;
window.selectAllWorkloads = selectAllWorkloads;
window.deselectAllWorkloads = deselectAllWorkloads;
window.filterTableByTMA = filterTableByTMA;
window.clearTMAFilter = clearTMAFilter;
window.filterWorkloadsByCompiler = filterWorkloadsByCompiler;
window.clearCompilerFilter = clearCompilerFilter;
window.getCompilerLabel = getCompilerLabel;
window.showTMASubMetrics = showTMASubMetrics;
window.hideTMASubMetrics = hideTMASubMetrics;
window.toggleTMASubMetrics = toggleTMASubMetrics;
window.closeTMASubMetrics = closeTMASubMetrics;
window.refreshTMASubMetrics = refreshTMASubMetrics;

// Workload panel toggle functions
function toggleWorkloadPanel() {
    const panel = document.getElementById('workload-selection');
    const content = document.getElementById('workload-selection-content');
    const icon = document.getElementById('workload-toggle-icon');
    
    if (content.classList.contains('collapsed')) {
        // Expand
        content.classList.remove('collapsed');
        content.style.maxHeight = content.scrollHeight + 'px';
        panel.classList.remove('minimized');
        icon.textContent = '➖';
    } else {
        // Collapse
        content.style.maxHeight = content.scrollHeight + 'px';
        setTimeout(() => {
            content.classList.add('collapsed');
            content.style.maxHeight = '0';
        }, 10);
        panel.classList.add('minimized');
        icon.textContent = '➕';
    }
}

function minimizeWorkloadPanel() {
    const panel = document.getElementById('workload-selection');
    const content = document.getElementById('workload-selection-content');
    const icon = document.getElementById('workload-toggle-icon');
    
    if (!content.classList.contains('collapsed')) {
        content.style.maxHeight = content.scrollHeight + 'px';
        setTimeout(() => {
            content.classList.add('collapsed');
            content.style.maxHeight = '0';
        }, 10);
        panel.classList.add('minimized');
        icon.textContent = '➕';
    }
}

function expandWorkloadPanel() {
    const panel = document.getElementById('workload-selection');
    const content = document.getElementById('workload-selection-content');
    const icon = document.getElementById('workload-toggle-icon');
    
    // Remove collapsed class and ensure content is visible
    content.classList.remove('collapsed');
    // Set maxHeight to none to allow full content display
    content.style.maxHeight = 'none';
    panel.classList.remove('minimized');
    if (icon) icon.textContent = '➖';
}

window.toggleWorkloadPanel = toggleWorkloadPanel;
window.minimizeWorkloadPanel = minimizeWorkloadPanel;
window.expandWorkloadPanel = expandWorkloadPanel;

// Cross-Compiler panel toggle function
function toggleCrossCompilerPanel() {
    const panel = document.getElementById('cross-compiler-analysis');
    const content = document.getElementById('cross-compiler-content');
    const icon = document.getElementById('cross-compiler-toggle-icon');
    
    if (content.classList.contains('collapsed')) {
        // Expand
        content.classList.remove('collapsed');
        content.style.maxHeight = content.scrollHeight + 'px';
        panel.classList.remove('minimized');
        icon.textContent = '➖';
    } else {
        // Collapse
        content.style.maxHeight = content.scrollHeight + 'px';
        setTimeout(() => {
            content.classList.add('collapsed');
            content.style.maxHeight = '0';
        }, 10);
        panel.classList.add('minimized');
        icon.textContent = '➕';
    }
}

window.toggleCrossCompilerPanel = toggleCrossCompilerPanel;

// Debug function - call from browser console: debugTMA()
window.debugTMA = function() {
    console.log('=== TMA Debug Info ===');
    console.log('filesData:', filesData);
    console.log('selectedWorkloads:', selectedWorkloads);
    console.log('selectedEventCategories:', selectedEventCategories);
    
    if (filesData.length > 0) {
        console.log('File 0 parsed metrics count:', Object.keys(filesData[0].parsed.metrics).length);
        console.log('Sample TMA metrics:');
        ['metric_TMA_Frontend_Bound(%)', 'metric_TMA_Bad_Speculation(%)', 'metric_TMA_Backend_Bound(%)', 'metric_TMA_Retiring(%)'].forEach(m => {
            const val = filesData[0].parsed.metrics[m];
            console.log(`  ${m}:`, val ? val.slice(0, 5) : 'NOT FOUND');
        });
    }
    
    if (selectedWorkloads.length > 0) {
        console.log('First selected workload value test:');
        const sw = selectedWorkloads[0];
        const testVal = getMetricValueForWorkload(sw.fileIndex, sw.workloadIndex, 'metric_TMA_Frontend_Bound(%)');
        console.log('  Frontend Bound:', testVal);
    }
};

// Debug function - call from browser console: debugCategories()
window.debugCategories = function() {
    console.log('=== Category Debug Info ===');
    console.log('Selected categories:', selectedEventCategories);
    
    if (filesData.length > 0) {
        const allMetrics = Object.keys(filesData[0].parsed.metrics);
        console.log('Total metrics:', allMetrics.length);
        console.log('First 20 metrics:', allMetrics.slice(0, 20));
        
        // Test each category
        Object.entries(emonEventCategories).forEach(([key, cat]) => {
            const matches = allMetrics.filter(m => 
                cat.keywords.some(kw => m.toLowerCase().includes(kw.toLowerCase()))
            );
            console.log(`Category "${key}": ${matches.length} matches`);
            if (matches.length > 0 && matches.length <= 10) {
                console.log('  Matches:', matches);
            } else if (matches.length > 10) {
                console.log('  Sample matches:', matches.slice(0, 5));
            }
        });
    } else {
        console.log('No files loaded');
    }
};