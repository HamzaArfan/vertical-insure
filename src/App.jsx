import React, { useState, useEffect, useRef } from 'react';

export default function App() {
  // Navigation State to toggle between:
  // - 'admin' (Event Setup, Screenshot 1)
  // - 'portal' (Exhibitor Sign Up, Screenshot 2)
  const [viewMode, setViewMode] = useState('admin');

  // Event Config state (matching Event Setup fields)
  const [eventConfig, setEventConfig] = useState({
    name: 'dfsdfsdfsdwewqewq',
    startDate: '2026-07-16',
    endDate: '2026-07-16',
    venueAddress: '',
    portalUrl: 'https://rep-demo.expogenie.io/erc/dfsdfsdfsdwewqewq',
    currency: 'United States Dollar (USD)',
    timeZone: 'UTC +05:00 Asia/Karachi',
    viEnabled: true,
    viProductLine: 'registration-cancellation',
    viSandboxKey: 'test_vi_pk_5e51fc9247192837',
  });

  // Exhibitor wizard state (matching Exhibitor Sign Up)
  const [exhibitorStep, setExhibitorStep] = useState(1); // 1 to 7 corresponding to tabs
  const [companyDetails, setCompanyDetails] = useState({
    searchQuery: '',
    name: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
  });

  // Selected Package, Booth, and Add-ons
  const [selectedPackage, setSelectedPackage] = useState({ id: 'gold', name: 'Gold Sponsor Package', price: 1000 }); // Pre-filled default matching screenshot
  const [selectedBooth, setSelectedBooth] = useState({ id: 'A10', name: 'Booth A10 (10x10 Standard)', price: 1500 }); // Pre-filled default matching screenshot
  const [cartAddons, setCartAddons] = useState({
    wifi: 0,
    power: 0,
    scanner: 0,
  });

  // ITEM-LEVEL INSURANCE SELECTION STATE
  const [insuredItems, setInsuredItems] = useState({
    package: true,
    booth: true,
    wifi: true,
    power: true,
    scanner: true
  });

  // QUOTE GENERATION STATE
  const [isQuoteCalculating, setIsQuoteCalculating] = useState(false);
  const [calculatedPremium, setCalculatedPremium] = useState(125.00); // Pre-filled based on initial default ($2500 total * 5%)
  const [isQuoteReady, setIsQuoteReady] = useState(true);
  const [viOptIn, setViOptIn] = useState(true); // Toggle to actually add it to the grand total

  const [checkoutProcessing, setCheckoutProcessing] = useState(false);
  const [policyBoundNum, setPolicyBoundNum] = useState('');
  
  // Console logs inside Checkout Step to track steps
  const [terminalLogs, setTerminalLogs] = useState([
    { id: 1, time: new Date().toLocaleTimeString(), text: 'System: Initialized ExpoGenie Sandbox.', type: 'system' }
  ]);

  const addTerminalLog = (text, type = 'info') => {
    setTerminalLogs(prev => [
      ...prev,
      { id: Date.now() + Math.random(), time: new Date().toLocaleTimeString(), text, type }
    ]);
  };

  // Prices definitions
  const packagesOptions = [
    { id: 'silver', name: 'Silver Sponsor Package', price: 500 },
    { id: 'gold', name: 'Gold Sponsor Package', price: 1000 },
    { id: 'platinum', name: 'Platinum Sponsor Package', price: 2500 }
  ];

  const boothsOptions = [
    { id: 'b101', name: 'Booth A10 (10x10 Standard)', price: 1500 },
    { id: 'b102', name: 'Booth A12 (10x10 Corner)', price: 1800 },
    { id: 'b201', name: 'Booth B24 (10x20 Double)', price: 3000 }
  ];

  const addonPrices = {
    wifi: 250,
    power: 100,
    scanner: 150
  };

  // Calculations
  const packageCost = selectedPackage ? selectedPackage.price : 0;
  const boothCost = selectedBooth ? selectedBooth.price : 0;
  const addonsCost = (cartAddons.wifi * addonPrices.wifi) + 
                     (cartAddons.power * addonPrices.power) + 
                     (cartAddons.scanner * addonPrices.scanner);

  const cartSubtotal = packageCost + boothCost + addonsCost;
  
  // Calculate insurable sum based on selected checkboxes
  const getInsurableSum = () => {
    let sum = 0;
    if (selectedPackage && insuredItems.package) sum += selectedPackage.price;
    if (selectedBooth && insuredItems.booth) sum += selectedBooth.price;
    if (cartAddons.wifi > 0 && insuredItems.wifi) sum += (cartAddons.wifi * addonPrices.wifi);
    if (cartAddons.power > 0 && insuredItems.power) sum += (cartAddons.power * addonPrices.power);
    if (cartAddons.scanner > 0 && insuredItems.scanner) sum += (cartAddons.scanner * addonPrices.scanner);
    return sum;
  };

  // Trigger manual API Quote Calculation
  const handleCalculateQuote = () => {
    setIsQuoteCalculating(true);
    addTerminalLog('API Call: Requesting quote calculations from Vertical Insure...', 'system');
    
    setTimeout(() => {
      const insurableSum = getInsurableSum();
      const premium = insurableSum * 0.05; // 5% rate
      setCalculatedPremium(premium);
      setIsQuoteCalculating(false);
      setIsQuoteReady(true);
      setViOptIn(true);
      
      addTerminalLog(`API Success: Calculated quote for insurable sum of $${insurableSum.toFixed(2)}. Premium: $${premium.toFixed(2)}`, 'success');
      addTerminalLog(`Webhook: quote.generated { quote_id: "q_vi_738491", premium_amount: ${Math.round(premium * 100)} }`, 'success');
    }, 1000);
  };

  // Reset quote ready state whenever items are toggled in checkboxes to prompt user to recalculate
  const handleInsuredItemChange = (key, value) => {
    setInsuredItems(prev => ({ ...prev, [key]: value }));
    setIsQuoteReady(false); // Forces a recalculate click
    addTerminalLog(`User Interaction: Modified insurance coverage for ${key}. Recalculation required.`);
  };

  const grandTotal = cartSubtotal + (eventConfig.viEnabled && viOptIn && isQuoteReady ? calculatedPremium : 0);

  // Copy Link helpers
  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    alert('Link copied to clipboard!');
  };

  // Payment process
  const submitPayment = () => {
    setCheckoutProcessing(true);
    addTerminalLog('Stripe Gateway: Processing split checkout transaction...', 'system');
    
    setTimeout(() => {
      setCheckoutProcessing(false);
      const policyNum = 'VI-POL-' + Math.floor(1000000 + Math.random() * 9000000);
      setPolicyBoundNum(policyNum);
      setExhibitorStep(7); // Go to confirmation page
      
      addTerminalLog(`Stripe Gateway: Success! Transferred $${cartSubtotal.toFixed(2)} to Admin, $${(eventConfig.viEnabled && viOptIn ? calculatedPremium : 0).toFixed(2)} to Vertical Insure.`, 'success');
      addTerminalLog(`API Success: Bound active insurance policy: ${policyNum}`, 'success');
    }, 1500);
  };

  const resetExhibitorWizard = () => {
    setExhibitorStep(1);
    setSelectedPackage({ id: 'gold', name: 'Gold Sponsor Package', price: 1000 });
    setSelectedBooth({ id: 'A10', name: 'Booth A10 (10x10 Standard)', price: 1500 });
    setCartAddons({ wifi: 0, power: 0, scanner: 0 });
    setCompanyDetails({ searchQuery: '', name: '', firstName: '', lastName: '', email: '', phone: '' });
    setInsuredItems({ package: true, booth: true, wifi: true, power: true, scanner: true });
    setCalculatedPremium(125.00);
    setIsQuoteReady(true);
    setViOptIn(true);
    setPolicyBoundNum('');
  };

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800 flex flex-col justify-between">
      
      {/* HEADER BAR & VIEWS */}
      <div className="flex-1">
        {/* VIEW 1: EVENT SETUP CONSOLE (ADMIN) */}
        {viewMode === 'admin' && (
          <div className="flex flex-1 min-h-screen">
            
            {/* SIDEBAR */}
            <aside className="w-64 bg-[#5e51fc] text-white flex flex-col flex-shrink-0">
              {/* Top Logo */}
              <div className="px-6 py-6 border-b border-indigo-400/20 flex items-center gap-3">
                <div className="bg-white/10 p-2 rounded-xl border border-white/20 flex items-center justify-center text-white">
                  <svg className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                  </svg>
                </div>
                <div>
                  <h1 className="text-md font-black tracking-tight leading-none text-white">ExpoGenie</h1>
                  <p className="text-[9px] text-indigo-200 uppercase tracking-widest mt-1 font-bold">Event Platform</p>
                </div>
              </div>

              {/* Sidebar Menu Links */}
              <nav className="flex-1 px-4 py-6 space-y-1">
                <button className="w-full flex items-center gap-4 px-4 py-3 rounded-xl text-xs font-semibold text-indigo-100 hover:bg-white/10 transition">
                  <i className="fa-solid fa-gauge text-sm w-5"></i>
                  Dashboard
                </button>
                <button className="w-full flex items-center gap-4 px-4 py-3 rounded-xl text-xs font-semibold text-indigo-100 hover:bg-white/10 transition">
                  <i className="fa-solid fa-cubes text-sm w-5"></i>
                  Instances
                </button>
                <button className="w-full flex items-center gap-4 px-4 py-3 rounded-xl text-xs font-semibold text-indigo-100 hover:bg-white/10 transition">
                  <i className="fa-solid fa-users text-sm w-5"></i>
                  Companies
                </button>
                <button className="w-full flex items-center gap-4 px-4 py-3 rounded-xl text-xs font-semibold text-indigo-100 hover:bg-white/10 transition">
                  <i className="fa-solid fa-chart-pie text-sm w-5"></i>
                  Reports
                </button>
                <button className="w-full flex items-center gap-4 px-4 py-3 rounded-xl text-xs font-semibold text-indigo-100 hover:bg-white/10 transition">
                  <i className="fa-solid fa-folder text-sm w-5"></i>
                  Content
                </button>
                <button className="w-full flex items-center gap-4 px-4 py-3 rounded-xl text-xs font-semibold text-indigo-100 hover:bg-white/10 transition">
                  <i className="fa-solid fa-file-invoice text-sm w-5"></i>
                  Forms
                </button>
                <button className="w-full flex items-center gap-4 px-4 py-3 rounded-xl text-xs font-semibold text-indigo-100 hover:bg-white/10 transition">
                  <i className="fa-solid fa-cart-shopping text-sm w-5"></i>
                  Shop
                </button>
                <button className="w-full flex items-center gap-4 px-4 py-3 rounded-xl text-xs font-semibold text-indigo-100 hover:bg-white/10 transition">
                  <i className="fa-solid fa-map text-sm w-5"></i>
                  Floor Plan
                </button>
                <button className="w-full flex items-center gap-4 px-4 py-3 rounded-xl text-xs font-bold bg-white text-[#5e51fc] shadow-lg transition">
                  <i className="fa-solid fa-calendar-check text-sm w-5"></i>
                  Event Setup
                </button>
              </nav>
            </aside>

            {/* MAIN PAGE CONTAINER */}
            <div className="flex-grow flex flex-col bg-slate-50 overflow-y-auto">
              
              {/* TOP HEADER */}
              <header className="h-16 bg-white border-b border-slate-200 px-8 flex justify-between items-center flex-shrink-0">
                <div className="flex items-center gap-4">
                  <button className="text-slate-500 hover:text-slate-800 transition">
                    <i className="fa-solid fa-bars text-lg"></i>
                  </button>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 leading-tight">{eventConfig.name}</h2>
                    <p className="text-[10px] text-slate-400 mt-0.5">Jul 16-16, 2026</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex gap-2.5">
                    <div className="relative">
                      <select className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-1.5 text-xs text-slate-700 font-semibold focus:outline-none pr-7 appearance-none">
                        <option>E2esp</option>
                      </select>
                      <i className="fa-solid fa-caret-down absolute right-3 top-2.5 text-slate-400 text-[10px]"></i>
                    </div>
                    <div className="relative">
                      <select className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-1.5 text-xs text-slate-700 font-semibold focus:outline-none pr-7 appearance-none">
                        <option>{eventConfig.name}</option>
                      </select>
                      <i className="fa-solid fa-caret-down absolute right-3 top-2.5 text-slate-400 text-[10px]"></i>
                    </div>
                  </div>

                  <div className="h-5 w-px bg-slate-200"></div>

                  <div className="flex gap-2">
                    <button className="w-8 h-8 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 flex items-center justify-center text-xs transition"><i className="fa-regular fa-eye"></i></button>
                    <button className="w-8 h-8 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 flex items-center justify-center text-xs transition"><i className="fa-regular fa-file-lines"></i></button>
                    <button className="w-8 h-8 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 flex items-center justify-center text-xs transition"><i className="fa-regular fa-comment"></i></button>
                    <button className="w-8 h-8 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 flex items-center justify-center text-xs transition"><i className="fa-solid fa-grip"></i></button>
                    <button className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center text-xs transition"><i className="fa-solid fa-user"></i></button>
                  </div>
                </div>
              </header>

              {/* EVENT VIEW WORKSPACE */}
              <div className="p-8 max-w-7xl mx-auto w-full space-y-6">
                
                <h1 className="text-3xl font-extrabold text-[#0f172a] text-center my-4">{eventConfig.name}</h1>

                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-8 space-y-8">
                  
                  {/* Dual Copy Link Boxes */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-bold text-slate-500 flex items-center gap-2">
                        <i className="fa-solid fa-link text-slate-400"></i>
                        Sign-Up Link:
                      </span>
                      <div className="flex">
                        <input 
                          type="text" 
                          readonly 
                          value={`${eventConfig.portalUrl}/sign-up`} 
                          className="w-full bg-slate-50 border border-slate-200 border-r-0 rounded-l-xl px-4 py-2 text-xs text-slate-600 font-medium focus:outline-none"
                        />
                        <button 
                          onClick={() => handleCopy(`${eventConfig.portalUrl}/sign-up`)}
                          className="bg-[#5e51fc] hover:bg-indigo-600 text-white font-bold px-5 py-2 text-xs rounded-r-xl transition flex items-center gap-1.5"
                        >
                          Copy
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-bold text-slate-500 flex items-center gap-2">
                        <i className="fa-solid fa-lock text-slate-400"></i>
                        Login Link:
                      </span>
                      <div className="flex">
                        <input 
                          type="text" 
                          readonly 
                          value={`${eventConfig.portalUrl}/login`} 
                          className="w-full bg-slate-50 border border-slate-200 border-r-0 rounded-l-xl px-4 py-2 text-xs text-slate-600 font-medium focus:outline-none"
                        />
                        <button 
                          onClick={() => handleCopy(`${eventConfig.portalUrl}/login`)}
                          className="bg-[#5e51fc] hover:bg-indigo-600 text-white font-bold px-5 py-2 text-xs rounded-r-xl transition flex items-center gap-1.5"
                        >
                          Copy
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Horizontal Stepper */}
                  <div className="border-t border-b border-slate-100 py-5 flex items-center justify-between overflow-x-auto gap-4">
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="bg-[#5e51fc] text-white font-bold text-xs h-6 w-6 rounded-full flex items-center justify-center">1</span>
                      <span className="text-xs font-bold text-[#0f172a]">Event Details</span>
                    </div>
                    <div className="h-px bg-slate-200 flex-grow min-w-[20px]"></div>
                    
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="bg-slate-100 border border-slate-200 text-slate-400 font-bold text-xs h-6 w-6 rounded-full flex items-center justify-center">2</span>
                      <span className="text-xs font-bold text-slate-400">Branding</span>
                    </div>
                    <div className="h-px bg-slate-200 flex-grow min-w-[20px]"></div>

                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="bg-slate-100 border border-slate-200 text-slate-400 font-bold text-xs h-6 w-6 rounded-full flex items-center justify-center">3</span>
                      <span className="text-xs font-bold text-slate-400">Registration Flow</span>
                    </div>
                    <div className="h-px bg-slate-200 flex-grow min-w-[20px]"></div>

                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="bg-slate-100 border border-slate-200 text-slate-400 font-bold text-xs h-6 w-6 rounded-full flex items-center justify-center">4</span>
                      <span className="text-xs font-bold text-slate-400">Notifications</span>
                    </div>
                    <div className="h-px bg-slate-200 flex-grow min-w-[20px]"></div>

                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="bg-slate-100 border border-slate-200 text-slate-400 font-bold text-xs h-6 w-6 rounded-full flex items-center justify-center">5</span>
                      <span className="text-xs font-bold text-slate-400">Advanced Settings</span>
                    </div>
                  </div>

                  <p className="text-sm text-slate-500 font-medium leading-relaxed">
                    Setup your basic event details here. Don't worry, you can always change it later!
                  </p>

                  {/* Event Setup Form Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                    
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-600">Event Name*</label>
                      <div className="relative">
                        <input 
                          type="text" 
                          value={eventConfig.name} 
                          onChange={(e) => setEventConfig({ ...eventConfig, name: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-800 font-medium focus:border-[#5e51fc] focus:outline-none"
                        />
                        <i className="fa-solid fa-list absolute left-4 top-3.5 text-slate-400 text-xs"></i>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-600">Start Date*</label>
                      <div className="relative">
                        <input 
                          type="text" 
                          value="7/16/2026" 
                          className="w-full bg-white border border-slate-200 rounded-xl pl-4 pr-10 py-2.5 text-xs text-slate-800 font-medium focus:border-[#5e51fc] focus:outline-none"
                        />
                        <i className="fa-regular fa-calendar absolute right-4 top-3.5 text-slate-400 text-xs"></i>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-600">End Date*</label>
                      <div className="relative">
                        <input 
                          type="text" 
                          value="7/16/2026" 
                          className="w-full bg-white border border-slate-200 rounded-xl pl-4 pr-10 py-2.5 text-xs text-slate-800 font-medium focus:border-[#5e51fc] focus:outline-none"
                        />
                        <i className="fa-regular fa-calendar absolute right-4 top-3.5 text-slate-400 text-xs"></i>
                      </div>
                    </div>

                    <div className="md:col-span-2 flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-600">Venue Address</label>
                      <div className="relative">
                        <input 
                          type="text" 
                          placeholder="Enter venue address"
                          value={eventConfig.venueAddress}
                          onChange={(e) => setEventConfig({ ...eventConfig, venueAddress: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-xl pl-4 pr-10 py-2.5 text-xs text-slate-800 font-medium focus:border-[#5e51fc] focus:outline-none"
                        />
                        <i className="fa-solid fa-location-dot absolute right-4 top-3.5 text-slate-400 text-xs"></i>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-600">Portal URL*</label>
                      <div className="relative">
                        <input 
                          type="text" 
                          readonly
                          value={eventConfig.portalUrl}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-4 pr-10 py-2.5 text-xs text-slate-500 font-medium focus:outline-none"
                        />
                        <i className="fa-regular fa-copy absolute right-4 top-3.5 text-slate-400 text-xs cursor-pointer" onClick={() => handleCopy(eventConfig.portalUrl)}></i>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-600">Currency</label>
                      <div className="relative">
                        <input 
                          type="text" 
                          readonly
                          value={eventConfig.currency}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-4 pr-10 py-2.5 text-xs text-slate-400 font-medium focus:outline-none"
                        />
                        <i className="fa-solid fa-globe absolute right-4 top-3.5 text-slate-400 text-xs"></i>
                      </div>
                    </div>

                    <div className="md:col-span-2 flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-600">Time Zone</label>
                      <div className="relative">
                        <input 
                          type="text" 
                          value={eventConfig.timeZone}
                          className="w-full bg-white border border-slate-200 rounded-xl pl-4 pr-10 py-2.5 text-xs text-slate-800 font-medium focus:border-[#5e51fc] focus:outline-none"
                        />
                        <i className="fa-regular fa-clock absolute right-4 top-3.5 text-slate-400 text-xs"></i>
                      </div>
                    </div>

                  </div>

                  {/* VERTICAL INSURE INTEGRATION TOGGLE */}
                  <div className="mt-8 pt-6 border-t border-slate-100 space-y-4">
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all hover:shadow-sm">
                      <div className="space-y-1 max-w-2xl">
                        <div className="flex items-center gap-2">
                          <span className="bg-[#5e51fc] text-white p-1 rounded text-[10px] font-bold uppercase tracking-wider">Vertical Insure Partnership</span>
                          <h3 className="font-extrabold text-sm text-[#0f172a]">Enable Embedded Registration Protection</h3>
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          Allow exhibitors to opt into registration and booth cancellation insurance at checkout. Vertical Insure manages refunds for illness/cancellations directly, while ExpoGenie Event Admins retain 100% of the booth/addon fees.
                        </p>
                      </div>

                      <button 
                        type="button"
                        onClick={() => setEventConfig({ ...eventConfig, viEnabled: !eventConfig.viEnabled })}
                        className={`w-11 h-6 rounded-full transition-all relative flex-shrink-0 ${eventConfig.viEnabled ? 'bg-[#5e51fc]' : 'bg-slate-300'}`}
                      >
                        <span className={`w-5 h-5 bg-white rounded-full absolute top-[2px] left-[2px] transition-transform ${eventConfig.viEnabled ? 'translate-x-5' : ''}`}></span>
                      </button>
                    </div>

                    {eventConfig.viEnabled && (
                      <div className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in duration-200">
                        <div className="flex flex-col gap-1.5">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Selected Policy Type</label>
                          <select 
                            value={eventConfig.viProductLine} 
                            onChange={(e) => setEventConfig({ ...eventConfig, viProductLine: e.target.value })}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-700 font-bold focus:outline-none"
                          >
                            <option value="registration-cancellation">Booth & Registration Cancellation</option>
                            <option value="vendor-liability">Exhibitor Vendor General Liability ($1M)</option>
                          </select>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Dynamic Premium Calculation</label>
                          <input 
                            type="text" 
                            readonly 
                            value="5% premium based on selected cart items" 
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-500 font-semibold focus:outline-none"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Sandbox Sandbox Key</label>
                          <input 
                            type="text" 
                            value={eventConfig.viSandboxKey} 
                            onChange={(e) => setEventConfig({ ...eventConfig, viSandboxKey: e.target.value })}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-600 font-medium focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Save Changes bar */}
                  <div className="flex justify-end pt-4 border-t border-slate-100">
                    <button 
                      onClick={() => {
                        alert('Changes saved successfully! Switching view to the Exhibitor Portal mockup.');
                        setViewMode('portal');
                        resetExhibitorWizard();
                      }}
                      className="bg-[#5e51fc] hover:bg-indigo-600 text-white font-bold px-7 py-3 rounded-full text-xs shadow-lg shadow-indigo-500/10 transition duration-150 uppercase tracking-wide"
                    >
                      Save Changes
                    </button>
                  </div>

                </div>

              </div>
            </div>
          </div>
        )}


        {/* VIEW 2: PORTAL - EXHIBITOR SIGN UP (SCREENSHOT 2 MATCH) */}
        {viewMode === 'portal' && (
          <div className="flex flex-col flex-1 bg-[#f8fafc]">
            
            {/* TOP HEADER */}
            <header className="h-20 bg-white border-b border-slate-200 px-8 flex justify-between items-center flex-shrink-0 animate-in fade-in">
              <div className="flex items-center gap-3">
                <div className="bg-[#5e51fc] w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold">
                  <svg className="h-5 w-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                  </svg>
                </div>
                <span className="text-lg font-black text-slate-900 tracking-tight">ExpoGenie</span>
              </div>
            </header>

            {/* YELLOW WARNING BANNER */}
            <div className="bg-[#fef3c7] border-b border-[#fde68a] text-[#92400e] text-xs font-semibold py-3 px-8 flex justify-between items-center flex-shrink-0">
              <span className="flex items-center gap-2">
                <i className="fa-solid fa-triangle-exclamation text-amber-600 text-sm"></i>
                Preview Mode: Viewing as Company
              </span>
              <button onClick={() => setViewMode('admin')} className="hover:text-amber-950 flex items-center gap-1 font-bold">
                <span className="underline">Exit Preview</span>
                <i className="fa-solid fa-arrow-right-from-bracket text-xs"></i>
              </button>
            </div>

            {/* PROGRESS STAGES GRID */}
            <div className="p-8 max-w-7xl mx-auto w-full space-y-6 pb-32">
              
              <h1 className="text-3xl font-extrabold text-[#0f172a] text-center mt-2 mb-6">Exhibitor Sign Up</h1>

              {/* Progress 7 Steps Indicators Row */}
              <div className="grid grid-cols-2 md:grid-cols-7 gap-3">
                {/* Step 1: Register */}
                <button 
                  onClick={() => setExhibitorStep(1)}
                  className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-2.5 transition text-center ${exhibitorStep === 1 ? 'bg-[#5e51fc] text-white border-[#5e51fc] shadow-lg shadow-indigo-500/10' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                >
                  <i className="fa-regular fa-file-lines text-lg"></i>
                  <span className="text-[10px] font-bold uppercase tracking-wider">Register</span>
                </button>

                {/* Step 2: Select Package */}
                <button 
                  onClick={() => setExhibitorStep(2)}
                  className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-2.5 transition text-center ${exhibitorStep === 2 ? 'bg-[#5e51fc] text-white border-[#5e51fc] shadow-lg shadow-indigo-500/10' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                >
                  <i className="fa-solid fa-shield-halved text-lg"></i>
                  <span className="text-[10px] font-bold uppercase tracking-wider">Select Package</span>
                </button>

                {/* Step 3: Select Booth */}
                <button 
                  onClick={() => setExhibitorStep(3)}
                  className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-2.5 transition text-center ${exhibitorStep === 3 ? 'bg-[#5e51fc] text-white border-[#5e51fc] shadow-lg shadow-indigo-500/10' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                >
                  <i className="fa-solid fa-map-location-dot text-lg"></i>
                  <span className="text-[10px] font-bold uppercase tracking-wider">Select Booth</span>
                </button>

                {/* Step 4: Add-Ons */}
                <button 
                  onClick={() => setExhibitorStep(4)}
                  className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-2.5 transition text-center ${exhibitorStep === 4 ? 'bg-[#5e51fc] text-white border-[#5e51fc] shadow-lg shadow-indigo-500/10' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                >
                  <i className="fa-solid fa-cubes text-lg"></i>
                  <span className="text-[10px] font-bold uppercase tracking-wider">Add-Ons</span>
                </button>

                {/* Step 5: Review Cart */}
                <button 
                  onClick={() => setExhibitorStep(5)}
                  className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-2.5 transition text-center ${exhibitorStep === 5 ? 'bg-[#5e51fc] text-white border-[#5e51fc] shadow-lg shadow-indigo-500/10' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                >
                  <i className="fa-solid fa-bag-shopping text-lg"></i>
                  <span className="text-[10px] font-bold uppercase tracking-wider">Review Cart</span>
                </button>

                {/* Step 6: Checkout */}
                <button 
                  onClick={() => setExhibitorStep(6)}
                  className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-2.5 transition text-center ${exhibitorStep === 6 ? 'bg-[#5e51fc] text-white border-[#5e51fc] shadow-lg shadow-indigo-500/10' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                >
                  <i className="fa-solid fa-credit-card text-lg"></i>
                  <span className="text-[10px] font-bold uppercase tracking-wider">Checkout</span>
                </button>

                {/* Step 7: Confirmation */}
                <button 
                  onClick={() => selectedBooth && setExhibitorStep(7)}
                  className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-2.5 transition text-center ${exhibitorStep === 7 ? 'bg-[#5e51fc] text-white border-[#5e51fc] shadow-lg shadow-indigo-500/10' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                >
                  <i className="fa-regular fa-circle-check text-lg"></i>
                  <span className="text-[10px] font-bold uppercase tracking-wider">Confirmation</span>
                </button>
              </div>

              {/* CARD CONTAINER CONTENT */}
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-8 min-h-[400px] relative">
                
                {/* Horizontal flow direction buttons */}
                <div className="absolute top-6 right-8 flex gap-2">
                  {exhibitorStep > 1 && exhibitorStep < 7 && (
                    <button 
                      onClick={() => setExhibitorStep(prev => prev - 1)}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold px-4 py-1.5 rounded-full text-xs transition flex items-center gap-1"
                    >
                      <i className="fa-solid fa-angles-left text-[10px]"></i> Prev
                    </button>
                  )}
                  {exhibitorStep < 6 && (
                    <button 
                      onClick={() => setExhibitorStep(prev => prev + 1)}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold px-4 py-1.5 rounded-full text-xs transition flex items-center gap-1"
                    >
                      Next <i className="fa-solid fa-angles-right text-[10px]"></i>
                    </button>
                  )}
                </div>

                {/* STEP 1: REGISTER */}
                {exhibitorStep === 1 && (
                  <div className="space-y-6 pt-4 animate-in fade-in duration-150">
                    <div className="bg-[#f8fafc] border border-slate-200 rounded-2xl p-6 flex flex-col gap-3">
                      <span className="text-xs font-bold text-slate-600">Search Company</span>
                      <div className="flex gap-3">
                        <input 
                          type="text" 
                          placeholder="Type to search existing or enter new company name" 
                          value={companyDetails.searchQuery}
                          onChange={(e) => setCompanyDetails({ ...companyDetails, searchQuery: e.target.value, name: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-700 font-medium focus:outline-none"
                        />
                        <button 
                          type="button"
                          onClick={() => {
                            if (companyDetails.searchQuery) {
                              setCompanyDetails({
                                ...companyDetails,
                                name: companyDetails.searchQuery,
                                firstName: 'Sarah',
                                lastName: 'Connor',
                                email: 'booth-holder@biotech.com',
                                phone: '617-555-1234'
                              });
                              alert(`Details populated for company: "${companyDetails.searchQuery}"!`);
                            } else {
                              alert('Enter a company search query.');
                            }
                          }}
                          className="bg-[#5e51fc] hover:bg-indigo-600 text-white font-bold px-6 py-3 rounded-xl text-xs transition"
                        >
                          Search
                        </button>
                      </div>
                      <span className="text-[10px] text-slate-400 font-semibold tracking-wide">
                        Type to search existing or enter new company name
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="flex flex-col gap-1.5 md:col-span-2">
                        <label className="text-xs font-bold text-slate-600">Company Name*</label>
                        <input 
                          type="text" 
                          value={companyDetails.name}
                          onChange={(e) => setCompanyDetails({ ...companyDetails, name: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-700 font-medium focus:border-[#5e51fc] focus:outline-none"
                        />
                        <span className="text-[10px] text-slate-400 font-medium">Company Name as you'd like it to appear for the event</span>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-slate-600">First Name*</label>
                        <input 
                          type="text" 
                          value={companyDetails.firstName}
                          onChange={(e) => setCompanyDetails({ ...companyDetails, firstName: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-700 font-medium focus:border-[#5e51fc] focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-slate-600">Last Name*</label>
                        <input 
                          type="text" 
                          value={companyDetails.lastName}
                          onChange={(e) => setCompanyDetails({ ...companyDetails, lastName: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-700 font-medium focus:border-[#5e51fc] focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-slate-600">Email Address*</label>
                        <input 
                          type="email" 
                          value={companyDetails.email}
                          onChange={(e) => setCompanyDetails({ ...companyDetails, email: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-700 font-medium focus:border-[#5e51fc] focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-slate-600">Phone Number*</label>
                        <input 
                          type="text" 
                          value={companyDetails.phone}
                          onChange={(e) => setCompanyDetails({ ...companyDetails, phone: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-700 font-medium focus:border-[#5e51fc] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: SELECT PACKAGE */}
                {exhibitorStep === 2 && (
                  <div className="space-y-6 pt-4 animate-in fade-in duration-150">
                    <div>
                      <h3 className="text-md font-extrabold text-[#0f172a]">Select Exhibitor Package</h3>
                      <p className="text-xs text-slate-400 mt-1">Select an admission and sponsorship packet for your brand.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {packagesOptions.map(p => (
                        <button 
                          key={p.id}
                          onClick={() => setSelectedPackage(p)}
                          className={`p-6 rounded-2xl border-2 flex flex-col items-start gap-4 text-left transition-all relative ${selectedPackage?.id === p.id ? 'border-[#5e51fc] bg-[#5e51fc]/5 shadow-sm' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
                        >
                          {selectedPackage?.id === p.id && (
                            <span className="bg-[#5e51fc] text-white text-[9px] uppercase tracking-wider font-bold px-2 py-0.5 rounded absolute top-4 right-4">Selected</span>
                          )}
                          <h4 className="font-extrabold text-sm text-slate-900">{p.name}</h4>
                          <p className="text-[10px] text-slate-400">Standard sponsor inclusions, print brochure, double entry pass badges.</p>
                          <p className="text-lg font-black text-[#5e51fc] mt-2">${p.price}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* STEP 3: SELECT BOOTH */}
                {exhibitorStep === 3 && (
                  <div className="space-y-6 pt-4 animate-in fade-in duration-150">
                    <div>
                      <h3 className="text-md font-extrabold text-[#0f172a]">Select Exhibition Booth Location</h3>
                      <p className="text-xs text-slate-400 mt-1">Select an active booth space on the event floor map.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {boothsOptions.map(b => (
                        <button 
                          key={b.id}
                          onClick={() => setSelectedBooth(b)}
                          className={`p-6 rounded-2xl border-2 flex flex-col items-start gap-4 text-left transition-all relative ${selectedBooth?.id === b.id ? 'border-[#5e51fc] bg-[#5e51fc]/5 shadow-sm' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
                        >
                          {selectedBooth?.id === b.id && (
                            <span className="bg-[#5e51fc] text-white text-[9px] uppercase tracking-wider font-bold px-2 py-0.5 rounded absolute top-4 right-4">Selected</span>
                          )}
                          <h4 className="font-extrabold text-sm text-slate-900">{b.name}</h4>
                          <p className="text-[10px] text-slate-400">Modular standard exhibition wall partitions, double table chairs, wall power grid.</p>
                          <p className="text-lg font-black text-[#5e51fc] mt-2">${b.price}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* STEP 4: ADD-ONS */}
                {exhibitorStep === 4 && (
                  <div className="space-y-6 pt-4 animate-in fade-in duration-150">
                    <div>
                      <h3 className="text-md font-extrabold text-[#0f172a]">Exhibitor Add-Ons & Utilities</h3>
                      <p className="text-xs text-slate-400 mt-1">Select premium auxiliary services to optimize your booth presence.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* wifi */}
                      <div className="p-6 rounded-2xl border border-slate-200 bg-white flex flex-col gap-4">
                        <h4 className="font-extrabold text-sm text-slate-900">Dedicated WiFi</h4>
                        <p className="text-[10px] text-slate-400">Dedicated symmetric line for uninterrupted live streaming product demos.</p>
                        <div className="flex justify-between items-center mt-2 w-full">
                          <span className="text-md font-black text-[#5e51fc]">${addonPrices.wifi}</span>
                          <div className="flex items-center gap-2">
                            <button onClick={() => setCartAddons({ ...cartAddons, wifi: Math.max(0, cartAddons.wifi - 1) })} className="w-7 h-7 rounded bg-slate-100 hover:bg-slate-200 font-bold text-slate-600 flex items-center justify-center">-</button>
                            <span className="text-xs font-bold w-4 text-center">{cartAddons.wifi}</span>
                            <button onClick={() => setCartAddons({ ...cartAddons, wifi: cartAddons.wifi + 1 })} className="w-7 h-7 rounded bg-slate-100 hover:bg-slate-200 font-bold text-slate-600 flex items-center justify-center">+</button>
                          </div>
                        </div>
                      </div>

                      {/* power */}
                      <div className="p-6 rounded-2xl border border-slate-200 bg-white flex flex-col gap-4">
                        <h4 className="font-extrabold text-sm text-slate-900">Extra Power Socket</h4>
                        <p className="text-[10px] text-slate-400">Additional triple-outlet 240V socket block for display monitors.</p>
                        <div className="flex justify-between items-center mt-2 w-full">
                          <span className="text-md font-black text-[#5e51fc]">${addonPrices.power}</span>
                          <div className="flex items-center gap-2">
                            <button onClick={() => setCartAddons({ ...cartAddons, power: Math.max(0, cartAddons.power - 1) })} className="w-7 h-7 rounded bg-slate-100 hover:bg-slate-200 font-bold text-slate-600 flex items-center justify-center">-</button>
                            <span className="text-xs font-bold w-4 text-center">{cartAddons.power}</span>
                            <button onClick={() => setCartAddons({ ...cartAddons, power: cartAddons.power + 1 })} className="w-7 h-7 rounded bg-slate-100 hover:bg-slate-200 font-bold text-slate-600 flex items-center justify-center">+</button>
                          </div>
                        </div>
                      </div>

                      {/* scanner */}
                      <div className="p-6 rounded-2xl border border-slate-200 bg-white flex flex-col gap-4">
                        <h4 className="font-extrabold text-sm text-slate-900">Badge Scanner Software</h4>
                        <p className="text-[10px] text-slate-400">Unlimited real-time mobile QR scanner access with immediate spreadsheet export.</p>
                        <div className="flex justify-between items-center mt-2 w-full">
                          <span className="text-md font-black text-[#5e51fc]">${addonPrices.scanner}</span>
                          <div className="flex items-center gap-2">
                            <button onClick={() => setCartAddons({ ...cartAddons, scanner: Math.max(0, cartAddons.scanner - 1) })} className="w-7 h-7 rounded bg-slate-100 hover:bg-slate-200 font-bold text-slate-600 flex items-center justify-center">-</button>
                            <span className="text-xs font-bold w-4 text-center">{cartAddons.scanner}</span>
                            <button onClick={() => setCartAddons({ ...cartAddons, scanner: cartAddons.scanner + 1 })} className="w-7 h-7 rounded bg-slate-100 hover:bg-slate-200 font-bold text-slate-600 flex items-center justify-center">+</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 5: REVIEW CART (MANUAL INSURANCE SELECTIONS, "GET QUOTE" BUTTON, & PREMIUM TOGGLE) */}
                {exhibitorStep === 5 && (
                  <div className="space-y-6 pt-4 animate-in fade-in duration-150">
                    <div>
                      <h3 className="text-md font-extrabold text-[#0f172a]">Review Cart & Manual Protection Choices</h3>
                      <p className="text-xs text-slate-400 mt-1">Review selected items, manually choose products to insure, click calculate, and toggle the inclusion.</p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      
                      {/* Left: Product List with Checkboxes */}
                      <div className="lg:col-span-2 space-y-4">
                        <div className="border border-slate-200 rounded-2xl p-6 space-y-4 bg-[#f8fafc]">
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide">Exhibitor Selections & Insurable Checks</h4>
                          
                          {/* Selected Package */}
                          {selectedPackage && (
                            <div className="flex justify-between items-center border-b border-slate-200/60 pb-3">
                              <div className="flex items-center gap-3">
                                <input 
                                  type="checkbox" 
                                  checked={insuredItems.package}
                                  onChange={(e) => handleInsuredItemChange('package', e.target.checked)}
                                  className="w-4 h-4 rounded text-[#5e51fc] border-slate-300 focus:ring-[#5e51fc] cursor-pointer"
                                />
                                <div>
                                  <span className="text-xs font-bold text-slate-800 block">{selectedPackage.name}</span>
                                  <span className="text-[10px] text-slate-400">Insure this item (+5% Premium)</span>
                                </div>
                              </div>
                              <span className="text-xs font-extrabold text-slate-900">${selectedPackage.price.toFixed(2)}</span>
                            </div>
                          )}

                          {selectedBooth && (
                            <div className="flex justify-between items-center border-b border-slate-200/60 pb-3">
                              <div className="flex items-center gap-3">
                                <input 
                                  type="checkbox" 
                                  checked={insuredItems.booth}
                                  onChange={(e) => handleInsuredItemChange('booth', e.target.checked)}
                                  className="w-4 h-4 rounded text-[#5e51fc] border-slate-300 focus:ring-[#5e51fc] cursor-pointer"
                                />
                                <div>
                                  <span className="text-xs font-bold text-slate-800 block">{selectedBooth.name}</span>
                                  <span className="text-[10px] text-slate-400">Insure this item (+5% Premium)</span>
                                </div>
                              </div>
                              <span className="text-xs font-extrabold text-slate-900">${selectedBooth.price.toFixed(2)}</span>
                            </div>
                          )}

                          {cartAddons.wifi > 0 && (
                            <div className="flex justify-between items-center border-b border-slate-200/60 pb-3">
                              <div className="flex items-center gap-3">
                                <input 
                                  type="checkbox" 
                                  checked={insuredItems.wifi}
                                  onChange={(e) => handleInsuredItemChange('wifi', e.target.checked)}
                                  className="w-4 h-4 rounded text-[#5e51fc] border-slate-300 focus:ring-[#5e51fc] cursor-pointer"
                                />
                                <div>
                                  <span className="text-xs font-bold text-slate-800 block">Dedicated WiFi (x{cartAddons.wifi})</span>
                                  <span className="text-[10px] text-slate-400">Insure this item (+5% Premium)</span>
                                </div>
                              </div>
                              <span className="text-xs font-bold text-slate-800">${(cartAddons.wifi * addonPrices.wifi).toFixed(2)}</span>
                            </div>
                          )}

                          {cartAddons.power > 0 && (
                            <div className="flex justify-between items-center border-b border-slate-200/60 pb-3">
                              <div className="flex items-center gap-3">
                                <input 
                                  type="checkbox" 
                                  checked={insuredItems.power}
                                  onChange={(e) => handleInsuredItemChange('power', e.target.checked)}
                                  className="w-4 h-4 rounded text-[#5e51fc] border-slate-300 focus:ring-[#5e51fc] cursor-pointer"
                                />
                                <div>
                                  <span className="text-xs font-bold text-slate-800 block">Extra Power Sockets (x{cartAddons.power})</span>
                                  <span className="text-[10px] text-slate-400">Insure this item (+5% Premium)</span>
                                </div>
                              </div>
                              <span className="text-xs font-bold text-slate-800">${(cartAddons.power * addonPrices.power).toFixed(2)}</span>
                            </div>
                          )}

                          {cartAddons.scanner > 0 && (
                            <div className="flex justify-between items-center border-b border-slate-200/60 pb-3">
                              <div className="flex items-center gap-3">
                                <input 
                                  type="checkbox" 
                                  checked={insuredItems.scanner}
                                  onChange={(e) => handleInsuredItemChange('scanner', e.target.checked)}
                                  className="w-4 h-4 rounded text-[#5e51fc] border-slate-300 focus:ring-[#5e51fc] cursor-pointer"
                                />
                                <div>
                                  <span className="text-xs font-bold text-slate-800 block">Badge Scanner Software (x{cartAddons.scanner})</span>
                                  <span className="text-[10px] text-slate-400">Insure this item (+5% Premium)</span>
                                </div>
                              </div>
                              <span className="text-xs font-bold text-slate-800">${(cartAddons.scanner * addonPrices.scanner).toFixed(2)}</span>
                            </div>
                          )}
                        </div>

                        {/* CALCULATION TRIGGER CONTROL */}
                        {eventConfig.viEnabled && (
                          <div className="flex flex-col md:flex-row gap-4 justify-between items-center p-5 bg-[#5e51fc]/5 border-2 border-dashed border-[#5e51fc]/20 rounded-2xl">
                            <div className="space-y-1 text-center md:text-left">
                              <h5 className="text-xs font-bold text-slate-800 flex items-center justify-center md:justify-start gap-1.5">
                                <i className="fa-solid fa-calculator text-[#5e51fc]"></i>
                                Ready to calculate protection quote?
                              </h5>
                              <p className="text-[11px] text-slate-500">
                                This will evaluate only the checked items above (Insurable Sum: <span className="font-semibold text-slate-700">${getInsurableSum().toFixed(2)}</span>).
                              </p>
                            </div>
                            <button 
                              onClick={handleCalculateQuote}
                              disabled={isQuoteCalculating}
                              className="bg-[#5e51fc] hover:bg-indigo-600 disabled:bg-slate-300 text-white font-bold py-2 px-5 rounded-full text-xs shadow-md transition flex items-center gap-2 whitespace-nowrap"
                            >
                              {isQuoteCalculating ? (
                                <>
                                  <div className="animate-spin h-3 w-3 border-2 border-white border-t-transparent rounded-full"></div>
                                  Calculating...
                                </>
                              ) : (
                                'Calculate Protection Quote'
                              )}
                            </button>
                          </div>
                        )}

                        {/* EMBEDDED OFFER SPECIFIC TO DETECTED QUOTES */}
                        {eventConfig.viEnabled && isQuoteReady && (
                          <div className="border-2 border-emerald-500 rounded-2xl overflow-hidden shadow-lg animate-in slide-in-from-bottom-2 duration-300">
                            <div className="bg-emerald-500/10 px-6 py-4 border-b border-emerald-500/20 flex justify-between items-center">
                              <div className="flex items-center gap-2">
                                <i className="fa-solid fa-shield-halved text-emerald-600 text-md"></i>
                                <h4 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider">Vertical Insure Protection</h4>
                              </div>
                              <span className="bg-emerald-500 text-white text-[8px] px-2 py-0.5 rounded font-bold uppercase">Quote Active</span>
                            </div>

                            <div className="p-6 bg-white space-y-4">
                              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div className="space-y-1">
                                  <h5 className="text-xs font-bold text-slate-900">Your registration protection is calculated and ready</h5>
                                  <p className="text-[11px] text-slate-500 leading-relaxed max-w-lg">
                                    Provides full cash reimbursement for selected items if traveling delays, sickness, or severe weather conditions force you to cancel.
                                  </p>
                                </div>

                                <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2 text-center min-w-[130px]">
                                  <p className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">Calculated Premium</p>
                                  <p className="text-lg font-black text-emerald-600">${calculatedPremium.toFixed(2)}</p>
                                  <p className="text-[8px] text-slate-500">5% of checked items</p>
                                </div>
                              </div>

                              {/* Toggle switch to add/remove from total */}
                              <div className="p-4 bg-emerald-50/20 rounded-xl border border-emerald-100 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <button 
                                    type="button"
                                    onClick={() => {
                                      setViOptIn(!viOptIn);
                                      addTerminalLog(`User Interaction: Toggled premium addition to grand total to: ${!viOptIn ? 'ENABLED' : 'DISABLED'}`);
                                    }}
                                    className={`w-9 h-5 rounded-full transition-all relative ${viOptIn ? 'bg-emerald-500' : 'bg-slate-300'}`}
                                  >
                                    <span className={`w-4 h-4 bg-white rounded-full absolute top-[2px] left-[2px] transition-transform ${viOptIn ? 'translate-x-4' : ''}`}></span>
                                  </button>
                                  <span className="text-xs font-extrabold text-slate-850">
                                    {viOptIn ? 'Add Protection premium charge to my Grand Total' : 'Protection Quote ready, toggle on to add'}
                                  </span>
                                </div>
                                <span className={`text-[9px] font-bold uppercase px-2.5 py-0.5 rounded ${viOptIn ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-slate-100 text-slate-400'}`}>
                                  {viOptIn ? 'Added to Total' : 'Excluded'}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Right: Costs Summary */}
                      <div className="space-y-4">
                        <div className="border border-slate-200 rounded-2xl p-6 bg-[#f8fafc] space-y-4 shadow-sm">
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide">Charge Summary</h4>
                          
                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between">
                              <span className="text-slate-500">Cart Subtotal</span>
                              <span className="font-bold text-slate-800">${cartSubtotal.toFixed(2)}</span>
                            </div>

                            {eventConfig.viEnabled && viOptIn && isQuoteReady && (
                              <div className="flex justify-between text-[#5e51fc] font-bold">
                                <span>Registration Insurance</span>
                                <span>+${calculatedPremium.toFixed(2)}</span>
                              </div>
                            )}

                            <div className="border-t border-slate-200 pt-3.5 flex justify-between text-sm font-black text-slate-900">
                              <span>Grand Total</span>
                              <span className="text-[#5e51fc]">${grandTotal.toFixed(2)}</span>
                            </div>
                          </div>
                        </div>

                        <button 
                          onClick={() => setExhibitorStep(6)}
                          disabled={cartSubtotal === 0}
                          className="w-full bg-[#5e51fc] hover:bg-indigo-600 disabled:bg-slate-300 text-white font-bold py-3 px-6 rounded-full text-xs uppercase tracking-wide shadow-md transition text-center block"
                        >
                          Proceed to Checkout
                        </button>
                      </div>

                    </div>
                  </div>
                )}

                {/* STEP 6: CHECKOUT WITH SPLIT ROUTING */}
                {exhibitorStep === 6 && (
                  <div className="space-y-6 pt-4 animate-in fade-in duration-150">
                    <div>
                      <h3 className="text-md font-extrabold text-[#0f172a]">Checkout & Process Split Payment</h3>
                      <p className="text-xs text-slate-400 mt-1">Review checkout and see how Vertical Insure split processing allocates premiums instantly.</p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      <div className="lg:col-span-2 space-y-4">
                        <div className="border border-slate-200 rounded-2xl p-6 bg-[#f8fafc] space-y-4">
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                            <i className="fa-solid fa-code-fork text-amber-500 animate-pulse"></i>
                            Stripe Gate Payment-Splitter Scheme (Under the Hood)
                          </h4>
                          
                          <p className="text-xs text-slate-500 leading-relaxed">
                            Your Stripe merchant infrastructure automatically diverts standard items and insurance premiums to separate bank target nodes on authorization.
                          </p>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2">
                            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1.5">
                              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                                <i className="fa-solid fa-user-tie text-[#5e51fc]"></i>
                                Event Admin Stripe Wallet
                              </span>
                              <p className="text-[10px] text-slate-400">Target ID: acct_1NJ2L38...</p>
                              <p className="text-lg font-black text-[#5e51fc] pt-1">${cartSubtotal.toFixed(2)}</p>
                            </div>

                            {eventConfig.viEnabled && viOptIn && isQuoteReady && (
                              <div className="bg-white p-4 rounded-xl border border-indigo-200 bg-indigo-50/10 space-y-1.5">
                                <span className="font-bold text-indigo-700 flex items-center gap-1.5">
                                  <i className="fa-solid fa-shield-halved text-[#5e51fc]"></i>
                                  Vertical Insure Wallet
                                </span>
                                <p className="text-[10px] text-slate-400">Target ID: acct_vi_982...</p>
                                <p className="text-lg font-black text-indigo-600 pt-1">${calculatedPremium.toFixed(2)}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Payment inputs */}
                      <div className="border border-slate-200 rounded-2xl p-6 bg-[#f8fafc] space-y-4">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide">Secure Credit Card</h4>

                        <div className="space-y-3">
                          <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-bold text-slate-500">Cardholder Name</label>
                            <input type="text" readonly value="Sarah Connor" className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 font-semibold focus:outline-none" />
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-bold text-slate-500">Card Number</label>
                            <input type="text" readonly value="4111 •••• •••• 1234" className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 font-semibold focus:outline-none" />
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="flex flex-col gap-1.5">
                              <label className="text-[10px] font-bold text-slate-500">Expiry</label>
                              <input type="text" readonly value="12/28" className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 font-semibold focus:outline-none" />
                            </div>
                            <div className="flex flex-col gap-1.5">
                              <label className="text-[10px] font-bold text-slate-500">CVC</label>
                              <input type="text" readonly value="382" className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 font-semibold focus:outline-none" />
                            </div>
                          </div>
                        </div>

                        <div className="border-t border-slate-200 pt-3.5 flex justify-between items-center text-xs font-black text-slate-900 mb-1">
                          <span>Total Charge:</span>
                          <span className="text-lg font-black text-[#5e51fc]">${grandTotal.toFixed(2)}</span>
                        </div>

                        <button 
                          onClick={submitPayment}
                          disabled={checkoutProcessing}
                          className="w-full bg-[#5e51fc] hover:bg-indigo-600 disabled:bg-slate-300 text-white font-bold py-3 px-6 rounded-full text-xs uppercase tracking-wider shadow transition flex items-center justify-center gap-2"
                        >
                          {checkoutProcessing ? (
                            <>
                              <div className="animate-spin h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full"></div>
                              Authorizing Split Transaction...
                            </>
                          ) : (
                            <>
                              <i className="fa-solid fa-lock mr-1"></i>
                              Pay & Complete Registration
                            </>
                          )}
                        </button>
                      </div>

                    </div>
                  </div>
                )}

                {/* STEP 7: REGISTRATION CONFIRMATION & POLICY BOUND RECEIPT */}
                {exhibitorStep === 7 && (
                  <div className="space-y-6 pt-4 text-center max-w-2xl mx-auto animate-in fade-in duration-300">
                    <div className="inline-flex bg-emerald-50 text-emerald-600 border border-emerald-100 p-4 rounded-full">
                      <i className="fa-solid fa-circle-check text-4xl"></i>
                    </div>
                    <div>
                      <h3 className="text-xl font-extrabold text-[#0f172a]">Registration Confirmed!</h3>
                      <p className="text-xs text-slate-400 mt-1">Thank you! Your company registration and booth location have been processed successfully.</p>
                    </div>

                    <div className="bg-[#f8fafc] border border-slate-200 rounded-2xl p-6 text-left text-xs space-y-4">
                      <div className="flex justify-between items-center border-b border-slate-200/60 pb-3">
                        <span className="text-slate-400 font-semibold uppercase tracking-wider">Registration Reference:</span>
                        <span className="font-extrabold text-slate-950 code-font">EG-839-BIOINNOVATIONS</span>
                      </div>

                      <div className="flex justify-between items-center border-b border-slate-200/60 pb-3">
                        <span className="text-slate-400 font-semibold uppercase tracking-wider">Booth Space Allocated:</span>
                        <span className="font-extrabold text-slate-850">{selectedBooth?.name || 'A10'}</span>
                      </div>

                      {eventConfig.viEnabled && viOptIn && isQuoteReady && policyBoundNum && (
                        <div className="bg-[#5e51fc]/5 border border-indigo-200 p-4 rounded-xl space-y-2">
                          <div className="flex justify-between items-center border-b border-indigo-100 pb-1.5">
                            <span className="text-[10px] font-bold text-[#5e51fc] flex items-center gap-1.5 uppercase">
                              <i className="fa-solid fa-shield-halved"></i>
                              Vertical Insure Bound Confirmation
                            </span>
                            <span className="bg-[#5e51fc] text-white text-[8px] font-bold uppercase px-1.5 py-0.5 rounded">Bound</span>
                          </div>
                          <div className="flex justify-between text-[11px] font-medium text-slate-700">
                            <span>Insurance Policy Number:</span>
                            <span className="font-bold text-slate-900 code-font">{policyBoundNum}</span>
                          </div>
                          <div className="flex justify-between text-[11px] font-medium text-slate-700">
                            <span>Covered Amount (Selected Items sum):</span>
                            <span className="font-bold text-slate-900">${getInsurableSum().toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-[11px] font-medium text-slate-700">
                            <span>Insurance Premium split directed to VI:</span>
                            <span className="font-bold text-indigo-600">${calculatedPremium.toFixed(2)}</span>
                          </div>
                          <p className="text-[10px] text-slate-400 leading-relaxed pt-1.5 border-t border-indigo-500/10">
                            * A policy summary booklet and compliance verification documents have been dispatched to <span className="font-semibold text-slate-700">{companyDetails.email || 'Sarah Connor'}</span>.
                          </p>
                        </div>
                      )}
                    </div>

                    <button 
                      onClick={resetExhibitorWizard}
                      className="bg-[#5e51fc] hover:bg-indigo-600 text-white font-bold px-7 py-3 rounded-full text-xs shadow-lg shadow-indigo-500/10 transition uppercase tracking-wide"
                    >
                      Register Another Company / Reset
                    </button>
                  </div>
                )}

              </div>

            </div>
          </div>
        )}
      </div>

      {/* FLOATING PERSISTENT LOGS AT THE BOTTOM (EXHIBITOR WORKSPACE DISCOVERABILITY) */}
      <footer className="h-44 bg-slate-950 border-t border-slate-800 flex flex-col flex-shrink-0 z-40">
        <div className="px-6 py-2.5 bg-slate-900/60 border-b border-slate-850 flex justify-between items-center">
          <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#5e51fc] animate-ping"></span>
            Live Sandbox API Trace Logger (Interactive Debug Console)
          </span>
          <button 
            onClick={() => setTerminalLogs([{ id: 1, time: new Date().toLocaleTimeString(), text: 'System: Logs cleared.', type: 'system' }])}
            className="text-[9px] hover:text-white text-slate-500 hover:bg-slate-800 px-2 py-0.5 rounded transition"
          >
            Clear Log
          </button>
        </div>

        <div className="flex-grow overflow-y-auto px-6 py-3 font-mono text-[10px] text-indigo-300 space-y-1 bg-slate-950">
          {terminalLogs.map(log => {
            let color = 'text-indigo-300';
            if (log.type === 'success') color = 'text-emerald-400';
            if (log.type === 'system') color = 'text-slate-500';
            if (log.type === 'error') color = 'text-rose-400';
            return (
              <div key={log.id} className="flex gap-2">
                <span className="text-slate-600">[{log.time}]</span>
                <span className={color}>{log.text}</span>
              </div>
            );
          })}
        </div>
      </footer>

    </div>
  );
}
