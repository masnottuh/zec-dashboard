import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Price endpoints
export const priceApi = {
  getCurrent: () => api.get('/price'),
  getHistory: (days: number = 30) => api.get(`/price/history?days=${days}`),
  getChart: (days: number = 30) => api.get(`/price/chart?days=${days}`),
  getOHLC: (days: number = 30) => api.get(`/price/ohlc?days=${days}`),
  getMovingAverages: (days: number = 200) => api.get(`/price/moving-averages?days=${days}`),
};

// Network endpoints
export const networkApi = {
  getInfo: () => api.get('/network/info'),
  getMempool: () => api.get('/network/mempool'),
  getPeers: () => api.get('/network/peers'),
  getHashrateChart: (days: number = 30) => api.get(`/network/hashrate?days=${days}`),
  getDifficultyChart: (days: number = 30) => api.get(`/network/difficulty?days=${days}`),
  getHistory: (days: number = 30) => api.get(`/network/history?days=${days}`),
};

// Shielded pool endpoints
export const shieldedApi = {
  getPools: () => api.get('/shielded/pools'),
  getPoolHistory: (days: number = 30, poolName?: string) => {
    const params = new URLSearchParams({ days: days.toString() });
    if (poolName) params.append('pool_name', poolName);
    return api.get(`/shielded/history?${params}`);
  },
  getPoolChart: (days: number = 30) => api.get(`/shielded/chart?days=${days}`),
  getFlows: (days: number = 7) => api.get(`/shielded/flows?days=${days}`),
  getPrivacyIndex: () => api.get('/shielded/privacy-index'),
  getPrivacyIndexHistory: (days: number = 30) => api.get(`/shielded/privacy-index/history?days=${days}`),
};

// Explorer endpoints
export const explorerApi = {
  getLatestBlock: () => api.get('/explorer/block/latest'),
  getBlockByHeight: (height: number) => api.get(`/explorer/block/height/${height}`),
  getBlockByHash: (hash: string) => api.get(`/explorer/block/hash/${hash}`),
  getRecentBlocks: (limit: number = 10) => api.get(`/explorer/blocks/recent?limit=${limit}`),
  getBlockTransactions: (identifier: string) => api.get(`/explorer/block/${identifier}/transactions`),
  getTransaction: (txid: string) => api.get(`/explorer/tx/${txid}`),
  getMempoolTransactions: (limit: number = 20) => api.get(`/explorer/mempool/transactions?limit=${limit}`),
  search: (query: string) => api.get(`/explorer/search?query=${query}`),
};

// Mining endpoints
export const miningApi = {
  getInfo: () => api.get('/mining/info'),
  getProfitability: (hashrate: number) => api.get(`/mining/profitability?hashrate=${hashrate}`),
  getDifficulty: () => api.get('/mining/difficulty'),
  getRecentBlocks: (limit: number = 10) => api.get(`/mining/blocks/recent?limit=${limit}`),
  getHistory: (days: number = 30) => api.get(`/mining/history?days=${days}`),
  getChart: (days: number = 30) => api.get(`/mining/chart?days=${days}`),
  getBlockTimes: (blocks: number = 100) => api.get(`/mining/block-times?blocks=${blocks}`),
};

// Cycle Indicators endpoints
export const cycleApi = {
  getIndicators: () => api.get('/cycle/indicators'),
  getTwoYearMA: (days: number = 365) => api.get(`/cycle/two-year-ma?days=${days}`),
  getPiCycle: (days: number = 365) => api.get(`/cycle/pi-cycle?days=${days}`),
  get200WeekMA: (days: number = 365) => api.get(`/cycle/200-week-ma?days=${days}`),
  getPrivacyCycle: (days: number = 365) => api.get(`/cycle/privacy-cycle?days=${days}`),
  getProfitableDays: () => api.get('/cycle/profitable-days'),
  getMVRV: (days: number = 365) => api.get(`/cycle/mvrv?days=${days}`),
};

// Market Signals endpoints
export const signalsApi = {
  getOverview: () => api.get('/signals/overview'),
  getComposite: () => api.get('/signals/composite'),
  getMVRV: (days: number = 365) => api.get(`/signals/mvrv?days=${days}`),
  getNVT: (days: number = 365) => api.get(`/signals/nvt?days=${days}`),
  getNVTS: (days: number = 365) => api.get(`/signals/nvts?days=${days}`),
  getStockToFlow: (days: number = 365) => api.get(`/signals/stock-to-flow?days=${days}`),
  getPuellMultiple: (days: number = 365) => api.get(`/signals/puell-multiple?days=${days}`),
  getReserveRisk: (days: number = 365) => api.get(`/signals/reserve-risk?days=${days}`),
  getShieldedFlow: (days: number = 90) => api.get(`/signals/shielded-flow?days=${days}`),
};

