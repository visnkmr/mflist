// Script to fetch AMFI NAV data and save locally
const https = require('https');
const fs = require('fs');
const path = require('path');

class AMFIDataFetcher {
    constructor() {
        this.amfiUrl = 'https://www.amfiindia.com/spages/NAVAll.txt';
        this.localDataPath = path.join(__dirname, 'amfi_nav_data.json');
    }

    async fetchAMFIData() {
        return new Promise((resolve, reject) => {
            console.log('Fetching AMFI NAV data...');

            const request = https.get(this.amfiUrl, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
                }
            }, (response) => {
                if (response.statusCode !== 200) {
                    reject(new Error(`HTTP Error: ${response.statusCode}`));
                    return;
                }

                let data = '';
                response.setEncoding('utf8');

                response.on('data', (chunk) => {
                    data += chunk;
                });

                response.on('end', () => {
                    resolve(data);
                });
            });

            request.on('error', (error) => {
                reject(error);
            });

            request.setTimeout(30000, () => {
                request.destroy();
                reject(new Error('Request timeout'));
            });
        });
    }

    parseAMFIData(rawData) {
        console.log('Parsing AMFI data...');
        const lines = rawData.split('\n');
        const funds = [];

        // Skip header lines and find the data section
        let dataStarted = false;

        for (const line of lines) {
            if (!dataStarted) {
                // Look for the start of data (usually after headers)
                if (line.trim() && !isNaN(line.trim().split(';')[0])) {
                    dataStarted = true;
                } else {
                    continue;
                }
            }

            if (dataStarted && line.trim()) {
                const parts = line.split(';');
                if (parts.length >= 4) {
                    const schemeCode = parts[0].trim();
                    const isinPayout = parts[1].trim();
                    const isinReinvestment = parts[2].trim();
                    const schemeName = parts[3].trim();
                    const nav = parseFloat(parts[4].trim());
                    const date = parts[5] ? parts[5].trim() : new Date().toISOString().split('T')[0];

                    if (!isNaN(nav) && schemeCode && schemeName) {
                        funds.push({
                            schemeCode,
                            isinPayout,
                            isinReinvestment,
                            schemeName,
                            nav,
                            date,
                            fundType: this.categorizeFundType(schemeName)
                        });
                    }
                }
            }
        }

        return funds;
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

    async saveDataToFile(funds) {
        const dataToSave = {
            lastUpdated: new Date().toISOString(),
            totalFunds: funds.length,
            funds: funds
        };

        return new Promise((resolve, reject) => {
            fs.writeFile(this.localDataPath, JSON.stringify(dataToSave, null, 2), 'utf8', (error) => {
                if (error) {
                    reject(error);
                } else {
                    console.log(`✅ Data saved to ${this.localDataPath}`);
                    console.log(`📊 Total funds: ${funds.length}`);
                    resolve();
                }
            });
        });
    }

    async run() {
        try {
            console.log('🚀 Starting AMFI data fetch...');
            const rawData = await this.fetchAMFIData();
            const funds = this.parseAMFIData(rawData);
            await this.saveDataToFile(funds);
            console.log('✅ AMFI data fetch completed successfully!');
        } catch (error) {
            console.error('❌ Error fetching AMFI data:', error.message);
            process.exit(1);
        }
    }
}

// Run the fetcher if this script is called directly
if (require.main === module) {
    const fetcher = new AMFIDataFetcher();
    fetcher.run();
}

module.exports = AMFIDataFetcher;