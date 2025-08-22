// Stock Market Tracker
class StockTracker {
    constructor() {
        this.stocks = [];
        this.filteredStocks = [];
        this.searchTerm = '';
        this.sectorFilter = 'all';
        this.priceChangeFilter = 'all';
        this.isUsingCachedData = false;

        this.initializeElements();
        this.attachEventListeners();
        this.loadStockData();
    }

    initializeElements() {
        this.stockSearchInput = document.getElementById('stockSearchInput');
        this.sectorFilter = document.getElementById('sectorFilter');
        this.priceChangeFilter = document.getElementById('priceChangeFilter');
        this.refreshStocksBtn = document.getElementById('refreshStocksBtn');
        this.stocksLoading = document.getElementById('stocksLoading');
        this.stocksError = document.getElementById('stocksError');
        this.stocksContainer = document.getElementById('stocksContainer');

        // Stats elements
        this.totalStocks = document.getElementById('totalStocks');
        this.gainersCount = document.getElementById('gainersCount');
        this.losersCount = document.getElementById('losersCount');
        this.totalMarketCap = document.getElementById('totalMarketCap');
    }

    attachEventListeners() {
        this.stockSearchInput.addEventListener('input', (e) => {
            this.searchTerm = e.target.value.toLowerCase();
            this.filterStocks();
        });

        this.sectorFilter.addEventListener('change', (e) => {
            this.sectorFilter = e.target.value;
            this.filterStocks();
        });

        this.priceChangeFilter.addEventListener('change', (e) => {
            this.priceChangeFilter = e.target.value;
            this.filterStocks();
        });

        this.refreshStocksBtn.addEventListener('click', () => {
            this.loadStockData();
        });

        // Add cache management to refresh button
        this.refreshStocksBtn.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            if (confirm('Clear cached stock data and fetch fresh data?')) {
                this.clearCache();
                this.loadStockData();
            }
        });
    }

    async loadStockData() {
        this.showLoading();
        this.hideError();

        try {
            // Check if we have cached data that's still valid (24 hours)
            const cachedData = this.getCachedData();
            if (cachedData) {
                console.log('Using cached stock data');
                this.stocks = cachedData;
                this.isUsingCachedData = true;
                this.updateStats();
                this.filterStocks();
                this.hideLoading();
                this.showCacheStatus();
                return;
            }

            // Try to fetch real data from API
            const stockData = await this.fetchStockDataFromAPI();

            if (stockData && stockData.length > 0) {
                this.stocks = stockData;
                this.cacheData(stockData);
                this.isUsingCachedData = false;
            } else {
                // Use sample data as fallback
                this.stocks = this.getSampleStockData();
                this.cacheData(this.stocks);
                this.isUsingCachedData = false;
            }

            this.updateStats();
            this.filterStocks();
            this.hideLoading();
            this.showCacheStatus();

        } catch (error) {
            console.error('Error loading stock data:', error);
            this.showError('Failed to load stock data. Using sample data.');

            // Try to use cached data as last resort
            const cachedData = this.getCachedData();
            if (cachedData) {
                this.stocks = cachedData;
                this.isUsingCachedData = true;
            } else {
                this.stocks = this.getSampleStockData();
                this.cacheData(this.stocks);
                this.isUsingCachedData = false;
            }

            this.updateStats();
            this.filterStocks();
            this.hideLoading();
            this.showCacheStatus();
        }
    }

    async fetchStockDataFromAPI() {
        try {
            // Try multiple stock data APIs
            const apis = [
                'https://api.polygon.io/v2/aggs/grouped/locale/us/market/stocks/2023-01-09?adjusted=true&apiKey=demo',
                'https://www.alphavantage.co/query?function=TIME_SERIES_INTRADAY&symbol=MSFT&interval=5min&apikey=demo'
            ];

            for (const api of apis) {
                try {
                    const response = await fetch(api, {
                        method: 'GET',
                        headers: {
                            'Accept': 'application/json',
                            'User-Agent': 'Stock Market Tracker'
                        }
                    });

                    if (response.ok) {
                        const data = await response.json();
                        return this.processAPIStockData(data);
                    }
                } catch (error) {
                    console.log(`API ${api} failed, trying next...`);
                    continue;
                }
            }

            throw new Error('All stock APIs failed');
        } catch (error) {
            throw error;
        }
    }

    processAPIStockData(data) {
        // This would process real API data - for now returning empty to use sample data
        return [];
    }

    getSampleStockData() {
        const now = new Date();
        const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

        return [
            {
                symbol: "RELIANCE",
                name: "Reliance Industries Ltd",
                sector: "energy",
                price: 2456.78,
                change: 23.45,
                changePercent: 0.96,
                volume: 2856347,
                marketCap: "15.2T",
                website: "https://www.ril.com",
                high24h: 2478.90,
                low24h: 2432.10,
                open: 2445.23,
                timestamp: now.toISOString()
            },
            {
                symbol: "TCS",
                name: "Tata Consultancy Services Ltd",
                sector: "technology",
                price: 3456.90,
                change: -45.67,
                changePercent: -1.30,
                volume: 1245678,
                marketCap: "12.8T",
                website: "https://www.tcs.com",
                high24h: 3512.45,
                low24h: 3445.67,
                open: 3498.12,
                timestamp: now.toISOString()
            },
            {
                symbol: "HDFCBANK",
                name: "HDFC Bank Ltd",
                sector: "finance",
                price: 1678.45,
                change: 12.34,
                changePercent: 0.74,
                volume: 3456789,
                marketCap: "8.9T",
                website: "https://www.hdfcbank.com",
                high24h: 1690.23,
                low24h: 1665.78,
                open: 1672.89,
                timestamp: now.toISOString()
            },
            {
                symbol: "INFY",
                name: "Infosys Ltd",
                sector: "technology",
                price: 1890.23,
                change: 67.89,
                changePercent: 3.72,
                volume: 2345678,
                marketCap: "7.2T",
                website: "https://www.infosys.com",
                high24h: 1890.23,
                low24h: 1823.45,
                open: 1834.56,
                timestamp: now.toISOString()
            },
            {
                symbol: "ICICIBANK",
                name: "ICICI Bank Ltd",
                sector: "finance",
                price: 987.65,
                change: -8.76,
                changePercent: -0.88,
                volume: 4567890,
                marketCap: "6.7T",
                website: "https://www.icicibank.com",
                high24h: 1001.23,
                low24h: 985.67,
                open: 998.45,
                timestamp: now.toISOString()
            },
            {
                symbol: "SUNPHARMA",
                name: "Sun Pharmaceutical Industries Ltd",
                sector: "healthcare",
                price: 1234.56,
                change: 34.56,
                changePercent: 2.88,
                volume: 1678901,
                marketCap: "2.8T",
                website: "https://www.sunpharma.com",
                high24h: 1234.56,
                low24h: 1201.23,
                open: 1212.34,
                timestamp: now.toISOString()
            },
            {
                symbol: "MARUTI",
                name: "Maruti Suzuki India Ltd",
                sector: "consumer",
                price: 8765.43,
                change: -123.45,
                changePercent: -1.39,
                volume: 345678,
                marketCap: "2.9T",
                website: "https://www.maruti.co.in",
                high24h: 8901.23,
                low24h: 8765.43,
                open: 8876.54,
                timestamp: now.toISOString()
            },
            {
                symbol: "ITC",
                name: "ITC Ltd",
                sector: "consumer",
                price: 456.78,
                change: 5.67,
                changePercent: 1.26,
                volume: 5678901,
                marketCap: "5.6T",
                website: "https://www.itcportal.com",
                high24h: 456.78,
                low24h: 449.01,
                open: 451.23,
                timestamp: now.toISOString()
            },
            {
                symbol: "LT",
                name: "Larsen & Toubro Ltd",
                sector: "industrials",
                price: 2345.67,
                change: 89.01,
                changePercent: 3.94,
                volume: 1234567,
                marketCap: "3.4T",
                website: "https://www.larsentoubro.com",
                high24h: 2345.67,
                low24h: 2256.78,
                open: 2278.90,
                timestamp: now.toISOString()
            },
            {
                symbol: "BAJAJ-AUTO",
                name: "Bajaj Auto Ltd",
                sector: "consumer",
                price: 5678.90,
                change: -67.89,
                changePercent: -1.18,
                volume: 890123,
                marketCap: "1.9T",
                website: "https://www.bajajauto.com",
                high24h: 5756.78,
                low24h: 5678.90,
                open: 5745.67,
                timestamp: now.toISOString()
            }
        ];
    }

    filterStocks() {
        this.filteredStocks = this.stocks.filter(stock => {
            const matchesSearch = stock.name.toLowerCase().includes(this.searchTerm) ||
                                stock.symbol.toLowerCase().includes(this.searchTerm);
            const matchesSector = this.sectorFilter === 'all' || stock.sector === this.sectorFilter;

            let matchesPriceChange = true;
            if (this.priceChangeFilter === 'positive') {
                matchesPriceChange = stock.change > 0;
            } else if (this.priceChangeFilter === 'negative') {
                matchesPriceChange = stock.change < 0;
            } else if (this.priceChangeFilter === 'high-volume') {
                matchesPriceChange = stock.volume > 2000000;
            }

            return matchesSearch && matchesSector && matchesPriceChange;
        });

        this.displayStocks();
    }

    displayStocks() {
        this.stocksContainer.innerHTML = '';

        if (this.filteredStocks.length === 0) {
            this.stocksContainer.innerHTML = '<div class="no-results">No stocks found matching your criteria.</div>';
            return;
        }

        this.filteredStocks.forEach(stock => {
            const stockCard = this.createStockCard(stock);
            this.stocksContainer.appendChild(stockCard);
        });
    }

    createStockCard(stock) {
        const card = document.createElement('div');
        card.className = 'stock-card';

        const isPositive = stock.change >= 0;
        const changeClass = isPositive ? 'positive' : 'negative';
        const changeSymbol = isPositive ? '↗' : '↘';

        card.innerHTML = `
            <div class="stock-header">
                <h3>${stock.symbol}</h3>
                <span class="stock-sector">${stock.sector.toUpperCase()}</span>
            </div>
            <div class="stock-body">
                <div class="stock-info">
                    <p><strong>${stock.name}</strong></p>
                    <div class="market-cap">Market Cap: ₹${stock.marketCap}</div>
                </div>
                <div class="stock-price-section">
                    <div class="current-stock-price">₹${stock.price.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
                    <div class="stock-change ${changeClass}">
                        <span>${changeSymbol}</span>
                        <span>₹${Math.abs(stock.change).toFixed(2)} (${Math.abs(stock.changePercent).toFixed(2)}%)</span>
                    </div>
                    <div class="stock-volume">Volume: ${(stock.volume / 100000).toFixed(1)}L</div>
                    <div class="stock-details">
                        <small>
                            H: ₹${stock.high24h.toFixed(2)} |
                            L: ₹${stock.low24h.toFixed(2)} |
                            O: ₹${stock.open.toFixed(2)}
                        </small>
                    </div>
                    <div class="company-website">
                        <a href="${stock.website}" target="_blank" rel="noopener noreferrer">Visit Company Website →</a>
                    </div>
                </div>
            </div>
        `;

        return card;
    }

    updateStats() {
        const totalStocks = this.stocks.length;
        const gainers = this.stocks.filter(stock => stock.change > 0).length;
        const losers = this.stocks.filter(stock => stock.change < 0).length;

        // Calculate total market cap (simplified)
        const totalMarketCapValue = this.stocks.reduce((sum, stock) => {
            const capValue = parseFloat(stock.marketCap.replace('T', '')) || 0;
            return sum + capValue;
        }, 0);

        this.totalStocks.textContent = totalStocks;
        this.gainersCount.textContent = gainers;
        this.losersCount.textContent = losers;
        this.totalMarketCap.textContent = `₹${totalMarketCapValue.toFixed(1)}T`;
    }

    showLoading() {
        this.stocksLoading.classList.remove('hidden');
        this.stocksContainer.innerHTML = '';
    }

    hideLoading() {
        this.stocksLoading.classList.add('hidden');
    }

    showError(message) {
        this.stocksError.textContent = message;
        this.stocksError.classList.remove('hidden');
    }

    hideError() {
        this.stocksError.classList.add('hidden');
    }

    showCacheStatus() {
        // Remove existing cache status indicator
        const existingStatus = document.getElementById('cacheStatus');
        if (existingStatus) {
            existingStatus.remove();
        }

        if (this.isUsingCachedData) {
            const status = document.createElement('div');
            status.id = 'cacheStatus';
            status.innerHTML = `
                <div style="background: #f39c12; color: white; padding: 5px 10px; border-radius: 15px; font-size: 0.8rem; display: inline-block; margin-left: 10px;">
                    📊 Using Cached Stock Data
                </div>
            `;
            document.querySelector('header h1').appendChild(status);
        }
    }

    // Cache management methods
    getCachedData() {
        try {
            const cached = localStorage.getItem('stocksData');
            if (!cached) return null;

            const { data, timestamp } = JSON.parse(cached);
            const now = new Date().getTime();
            const cacheAge = now - timestamp;
            const twentyFourHours = 24 * 60 * 60 * 1000;

            if (cacheAge < twentyFourHours) {
                console.log(`Using cached stock data (${Math.round(cacheAge / (60 * 60 * 1000))} hours old)`);
                return data;
            } else {
                console.log('Cached stock data expired, fetching fresh data');
                localStorage.removeItem('stocksData');
                return null;
            }
        } catch (error) {
            console.error('Error reading cached stock data:', error);
            localStorage.removeItem('stocksData');
            return null;
        }
    }

    cacheData(data) {
        try {
            const cacheObject = {
                data: data,
                timestamp: new Date().getTime()
            };
            localStorage.setItem('stocksData', JSON.stringify(cacheObject));
            console.log('Stock data cached successfully');
        } catch (error) {
            console.error('Error caching stock data:', error);
        }
    }

    clearCache() {
        localStorage.removeItem('stocksData');
        console.log('Stock cache cleared');
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new StockTracker();
});