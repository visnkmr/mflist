// Mutual Funds & Debt Funds Tracker
class FundTracker {
    constructor() {
        this.funds = [];
        this.filteredFunds = [];
        this.searchTerm = '';
        this.filterType = 'all';
        this.selectedProviders = new Set();
        this.providers = [];
        this.isUsingCachedData = false;

        this.initializeElements();
        this.attachEventListeners();
        this.loadFundsData();
    }

    initializeElements() {
        this.searchInput = document.getElementById('searchInput');
        this.fundTypeFilter = document.getElementById('fundTypeFilter');
        this.refreshBtn = document.getElementById('refreshBtn');
        this.loading = document.getElementById('loading');
        this.error = document.getElementById('error');
        this.fundsContainer = document.getElementById('fundsContainer');
        this.totalFunds = document.getElementById('totalFunds');
        this.equityFunds = document.getElementById('equityFunds');
        this.debtFunds = document.getElementById('debtFunds');

        // Provider filter elements
        this.providerToggle = document.getElementById('providerToggle');
        this.providerOptions = document.getElementById('providerOptions');
        this.providerCheckboxes = document.getElementById('providerCheckboxes');
        this.selectAllProviders = document.getElementById('selectAllProviders');
        this.clearProviders = document.getElementById('clearProviders');
    }

