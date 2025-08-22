# Mutual Funds Tracker with Local AMFI Data

A web application for tracking mutual funds with data fetched locally from AMFI (Association of Mutual Funds in India).

## Features

- **Local Data Storage**: Fetches and stores AMFI NAV data locally
- **Real-time Progress**: Shows detailed loading progress with visual indicators
- **Fast Loading**: Loads all data at once for instant display
- **Provider Filtering**: Filter funds by fund house/provider
- **Fund Type Filtering**: Filter by Equity, Debt, or Hybrid funds
- **Search Functionality**: Search funds by name
- **Responsive Design**: Works on desktop and mobile devices

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Fetch AMFI Data
```bash
npm run fetch-data
```
This will download the latest NAV data from AMFI and save it as `amfi_nav_data.json`.

### 3. Start the Application
```bash
npm start
```
This will start a local HTTP server on port 8000.

### 4. Open in Browser
Navigate to `http://localhost:8000` to view the application.

## File Structure

- `index.html` - Main mutual funds tracker page
- `stocks.html` - Stock tracker page (separate functionality)
- `script.js` - Main JavaScript for mutual funds tracker
- `stocks.js` - JavaScript for stock tracker
- `fetch_amfi_data.js` - Node.js script to fetch AMFI data
- `amfi_nav_data.json` - Local AMFI data file (generated)
- `package.json` - Project dependencies and scripts
- `styles.css` - Application styles

## Data Refresh

### Automatic Refresh
- Click the "Refresh Prices" button to fetch fresh AMFI data
- Right-click the refresh button for cache management options

### Manual Refresh
```bash
npm run fetch-data
```

## Data Source

The application uses official AMFI (Association of Mutual Funds in India) data from:
- **URL**: `https://www.amfiindia.com/spages/NAVAll.txt`
- **Format**: Plain text format with semicolon-separated values
- **Update Frequency**: Daily NAV updates

## Features Overview

### Progress Indicators
- Real-time loading progress with percentage
- Visual progress bar
- Fund count display
- Completion confirmation

### Fund Information Display
- **Fund Name & Code**: Primary identification
- **Current NAV**: Net Asset Value with date
- **Fund Type**: Color-coded categories (Equity/Debt/Hybrid)
- **Provider**: Fund house/management company
- **Statistics**: Total funds, fund type breakdown

### Filtering & Search
- **Search**: Real-time search by fund name
- **Fund Type Filter**: Equity, Debt, or Hybrid
- **Provider Filter**: Filter by specific fund houses
- **Combined Filters**: All filters work together

## Technical Details

### Data Processing
1. Fetches raw AMFI text data
2. Parses and converts to structured JSON format
3. Categorizes funds by type (Equity/Debt/Hybrid)
4. Extracts provider information
5. Saves to local JSON file for fast loading

### Loading Performance
- **No Chunking**: Loads all data at once for speed
- **Progress Feedback**: Clear indicators during loading
- **Local Storage**: Uses local file instead of API calls
- **Caching**: Browser caching for repeated visits

### Error Handling
- Graceful fallback to cached data
- Clear error messages for users
- Retry mechanisms for failed loads

## Development

### Available Scripts
- `npm run fetch-data` - Fetch fresh AMFI data
- `npm start` - Start development server
- `npm run dev` - Fetch data and start server

### Customization
The application can be easily customized by:
- Modifying the CSS in `styles.css`
- Adding new features in the JavaScript files
- Changing the data refresh interval
- Adding new filtering options

## Browser Support
- Chrome/Chromium 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## License
MIT License - feel free to use and modify as needed.