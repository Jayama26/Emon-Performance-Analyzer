// EMON Metrics Database
// Extracted from Intel EMON metrics.xml (Version 4.6 TMA, EDP GNR_D XML version 4.41)
// Contains metric formulas, descriptions, and event definitions

const metricsDatabase = {
    version: '4.6',
    xmlVersion: '4.41',
    
    // Metric definitions with formulas and descriptions
    metrics: {
        // CPU Frequency & Utilization
        'metric_CPU operating frequency (in GHz)': {
            formula: 'a/b/1000000000',
            events: ['CPU_CLK_UNHALTED.THREAD', 'CPU_CLK_UNHALTED.REF_TSC'],
            constants: ['system.tsc_freq'],
            description: 'Average CPU operating frequency in GHz. Calculated from unhalted cycles divided by TSC reference.'
        },
        'metric_uncore frequency GHz': {
            formula: 'a/b/1000000000',
            events: ['UNC_CHA_CLOCKTICKS'],
            constants: ['system.tsc_freq'],
            description: 'Uncore (mesh/cache/memory controller) operating frequency in GHz.'
        },
        'metric_CPU utilization %': {
            formula: '100*a/b',
            events: ['CPU_CLK_UNHALTED.REF_TSC', 'TSC'],
            description: 'Percentage of time CPU is actively executing (not idle or in C-states).'
        },
        'metric_CPU utilization% in kernel mode': {
            formula: '100*a/b',
            events: ['CPU_CLK_UNHALTED.THREAD_P:k', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Percentage of CPU cycles spent executing kernel/supervisor code.'
        },
        'metric_CPI': {
            formula: 'a/b',
            events: ['CPU_CLK_UNHALTED.THREAD', 'INST_RETIRED.ANY'],
            description: 'Cycles Per Instruction - average number of cycles needed per instruction. Lower is better.'
        },

        // Branch Prediction
        'metric_branch mispredict ratio': {
            formula: 'a/b',
            events: ['BR_MISP_RETIRED.ALL_BRANCHES', 'BR_INST_RETIRED.ALL_BRANCHES'],
            description: 'Ratio of mispredicted branches to total branches. Lower indicates better branch prediction.'
        },

        // Cache Metrics - L1D
        'metric_L1D MPI (includes data+rfo w/ prefetches)': {
            formula: 'a/b',
            events: ['L1D.REPLACEMENT', 'INST_RETIRED.ANY'],
            description: 'L1 Data cache Misses Per Instruction including prefetches. Lower is better.'
        },
        'metric_L1D demand data read hits per instr': {
            formula: 'a/b',
            events: ['MEM_LOAD_RETIRED.L1_HIT', 'INST_RETIRED.ANY'],
            description: 'L1 Data cache hit rate per instruction for demand data reads.'
        },

        // Cache Metrics - L2
        'metric_L2 MPI (includes code+data+rfo w/ prefetches)': {
            formula: 'a/b',
            events: ['L2_LINES_IN.ALL', 'INST_RETIRED.ANY'],
            description: 'L2 cache Misses Per Instruction including all request types. Lower is better.'
        },
        'metric_L2 demand data read hits per instr': {
            formula: 'a/b',
            events: ['MEM_LOAD_RETIRED.L2_HIT', 'INST_RETIRED.ANY'],
            description: 'L2 cache hit rate per instruction for demand data reads.'
        },
        'metric_L2 demand data read MPI': {
            formula: 'a/b',
            events: ['MEM_LOAD_RETIRED.L2_MISS', 'INST_RETIRED.ANY'],
            description: 'L2 cache misses per instruction for demand data reads.'
        },

        // Cache Metrics - LLC
        'metric_LLC MPI (includes code+data+rfo w/ prefetches)': {
            formula: '(a+b)/c',
            events: ['UNC_CHA_TOR_INSERTS.IA_MISS_CRD', 'UNC_CHA_TOR_INSERTS.IA_MISS_DRD', 'INST_RETIRED.ANY'],
            description: 'Last Level Cache (LLC) Misses Per Instruction. Lower is better for cache-sensitive workloads.'
        },
        'metric_LLC data read MPI (demand+prefetch)': {
            formula: 'a/b',
            events: ['UNC_CHA_TOR_INSERTS.IA_MISS_DRD', 'INST_RETIRED.ANY'],
            description: 'LLC data read misses per instruction including prefetches.'
        },
        'metric_LLC code read MPI (demand+prefetch)': {
            formula: 'a/b',
            events: ['UNC_CHA_TOR_INSERTS.IA_MISS_CRD', 'INST_RETIRED.ANY'],
            description: 'LLC code/instruction read misses per instruction.'
        },

        // Load Latency
        'metric_Average LLC demand data read miss latency (in ns)': {
            formula: '1000000000*(a/b)/(c/(d*socket_count))',
            events: ['UNC_CHA_TOR_OCCUPANCY.IA_MISS_DRD', 'UNC_CHA_TOR_INSERTS.IA_MISS_DRD', 'UNC_CHA_CLOCKTICKS'],
            constants: ['system.socket_count', 'system.cha_count'],
            description: 'Average latency in nanoseconds for LLC demand data read misses as seen by CHA.'
        },
        'metric_Load_L2_Miss_Latency_using_ORO_events(ns)': {
            formula: 'a/b * (c/d/1000000000*1000000000)',
            events: ['OFFCORE_REQUESTS_OUTSTANDING.ALL_DATA_RD:c4', 'OFFCORE_REQUESTS_OUTSTANDING.DATA_RD_PENDING'],
            description: 'Load latency for L2 misses measured using Out-of-order Request Outstanding events.'
        },
        'metric_Load_L3_Miss_Latency_using_ORO_events(ns)': {
            formula: 'a/b * (c/d/1000000000*1000000000)',
            events: ['OFFCORE_REQUESTS_OUTSTANDING.L3_MISS_DEMAND_DATA_RD:c4', 'OFFCORE_REQUESTS_OUTSTANDING.L3_MISS_DEMAND_DATA_RD'],
            description: 'Load latency for L3/LLC misses measured using Out-of-order Request Outstanding events.'
        },

        // Memory Bandwidth
        'metric_memory bandwidth read (MB/sec)': {
            formula: '(a+b)*64/1000000',
            events: ['UNC_M_CAS_COUNT_SCH0.RD', 'UNC_M_CAS_COUNT_SCH1.RD'],
            description: 'System memory read bandwidth in megabytes per second. Based on CAS read counts.'
        },
        'metric_memory bandwidth write (MB/sec)': {
            formula: '(a+b)*64/1000000',
            events: ['UNC_M_CAS_COUNT_SCH0.WR', 'UNC_M_CAS_COUNT_SCH1.WR'],
            description: 'System memory write bandwidth in megabytes per second. Based on CAS write counts.'
        },
        'metric_memory bandwidth total (MB/sec)': {
            formula: '(a+b+c+d)*64/1000000',
            events: ['UNC_M_CAS_COUNT_SCH0.RD', 'UNC_M_CAS_COUNT_SCH1.RD', 'UNC_M_CAS_COUNT_SCH0.WR', 'UNC_M_CAS_COUNT_SCH1.WR'],
            description: 'Total system memory bandwidth (read + write) in megabytes per second.'
        },
        'metric_DDR data rate (MT/sec)': {
            formula: 'a/b/1000000',
            events: ['UNC_M_CLOCKTICKS'],
            constants: ['durationTimeInSeconds'],
            description: 'DDR memory data transfer rate in megatransfers per second.'
        },

        // Memory Queue Metrics
        'metric_memory avg entries in RPQ': {
            formula: '((a/b)+(c/d)+(e/f)+(g/h))',
            events: ['UNC_M_RPQ_OCCUPANCY_SCH0_PCH0', 'UNC_M_RPQ_CYCLES_NE.SCH0_PCH0', 'UNC_M_RPQ_OCCUPANCY_SCH0_PCH1', 'UNC_M_RPQ_CYCLES_NE.SCH0_PCH1', 'UNC_M_RPQ_OCCUPANCY_SCH1_PCH0', 'UNC_M_RPQ_CYCLES_NE.SCH1_PCH0', 'UNC_M_RPQ_OCCUPANCY_SCH1_PCH1', 'UNC_M_RPQ_CYCLES_NE.SCH1_PCH1'],
            description: 'Average number of entries in Read Pending Queue across all memory channels.'
        },
        'metric_memory avg entries in WPQ': {
            formula: '(b+c+d+e)/(a/2)',
            events: ['UNC_M_CLOCKTICKS', 'UNC_M_WPQ_OCCUPANCY_SCH0_PCH0', 'UNC_M_WPQ_OCCUPANCY_SCH1_PCH0', 'UNC_M_WPQ_OCCUPANCY_SCH0_PCH1', 'UNC_M_WPQ_OCCUPANCY_SCH1_PCH1'],
            description: 'Average number of entries in Write Pending Queue across all memory channels.'
        },

        // TLB Metrics
        'metric_ITLB (2nd level) MPI': {
            formula: 'a/b',
            events: ['ITLB_MISSES.WALK_COMPLETED', 'INST_RETIRED.ANY'],
            description: 'Instruction TLB second-level misses per instruction requiring page table walks.'
        },
        'metric_DTLB (2nd level) load MPI': {
            formula: 'a/b',
            events: ['DTLB_LOAD_MISSES.WALK_COMPLETED', 'INST_RETIRED.ANY'],
            description: 'Data TLB second-level load misses per instruction requiring page table walks.'
        },
        'metric_DTLB (2nd level) store MPI': {
            formula: 'a/b',
            events: ['DTLB_STORE_MISSES.WALK_COMPLETED', 'INST_RETIRED.ANY'],
            description: 'Data TLB second-level store misses per instruction requiring page table walks.'
        },

        // Uops Delivery
        'metric_% Uops delivered from decoded Icache (DSB)': {
            formula: '100*(a/(a+b+c+d))',
            events: ['IDQ.DSB_UOPS', 'IDQ.MITE_UOPS', 'IDQ.MS_UOPS', 'LSD.UOPS'],
            description: 'Percentage of uops delivered from Decoded Stream Buffer (uop cache). Higher is better.'
        },
        'metric_% Uops delivered from legacy decode pipeline (MITE)': {
            formula: '100*(b/(a+b+c+d))',
            events: ['IDQ.DSB_UOPS', 'IDQ.MITE_UOPS', 'IDQ.MS_UOPS', 'LSD.UOPS'],
            description: 'Percentage of uops from legacy decode pipeline. High values may indicate DSB misses.'
        },
        'metric_% Uops delivered from microcode sequencer (MS)': {
            formula: '100*(c/(a+b+c+d))',
            events: ['IDQ.DSB_UOPS', 'IDQ.MITE_UOPS', 'IDQ.MS_UOPS', 'LSD.UOPS'],
            description: 'Percentage of uops from microcode sequencer. High values indicate complex CISC instructions.'
        },

        // Floating Point Metrics
        'metric_FP scalar single-precision FP instructions retired per instr': {
            formula: 'a/b',
            events: ['FP_ARITH_INST_RETIRED.SCALAR_SINGLE', 'INST_RETIRED.ANY'],
            description: 'Scalar single-precision floating-point instructions per instruction retired.'
        },
        'metric_FP scalar double-precision FP instructions retired per instr': {
            formula: 'a/b',
            events: ['FP_ARITH_INST_RETIRED.SCALAR_DOUBLE', 'INST_RETIRED.ANY'],
            description: 'Scalar double-precision floating-point instructions per instruction retired.'
        },
        'metric_FP 128-bit packed single-precision FP instructions retired per instr': {
            formula: 'a/b',
            events: ['FP_ARITH_INST_RETIRED.128B_PACKED_SINGLE', 'INST_RETIRED.ANY'],
            description: '128-bit vector (SSE) single-precision FP instructions per instruction.'
        },
        'metric_FP 256-bit packed single-precision FP instructions retired per instr': {
            formula: 'a/b',
            events: ['FP_ARITH_INST_RETIRED.256B_PACKED_SINGLE', 'INST_RETIRED.ANY'],
            description: '256-bit vector (AVX) single-precision FP instructions per instruction.'
        },
        'metric_FP 512-bit packed single-precision FP instructions retired per instr': {
            formula: 'a/b',
            events: ['FP_ARITH_INST_RETIRED.512B_PACKED_SINGLE', 'INST_RETIRED.ANY'],
            description: '512-bit vector (AVX-512) single-precision FP instructions per instruction.'
        },

        // Power Metrics
        'metric_DRAM power (watts)': {
            formula: 'a*61/1000000',
            events: ['MSR_EVENT:msr=0x619:type=FREERUN:scope=PACKAGE'],
            description: 'DRAM power consumption in watts from MSR energy counter.'
        },
        'metric_core % cycles in license level 1': {
            formula: '100*b/(b+c+d+e+f+g)',
            events: ['CORE_POWER.LICENSE_1', 'CORE_POWER.LICENSE_2', 'CORE_POWER.LICENSE_3', 'CORE_POWER.LICENSE_4', 'CORE_POWER.LICENSE_5', 'CORE_POWER.LICENSE_6'],
            description: 'Percentage of cycles in ICCP license level 1 (128-bit vector operations).'
        },

        // C-State Residency
        'metric_core c6 residency %': {
            formula: '100*a/b',
            events: ['UNC_CLOCK.SOCKET', 'cstate_core/c6-residency/'],
            description: 'Percentage of time core spent in deep C6 power saving state.'
        },
        'metric_package c6 residency %': {
            formula: '100*a/b',
            events: ['UNC_CLOCK.SOCKET', 'cstate_pkg/c6-residency/'],
            description: 'Percentage of time package spent in deep C6 power saving state.'
        },

        // Load/Store Operations
        'metric_loads per instr': {
            formula: 'a/b',
            events: ['MEM_INST_RETIRED.ALL_LOADS', 'INST_RETIRED.ANY'],
            description: 'Average number of load operations per instruction. Higher values indicate memory-intensive code.'
        },
        'metric_stores per instr': {
            formula: 'a/b',
            events: ['MEM_INST_RETIRED.ALL_STORES', 'INST_RETIRED.ANY'],
            description: 'Average number of store operations per instruction.'
        },

        // IO Bandwidth
        'metric_IO_bandwidth_disk_or_network_writes (MB/sec)': {
            formula: 'a*64/1000000',
            events: ['UNC_CHA_TOR_INSERTS.IO_PCIRDCUR'],
            description: 'IO read bandwidth from CHA (writes to disk/network/end device) in MB/sec.'
        },
        'metric_IO_bandwidth_disk_or_network_reads (MB/sec)': {
            formula: '(a+b)*64/1000000',
            events: ['UNC_CHA_TOR_INSERTS.IO_ITOM', 'UNC_CHA_TOR_INSERTS.IO_ITOMCACHENEAR'],
            description: 'IO write bandwidth from CHA (reads from disk/network/end device) in MB/sec.'
        },

        // Memory Page Access
        'metric_memory Page Hits vs. all requests': {
            formula: '((a+b)-(c))/(a+b)',
            events: ['UNC_M_CAS_COUNT_SCH0.ALL', 'UNC_M_CAS_COUNT_SCH1.ALL', 'UNC_M_ACT_COUNT.ALL'],
            description: 'Ratio of memory page hits to total requests. Higher indicates better memory page locality.'
        },
        'metric_memory reads vs. all requests': {
            formula: '(a+b)/(a+b+c+d)',
            events: ['UNC_M_CAS_COUNT_SCH0.RD', 'UNC_M_CAS_COUNT_SCH1.RD', 'UNC_M_CAS_COUNT_SCH0.WR', 'UNC_M_CAS_COUNT_SCH1.WR'],
            description: 'Ratio of memory read requests to total requests.'
        },

        // TMA Level 1 Metrics
        'metric_TMA_Frontend_Bound(%)': {
            formula: '100 * ( a / ( a + b + c + d ) - e / ( f ) )',
            events: ['PERF_METRICS.FRONTEND_BOUND', 'PERF_METRICS.BAD_SPECULATION', 'PERF_METRICS.RETIRING', 'PERF_METRICS.BACKEND_BOUND', 'INT_MISC.UOP_DROPPING', 'TOPDOWN.SLOTS:perf_metrics'],
            description: 'Fraction of slots where the processor Frontend undersupplies its Backend. Indicates instruction fetch/decode bottlenecks from branch mispredictions, i-cache misses, or decode issues.'
        },
        'metric_TMA_Backend_Bound(%)': {
            formula: '100 * ( a / ( b + c + d + a ) )',
            events: ['PERF_METRICS.BACKEND_BOUND', 'PERF_METRICS.FRONTEND_BOUND', 'PERF_METRICS.BAD_SPECULATION', 'PERF_METRICS.RETIRING'],
            description: 'Fraction of slots where no uops are delivered due to lack of required resources in Backend. Indicates execution resource or memory bottlenecks.'
        },
        'metric_TMA_Bad_Speculation(%)': {
            formula: '100 * ( max( 1 - ( a + b + c ), 0 ) )',
            events: ['PERF_METRICS.FRONTEND_BOUND', 'PERF_METRICS.BACKEND_BOUND', 'PERF_METRICS.RETIRING'],
            description: 'Fraction of slots wasted due to incorrect speculations. Includes branch mispredictions and machine clears.'
        },
        'metric_TMA_Retiring(%)': {
            formula: '100 * ( a / ( b + c + a + d ) )',
            events: ['PERF_METRICS.RETIRING', 'PERF_METRICS.FRONTEND_BOUND', 'PERF_METRICS.BAD_SPECULATION', 'PERF_METRICS.BACKEND_BOUND'],
            description: 'Fraction of slots utilized by useful work (retired uops). Higher is better. 100% would indicate maximum throughput.'
        },

        // TMA Frontend Bound Sub-metrics
        'metric_TMA_..Fetch_Latency(%)': {
            formula: '100 * ( ( a / ( b + c + d + e ) - f / ( g ) ) )',
            events: ['PERF_METRICS.FETCH_LATENCY', 'PERF_METRICS.FRONTEND_BOUND', 'PERF_METRICS.BAD_SPECULATION', 'PERF_METRICS.RETIRING', 'PERF_METRICS.BACKEND_BOUND', 'INT_MISC.UOP_DROPPING', 'TOPDOWN.SLOTS:perf_metrics'],
            description: 'Fraction of slots stalled due to Frontend latency issues like i-cache misses, iTLB misses, or branch misprediction restarts.'
        },
        'metric_TMA_....ICache_Misses(%)': {
            formula: '100 * ( a / ( b ) )',
            events: ['ICACHE_DATA.STALLS', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles stalled due to instruction cache misses requiring fetch from L2/L3.'
        },
        'metric_TMA_....ITLB_Misses(%)': {
            formula: '100 * ( a / ( b ) )',
            events: ['ICACHE_TAG.STALLS', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles stalled due to Instruction TLB misses requiring page table walks.'
        },
        'metric_TMA_....Branch_Resteers(%)': {
            formula: '100 * ( a / ( b ) + ( c / ( b ) ) )',
            events: ['INT_MISC.CLEAR_RESTEER_CYCLES', 'CPU_CLK_UNHALTED.THREAD', 'INT_MISC.UNKNOWN_BRANCH_CYCLES'],
            description: 'Fraction of cycles stalled due to Branch Resteers from mispredictions and unknown branches.'
        },
        'metric_TMA_....MS_Switches(%)': {
            formula: '100 * ( min( ( ( 3 ) * a / ( b / c ) / ( d ) ), 1 ) )',
            events: ['UOPS_RETIRED.MS:c1:e1', 'UOPS_RETIRED.SLOTS', 'UOPS_ISSUED.ANY', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles stalled due to switches to/from Microcode Sequencer for complex CISC instructions.'
        },
        'metric_TMA_....LCP(%)': {
            formula: '100 * ( a / ( b ) )',
            events: ['DECODE.LCP', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles stalled due to Length Changing Prefixes (instructions crossing decode boundaries).'
        },
        'metric_TMA_....DSB_Switches(%)': {
            formula: '100 * ( a / ( b ) )',
            events: ['DSB2MITE_SWITCHES.PENALTY_CYCLES', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles spent switching between DSB (uop cache) and MITE (legacy decode) pipelines.'
        },
        'metric_TMA_..Fetch_Bandwidth(%)': {
            formula: '100 * ( max( 0, Frontend_Bound - Fetch_Latency ) )',
            events: ['PERF_METRICS.FRONTEND_BOUND', 'PERF_METRICS.FETCH_LATENCY'],
            description: 'Fraction of slots stalled due to Frontend bandwidth issues like inefficient decode or DSB restrictions.'
        },
        'metric_TMA_....MITE(%)': {
            formula: '100 * ( ( a - b ) / ( c ) / 2 )',
            events: ['IDQ.MITE_CYCLES_ANY', 'IDQ.MITE_CYCLES_OK', 'CPU_CLK_UNHALTED.DISTRIBUTED'],
            description: 'Fraction of cycles limited by MITE (legacy decode pipeline). High values may indicate DSB misses.'
        },
        'metric_TMA_....DSB(%)': {
            formula: '100 * ( ( a - b ) / ( c ) / 2 )',
            events: ['IDQ.DSB_CYCLES_ANY', 'IDQ.DSB_CYCLES_OK', 'CPU_CLK_UNHALTED.DISTRIBUTED'],
            description: 'Fraction of cycles limited by DSB (decoded uop cache) fetch pipeline efficiency.'
        },

        // TMA Bad Speculation Sub-metrics
        'metric_TMA_..Branch_Mispredicts(%)': {
            formula: '100 * ( a / ( b + c + d + e ) )',
            events: ['PERF_METRICS.BRANCH_MISPREDICTS', 'PERF_METRICS.FRONTEND_BOUND', 'PERF_METRICS.BAD_SPECULATION', 'PERF_METRICS.RETIRING', 'PERF_METRICS.BACKEND_BOUND'],
            description: 'Fraction of slots wasted due to branch mispredictions, including speculative uops and recovery stalls.'
        },
        'metric_TMA_..Machine_Clears(%)': {
            formula: '100 * ( max( 0, Bad_Speculation - Branch_Mispredicts ) )',
            events: ['PERF_METRICS.BAD_SPECULATION', 'PERF_METRICS.BRANCH_MISPREDICTS'],
            description: 'Fraction of slots wasted due to Machine Clears from memory ordering violations or self-modifying code.'
        },

        // TMA Backend Bound - Memory Bound Sub-metrics
        'metric_TMA_..Memory_Bound(%)': {
            formula: '100 * ( a / ( b + c + d + e ) )',
            events: ['PERF_METRICS.MEMORY_BOUND', 'PERF_METRICS.FRONTEND_BOUND', 'PERF_METRICS.BAD_SPECULATION', 'PERF_METRICS.RETIRING', 'PERF_METRICS.BACKEND_BOUND'],
            description: 'Fraction of slots where Memory subsystem was a bottleneck due to load/store stalls.'
        },
        'metric_TMA_....L1_Bound(%)': {
            formula: '100 * ( max( ( a - b ) / ( c ), 0 ) )',
            events: ['EXE_ACTIVITY.BOUND_ON_LOADS', 'MEMORY_ACTIVITY.STALLS_L1D_MISS', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction stalled without L1D cache misses (DTLB miss, store forwarding, split loads, etc).'
        },
        'metric_TMA_......DTLB_Load(%)': {
            formula: '100 * ( min( 7*a + b, mem_cycles ) / ( c ) )',
            events: ['DTLB_LOAD_MISSES.STLB_HIT:c1', 'DTLB_LOAD_MISSES.WALK_ACTIVE', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles stalled due to Data TLB misses on load operations.'
        },
        'metric_TMA_......Store_Fwd_Blk(%)': {
            formula: '100 * ( min( 13 * a / ( b ), 1 ) )',
            events: ['LD_BLOCKS.STORE_FORWARD', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles stalled waiting for older store data (store-to-load forwarding blocked).'
        },
        'metric_TMA_......Lock_Latency(%)': {
            formula: '100 * ( complex_formula )',
            events: ['MEM_INST_RETIRED.LOCK_LOADS', 'L2_RQSTS.ALL_RFO', 'MEM_INST_RETIRED.ALL_STORES'],
            description: 'Fraction of cycles stalled on locked memory operations due to cache line ownership.'
        },
        'metric_TMA_......Split_Loads(%)': {
            formula: '100 * ( min( latency * split_loads / cycles, 1 ) )',
            events: ['L1D_PEND_MISS.PENDING', 'MEM_LOAD_COMPLETED.L1_MISS_ANY', 'LD_BLOCKS.NO_SR'],
            description: 'Fraction of cycles handling load operations split across cache line boundaries.'
        },
        'metric_TMA_......FB_Full(%)': {
            formula: '100 * ( a / ( b ) )',
            events: ['L1D_PEND_MISS.FB_FULL', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles when Fill Buffer is full (too many outstanding L1D misses).'
        },
        'metric_TMA_....L2_Bound(%)': {
            formula: '100 * ( ( a - b ) / ( c ) )',
            events: ['MEMORY_ACTIVITY.STALLS_L1D_MISS', 'MEMORY_ACTIVITY.STALLS_L2_MISS', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles stalled waiting for L2 cache (L1 miss but L2 hit).'
        },
        'metric_TMA_....L3_Bound(%)': {
            formula: '100 * ( ( a - b ) / ( c ) )',
            events: ['MEMORY_ACTIVITY.STALLS_L2_MISS', 'MEMORY_ACTIVITY.STALLS_L3_MISS', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles stalled waiting for L3/LLC cache (L2 miss but L3 hit).'
        },
        'metric_TMA_......SQ_Full(%)': {
            formula: '100 * ( ( a + b ) / ( c ) )',
            events: ['XQ.FULL_CYCLES', 'L1D_PEND_MISS.L2_STALLS', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles when Super Queue was full (contention for LLC/memory resources).'
        },
        'metric_TMA_....DRAM_Bound(%)': {
            formula: '100 * ( min( DRAM_stalls / cycles, 1 ) )',
            events: ['MEMORY_ACTIVITY.STALLS_L3_MISS', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles stalled waiting for external DRAM/memory accesses.'
        },
        'metric_TMA_......MEM_Bandwidth(%)': {
            formula: '100 * ( min( cycles_with_outstanding_data_rd, cycles ) / ( cycles ) )',
            events: ['OFFCORE_REQUESTS_OUTSTANDING.DATA_RD:c4', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles where performance was limited by external memory bandwidth.'
        },
        'metric_TMA_......MEM_Latency(%)': {
            formula: '100 * ( mem_lat_stalls / cycles )',
            events: ['OFFCORE_REQUESTS_OUTSTANDING.CYCLES_WITH_DATA_RD', 'OFFCORE_REQUESTS_OUTSTANDING.DATA_RD:c4'],
            description: 'Fraction of cycles where performance was limited by external memory latency.'
        },
        'metric_TMA_........Local_DRAM(%)': {
            formula: '100 * ( local_dram_stalls )',
            events: ['MEM_LOAD_L3_MISS_RETIRED.LOCAL_DRAM', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles accessing local socket DRAM. Indicates good NUMA locality.'
        },
        'metric_TMA_........Remote_DRAM(%)': {
            formula: '100 * ( remote_dram_stalls )',
            events: ['MEM_LOAD_L3_MISS_RETIRED.REMOTE_DRAM', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles accessing remote socket DRAM. High values indicate NUMA issues.'
        },
        'metric_TMA_........Remote_Cache(%)': {
            formula: '100 * ( remote_cache_stalls )',
            events: ['MEM_LOAD_L3_MISS_RETIRED.REMOTE_HITM', 'MEM_LOAD_L3_MISS_RETIRED.REMOTE_FWD'],
            description: 'Fraction of cycles accessing remote socket cache. May indicate data sharing issues.'
        },
        'metric_TMA_....Store_Bound(%)': {
            formula: '100 * ( a / ( b ) )',
            events: ['EXE_ACTIVITY.BOUND_ON_STORES', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles stalled on RFO (Read-For-Ownership) store memory accesses.'
        },
        'metric_TMA_......Store_Latency(%)': {
            formula: '100 * ( store_lat_stalls / cycles )',
            events: ['MEM_STORE_RETIRED.L2_HIT', 'OFFCORE_REQUESTS_OUTSTANDING.CYCLES_WITH_DEMAND_RFO'],
            description: 'Fraction of cycles stalled on L1D store misses waiting for cache ownership.'
        },
        'metric_TMA_......False_Sharing(%)': {
            formula: '100 * ( min( false_sharing_stalls, 1 ) )',
            events: ['OCR.DEMAND_RFO.L3_HIT.SNOOP_HITM', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles stalled due to false sharing (different threads writing nearby addresses on same cache line).'
        },
        'metric_TMA_......Split_Stores(%)': {
            formula: '100 * ( a / ( b ) )',
            events: ['MEM_INST_RETIRED.SPLIT_STORES', 'CPU_CLK_UNHALTED.DISTRIBUTED'],
            description: 'Fraction of cycles handling stores split across cache line boundaries.'
        },
        'metric_TMA_......DTLB_Store(%)': {
            formula: '100 * ( min( ( 7*a + b ) / c, 1 ) )',
            events: ['DTLB_STORE_MISSES.STLB_HIT:c1', 'DTLB_STORE_MISSES.WALK_ACTIVE', 'CPU_CLK_UNHALTED.DISTRIBUTED'],
            description: 'Fraction of cycles stalled due to Data TLB misses on store operations.'
        },

        // TMA Backend Bound - Core Bound Sub-metrics
        'metric_TMA_..Core_Bound(%)': {
            formula: '100 * ( max( 0, Backend_Bound - Memory_Bound ) )',
            events: ['PERF_METRICS.BACKEND_BOUND', 'PERF_METRICS.MEMORY_BOUND'],
            description: 'Fraction of slots where Core (non-memory) issues were a bottleneck. Indicates execution unit contention.'
        },
        'metric_TMA_....Divider(%)': {
            formula: '100 * ( a / ( b ) )',
            events: ['ARITH.DIV_ACTIVE', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles where Divider unit was active. Divide/sqrt have long latency.'
        },
        'metric_TMA_....Ports_Utilization(%)': {
            formula: '100 * ( ports_util_stalls )',
            events: ['EXE_ACTIVITY.3_PORTS_UTIL:u0x80', 'RESOURCE_STALLS.SCOREBOARD', 'EXE_ACTIVITY.1_PORTS_UTIL'],
            description: 'Fraction of cycles potentially limited by Core execution resources (non-divider).'
        },
        'metric_TMA_......Ports_Utilized_0(%)': {
            formula: '100 * ( a / b + c * d / b )',
            events: ['EXE_ACTIVITY.3_PORTS_UTIL:u0x80', 'CPU_CLK_UNHALTED.THREAD', 'RESOURCE_STALLS.SCOREBOARD'],
            description: 'Fraction of cycles with no execution port utilized (possible long latency stall).'
        },
        'metric_TMA_........Serializing_Operation(%)': {
            formula: '100 * ( ( a / b ) + ( c / b ) )',
            events: ['RESOURCE_STALLS.SCOREBOARD', 'CPU_CLK_UNHALTED.THREAD', 'CPU_CLK_UNHALTED.C02'],
            description: 'Fraction of cycles stalled on serializing operations like CPUID, WRMSR, LFENCE.'
        },
        'metric_TMA_..........Slow_Pause(%)': {
            formula: '100 * ( a / ( b ) )',
            events: ['CPU_CLK_UNHALTED.PAUSE', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles stalled due to PAUSE instructions (used in spinlocks).'
        },
        'metric_TMA_........Mixing_Vectors(%)': {
            formula: '100 * ( min( 160 * a / b, 1 ) )',
            events: ['ASSISTS.SSE_AVX_MIX', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Performance penalty from mixing AVX and SSE instructions (state transition assists).'
        },
        'metric_TMA_........AMX_Busy(%)': {
            formula: '100 * ( a / ( b ) )',
            events: ['EXE.AMX_BUSY', 'CPU_CLK_UNHALTED.DISTRIBUTED'],
            description: 'Fraction of cycles where AMX (Advanced Matrix Extensions) tile unit was busy.'
        },
        'metric_TMA_......Ports_Utilized_1(%)': {
            formula: '100 * ( a / ( b ) )',
            events: ['EXE_ACTIVITY.1_PORTS_UTIL', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles with exactly 1 execution port utilized. May indicate data dependency.'
        },
        'metric_TMA_......Ports_Utilized_2(%)': {
            formula: '100 * ( a / ( b ) )',
            events: ['EXE_ACTIVITY.2_PORTS_UTIL', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles with exactly 2 execution ports utilized.'
        },
        'metric_TMA_......Ports_Utilized_3m(%)': {
            formula: '100 * ( a / ( b ) )',
            events: ['UOPS_EXECUTED.CYCLES_GE_3', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Fraction of cycles with 3+ execution ports utilized. Indicates good ILP.'
        },
        'metric_TMA_........ALU_Op_Utilization(%)': {
            formula: '100 * ( ( a + b + c + d ) / ( 5 * e ) )',
            events: ['UOPS_DISPATCHED.PORT_0', 'UOPS_DISPATCHED.PORT_1', 'UOPS_DISPATCHED.PORT_5_11', 'UOPS_DISPATCHED.PORT_6', 'CPU_CLK_UNHALTED.DISTRIBUTED'],
            description: 'Fraction of ALU execution port capacity utilized.'
        },

        // TMA Retiring Sub-metrics
        'metric_TMA_..Light_Operations(%)': {
            formula: '100 * ( max( 0, Retiring - Heavy_Operations ) )',
            events: ['PERF_METRICS.RETIRING', 'PERF_METRICS.HEAVY_OPERATIONS'],
            description: 'Fraction of slots retiring lightweight operations (1-2 uops per instruction).'
        },
        'metric_TMA_....FP_Arith(%)': {
            formula: '100 * ( fp_arith_fraction )',
            events: ['UOPS_EXECUTED.X87', 'FP_ARITH_INST_RETIRED.SCALAR', 'FP_ARITH_INST_RETIRED.128B_PACKED_DOUBLE:u0xfc'],
            description: 'Overall fraction of arithmetic floating-point operations retired.'
        },
        'metric_TMA_......FP_Scalar(%)': {
            formula: '100 * ( ( a + b ) / retiring_slots )',
            events: ['FP_ARITH_INST_RETIRED.SCALAR', 'FP_ARITH_INST_RETIRED2.SCALAR'],
            description: 'Fraction of slots retiring scalar floating-point operations.'
        },
        'metric_TMA_......FP_Vector(%)': {
            formula: '100 * ( min( vector_fp / retiring_slots, 1 ) )',
            events: ['FP_ARITH_INST_RETIRED.128B_PACKED_DOUBLE:u0xfc', 'FP_ARITH_INST_RETIRED2.VECTOR'],
            description: 'Fraction of slots retiring vector floating-point operations (SSE/AVX/AVX-512).'
        },
        'metric_TMA_........FP_Vector_128b(%)': {
            formula: '100 * ( min( 128b_fp / retiring_slots, 1 ) )',
            events: ['FP_ARITH_INST_RETIRED.128B_PACKED_DOUBLE', 'FP_ARITH_INST_RETIRED.128B_PACKED_SINGLE'],
            description: 'Fraction of slots retiring 128-bit vector (SSE) FP operations.'
        },
        'metric_TMA_........FP_Vector_256b(%)': {
            formula: '100 * ( min( 256b_fp / retiring_slots, 1 ) )',
            events: ['FP_ARITH_INST_RETIRED.256B_PACKED_DOUBLE', 'FP_ARITH_INST_RETIRED.256B_PACKED_SINGLE'],
            description: 'Fraction of slots retiring 256-bit vector (AVX/AVX2) FP operations.'
        },
        'metric_TMA_........FP_Vector_512b(%)': {
            formula: '100 * ( min( 512b_fp / retiring_slots, 1 ) )',
            events: ['FP_ARITH_INST_RETIRED.512B_PACKED_DOUBLE', 'FP_ARITH_INST_RETIRED.512B_PACKED_SINGLE'],
            description: 'Fraction of slots retiring 512-bit vector (AVX-512) FP operations.'
        },
        'metric_TMA_......FP_AMX(%)': {
            formula: '100 * ( a / retiring_slots )',
            events: ['AMX_OPS_RETIRED.BF16:c1'],
            description: 'Fraction of slots retiring AMX tile-based FP operations (BF16).'
        },
        'metric_TMA_....Int_Operations(%)': {
            formula: '100 * ( int_ops_fraction )',
            events: ['INT_VEC_RETIRED.ADD_128', 'INT_VEC_RETIRED.VNNI_128', 'INT_VEC_RETIRED.ADD_256'],
            description: 'Fraction of slots retiring integer vector/matrix operations.'
        },
        'metric_TMA_......Int_Vector_128b(%)': {
            formula: '100 * ( ( a + b ) / retiring_slots )',
            events: ['INT_VEC_RETIRED.ADD_128', 'INT_VEC_RETIRED.VNNI_128'],
            description: 'Fraction of slots retiring 128-bit vector integer operations.'
        },
        'metric_TMA_......Int_Vector_256b(%)': {
            formula: '100 * ( ( a + b + c ) / retiring_slots )',
            events: ['INT_VEC_RETIRED.ADD_256', 'INT_VEC_RETIRED.MUL_256', 'INT_VEC_RETIRED.VNNI_256'],
            description: 'Fraction of slots retiring 256-bit vector integer operations.'
        },
        'metric_TMA_......Int_AMX(%)': {
            formula: '100 * ( a / retiring_slots )',
            events: ['AMX_OPS_RETIRED.INT8:c1'],
            description: 'Fraction of slots retiring AMX tile-based INT8 operations.'
        },
        'metric_TMA_....Memory_Operations(%)': {
            formula: '100 * ( light_ops * mem_uops / retiring_slots )',
            events: ['MEM_UOP_RETIRED.ANY'],
            description: 'Fraction of slots retiring memory load/store operations.'
        },
        'metric_TMA_....Fused_Instructions(%)': {
            formula: '100 * ( light_ops * fused_insts / retiring_slots )',
            events: ['INST_RETIRED.MACRO_FUSED'],
            description: 'Fraction of slots retiring macro-fused instructions (e.g., CMP+JCC).'
        },
        'metric_TMA_..Heavy_Operations(%)': {
            formula: '100 * ( a / ( b + c + d + e ) )',
            events: ['PERF_METRICS.HEAVY_OPERATIONS', 'PERF_METRICS.FRONTEND_BOUND', 'PERF_METRICS.BAD_SPECULATION', 'PERF_METRICS.RETIRING', 'PERF_METRICS.BACKEND_BOUND'],
            description: 'Fraction of slots retiring heavy operations (2+ uops per instruction).'
        },
        'metric_TMA_....Microcode_Sequencer(%)': {
            formula: '100 * ( a / ( b ) )',
            events: ['UOPS_RETIRED.MS', 'TOPDOWN.SLOTS:perf_metrics'],
            description: 'Fraction of slots retiring uops from Microcode Sequencer (complex CISC/assists).'
        },
        'metric_TMA_......Assists(%)': {
            formula: '100 * ( min( avg_assist_cost * a / slots, 1 ) )',
            events: ['ASSISTS.ANY', 'TOPDOWN.SLOTS:perf_metrics'],
            description: 'Fraction of slots for microcode assists (denormals, page faults, AVX transitions).'
        },
        'metric_TMA_........Page_Faults(%)': {
            formula: '100 * ( 99 * a / ( b ) )',
            events: ['ASSISTS.PAGE_FAULT', 'TOPDOWN.SLOTS:perf_metrics'],
            description: 'Fraction of slots handling page faults (first access to memory pages).'
        },
        'metric_TMA_........FP_Assists(%)': {
            formula: '100 * ( 30 * a / ( b ) )',
            events: ['ASSISTS.FP', 'TOPDOWN.SLOTS:perf_metrics'],
            description: 'Fraction of slots for FP assists (denormal numbers, underflow/overflow).'
        },
        'metric_TMA_........AVX_Assists(%)': {
            formula: '100 * ( 63 * a / ( b ) )',
            events: ['ASSISTS.SSE_AVX_MIX', 'TOPDOWN.SLOTS:perf_metrics'],
            description: 'Fraction of slots for SSE-to-AVX or AVX-to-SSE transition assists.'
        },
        'metric_TMA_......CISC(%)': {
            formula: '100 * ( max( 0, MS - Assists ) )',
            events: ['UOPS_RETIRED.MS', 'ASSISTS.ANY'],
            description: 'Fraction of slots retiring complex CISC instructions using microcode.'
        },

        // TMA Info/Bottleneck metrics
        'metric_TMA_Info_Thread_IPC': {
            formula: 'a / ( b )',
            events: ['INST_RETIRED.ANY', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Instructions Per Cycle - key performance metric. Higher is better.'
        },
        'metric_TMA_Info_Thread_UopPI': {
            formula: 'retiring_uops / instructions',
            events: ['PERF_METRICS.RETIRING', 'TOPDOWN.SLOTS:perf_metrics', 'INST_RETIRED.ANY'],
            description: 'Uops Per Instruction - indicates instruction complexity. 1.0 is ideal.'
        },
        'metric_TMA_Info_Core_ILP': {
            formula: 'a / b',
            events: ['UOPS_EXECUTED.THREAD', 'UOPS_EXECUTED.CORE_CYCLES_GE_1'],
            description: 'Instruction-Level Parallelism - average uops executed when there is execution.'
        },
        'metric_TMA_Info_Memory_Load_Miss_Real_Latency': {
            formula: 'a / b',
            events: ['L1D_PEND_MISS.PENDING', 'MEM_LOAD_COMPLETED.L1_MISS_ANY'],
            description: 'Average latency in cycles for L1D miss demand loads.'
        },
        'metric_TMA_Info_Memory_MLP': {
            formula: 'a / b',
            events: ['L1D_PEND_MISS.PENDING', 'L1D_PEND_MISS.PENDING_CYCLES'],
            description: 'Memory-Level Parallelism - average outstanding L1 misses when there is a miss.'
        },
        'metric_TMA_Info_System_GFLOPs': {
            formula: 'FLOP_count / 1e9 / time_seconds',
            events: ['FP_ARITH_INST_RETIRED.SCALAR', 'FP_ARITH_INST_RETIRED.4_FLOPS', 'FP_ARITH_INST_RETIRED.8_FLOPS'],
            description: 'Giga Floating Point Operations Per Second across all FP precisions and widths.'
        },

        // SSE/AVX Mix
        'metric_sse_avx_mix penalty cycles(%)': {
            formula: '100 * ( (a*170)/ ( b ) )',
            events: ['ASSISTS.SSE_AVX_MIX', 'CPU_CLK_UNHALTED.THREAD'],
            description: 'Estimated percentage of cycles lost due to SSE/AVX state transition penalties (~170 cycles each).'
        }
    }
};

// Function to get metric info (formula, description, events)
function getMetricInfo(metricName) {
    // Try exact match first
    if (metricsDatabase.metrics[metricName]) {
        return metricsDatabase.metrics[metricName];
    }
    
    // Try with common prefixes/suffixes
    const normalizedName = metricName.trim();
    
    // Try matching without 'metric_' prefix
    const withoutPrefix = normalizedName.replace(/^metric_/, '');
    for (const key of Object.keys(metricsDatabase.metrics)) {
        const keyWithoutPrefix = key.replace(/^metric_/, '');
        if (keyWithoutPrefix === withoutPrefix) {
            return metricsDatabase.metrics[key];
        }
    }
    
    // Try partial match for TMA metrics
    if (normalizedName.includes('TMA')) {
        for (const key of Object.keys(metricsDatabase.metrics)) {
            if (key.includes('TMA') && normalizedName.includes(key.replace('metric_TMA_', '').replace(/\(\%\)/g, ''))) {
                return metricsDatabase.metrics[key];
            }
        }
    }
    
    return null;
}

// Function to get just the formula
function getMetricFormula(metricName) {
    const info = getMetricInfo(metricName);
    return info ? info.formula : null;
}

// Function to get just the description
function getMetricDescriptionFromDB(metricName) {
    const info = getMetricInfo(metricName);
    return info ? info.description : null;
}

// Function to get the events used in the metric
function getMetricEvents(metricName) {
    const info = getMetricInfo(metricName);
    return info ? info.events : null;
}

// Format formula for display (make it more readable)
function formatFormulaForDisplay(formula) {
    if (!formula) return 'Formula not available';
    
    return formula
        .replace(/\s*\*\s*/g, ' × ')
        .replace(/\s*\/\s*/g, ' ÷ ')
        .replace(/100\s*×/g, '100 × ')
        .replace(/\(\s*/g, '( ')
        .replace(/\s*\)/g, ' )');
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { metricsDatabase, getMetricInfo, getMetricFormula, getMetricDescriptionFromDB, getMetricEvents, formatFormulaForDisplay };
}