    attachEventListeners() {
        this.searchInput.addEventListener('input', (e) => {
            this.searchTerm = e.target.value.toLowerCase();
            this.filterFunds();
        });

        this.fundTypeFilter.addEventListener('change', (e) => {
            this.filterType = e.target.value;
            this.filterFunds();
        });

        this.refreshBtn.addEventListener('click', () => {
            this.refreshLocalData();
        });

        // Provider filter event listeners
        this.providerToggle.addEventListener('click', () => {
            this.toggleProviderDropdown();
        });

        this.selectAllProviders.addEventListener('click', () => {
            this.selectAllProvidersFn();
        });

        this.clearProviders.addEventListener('click', () => {
            this.clearAllProviders();
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!this.providerToggle.contains(e.target) && !this.providerOptions.contains(e.target)) {
                this.closeProviderDropdown();
            }
        });
    }

    async loadFundsData() {
        this.showLoading();
        this.hideError();

        try {
            // Check if we have cached data that's still valid (24 hours)
            const cachedData = this.getCachedData();
            if (cachedData) {
                console.log('Using cached data');
                this.funds = [];
                this.isUsingCachedData = true;

                // Load all cached data at once for faster loading
                this.showPartialLoading(0, cachedData.length);
                this.addFundsProgressively(cachedData);
                this.showPartialLoading(cachedData.length, cachedData.length);

                this.updateStats();
                this.hideLoading();
                this.showCacheStatus();

                // Brief delay to show completion
                await new Promise(resolve => setTimeout(resolve, 50));
                return;
            }

            // Try to fetch real data from API
            const fundsData = await this.fetchFundsFromAPI();

            if (fundsData && fundsData.length > 0) {
                // Process all funds at once for faster loading
                this.funds = [];
                this.isUsingCachedData = false;

                // Show initial progress
                this.showPartialLoading(0, fundsData.length);

                // Process all funds immediately
                this.addFundsProgressively(fundsData);

                // Update progress to 100%
                this.showPartialLoading(fundsData.length, fundsData.length);

                this.cacheData(fundsData);

                // Brief delay to show completion
                await new Promise(resolve => setTimeout(resolve, 100));
            } else {
                // No data available from API
                this.funds = [];
                this.showError('No funds data available from API. Please try again later.');
                this.hideLoading();
                return;
            }

            this.updateStats();
            this.hideLoading();
            this.showCacheStatus();

        } catch (error) {
            console.error('Error loading funds data:', error);
            this.showError('Failed to load funds data. Using sample data.');

            // Try to use cached data as last resort
            const cachedData = this.getCachedData();
            if (cachedData) {
                this.funds = [];
                this.isUsingCachedData = true;

                // Load all cached data at once even in error case
                this.showPartialLoading(0, cachedData.length);
                this.addFundsProgressively(cachedData);
                this.showPartialLoading(cachedData.length, cachedData.length);

                // Brief delay to show completion
                await new Promise(resolve => setTimeout(resolve, 50));
            } else {
                this.funds = [];
                this.showError('Unable to load funds data. Please check your connection and try again.');
            }

            this.extractProviders();
            this.updateStats();
            this.filterFunds();
            this.hideLoading();
            this.showCacheStatus();
        }
    }

    async fetchFundsFromAPI() {
        try {
            // Load local AMFI data file
            console.log('Loading local AMFI data...');
            const response = await fetch('./amfi_nav_data.json', {
                method: 'GET',
                headers: {
                    'Accept': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                console.log(`Loaded ${data.totalFunds} funds from local data`);
                return data.funds || [];
            } else {
                throw new Error(`Failed to load local data: ${response.status}`);
            }
        } catch (error) {
            console.error('Error loading local AMFI data:', error);
            throw error;
        }
    }

    processAPIData(data) {
        // Process data based on API response structure
        if (Array.isArray(data)) {
            return data.map(fund => ({
                schemeCode: fund.schemeCode || fund.code,
                schemeName: fund.schemeName || fund.name,
                nav: parseFloat(fund.nav) || 0,
                date: fund.date || new Date().toISOString().split('T')[0],
                fundType: this.categorizeFundType(fund.schemeName || fund.name)
                // Returns data is not available from API, so omitting it
            }));
        }

        return [];
    }

    categorizeFundType(fundName) {
        const name = fundName.toLowerCase();

        if (name.includes('debt') || name.includes('income') || name.includes('bond') ||
            name.includes('liquid') || name.includes('ultra short') || name.includes('short term')) {
            return 'debt';
        } else if (name.includes('hybrid') || name.includes('balanced') || name.includes('aggressive')) {
            return 'hybrid';
        } else {
            return 'equity';
        }
    }


    filterFunds() {
        this.filteredFunds = this.funds.filter(fund => {
            const matchesSearch = fund.schemeName.toLowerCase().includes(this.searchTerm);
            const matchesType = this.filterType === 'all' || fund.fundType === this.filterType;
            const matchesProvider = this.selectedProviders.size === 0 || this.selectedProviders.has(fund.provider);
            return matchesSearch && matchesType && matchesProvider;
        });

        this.displayFunds();
    }

    displayFunds() {
        this.fundsContainer.innerHTML = '';

        if (this.filteredFunds.length === 0) {
            this.fundsContainer.innerHTML = '<div class="no-results">No funds found matching your criteria.</div>';
            return;
        }

        this.filteredFunds.forEach(fund => {
            const fundCard = this.createFundCard(fund);
            this.fundsContainer.appendChild(fundCard);
        });
    }

    addFundsProgressively(funds) {
        // Add funds to the main funds array
        this.funds.push(...funds);

        // Extract providers for new funds
        funds.forEach(fund => {
            const provider = this.extractProviderFromName(fund.schemeName);
            if (provider) {
                fund.provider = provider;
            }
        });

        // Update providers list
        this.updateProvidersList();

        // Show loading statistics
        this.showLoadingStats();

        // Filter and display new funds
        this.filterFunds();
    }

    updateProvidersList() {
        const providers = new Set();
        this.funds.forEach(fund => {
            if (fund.provider) {
                providers.add(fund.provider);
            }
        });
        this.providers = Array.from(providers).sort();
        this.createProviderCheckboxes();
    }

    createFundCard(fund) {
        const card = document.createElement('div');
        card.className = 'fund-card';

        const fundTypeColor = {
            'equity': '#e74c3c',
            'debt': '#27ae60',
            'hybrid': '#f39c12'
        };

        card.innerHTML = `
            <div class="fund-header">
                <h3>${fund.schemeName}</h3>
                ${fund.provider ? `<p class="fund-provider">${fund.provider}</p>` : ''}
                <span class="fund-type" style="background: ${fundTypeColor[fund.fundType]}">
                    ${fund.fundType.toUpperCase()}
                </span>
            </div>
            <div class="fund-body">
                <div class="fund-info">
                    <p><strong>Scheme Code:</strong> ${fund.schemeCode}</p>
                    ${fund.isinPayout && fund.isinPayout !== '-' ? `<p><strong>ISIN (Payout):</strong> ${fund.isinPayout}</p>` : ''}
                    ${fund.isinReinvestment && fund.isinReinvestment !== '-' ? `<p><strong>ISIN (Reinvestment):</strong> ${fund.isinReinvestment}</p>` : ''}
                    <p><strong>Fund Type:</strong> ${fund.fundType.toUpperCase()}</p>
                    <p><strong>Last Updated:</strong> ${this.formatDate(fund.date)}</p>
                </div>
                <div class="price-section">
                    <div class="nav-header">
                        <span class="nav-label">NAV</span>
                        <div class="current-price">₹${fund.nav.toFixed(2)}</div>
                        <span class="nav-date">as of ${this.formatDate(fund.date)}</span>
                    </div>
                    ${fund.returns ? `
                    <div class="price-change ${fund.returns.oneDay >= 0 ? 'positive' : 'negative'}">
                        <span>${fund.returns.oneDay >= 0 ? '↗' : '↘'}</span>
                        <span>${Math.abs(fund.returns.oneDay).toFixed(2)}% (1D)</span>
                    </div>
                    <div class="returns-info">
                        <small>1W: ${fund.returns.oneWeek.toFixed(2)}% | 1M: ${fund.returns.oneMonth.toFixed(2)}%</small>
                    </div>
                    ` : '<div class="no-returns">Returns data not available</div>'}
                </div>
            </div>
        `;

        return card;
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    updateStats() {
        this.totalFunds.textContent = this.funds.length;
        this.equityFunds.textContent = this.funds.filter(f => f.fundType === 'equity').length;
        this.debtFunds.textContent = this.funds.filter(f => f.fundType === 'debt').length;
    }

    showLoading() {
        this.loading.classList.remove('hidden');
        // Don't clear funds container immediately - show existing data
        if (this.funds.length === 0) {
            this.loading.innerHTML = `
                <div class="loading-spinner"></div>
                <div class="progress-info">
                    <div class="progress-text">Connecting to API...</div>
                    <div class="progress-bar">
                        <div class="progress-fill indeterminate"></div>
                    </div>
                </div>
            `;
        }
    }

    hideLoading() {
        this.loading.classList.add('hidden');
    }

    showPartialLoading(loaded, total) {
        this.loading.classList.remove('hidden');
        const percentage = total > 0 ? Math.round((loaded / total) * 100) : 0;

        if (loaded === 0) {
            this.loading.innerHTML = `
                <div class="loading-spinner"></div>
                <div class="progress-info">
                    <div class="progress-text">Preparing to load ${total} funds...</div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: 0%"></div>
                    </div>
                    <div class="progress-percentage">0%</div>
                </div>
            `;
        } else if (loaded === total) {
            this.loading.innerHTML = `
                <div class="loading-spinner"></div>
                <div class="progress-info">
                    <div class="progress-text">✅ All ${total} funds loaded successfully!</div>
                    <div class="progress-bar">
                        <div class="progress-fill complete" style="width: 100%"></div>
                    </div>
                    <div class="progress-percentage">100%</div>
                </div>
            `;
        } else {
            this.loading.innerHTML = `
                <div class="loading-spinner"></div>
                <div class="progress-info">
                    <div class="progress-text">Loading funds: ${loaded} of ${total}</div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${percentage}%"></div>
                    </div>
                    <div class="progress-percentage">${percentage}%</div>
                </div>
            `;
        }
    }

    showError(message) {
        this.error.textContent = message;
        this.error.classList.remove('hidden');
    }

    hideError() {
        this.error.classList.add('hidden');
    }

    // Provider filter methods
    extractProviders() {
        const providers = new Set();
        this.funds.forEach(fund => {
            const provider = this.extractProviderFromName(fund.schemeName);
            if (provider) {
                fund.provider = provider;
                providers.add(provider);
            }
        });
        this.providers = Array.from(providers).sort();
        this.createProviderCheckboxes();
    }

    extractProviderFromName(fundName) {
        const name = fundName.toLowerCase();

        // Comprehensive fund provider patterns - ordered by specificity
        const providerPatterns = [
            // Multi-word providers (most specific first)
            { pattern: /\baditya birla sun life\b/, provider: 'Aditya Birla Sun Life' },
            { pattern: /\bfranklin templeton\b/, provider: 'Franklin Templeton' },
            { pattern: /\bmotilal oswal\b/, provider: 'Motilal Oswal' },
            { pattern: /\bbaroda bnp paribas\b/, provider: 'Baroda BNP Paribas' },
            { pattern: /\bcanara robeco\b/, provider: 'Canara Robeco' },
            { pattern: /\bbajaj finserv\b/, provider: 'Bajaj Finserv' },
            { pattern: /\bquant mutual\b/, provider: 'Quant Mutual' },
            { pattern: /\b360 one\b/, provider: '360 ONE' },
            { pattern: /\bjm financial\b/, provider: 'JM Financial' },
            { pattern: /\bparag parikh\b/, provider: 'Parag Parikh' },
            { pattern: /\bpgim india\b/, provider: 'PGIM India' },
            { pattern: /\btrust mf\b/, provider: 'Trust MF' },
            { pattern: /\bbank of india\b/, provider: 'Bank of India' },
            { pattern: /\bshriram mutual\b/, provider: 'Shriram Mutual' },

            // Two-word providers
            { pattern: /\bhdfc mutual\b/, provider: 'HDFC' },
            { pattern: /\bsbi mutual\b/, provider: 'SBI' },
            { pattern: /\bicici prudential\b/, provider: 'ICICI Prudential' },
            { pattern: /\bkotak mahindra\b/, provider: 'Kotak Mahindra' },
            { pattern: /\bdsp mutual\b/, provider: 'DSP' },
            { pattern: /\buti mutual\b/, provider: 'UTI' },
            { pattern: /\bunion mutual\b/, provider: 'Union' },
            { pattern: /\bwhiteoak capital\b/, provider: 'WhiteOak' },
            { pattern: /\biti mutual\b/, provider: 'ITI' },
            { pattern: /\bsignet india\b/, provider: 'Signet' },
            { pattern: /\btaurus mutual\b/, provider: 'Taurus' },
            { pattern: /\bvaibhav mutual\b/, provider: 'Vaibhav' },
            { pattern: /\bshakti pumps\b/, provider: 'Shakti' },
            { pattern: /\bpurusottam mutual\b/, provider: 'Purusottam' },

            // Single-word providers
            { pattern: /\bhdfc\b/, provider: 'HDFC' },
            { pattern: /\bsbi\b/, provider: 'SBI' },
            { pattern: /\bicici\b/, provider: 'ICICI Prudential' },
            { pattern: /\baxis\b/, provider: 'Axis' },
            { pattern: /\bkotak\b/, provider: 'Kotak Mahindra' },
            { pattern: /\brel\w*\b/, provider: 'Reliance' },
            { pattern: /\bnippon\b/, provider: 'Nippon' },
            { pattern: /\bfranklin\b/, provider: 'Franklin Templeton' },
            { pattern: /\bmirae\b/, provider: 'Mirae' },
            { pattern: /\bdsp\b/, provider: 'DSP' },
            { pattern: /\btata\b/, provider: 'Tata' },
            { pattern: /\buti\b/, provider: 'UTI' },
            { pattern: /\bsundaram\b/, provider: 'Sundaram' },
            { pattern: /\bidfc\b/, provider: 'IDFC' },
            { pattern: /\bcanara\b/, provider: 'Canara Robeco' },
            { pattern: /\binvesco\b/, provider: 'Invesco' },
            { pattern: /\bmotilal\b/, provider: 'Motilal Oswal' },
            { pattern: /\bbajaj\b/, provider: 'Bajaj Finserv' },
            { pattern: /\bedelweiss\b/, provider: 'Edelweiss' },
            { pattern: /\bquant\b/, provider: 'Quant Mutual' },
            { pattern: /\bhsbc\b/, provider: 'HSBC' },
            { pattern: /\bmahindra\b/, provider: 'Mahindra' },
            { pattern: /\bnavi\b/, provider: 'Navi' },
            { pattern: /\bppfas\b/, provider: 'PPFAS' },
            { pattern: /\bquantum\b/, provider: 'Quantum' },
            { pattern: /\bshriram\b/, provider: 'Shriram' },
            { pattern: /\blic\b/, provider: 'LIC' },
            { pattern: /\babs\b/, provider: 'Aditya Birla Sun Life' },
            { pattern: /\bnj\b/, provider: 'NJ' },
            { pattern: /\btru\b/, provider: 'TRU' },
            { pattern: /\bunion\b/, provider: 'Union' }
        ];

        // Test each pattern
        for (const { pattern, provider } of providerPatterns) {
            if (pattern.test(name)) {
                return provider;
            }
        }

        // Enhanced fallback: Extract from beginning of fund name
        const words = fundName.split(' ');
        if (words.length >= 2) {
            const firstTwoWords = words.slice(0, 2).join(' ');
            // Check if it looks like a proper provider name
            if (firstTwoWords.length > 3 && !firstTwoWords.toLowerCase().includes('fund')) {
                return firstTwoWords;
            }
        }

        // Last resort: First word if it's substantial
        if (words.length > 0 && words[0].length > 3) {
            return words[0];
        }

        return 'Other';
    }

    createProviderCheckboxes() {
        this.providerCheckboxes.innerHTML = '';

        this.providers.forEach(provider => {
            const checkboxDiv = document.createElement('div');
            checkboxDiv.className = 'provider-checkbox';

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.id = `provider-${provider.replace(/\s+/g, '-')}`;
            checkbox.value = provider;
            checkbox.checked = this.selectedProviders.has(provider);

            checkbox.addEventListener('change', (e) => {
                if (e.target.checked) {
                    this.selectedProviders.add(provider);
                } else {
                    this.selectedProviders.delete(provider);
                }
                this.filterFunds();
                this.updateProviderToggleText();
            });

            const label = document.createElement('label');
            label.htmlFor = checkbox.id;
            label.textContent = provider;

            checkboxDiv.appendChild(checkbox);
            checkboxDiv.appendChild(label);
            this.providerCheckboxes.appendChild(checkboxDiv);
        });
    }

    toggleProviderDropdown() {
        const isVisible = this.providerOptions.style.display !== 'none';
        if (isVisible) {
            this.closeProviderDropdown();
        } else {
            this.openProviderDropdown();
        }
    }

    openProviderDropdown() {
        this.providerOptions.style.display = 'block';
        this.providerToggle.parentElement.classList.add('active');
    }

    closeProviderDropdown() {
        this.providerOptions.style.display = 'none';
        this.providerToggle.parentElement.classList.remove('active');
    }

    selectAllProvidersFn() {
        this.providers.forEach(provider => {
            this.selectedProviders.add(provider);
        });
        this.updateCheckboxes();
        this.filterFunds();
        this.updateProviderToggleText();
    }

    clearAllProviders() {
        this.selectedProviders.clear();
        this.updateCheckboxes();
        this.filterFunds();
        this.updateProviderToggleText();
    }

    updateCheckboxes() {
        const checkboxes = this.providerCheckboxes.querySelectorAll('input[type="checkbox"]');
        checkboxes.forEach(checkbox => {
            checkbox.checked = this.selectedProviders.has(checkbox.value);
        });
    }

    updateProviderToggleText() {
        const span = this.providerToggle.querySelector('span:first-child');
        if (this.selectedProviders.size === 0) {
            span.textContent = 'Filter by Provider';
        } else if (this.selectedProviders.size === this.providers.length) {
            span.textContent = 'All Providers Selected';
        } else {
            span.textContent = `${this.selectedProviders.size} Provider${this.selectedProviders.size > 1 ? 's' : ''} Selected`;
        }
    }

    // Cache management methods
    getCachedData() {
        try {
            const cached = localStorage.getItem('fundsData');
            if (!cached) return null;

            const { data, timestamp } = JSON.parse(cached);
            const now = new Date().getTime();
            const cacheAge = now - timestamp;
            const twentyFourHours = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

            if (cacheAge < twentyFourHours) {
                console.log(`Using cached data (${Math.round(cacheAge / (60 * 60 * 1000))} hours old)`);
                return data;
            } else {
                console.log('Cached data expired, fetching fresh data');
                localStorage.removeItem('fundsData');
                return null;
            }
        } catch (error) {
            console.error('Error reading cached data:', error);
            localStorage.removeItem('fundsData');
            return null;
        }
    }

    cacheData(data) {
        try {
            const cacheObject = {
                data: data,
                timestamp: new Date().getTime()
            };
            localStorage.setItem('fundsData', JSON.stringify(cacheObject));
            console.log('Data cached successfully');
        } catch (error) {
            console.error('Error caching data:', error);
        }
    }

    clearCache() {
        localStorage.removeItem('fundsData');
        console.log('Cache cleared');
    }

    async refreshLocalData() {
        try {
            console.log('Refreshing local AMFI data...');
            const AMFIDataFetcher = require('./fetch_amfi_data.js');
            const fetcher = new AMFIDataFetcher();
            await fetcher.run();
            console.log('Local data refreshed successfully');
            // Reload the application with new data
            this.loadFundsData();
        } catch (error) {
            console.error('Error refreshing local data:', error);
            this.showError('Failed to refresh local data. Please try again.');
        }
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
                    📦 Using Cached Data
                </div>
            `;
            document.querySelector('header h1').appendChild(status);
        }
    }

    showLoadingStats() {
        // Add loading statistics to the header
        const existingStats = document.getElementById('loadingStats');
        if (existingStats) {
            existingStats.remove();
        }

        const stats = document.createElement('div');
        stats.id = 'loadingStats';
        stats.innerHTML = `
            <div style="background: #3498db; color: white; padding: 3px 8px; border-radius: 10px; font-size: 0.7rem; display: inline-block; margin-left: 10px;">
                Total Funds: ${this.funds.length}
            </div>
        `;
        document.querySelector('header h1').appendChild(stats);
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const tracker = new FundTracker();

    // Add cache management to refresh button
    document.getElementById('refreshBtn').addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (confirm('Clear cached data and refresh local AMFI data?')) {
            tracker.clearCache();
            tracker.refreshLocalData();
        }
    });
});