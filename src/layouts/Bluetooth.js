import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from 'react-router-dom';
import Footer from "../components/Footer";
// import LogoutButton from "../components/LogoutButton"; // Uncomment if needed
import { Link } from 'react-router-dom';
import GaugeChart from 'react-gauge-chart';

// --- Constants ---
const POLLING_INTERVAL_MS = 5000; // Increased polling interval (5 seconds) - STRONGLY RECOMMENDED
const GAUGE_ANIMATION_DURATION_MS = 500; // Animation duration (can be slower now)

const Bluetooth = () => {
  const [sensorData, setSensorData] = useState({
    nitrogen: "",
    potassium: "",
    phosphorus: "",
    timestamp: "",
  });

  // --- States (Keep as is) ---
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [dataFetched, setDataFetched] = useState(false);
  const [isPollingActive, setIsPollingActive] = useState(false);
  const [isStabilized, setIsStabilized] = useState(false);
  const intervalRef = useRef(null);

  // --- Gauge Config (Keep as is, using updated constant) ---
   const NITROGEN_MAX = 100;
   const POTASSIUM_MAX = 100;
   const PHOSPHORUS_MAX = 100;
   const gaugeContainerStyle = { width: '90%', maxWidth: '250px', margin: '0 auto' };
   const commonGaugeProps = {
     nrOfLevels: 20, arcsLength: [0.3, 0.4, 0.3], colors: ['#EA4228', '#F5CD19', '#5BE12C'],
     arcWidth: 0.3, needleColor: "#AAAAAA", needleBaseColor: "#FFFFFF", textColor: "#FFFFFF",
     animate: true, // Keep animation enabled for actual changes
     animDelay: 50,
     animateDuration: GAUGE_ANIMATION_DURATION_MS, // Use the constant
     hideText: false,
   };

  // --- Server & ThingSpeak Config (Keep as is) ---
  const SERVER_URL = process.env.REACT_APP_SERVER_URL || "https://your-server.com/api/npk-data";
  const THINGSPEAK_CHANNEL_ID = "2935549";
  const THINGSPEAK_API_KEY = "7OSI7I9M19Z5C7G9";
  const THINGSPEAK_BASE_URL = `https://api.thingspeak.com/channels/${THINGSPEAK_CHANNEL_ID}/feeds.json?api_key=${THINGSPEAK_API_KEY}&results=1`;


  // --- performFetch function --- MODIFIED ---
  const performFetch = async (isInitial = false) => {
      const cacheBuster = `&_=${new Date().getTime()}`;
      const fetchUrl = THINGSPEAK_BASE_URL + cacheBuster;

      // if (!isInitial) console.log("Polling ThingSpeak...");
      // else console.log("Fetching Initial Data...");

      try {
          const response = await fetch(fetchUrl, { method: 'GET' });

          if (!response.ok) {
              // ... (error handling for HTTP status remains the same)
              let errorDetails = `HTTP error! Status: ${response.status}`;
              if (response.status === 429) {
                  errorDetails += " - Rate Limit Exceeded!";
                  console.warn(`ThingSpeak Rate Limit Exceeded. Interval: ${POLLING_INTERVAL_MS}ms.`);
              } else {
                  try { const errorText = await response.text(); errorDetails += ` - ${errorText}`; } catch (e) {/* Ignore */}
              }
              throw new Error(errorDetails);
          }

          const data = await response.json();

          if (data.feeds && data.feeds.length > 0) {
              const latestData = data.feeds[0];
              const newTimestamp = latestData.created_at || new Date().toISOString();

              // Extract new potential values (defaulting to "0" string if null/missing)
              const newNStr = latestData.field1 || "0";
              const newPStr = latestData.field2 || "0";
              const newKStr = latestData.field3 || "0";

              // *** PARSE & COMPARE: Check if numeric values or timestamp have changed ***
              // Parse CURRENT state values (handle initial "" state returning NaN -> treat as different)
              const currentN = parseFloat(sensorData.nitrogen);
              const currentP = parseFloat(sensorData.phosphorus);
              const currentK = parseFloat(sensorData.potassium);

              // Parse NEW fetched values
              const newN = parseFloat(newNStr);
              const newP = parseFloat(newPStr);
              const newK = parseFloat(newKStr);

              // Check for invalid fetched data (NaN after parsing)
              if (isNaN(newN) || isNaN(newP) || isNaN(newK)) {
                  console.warn("Received non-numeric or invalid data field from ThingSpeak, skipping update:", latestData);
                   // Even if data is invalid, the fetch *succeeded* technically, so clear error
                   setError(null);
                   // Decide if stabilization should happen on invalid data - probably not.
                   // If it was already stable, keep it stable.
                  return false; // Indicate no valid update occurred
              }

              // Determine if there's a change
              // Compare numbers, ensuring NaN vs number comparison works correctly
              // A change occurs if the number is different OR if the old value wasn't a valid number (isNaN(currentX))
              const nChanged = (isNaN(currentN) && !isNaN(newN)) || (!isNaN(currentN) && currentN !== newN);
              const pChanged = (isNaN(currentP) && !isNaN(newP)) || (!isNaN(currentP) && currentP !== newP);
              const kChanged = (isNaN(currentK) && !isNaN(newK)) || (!isNaN(currentK) && currentK !== newK);
              const timestampChanged = newTimestamp !== sensorData.timestamp;

              // *** CONDITIONAL STATE UPDATE ***
              if (nChanged || pChanged || kChanged || timestampChanged) {
                  // console.log("Data changed, updating state:", { newNStr, newPStr, newKStr, newTimestamp }); // For debugging
                  const formattedData = {
                      nitrogen: newNStr,
                      phosphorus: newPStr,
                      potassium: newKStr,
                      timestamp: newTimestamp,
                  };
                  setSensorData(formattedData); // Update state only if changed

                  // Clear error and handle stabilization/initial fetch logic as before
                  setError(null);
                  if (isInitial) {
                      setDataFetched(true);
                      setShowSuccessModal(true);
                      // sendDataToServer(formattedData); // Optional
                  } else if (!isStabilized) {
                      console.log("First successful poll with data change/timestamp update. Stabilizing.");
                      setIsStabilized(true);
                  }
              } else {
                   // Data values and timestamp are identical to the current state
                   // console.log("Skipping state update, data unchanged."); // For debugging

                   // Even if data hasn't changed, the fetch was successful.
                   setError(null); // Clear any previous error state.

                   // If this is the *first* successful poll after initial fetch, mark as stabilized.
                   if (!isInitial && !isStabilized) {
                       console.log("First successful poll (data identical, timestamp same). Stabilizing.");
                       setIsStabilized(true);
                   }
              }
              return true; // Indicate fetch succeeded (even if state wasn't updated)

          } else {
              // No new data feed (handle as before)
              if (isInitial) throw new Error("No data feeds found in initial ThingSpeak channel response.");
              // Clear error if a previous poll failed but this one just returned empty
              setError(null);
              return false; // Indicate no new data found
          }
      } catch (error) {
          // ... (error handling remains the same, state is NOT reset here during polling errors)
          console.error(`Error during ${isInitial ? 'initial fetch' : 'polling'}:`, error);
          if (isInitial || !error.message.includes("Rate Limit")) {
              setError(`Data Update Failed: ${error.message}. Check console or try manual entry.`);
              setShowManualModal(true);
              setIsStabilized(false);
          }
          if (isInitial) {
              setDataFetched(false);
              setShowErrorModal(true);
              setSensorData({ nitrogen: "", potassium: "", phosphorus: "", timestamp: "" }); // Reset only on initial fail
          }
          return false; // Indicate failure
      }
  };

  // --- fetchDataFromThingSpeak (Initial Fetch Trigger) ---
  // No changes needed here
  const fetchDataFromThingSpeak = async () => {
      if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
      setIsPollingActive(false);
      setIsStabilized(false);
      setError(null);
      setShowManualModal(false);
      setIsLoading(true);
      const success = await performFetch(true);
      if (success) {
          setIsPollingActive(true);
      } else {
          setIsPollingActive(false);
      }
      setIsLoading(false);
  };

  // --- useEffect for Polling Loop ---
  // No changes needed here
  useEffect(() => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    if (isPollingActive) {
      console.log(`Starting polling loop (Interval: ${POLLING_INTERVAL_MS}ms)...`);
      intervalRef.current = setInterval(() => { performFetch(false); }, POLLING_INTERVAL_MS);
    } else {
      console.log("Polling is inactive.");
    }
    return () => {
      if (intervalRef.current) { console.log("Clearing polling interval."); clearInterval(intervalRef.current); intervalRef.current = null; }
    };
  }, [isPollingActive]);

  // --- Send data to server (Keep as is) ---
  const sendDataToServer = async (sensorDataToSend) => { /* ... */ };

  // --- Navigation handlers (Keep as is) ---
   const navigate = useNavigate();
   const stopPollingAndClearInterval = () => {
       if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; console.log("Polling stopped."); }
       setIsPollingActive(false); setIsStabilized(false);
   }
   const handlerec = () => {
     stopPollingAndClearInterval();
     if (dataFetched && sensorData.timestamp) { navigate('/Climate', { state: { sensorData } }); }
     else { setError("Cannot proceed without valid initial sensor data."); }
   };
   const handlemanual = () => { stopPollingAndClearInterval(); navigate('/WeatherSoil'); };

  // --- Gauge value calculations (Keep as is) ---
  // getGaugeValue already handles parsing robustly for display
  const getGaugeValue = (valueStr, max) => {
      const trimmedStr = String(valueStr).trim();
      const num = parseFloat(trimmedStr);
      if (isNaN(num) || !isFinite(num)) { return 0; }
      return Math.max(0, Math.min(num, max));
   };
  const nitrogenValue = getGaugeValue(sensorData.nitrogen, NITROGEN_MAX);
  const phosphorusValue = getGaugeValue(sensorData.phosphorus, PHOSPHORUS_MAX);
  const potassiumValue = getGaugeValue(sensorData.potassium, POTASSIUM_MAX);
  const nitrogenPercent = NITROGEN_MAX > 0 ? nitrogenValue / NITROGEN_MAX : 0;
  const phosphorusPercent = PHOSPHORUS_MAX > 0 ? phosphorusValue / PHOSPHORUS_MAX : 0;
  const potassiumPercent = POTASSIUM_MAX > 0 ? potassiumValue / POTASSIUM_MAX : 0;

  // --- Component Rendering (No changes needed in JSX structure) ---
  return (
    <div className="min-h-screen flex flex-col bg-gray-900">
      {/* Nav Bar */}
      <nav className="bg-green-700 w-screen fixed text-black p-4 shadow-lg bg-gradient-to-b h-24 from-green-700 to-gray-200 z-10">
          {/* ... Nav content ... */}
        <div className="container mx-auto flex justify-between items-center h-full px-4">
          <h1 className="text-2xl font-bold">CropAdvisor</h1>
          <ul className="flex space-x-6 items-center">
            <li><Link to="/home" className="hover:underline">Home</Link></li>
            <li><a href="#contact" className="hover:underline">Contact</a></li>
          </ul>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-grow text-white flex flex-col items-center p-6 pt-28 w-full">
         <h1 className="text-3xl font-normal mt-11 mb-6 text-center">NPK Sensor Data Interface</h1>

         {/* Instructions and Fetch Button */}
         <div className="w-full mb-8 max-w-lg bg-gray-800 p-6 rounded-lg shadow-lg">
              {/* ... Instructions ... */}
            <h2 className="text-xl font-semibold text-amber-400 mb-4 text-center">Live Sensor Data Fetching</h2>
            <p className="text-gray-300 text-center mb-6">
                Click to fetch initial readings. Gauges auto-update only when values change. 'Proceed' appears after stabilization.
            </p>
            <div className="flex justify-center">
                <button className=" bg-sky-600 rounded-lg w-56 h-8" onClick={fetchDataFromThingSpeak} disabled={isLoading || isPollingActive} /* ... className logic ... */ >
                    {isLoading ? "Fetching..." : (isPollingActive ? "Live Updates Active" : "Fetch Sensor Data")}
                </button>
            </div>
            {/* Polling Status */}
            {isPollingActive && !isLoading && (
                <p className="text-center text-sm text-cyan-400 mt-4">
                    Auto-checking every {POLLING_INTERVAL_MS / 1000}s...
                    {/* {POLLING_INTERVAL_MS < 15000 && <span className="text-yellow-500"> (Warning: High Frequency)</span>} */}
                </p>
            )}
         </div>

         {/* Loading Indicator */}
         {isLoading && ( /* ... Loading JSX ... */ <div className="text-center my-4"> <p className="text-yellow-400 text-lg">Fetching initial data...</p> <div className="mt-2 inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em]" role="status"> <span className="sr-only">Loading...</span></div> </div> )}

         {/* Display Gauges & Table SECTION */}
         {dataFetched && (
             <div className="w-full max-w-5xl bg-gray-800 p-6 md:p-8 rounded-lg shadow-lg mt-6 mb-6">
                 {/* ... Section Title, Timestamp ... */}
                <h2 className="text-2xl font-semibold mb-8 text-center text-green-400">Live Sensor Readings</h2>
                <p className="text-center text-sm text-gray-400 mb-6 -mt-4">
                    Last Reading: {sensorData.timestamp ? new Date(sensorData.timestamp).toLocaleString() : 'N/A'}
                </p>

                 {/* Gauge Grid - Passing props as before */}
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-8 mb-8 items-start justify-items-center">
                     {/* Nitrogen */}
                     <div className="text-center w-full flex flex-col items-center px-2"> <h3 className="text-lg font-semibold mb-3">Nitrogen (N)</h3> <div style={gaugeContainerStyle}> <GaugeChart id="gauge-nitrogen" {...commonGaugeProps} percent={nitrogenPercent} formatTextValue={() => `${nitrogenValue.toFixed(1)} kg/ha`} /> </div> <p className="text-xs text-gray-400 mt-2">Range: 0 - {NITROGEN_MAX} kg/ha</p> </div>
                     {/* Phosphorus */}
                     <div className="text-center w-full flex flex-col items-center px-2"> <h3 className="text-lg font-semibold mb-3">Phosphorus (P)</h3> <div style={gaugeContainerStyle}> <GaugeChart id="gauge-phosphorus" {...commonGaugeProps} percent={phosphorusPercent} formatTextValue={() => `${phosphorusValue.toFixed(1)} kg/ha`} /> </div> <p className="text-xs text-gray-400 mt-2">Range: 0 - {PHOSPHORUS_MAX} kg/ha</p> </div>
                     {/* Potassium */}
                     <div className="text-center w-full flex flex-col items-center px-2"> <h3 className="text-lg font-semibold mb-3">Potassium (K)</h3> <div style={gaugeContainerStyle}> <GaugeChart id="gauge-potassium" {...commonGaugeProps} percent={potassiumPercent} formatTextValue={() => `${potassiumValue.toFixed(1)} kg/ha`} /> </div> <p className="text-xs text-gray-400 mt-2">Range: 0 - {POTASSIUM_MAX} kg/ha</p> </div>
                 </div>

                 {/* Data Summary Table - Using calculated values as before */}
                 <div className="mt-8 overflow-x-auto">
                      {/* ... Table Structure ... */}
                      <h3 className="text-xl font-semibold mb-4 text-center text-gray-300">Data Summary</h3>
                      <table className="w-full sm:w-auto border-collapse border border-gray-700 mx-auto max-w-md bg-gray-700 rounded">
                         <thead> <tr className="bg-gray-600"> <th className="border border-gray-500 p-2 text-left font-semibold">Nutrient</th> <th className="border border-gray-500 p-2 text-right font-semibold">Level</th> <th className="border border-gray-500 p-2 text-right font-semibold">Unit</th> </tr></thead>
                         <tbody>
                            <tr><td className="border border-gray-500 p-2">Nitrogen (N)</td><td className="border border-gray-500 p-2 text-right">{nitrogenValue.toFixed(1)}</td><td className="border border-gray-500 p-2 text-right">kg/ha</td></tr>
                            <tr><td className="border border-gray-500 p-2">Phosphorus (P)</td><td className="border border-gray-500 p-2 text-right">{phosphorusValue.toFixed(1)}</td><td className="border border-gray-500 p-2 text-right">mg/kg</td></tr>
                            <tr><td className="border border-gray-500 p-2">Potassium (K)</td><td className="border border-gray-500 p-2 text-right">{potassiumValue.toFixed(1)}</td><td className="border border-gray-500 p-2 text-right">mg/kg</td></tr>
                            <tr className="bg-gray-600"><td className="border border-gray-500 p-2 text-xs text-gray-400" colSpan="3">Recorded At: {sensorData.timestamp ? new Date(sensorData.timestamp).toLocaleString() : 'N/A'}</td></tr>
                          </tbody>
                      </table>
                 </div>

                 {/* Proceed Button Logic (Keep as is) */}
                 {isStabilized && !error && (
                    <div className="mt-10 text-center">
                        <p className="text-sm text-green-400 mb-3">Readings stabilized. Proceed when ready.</p>
                        <button onClick={handlerec} className={`px-8 py-3 text-white rounded-lg font-semibold transition duration-300 ease-in-out bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50`} > Proceed with this Data </button>
                    </div>
                 )}
                 {/* Indicate waiting */}
                 {dataFetched && isPollingActive && !isStabilized && !error && (
                    <div className="mt-10 text-center"> <p className="text-sm text-yellow-400">Waiting for first live update & stabilization...</p> </div>
                 )}
            </div>
         )}

        {/* Error Message Display */}
        {!isLoading && error && ( /* ... Error JSX ... */ <div className="w-full max-w-lg bg-red-900 border border-red-600 text-red-100 p-4 rounded-lg shadow-lg mt-6 mb-4 text-center"><h3 className="font-semibold text-lg mb-2">⚠ Data Update Error</h3><p className="text-sm">{error}</p></div> )}

        {/* Manual Entry Section */}
        {showManualModal && !isLoading && ( /* ... Manual entry JSX ... */ <div className="w-full max-w-lg bg-gray-800 p-6 rounded-lg shadow-lg mt-6"><div className="w-full bg-orange-100 border border-orange-400 p-4 rounded-lg shadow-inner mb-6 text-gray-900"><h2 className="text-xl font-semibold text-orange-800 mb-2 text-center">Manual Data Entry Option</h2><p className="text-orange-700 text-center mb-4">Automatic data fetching encountered an issue. Proceed with manual entry?</p><div className="flex justify-center"><button onClick={handlemanual} className="px-6 py-3 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700 transition duration-300 ease-in-out">Enter Data Manually</button></div></div></div> )}

      </main>

      {/* Footer */}
      <Footer />

      {/* Modals (Keep as is) */}
      {showErrorModal && ( /* ... Error Modal JSX ... */ <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-70 z-50 p-4"><div className="bg-white p-6 rounded-lg shadow-xl text-black max-w-sm text-center"><div className="text-red-500 mb-3">{/* Icon */}</div><h2 className="text-xl font-bold text-red-600 mb-3">Initial Fetch Error!</h2><p className="text-gray-700 mb-5">{error || "Failed to fetch initial NPK data."}</p><button onClick={() => { setShowErrorModal(false); setError(null); }} className="mt-4 px-6 py-2 bg-red-500 text-white rounded hover:bg-red-600">Close</button></div></div> )}
      {showSuccessModal && ( /* ... Success Modal JSX ... */ <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-70 z-50 p-4"><div className="bg-white p-6 rounded-lg shadow-xl text-black max-w-sm text-center"><div className="text-green-500 mb-3">{/* Icon */}</div><h2 className="text-xl font-bold text-green-600 mb-3">Success!</h2><p className="text-gray-700 mb-5">Initial data fetched. Starting live updates...</p><button onClick={() => setShowSuccessModal(false)} className="mt-4 px-6 py-2 bg-green-500 text-white rounded hover:bg-green-600">OK</button></div></div> )}

    </div>
  );
};

export default Bluetooth;