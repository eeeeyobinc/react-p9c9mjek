import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, BookOpen, BarChart3, Calculator, GraduationCap, Upload, Download, RefreshCw } from 'lucide-react';

const CanadianPortfolioTracker = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [portfolioValue, setPortfolioValue] = useState(125750);
  const [dailyChange, setDailyChange] = useState(1250);
  const [isLoadingPrices, setIsLoadingPrices] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [exchangeRate, setExchangeRate] = useState(1.3542);
  const [csvImportVisible, setCsvImportVisible] = useState(false);

  const [holdings, setHoldings] = useState([
    {
      symbol: 'SHOP.TO',
      name: 'Shopify Inc',
      shares: 50,
      avgCost: 85.50,
      currentPrice: 92.30,
      account: 'TFSA',
      sector: 'Technology',
      currency: 'CAD'
    },
    {
      symbol: 'AAPL',
      name: 'Apple Inc',
      shares: 75,
      avgCost: 150.25,
      currentPrice: 175.80,
      account: 'RRSP',
      sector: 'Technology',
      currency: 'USD'
    },
    {
      symbol: 'VEQT.TO',
      name: 'Vanguard All World',
      shares: 200,
      avgCost: 32.15,
      currentPrice: 34.80,
      account: 'Taxable',
      sector: 'ETF',
      currency: 'CAD'
    },
    {
      symbol: 'CNR.TO',
      name: 'Canadian National Railway',
      shares: 25,
      avgCost: 145.00,
      currentPrice: 162.45,
      account: 'RRSP',
      sector: 'Transportation',
      currency: 'CAD'
    }
  ]);

  const performanceData = [
    { date: 'Sep 16', value: 122500 },
    { date: 'Sep 17', value: 123800 },
    { date: 'Sep 18', value: 121200 },
    { date: 'Sep 19', value: 124500 },
    { date: 'Sep 20', value: 123900 },
    { date: 'Sep 21', value: 125100 },
    { date: 'Sep 22', value: 124500 },
    { date: 'Sep 23', value: 125750 }
  ];

  const learningModules = [
    {
      week: 1,
      day: 1,
      title: "Market Structure Basics",
      content: "Understanding exchanges, market makers, and order flow",
      duration: "15 min",
      completed: true
    },
    {
      week: 1,
      day: 2,
      title: "Order Types Explained",
      content: "Market, limit, stop orders and when to use each",
      duration: "20 min",
      completed: true
    },
    {
      week: 1,
      day: 3,
      title: "Risk Management 101",
      content: "Position sizing and the 2% rule",
      duration: "18 min",
      completed: false
    },
    {
      week: 1,
      day: 4,
      title: "Canadian Account Types",
      content: "TFSA vs RRSP vs Taxable accounts",
      duration: "22 min",
      completed: false
    }
  ];

  const fetchRealTimePrices = async () => {
    setIsLoadingPrices(true);
    try {
      const updatedHoldings = await Promise.all(holdings.map(async (holding) => {
        try {
          const apiSymbol = holding.symbol.includes('.TO') 
            ? holding.symbol.replace('.TO', '.TRT') 
            : holding.symbol;
          
          const response = await fetch(
            `https://query1.finance.yahoo.com/v8/finance/chart/${apiSymbol}?interval=1d&range=1d`,
            { 
              mode: 'cors',
              headers: {
                'User-Agent': 'Mozilla/5.0'
              }
            }
          );
          
          if (response.ok) {
            const data = await response.json();
            const currentPrice = data.chart.result[0].meta.regularMarketPrice;
            return { ...holding, currentPrice: parseFloat(currentPrice.toFixed(2)) };
          }
        } catch (error) {
          console.log(`Price update failed for ${holding.symbol}, using cached price`);
        }
        return holding;
      }));
      
      setHoldings(updatedHoldings);
      setLastUpdated(new Date());
      
      const newTotal = updatedHoldings.reduce((acc, holding) => {
        return acc + (holding.shares * holding.currentPrice);
      }, 0);
      setPortfolioValue(newTotal);
      
    } catch (error) {
      console.error('Error fetching prices:', error);
    }
    setIsLoadingPrices(false);
  };

  const fetchExchangeRate = async () => {
    try {
      const response = await fetch('https://api.exchangerate-api.com/v4/latest/CAD');
      if (response.ok) {
        const data = await response.json();
        setExchangeRate(1 / data.rates.USD);
      }
    } catch (error) {
      console.log('Exchange rate update failed, using cached rate');
    }
  };

  const handleCSVImport = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const csv = e.target.result;
      const lines = csv.split('\n');
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      
      const importedHoldings = [];
      
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',');
        if (values.length < 3) continue;
        
        try {
          const holding = {
            symbol: values[headers.indexOf('symbol')] || values[0],
            name: values[headers.indexOf('name')] || values[1] || 'Unknown',
            shares: parseFloat(values[headers.indexOf('shares')] || values[2]) || 0,
            avgCost: parseFloat(values[headers.indexOf('avg_cost') || headers.indexOf('average_cost')] || values[3]) || 0,
            currentPrice: parseFloat(values[headers.indexOf('current_price')] || values[4]) || 0,
            account: values[headers.indexOf('account')] || values[5] || 'Taxable',
            sector: values[headers.indexOf('sector')] || values[6] || 'Other',
            currency: values[headers.indexOf('currency')] || (values[0].includes('.TO') ? 'CAD' : 'USD')
          };
          
          if (holding.symbol && holding.shares > 0) {
            importedHoldings.push(holding);
          }
        } catch (error) {
          console.log(`Error parsing line ${i + 1}:`, error);
        }
      }
      
      if (importedHoldings.length > 0) {
        setHoldings([...holdings, ...importedHoldings]);
        alert(`Successfully imported ${importedHoldings.length} holdings!`);
      } else {
        alert('No valid holdings found in CSV file. Please check format.');
      }
    };
    
    reader.readAsText(file);
    event.target.value = '';
  };

  const exportToCSV = () => {
    const csvHeaders = 'Symbol,Name,Shares,Avg_Cost,Current_Price,Account,Sector,Currency,Current_Value,Gain_Loss,Gain_Loss_Percent\n';
    const csvData = holdings.map(holding => {
      const { gainLoss, percentage, currentValue } = calculateGainLoss(holding);
      return [
        holding.symbol,
        holding.name,
        holding.shares,
        holding.avgCost,
        holding.currentPrice,
        holding.account,
        holding.sector,
        holding.currency,
        currentValue.toFixed(2),
        gainLoss.toFixed(2),
        percentage.toFixed(2)
      ].join(',');
    }).join('\n');
    
    const blob = new Blob([csvHeaders + csvData], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const generateSampleCSV = () => {
    const sampleData = `Symbol,Name,Shares,Avg_Cost,Current_Price,Account,Sector,Currency
SHOP.TO,Shopify Inc,50,85.50,92.30,TFSA,Technology,CAD
AAPL,Apple Inc,75,150.25,175.80,RRSP,Technology,USD
VEQT.TO,Vanguard All World,200,32.15,34.80,Taxable,ETF,CAD
CNR.TO,Canadian National Railway,25,145.00,162.45,RRSP,Transportation,CAD`;

    const blob = new Blob([sampleData], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample_portfolio_format.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  useEffect(() => {
    fetchRealTimePrices();
    fetchExchangeRate();
    
    const interval = setInterval(() => {
      fetchRealTimePrices();
      fetchExchangeRate();
    }, 300000);
    
    return () => clearInterval(interval);
  }, []);

  const calculateGainLoss = (holding) => {
    const currentValue = holding.shares * holding.currentPrice;
    const costBasis = holding.shares * holding.avgCost;
    const gainLoss = currentValue - costBasis;
    const percentage = (gainLoss / costBasis) * 100;
    return { gainLoss, percentage, currentValue, costBasis };
  };

  const calculateTaxImplications = (holding) => {
    const { gainLoss } = calculateGainLoss(holding);
    let taxableGain = 0;
    let dividendCredit = 0;

    if (holding.account === 'Taxable' && gainLoss > 0) {
      taxableGain = gainLoss * 0.5;
    }

    if (holding.currency === 'CAD' && holding.sector !== 'ETF') {
      dividendCredit = holding.currentPrice * holding.shares * 0.02 * 1.38;
    }

    return { taxableGain, dividendCredit };
  };

  const sectorAllocation = holdings.reduce((acc, holding) => {
    const { currentValue } = calculateGainLoss(holding);
    const existing = acc.find(item => item.name === holding.sector);
    if (existing) {
      existing.value += currentValue;
    } else {
      acc.push({ name: holding.sector, value: currentValue });
    }
    return acc;
  }, []);

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  const completedLessons = learningModules.filter(module => module.completed).length;
  const progressPercentage = (completedLessons / learningModules.length) * 100;

  const DashboardTab = () => (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-lg shadow-lg">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <button
              onClick={fetchRealTimePrices}
              disabled={isLoadingPrices}
              className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingPrices ? 'animate-spin' : ''}`} />
              <span>Update Prices</span>
            </button>
            
            <div className="flex items-center space-x-2">
              <input
                type="file"
                accept=".csv"
                onChange={handleCSVImport}
                className="hidden"
                id="csv-import"
              />
              <label
                htmlFor="csv-import"
                className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Import CSV</span>
              </label>
              
              <button
                onClick={exportToCSV}
                className="flex items-center space-x-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
              >
                <Download className="w-4 h-4" />
                <span>Export CSV</span>
              </button>
              
              <button
                onClick={generateSampleCSV}
                className="flex items-center space-x-2 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700"
              >
                <Download className="w-4 h-4" />
                <span>Sample CSV</span>
              </button>
            </div>
          </div>
          
          <div className="text-right text-sm text-gray-500">
            <p>Last updated: {lastUpdated.toLocaleTimeString()}</p>
            <p className={isLoadingPrices ? 'text-blue-600' : 'text-green-600'}>
              {isLoadingPrices ? 'Updating...' : 'Live Data'}
            </p>
          </div>
        </div>
      </div>

      {csvImportVisible && (
        <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded-lg">
          <h4 className="font-semibold text-blue-800 mb-2">CSV Import Format</h4>
          <p className="text-sm text-blue-700 mb-3">
            Your CSV should have these columns (in any order):
          </p>
          <div className="bg-white p-3 rounded text-xs font-mono">
            Symbol,Name,Shares,Avg_Cost,Current_Price,Account,Sector,Currency
          </div>
          <div className="mt-3 space-y-1 text-sm text-blue-700">
            <p><strong>Wealthsimple:</strong> Export your holdings and match the column names</p>
            <p><strong>Moomoo:</strong> Use portfolio export feature and format columns</p>
            <p><strong>Account types:</strong> TFSA, RRSP, Taxable</p>
            <p><strong>Currency:</strong> CAD or USD</p>
          </div>
          <button
            onClick={() => setCsvImportVisible(false)}
            className="mt-2 text-sm text-blue-600 hover:text-blue-800"
          >
            Close Instructions
          </button>
        </div>
      )}

      <button
        onClick={() => setCsvImportVisible(true)}
        className="text-sm text-blue-600 hover:text-blue-800 underline"
      >
        Need help with CSV import format?
      </button>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Total Portfolio Value</p>
              <p className="text-2xl font-bold">${portfolioValue.toLocaleString('en-CA')}</p>
            </div>
            <DollarSign className="text-blue-500" size={24} />
          </div>
        </div>
        
        <div className={`bg-white p-6 rounded-lg shadow-lg border-l-4 ${dailyChange >= 0 ? 'border-green-500' : 'border-red-500'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Daily Change</p>
              <p className={`text-2xl font-bold ${dailyChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {dailyChange >= 0 ? '+' : ''}${dailyChange.toLocaleString('en-CA')}
              </p>
            </div>
            {dailyChange >= 0 ? <TrendingUp className="text-green-500" size={24} /> : <TrendingDown className="text-red-500" size={24} />}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-purple-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Learning Progress</p>
              <p className="text-2xl font-bold">{Math.round(progressPercentage)}%</p>
              <p className="text-xs text-gray-400">Month 1, Week 1</p>
            </div>
            <GraduationCap className="text-purple-500" size={24} />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-orange-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Tax Efficiency</p>
              <p className="text-2xl font-bold">87%</p>
              <p className="text-xs text-gray-400">TFSA Optimized</p>
            </div>
            <Calculator className="text-orange-500" size={24} />
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-lg">
        <h3 className="text-lg font-semibold mb-4">Portfolio Performance (7 Days)</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={performanceData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis domain={['dataMin - 1000', 'dataMax + 1000']} />
            <Tooltip formatter={(value) => [`$${value.toLocaleString('en-CA')}`, 'Portfolio Value']} />
            <Line type="monotone" dataKey="value" stroke="#0088FE" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h3 className="text-lg font-semibold mb-4">Current Holdings</h3>
          <div className="space-y-3">
            {holdings.map((holding, index) => {
              const { gainLoss, percentage, currentValue } = calculateGainLoss(holding);
              const { taxableGain } = calculateTaxImplications(holding);
              
              return (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold">{holding.symbol}</h4>
                      <p className="text-sm text-gray-500">{holding.name}</p>
                      <p className="text-xs text-blue-500">{holding.account}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">${currentValue.toLocaleString('en-CA')}</p>
                      <p className={`text-sm ${gainLoss >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {gainLoss >= 0 ? '+' : ''}${gainLoss.toLocaleString('en-CA')} ({percentage.toFixed(1)}%)
                      </p>
                      {taxableGain > 0 && (
                        <p className="text-xs text-orange-600">Tax: ${taxableGain.toLocaleString('en-CA')}</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h3 className="text-lg font-semibold mb-4">Sector Allocation</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={sectorAllocation}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {sectorAllocation.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [`$${value.toLocaleString('en-CA')}`, 'Value']} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );

  const LearningTab = () => (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg shadow-lg">
        <h3 className="text-lg font-semibold mb-4">Month 1: Foundation Building</h3>
        <div className="flex justify-between items-center mb-4">
          <span className="text-sm text-gray-600">Week 1 Progress</span>
          <span className="text-sm font-semibold">{completedLessons}/{learningModules.length} Lessons</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
            style={{ width: `${progressPercentage}%` }}
          ></div>
        </div>
      </div>

      <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-6 rounded-lg shadow-lg">
        <h3 className="text-xl font-semibold mb-2">Today's Lesson</h3>
        <div className="bg-white/10 p-4 rounded-lg">
          <h4 className="font-semibold mb-2">{learningModules[2].title}</h4>
          <p className="mb-3">{learningModules[2].content}</p>
          <div className="flex justify-between items-center">
            <span className="text-sm opacity-90">Duration: {learningModules[2].duration}</span>
            <button className="bg-white text-blue-600 px-4 py-2 rounded-lg font-semibold hover:bg-gray-100 transition-colors">
              Start Lesson
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-lg">
        <h3 className="text-lg font-semibold mb-4">Week 1: Market Fundamentals</h3>
        <div className="space-y-3">
          {learningModules.map((module, index) => (
            <div key={index} className={`border rounded-lg p-4 ${module.completed ? 'bg-green-50 border-green-200' : 'bg-gray-50'}`}>
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="font-semibold flex items-center">
                    Day {module.day}: {module.title}
                    {module.completed && <span className="ml-2 text-green-600">✓</span>}
                  </h4>
                  <p className="text-sm text-gray-600">{module.content}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">{module.duration}</p>
                  <button 
                    className={`mt-2 px-3 py-1 rounded text-sm ${
                      module.completed 
                        ? 'bg-green-600 text-white' 
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                    disabled={module.completed}
                  >
                    {module.completed ? 'Completed' : 'Start'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-lg">
        <h3 className="text-lg font-semibold mb-4">Quick Practice: Risk Management</h3>
        <div className="bg-gray-50 p-4 rounded-lg">
          <p className="mb-3">If you have a $10,000 account and follow the 2% rule, what's the maximum you should risk per trade?</p>
          <div className="grid grid-cols-2 gap-2">
            <button className="bg-blue-100 hover:bg-blue-200 p-3 rounded-lg text-left transition-colors">
              A) $100
            </button>
            <button className="bg-blue-100 hover:bg-blue-200 p-3 rounded-lg text-left transition-colors">
              B) $200
            </button>
            <button className="bg-blue-100 hover:bg-blue-200 p-3 rounded-lg text-left transition-colors">
              C) $500
            </button>
            <button className="bg-blue-100 hover:bg-blue-200 p-3 rounded-lg text-left transition-colors">
              D) $1,000
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const TaxTab = () => {
    const totalTaxableGains = holdings.reduce((acc, holding) => {
      const { taxableGain } = calculateTaxImplications(holding);
      return acc + taxableGain;
    }, 0);

    const tfsaValue = holdings
      .filter(h => h.account === 'TFSA')
      .reduce((acc, h) => acc + calculateGainLoss(h).currentValue, 0);

    const rrspValue = holdings
      .filter(h => h.account === 'RRSP')
      .reduce((acc, h) => acc + calculateGainLoss(h).currentValue, 0);

    const taxableValue = holdings
      .filter(h => h.account === 'Taxable')
      .reduce((acc, h) => acc + calculateGainLoss(h).currentValue, 0);

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-green-500">
            <h4 className="font-semibold text-green-700">TFSA</h4>
            <p className="text-2xl font-bold">${tfsaValue.toLocaleString('en-CA')}</p>
            <p className="text-sm text-gray-500">Tax-Free Growth</p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-blue-500">
            <h4 className="font-semibold text-blue-700">RRSP</h4>
            <p className="text-2xl font-bold">${rrspValue.toLocaleString('en-CA')}</p>
            <p className="text-sm text-gray-500">Tax-Deferred</p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-orange-500">
            <h4 className="font-semibold text-orange-700">Taxable</h4>
            <p className="text-2xl font-bold">${taxableValue.toLocaleString('en-CA')}</p>
            <p className="text-sm text-gray-500">Capital Gains Tax</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h3 className="text-lg font-semibold mb-4">2024 Tax Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold mb-3">Taxable Capital Gains</h4>
              <p className="text-2xl font-bold text-orange-600">${totalTaxableGains.toLocaleString('en-CA')}</p>
              <p className="text-sm text-gray-500">50% inclusion rate applied</p>
            </div>
            
            <div>
              <h4 className="font-semibold mb-3">Estimated Tax Owed</h4>
              <p className="