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

// Health check
export const healthApi = {
  check: () => api.get('/health', { baseURL: API_BASE_URL.replace('/api/v1', '') }),
};

export default api;