// Halving endpoints
export const halvingApi = {
  getCountdown: () => api.get('/halving/countdown'),
  getHistory: () => api.get('/halving/history'),
  getPriceImpact: () => api.get('/halving/price-impact'),
  getSupplySchedule: () => api.get('/halving/supply-schedule'),
  getComparison: () => api.get('/halving/comparison'),
};

// Block Details endpoints
export const blockDetailsApi = {
  getCurrent: () => api.get('/block-details/current'),
  getBlockchainSize: (days: number = 30) => api.get(`/block-details/blockchain-size?days=${days}`),
  getAverageBlockSize: (days: number = 30) => api.get(`/block-details/average-block-size?days=${days}`),
  getTransactionsPerBlock: (days: number = 30) => api.get(`/block-details/transactions-per-block?days=${days}`),
  getPaymentsPerBlock: (days: number = 30) => api.get(`/block-details/payments-per-block?days=${days}`),
  getTotalTransactions: (days: number = 30) => api.get(`/block-details/total-transactions?days=${days}`),
  getConfirmationTime: (days: number = 30) => api.get(`/block-details/confirmation-time?days=${days}`),
  getBlockInterval: (days: number = 30) => api.get(`/block-details/block-interval?days=${days}`),
  getSummary: () => api.get('/block-details/summary'),
  export: (format: string = 'json', days: number = 30) => 
    api.get(`/block-details/export?format=${format}&days=${days}`),
};

// Extended Mining endpoints
export const extendedMiningApi = {
  getCurrent: () => api.get('/extended-mining/current'),
  getHashrateDistribution: () => api.get('/extended-mining/hashrate-distribution'),
  getHashrateHistory: (days: number = 30) => api.get(`/extended-mining/hashrate-history?days=${days}`),
  getHashrateDistributionHistory: (days: number = 30) => 
    api.get(`/extended-mining/hashrate-distribution-history?days=${days}`),
  getTransactionFees: (days: number = 30, currency: string = 'both') => 
    api.get(`/extended-mining/transaction-fees?days=${days}&currency=${currency}`),
  getFeesPerTransaction: (days: number = 30) => api.get(`/extended-mining/fees-per-transaction?days=${days}`),
  getCostMetrics: (days: number = 30) => api.get(`/extended-mining/cost-metrics?days=${days}`),
  getMinerRevenue: (days: number = 30, includeDevFund: boolean = true) => 
    api.get(`/extended-mining/miner-revenue?days=${days}&include_dev_fund=${includeDevFund}`),
  getDevFund: (days: number = 30) => api.get(`/extended-mining/dev-fund?days=${days}`),
  getRevenuePerHash: (days: number = 30) => api.get(`/extended-mining/revenue-per-hash?days=${days}`),
  getBlockStatistics: (days: number = 30) => api.get(`/extended-mining/block-statistics?days=${days}`),
  getSummary: () => api.get('/extended-mining/summary'),
  export: (format: string = 'json', days: number = 30) => 
    api.get(`/extended-mining/export?format=${format}&days=${days}`),
};

// Detailed Network Activity endpoints
export const detailedNetworkApi = {
  getCurrent: () => api.get('/detailed-network/current'),
  getTransactionRate: (days: number = 30) => api.get(`/detailed-network/transaction-rate?days=${days}`),
  getOutputValue: (days: number = 30, currency: string = 'both') => 
    api.get(`/detailed-network/output-value?days=${days}&currency=${currency}`),
  getMempool: () => api.get('/detailed-network/mempool'),
  getMempoolHistory: (days: number = 7) => api.get(`/detailed-network/mempool/history?days=${days}`),
  getMempoolFeeDistribution: () => api.get('/detailed-network/mempool/fee-distribution'),
  getUtxo: (days: number = 30) => api.get(`/detailed-network/utxo?days=${days}`),
  getTransactionsExcludingPopular: (days: number = 30) => 
    api.get(`/detailed-network/transactions-excluding-popular?days=${days}`),
  getEstimatedValue: (days: number = 30) => api.get(`/detailed-network/estimated-value?days=${days}`),
  getAddresses: (days: number = 30) => api.get(`/detailed-network/addresses?days=${days}`),
  getPrivacyBreakdown: (days: number = 30) => api.get(`/detailed-network/privacy-breakdown?days=${days}`),
  getSummary: () => api.get('/detailed-network/summary'),
  export: (format: string = 'json', days: number = 30) => 
    api.get(`/detailed-network/export?format=${format}&days=${days}`),
};

// Health check
export const healthApi = {
  check: () => api.get('/health', { baseURL: API_BASE_URL.replace('/api/v1', '') }),
};

export default api;
