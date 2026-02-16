import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from 'react-router-dom';
import Footer from "../components/Footer";       // Assuming component exists
// import LogoutButton from "../components/LogoutButton"; // Assuming component exists (optional)
import { Link } from 'react-router-dom';
import GaugeChart from 'react-gauge-chart';

// --- Loading Modal Component Definition (Embedded - Keep As Is) ---
const LoadingModal = ({ isOpen, message = "Loading..." }) => {
  if (!isOpen) return null;
  const modalStyles = `
    .modal-overlay-embedded-fertilizer { position: fixed; z-index: 1050; left: 0; top: 0; width: 100%; height: 100%; overflow: auto; background-color: rgba(0, 0, 0, 0.7); display: flex; justify-content: center; align-items: center; backdrop-filter: blur(5px); }
    .modal-content-embedded-fertilizer { background-color: #ffffff; color: #333; margin: auto; padding: 30px 50px; border: 1px solid #bbb; width: 85%; max-width: 380px; text-align: center; border-radius: 12px; box-shadow: 0 8px 25px rgba(0,0,0,0.4); }
    .modal-content-embedded-fertilizer p { margin-bottom: 30px; font-size: 1.25em; font-weight: 500; line-height: 1.4; }
    .spinner-embedded-fertilizer { border: 6px solid #f0f0f0; border-top: 6px solid #4CAF50; border-radius: 50%; width: 50px; height: 50px; animation: spin-embedded-fertilizer 1.1s linear infinite; margin: 0 auto; }
    @keyframes spin-embedded-fertilizer { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
  `;
  return (
    <> <style>{modalStyles}</style> <div className="modal-overlay-embedded-fertilizer"> <div className="modal-content-embedded-fertilizer"> <p>{message}</p> <div className="spinner-embedded-fertilizer"></div> </div> </div> </>
  );
};
// --- End of Embedded Loading Modal Definition ---

// --- Constants ---
const POLLING_INTERVAL_MS = 5000; // Recommended: >= 5000ms (5 seconds)
const GAUGE_ANIMATION_DURATION_MS = 500; // Animation duration

const FBluetooth = () => {
  // --- State Variables ---
  const [sensorData, setSensorData] = useState({ nitrogen: "", potassium: "", phosphorus: "", timestamp: "" });
  const location = useLocation();
  const navigate = useNavigate();
  const selectedCrop = location.state?.selectedCrop;

  const [isLoading, setIsLoading] = useState(false); // For initial ThingSpeak fetch button
  const [isSendingToServer, setIsSendingToServer] = useState(false); // For recommendation server request AND MODAL
  const [error, setError] = useState(null); // For ThingSpeak fetch errors
  const [serverError, setServerError] = useState(null); // For Recommendation server errors
  const [showSuccessModal, setShowSuccessModal] = useState(false); // Popup for initial fetch success
  const [showErrorModal, setShowErrorModal] = useState(false); // Popup for errors (generic)
  const [showManualModal, setShowManualModal] = useState(false); // Option on fetch error
  const [dataFetched, setDataFetched] = useState(false); // Tracks if initial fetch was successful
  const [isPollingActive, setIsPollingActive] = useState(false); // Controls the polling interval loop
  const [isStabilized, setIsStabilized] = useState(false); // Controls Proceed button visibility
  const intervalRef = useRef(null); // Stores the interval ID for cleanup

  // --- Gauge Constants & Styles ---
  // Adjusted MAX values based on your original FBluetooth code
  const NITROGEN_MAX = 200;
  const POTASSIUM_MAX = 400;
  const PHOSPHORUS_MAX = 100;
  const gaugeContainerStyle = { width: '90%', maxWidth: '250px', margin: '0 auto' };
  const commonGaugeProps = {
      nrOfLevels: 20,
      arcsLength: [0.3, 0.4, 0.3],
      colors: ['#EA4228', '#F5CD19', '#5BE12C'],
      arcWidth: 0.3,
      needleColor: "#AAAAAA",
      needleBaseColor: "#FFFFFF",
      textColor: "#FFFFFF",
      animate: true,
      animateDuration: GAUGE_ANIMATION_DURATION_MS, // Use constant
      animDelay: 50,
      hideText: false
  };

  // --- API Configuration ---
  const THINGSPEAK_CHANNEL_ID = "2935549"; // Replace if different
  const THINGSPEAK_API_KEY = "7OSI7I9M19Z5C7G9"; // Replace with your READ API Key
  const THINGSPEAK_BASE_URL = `https://api.thingspeak.com/channels/${THINGSPEAK_CHANNEL_ID}/feeds.json?api_key=${THINGSPEAK_API_KEY}&results=1`;
  const BACKEND_RECOMMENDATION_URL = process.env.REACT_APP_FERTILIZER_URL || 'https://kibalamaa.pythonanywhere.com/fertilizer'; // Your recommendation backend

  // --- Fetch ThingSpeak Data (with Conditional Update) ---
  const performFetchAndUpdateState = async (isInitial = false) => {
    setError(null); // Clear previous ThingSpeak specific error at the start

    const cacheBuster = `&_=${new Date().getTime()}`;
    const fetchUrl = THINGSPEAK_BASE_URL + cacheBuster;

    if (isInitial) console.log("Fetching Initial Data from ThingSpeak...", fetchUrl);
    // else console.log("Polling ThingSpeak...");

    try {
      const response = await fetch(fetchUrl);
      if (!response.ok) {
          let errorDetails = `HTTP error! Status: ${response.status}`;
          if (response.status === 429) {
              errorDetails += " - ThingSpeak Rate Limit Exceeded!";
              console.warn(`ThingSpeak Rate Limit Exceeded. Interval: ${POLLING_INTERVAL_MS}ms.`);
          } else {
              try { const errorText = await response.text(); errorDetails += ` - ${errorText}`; } catch (e) { /* Ignore */ }
          }
          throw new Error(errorDetails);
      }

      const data = await response.json();

      if (data.feeds && data.feeds.length > 0) {
        const latestData = data.feeds[0];
        const newTimestamp = latestData.created_at || new Date().toISOString();

        // Extract new potential values (defaulting to "0" string if null/missing)
        // *** VERIFY field mapping matches your ThingSpeak setup ***
        const newNStr = latestData.field1 || "0";
        const newPStr = latestData.field2 || "0"; // Phosphorus
        const newKStr = latestData.field3 || "0"; // Potassium

        // --- Conditional State Update Logic ---
        // Parse CURRENT state values
        const currentN = parseFloat(sensorData.nitrogen);
        const currentP = parseFloat(sensorData.phosphorus);
        const currentK = parseFloat(sensorData.potassium);

        // Parse NEW fetched values
        const newN = parseFloat(newNStr);
        const newP = parseFloat(newPStr);
        const newK = parseFloat(newKStr);

        // Check if any fetched value is invalid (NaN)
        if (isNaN(newN) || isNaN(newP) || isNaN(newK)) {
          console.warn("Received non-numeric data from ThingSpeak, skipping update:", latestData);
          // Don't set error here, just skip update. Clear potential previous fetch error.
           setError(null);
          return false; // Indicate no valid update occurred
        }

        // Determine if numeric values or timestamp have changed
        const nChanged = (isNaN(currentN) && !isNaN(newN)) || (!isNaN(currentN) && currentN !== newN);
        const pChanged = (isNaN(currentP) && !isNaN(newP)) || (!isNaN(currentP) && currentP !== newP);
        const kChanged = (isNaN(currentK) && !isNaN(newK)) || (!isNaN(currentK) && currentK !== newK);
        const timestampChanged = newTimestamp !== sensorData.timestamp;

        // Update state ONLY if data has actually changed
        if (nChanged || pChanged || kChanged || timestampChanged) {
          // console.log("ThingSpeak data changed, updating state:", { newNStr, newPStr, newKStr, newTimestamp }); // Debug log
          const formattedData = {
            nitrogen: newNStr,
            phosphorus: newPStr,
            potassium: newKStr,
            timestamp: newTimestamp,
          };
          setSensorData(formattedData); // Update state -> Triggers re-render

          setError(null); // Clear any previous ThingSpeak error on successful update
          if (isInitial) {
            setDataFetched(true);
            setShowSuccessModal(true);
            // sendDataToServerForLogging(formattedData); // Optional logging
          } else if (!isStabilized) {
            console.log("First successful poll with data change. Stabilizing.");
            setIsStabilized(true);
          }
        } else {
          // Data values and timestamp are identical
          // console.log("Skipping state update, ThingSpeak data unchanged."); // Debug log
          setError(null); // Still clear previous error state if fetch was successful

          // Stabilize even if data hasn't changed on the first successful poll
          if (!isInitial && !isStabilized) {
            console.log("First successful poll (data identical). Stabilizing.");
            setIsStabilized(true);
          }
        }
        return true; // Indicate fetch/check succeeded

      } else {
        // No data feeds found
        if (isInitial) throw new Error("No data feeds found in initial ThingSpeak response.");
        // console.warn("No data feeds found during poll.");
        setError(null); // Clear potential previous errors
         // Stabilize even if the first poll returns no data
         if (!isInitial && !isStabilized) {
             console.log("First successful poll (no data feed found). Stabilizing.");
             setIsStabilized(true);
         }
        return false; // Indicate no *new* data found
      }
    } catch (fetchError) {
      console.error(`ThingSpeak Error (${isInitial ? 'Initial Fetch' : 'Polling'}):`, fetchError);
      // Set the specific ThingSpeak error state
      setError(`ThingSpeak Data Update Failed: ${fetchError.message}.`);
      setShowManualModal(true); // Offer manual entry on significant failure
      setIsStabilized(false); // Not stable if fetch fails

      if (isInitial) {
        // Reset state ONLY if the *initial* fetch fails
        setDataFetched(false);
        setShowErrorModal(true); // Show generic error modal
        setSensorData({ nitrogen: "", potassium: "", phosphorus: "", timestamp: "" });
      }
      // Do NOT reset sensorData during polling errors
      return false; // Indicate failure
    }
  };

  // --- Initiate ThingSpeak Fetching/Polling ---
  const fetchDataFromThingSpeak = async () => {
    // Clear previous interval if any, reset states
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    setIsPollingActive(false);
    setIsStabilized(false);
    setError(null); // Clear ThingSpeak error
    setServerError(null); // Clear Server error
    setShowManualModal(false);
    // Don't reset sensorData here

    setIsLoading(true); // Show loading indicator for the button click
    const success = await performFetchAndUpdateState(true); // Call fetch logic, marked as initial
    setIsLoading(false); // Hide loading indicator

    if (success) {
      setIsPollingActive(true); // Trigger the useEffect to start the polling interval
    } else {
      setIsPollingActive(false); // Ensure polling doesn't start if initial fetch failed
      // Error state/modals handled within performFetch
    }
  };

  // --- Polling Effect ---
  useEffect(() => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    if (isPollingActive) {
      console.log(`Starting ThingSpeak polling (Interval: ${POLLING_INTERVAL_MS}ms)...`);
      intervalRef.current = setInterval(() => { performFetchAndUpdateState(false); }, POLLING_INTERVAL_MS);
    } else {
      console.log("ThingSpeak polling stopped.");
    }
    return () => {
      if (intervalRef.current) { console.log("Clearing polling interval on cleanup."); clearInterval(intervalRef.current); intervalRef.current = null; }
    };
  }, [isPollingActive]); // Dependency array is correct

  // --- Helper: Stop Polling ---
   const stopPollingAndClearInterval = () => {
     if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; console.log("Polling stopped manually."); }
     setIsPollingActive(false);
     // Keep isStabilized as is unless explicitly reset elsewhere (like on new fetch)
   };


  // --- Send Data FOR LOGGING (Optional - Keep As Is) ---
  const sendDataToServerForLogging = async (dataToSend) => { console.log("Log Data:", dataToSend); };

  // --- Send Data FOR RECOMMENDATION (Controls Modal - Keep As Is) ---
  const sendDataToServer = async () => {
    if (!dataFetched || !selectedCrop || selectedCrop === "Unknown Crop") {
      setServerError("Cannot get recommendation: Missing sensor data or selected crop.");
      setShowErrorModal(true); return null;
    }
    if (!isStabilized) { // Add check for stabilization before sending
        setServerError("Cannot get recommendation: Sensor data not yet stabilized.");
        setShowErrorModal(true); return null;
    }

    setIsSendingToServer(true); // Show loading modal
    setServerError(null); // Clear previous server error

    const nitrogenValue = getGaugeValue(sensorData.nitrogen, NITROGEN_MAX);
    const phosphorusValue = getGaugeValue(sensorData.phosphorus, PHOSPHORUS_MAX);
    const potassiumValue = getGaugeValue(sensorData.potassium, POTASSIUM_MAX);

    const dataArray = [nitrogenValue, phosphorusValue, potassiumValue];
    const payload = { 'features': dataArray, 'crop': selectedCrop };

    console.log("Sending for recommendation:", BACKEND_RECOMMENDATION_URL, JSON.stringify(payload));

    try {
      const response = await fetch(BACKEND_RECOMMENDATION_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const responseText = await response.text(); // Read as text first
      if (!response.ok) {
          // Try to parse JSON error if possible, otherwise use text
          let detail = responseText;
          try {
              const jsonError = JSON.parse(responseText);
              detail = jsonError.error || jsonError.message || JSON.stringify(jsonError);
          } catch (e) { /* Ignore if not JSON */ }
          throw new Error(`Server error! Status: ${response.status}. Detail: ${detail}`);
      }
      console.log("Recommendation response:", responseText);
      // Assume successful response is the recommendation string
      return responseText.trim();
    } catch (error) {
      console.error("Recommendation server error:", error);
      setServerError(error.message || "Error contacting recommendation server.");
      setShowErrorModal(true); // Show generic error modal
      return null;
    } finally {
      setIsSendingToServer(false); // Hide loading modal
    }
  };

  // --- Proceed Button Handler (Get Recommendation) ---
  const handlerec = async () => {
    stopPollingAndClearInterval(); // Stop polling when proceeding

    // Check conditions before attempting to send
    if (!isStabilized) { console.log("Proceed blocked: Not stabilized."); return; }
    if (isSendingToServer) { console.log("Proceed blocked: Already sending."); return; }
    if (isLoading) { console.log("Proceed blocked: Initial fetch loading."); return; } // Should be unlikely here but safe check

    const serverResponse = await sendDataToServer(); // This now controls the modal

    if (serverResponse !== null && typeof serverResponse === 'string') {
      console.log("Navigating to Fertilizer page with recommendation...");
      navigate('/Fertilizer', { state: { recommendationTextResponse: serverResponse, sensorData: sensorData, selectedCrop: selectedCrop } });
    } else {
      console.log("Navigation cancelled due to null/invalid recommendation response.");
      // Error modals are shown within sendDataToServer if needed
    }
  };

  // --- Manual Entry Navigation ---
  const handlemanual = () => {
    stopPollingAndClearInterval(); // Stop polling
    navigate('/FertilizerForm', { state: { selectedCrop } }); // Pass crop to manual form
  };

  // --- Effect to Log Crop (Keep As Is) ---
  useEffect(() => { console.log("Selected Crop:", selectedCrop || "None selected"); }, [selectedCrop]);

  // --- Gauge Value Calculation Helper (Keep As Is) ---
  const getGaugeValue = (valueStr, max) => {
    const trimmedStr = String(valueStr).trim();
    const num = parseFloat(trimmedStr);
    if (isNaN(num) || !isFinite(num)) return 0;
    return Math.max(0, Math.min(num, max));
  };
  const nitrogenValue = getGaugeValue(sensorData.nitrogen, NITROGEN_MAX);
  const phosphorusValue = getGaugeValue(sensorData.phosphorus, PHOSPHORUS_MAX);
  const potassiumValue = getGaugeValue(sensorData.potassium, POTASSIUM_MAX);
  const nitrogenPercent = NITROGEN_MAX > 0 ? nitrogenValue / NITROGEN_MAX : 0;
  const phosphorusPercent = PHOSPHORUS_MAX > 0 ? phosphorusValue / PHOSPHORUS_MAX : 0;
  const potassiumPercent = POTASSIUM_MAX > 0 ? potassiumValue / POTASSIUM_MAX : 0;


  // --- JSX Rendering ( Largely Unchanged - Ensure button states and conditional renders use the correct state variables) ---
  return (
    <div className="min-h-screen flex flex-col bg-gray-900 text-white"> {/* Added default text color */}
      {/* Navigation Bar */}
      <nav className="bg-green-700 w-full fixed text-black p-4 shadow-lg bg-gradient-to-b h-24 from-green-700 to-gray-200 z-20">
         <div className="container mx-auto flex justify-between items-center h-full px-4">
          <h1 className="text-2xl font-bold">CropAdvisor</h1>
           <div className="flex items-center space-x-6">
              <ul className="flex space-x-6 items-center">
                <li><Link to="/home" className="hover:underline">Home</Link></li>
                <li><a href="#contact" className="hover:underline mr-5">Contact</a></li>
              </ul>
              {/* Optional: <LogoutButton /> */}
           </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-grow flex flex-col items-center p-6 pt-28 md:pt-32 w-full">
        <h2 className="text-3xl font-normal mb-2 text-center">SOIL ANALYSIS FOR <span className="text-amber-400">{selectedCrop || '(Select Crop First)'}</span></h2>
        <h1 className="text-2xl font-normal mb-6 text-center text-gray-400">(NPK Sensor Data)</h1>

        {/* Fetch Section */}
        <div className="w-full mb-8 max-w-lg bg-gray-800 p-6 rounded-lg shadow-lg">
            <h2 className="text-xl font-semibold text-amber-400 mb-4 text-center">Fetch Live Sensor Data</h2>
           <p className="text-gray-300 text-center mb-6">
             Click below to fetch initial readings via ThingSpeak. Gauges update only when values change.
           </p>
           <div className="flex justify-center">
              {/* Fetch ThingSpeak Data Button */}
              <button
                onClick={fetchDataFromThingSpeak}
                disabled={isLoading || isPollingActive} // Disable if fetching initial OR if polling active
                className={`px-8 py-3 text-white rounded-lg shadow-md transition-colors duration-150 ${
                  isLoading ? 'bg-gray-500 cursor-not-allowed animate-pulse' : isPollingActive ? 'bg-gray-600 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50'
                }`}
                 title={isPollingActive ? "Live updates running..." : "Fetch initial data"}
              >
                {isLoading ? 'Fetching...' : (isPollingActive ? "Live Updates Active" : 'Fetch Sensor Data')}
              </button>
           </div>
           {/* Polling Status Indicator */}
           {isPollingActive && !isLoading && (
              <p className="text-center text-sm text-cyan-400 mt-4">
                  Auto-checking every {POLLING_INTERVAL_MS / 1000}s...
                   {POLLING_INTERVAL_MS < 15000 && <span className="text-yellow-500"> </span>}
              </p>
           )}
        </div>

         {/* Initial Loading Indicator (Only for button click) */}
         {isLoading && (
           <div className="text-center my-4">
             <p className="text-yellow-400 text-lg">Fetching initial data...</p>
             <div className="mt-2 inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em]" role="status">
               <span className="sr-only">Loading...</span>
             </div>
           </div>
         )}


        {/* Gauge and Table Display Section (Show only if initial fetch succeeded) */}
        {dataFetched && (
          <div className="w-full max-w-5xl bg-gray-800 p-6 md:p-8 rounded-lg shadow-lg mt-6 mb-6">
            <h2 className="text-2xl font-semibold mb-8 text-center text-green-400">Live Sensor Readings</h2>
             <p className="text-center text-sm text-gray-400 mb-6 -mt-4">
                Last Reading Recorded: {sensorData.timestamp ? new Date(sensorData.timestamp).toLocaleString() : 'N/A'}
            </p>
            {/* Gauge Container */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-8 mb-10 items-start justify-items-center">
              {/* Nitrogen Gauge */}
              <div className="text-center w-full flex flex-col items-center px-2"> <h3 className="text-lg font-semibold mb-3">Nitrogen (N)</h3> <div style={gaugeContainerStyle}> <GaugeChart id="gauge-nitrogen-f" {...commonGaugeProps} percent={nitrogenPercent} formatTextValue={() => `${nitrogenValue.toFixed(1)} kg/ha`} /> </div> <p className="text-xs text-gray-400 mt-2">Range: 0 - {NITROGEN_MAX} kg/ha</p> </div>
              {/* Phosphorus Gauge */}
              <div className="text-center w-full flex flex-col items-center px-2"> <h3 className="text-lg font-semibold mb-3">Phosphorus (P)</h3> <div style={gaugeContainerStyle}> <GaugeChart id="gauge-phosphorus-f" {...commonGaugeProps} percent={phosphorusPercent} formatTextValue={() => `${phosphorusValue.toFixed(1)} kg/ha`} /> </div> <p className="text-xs text-gray-400 mt-2">Range: 0 - {PHOSPHORUS_MAX} kg/ha</p> </div>
              {/* Potassium Gauge */}
              <div className="text-center w-full flex flex-col items-center px-2"> <h3 className="text-lg font-semibold mb-3">Potassium (K)</h3> <div style={gaugeContainerStyle}> <GaugeChart id="gauge-potassium-f" {...commonGaugeProps} percent={potassiumPercent} formatTextValue={() => `${potassiumValue.toFixed(1)} kg/ha`} /> </div> <p className="text-xs text-gray-400 mt-2">Range: 0 - {POTASSIUM_MAX} kg/ha</p> </div>
            </div>
             {/* Data Summary Table */}
             <div className="mt-4 mb-8 overflow-x-auto">
                <h3 className="text-xl font-semibold mb-4 text-center text-gray-300">Data Summary</h3>
                <table className="w-full sm:w-auto border-collapse border border-gray-700 mx-auto max-w-md bg-gray-700 rounded">
                    <thead> <tr className="bg-gray-600"> <th className="border border-gray-500 p-2 text-left font-semibold">Nutrient</th> <th className="border border-gray-500 p-2 text-right font-semibold">Level</th> <th className="border border-gray-500 p-2 text-right font-semibold">Unit</th> </tr></thead>
                    <tbody>
                        <tr><td className="border border-gray-500 p-2">Nitrogen (N)</td><td className="border border-gray-500 p-2 text-right">{nitrogenValue.toFixed(1)}</td><td className="border border-gray-500 p-2 text-right">kg/ha</td></tr>
                        <tr><td className="border border-gray-500 p-2">Phosphorus (P)</td><td className="border border-gray-500 p-2 text-right">{phosphorusValue.toFixed(1)}</td><td className="border border-gray-500 p-2 text-right">mg/kg</td></tr>
                        <tr><td className="border border-gray-500 p-2">Potassium (K)</td><td className="border border-gray-500 p-2 text-right">{potassiumValue.toFixed(1)}</td><td className="border border-gray-500 p-2 text-right">mg/kg</td></tr>
                        <tr className="bg-gray-600"><td className="border border-gray-500 p-2 text-xs text-gray-400 text-center" colSpan="3"> Fetched for: <span className="font-semibold text-amber-400">{selectedCrop || 'N/A'}</span> at: {sensorData.timestamp ? new Date(sensorData.timestamp).toLocaleString() : 'N/A'}</td></tr>
                    </tbody>
                </table>
             </div>

             {/* Recommendation Server Error Display (Inside the dataFetched block) */}
             {serverError && <p className="text-red-500 mt-4 mb-4 text-center font-semibold">{serverError}</p>}

             {/* Proceed Button (Get Recommendation) */}
             {/* Show if stabilized AND no ThingSpeak error */}
             {isStabilized && !error && (
                 <div className="mt-6 text-center">
                     <p className="text-sm text-green-400 mb-3">Readings stabilized.</p>
                     <button
                         onClick={handlerec}
                         disabled={isSendingToServer} // Disable only while actively sending to recommendation server
                         className={`px-8 py-3 text-white rounded-lg font-semibold transition-colors duration-150 ${
                             isSendingToServer // Use state for modal AND button loading
                             ? "bg-gray-600 cursor-not-allowed animate-pulse"
                             : "bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50"
                         }`}
                     >
                         {/* Text reflects the recommendation server request state */}
                         {isSendingToServer ? 'Getting Recommendation...' : 'Get Fertilizer Recommendation'}
                     </button>
                 </div>
             )}
             {/* Waiting for Stabilization Indicator */}
             {/* Show if polling, not stabilized, and no errors */}
             {dataFetched && isPollingActive && !isStabilized && !error && !serverError && (
                  <div className="mt-10 text-center">
                     <p className="text-sm text-yellow-400">Waiting for live update & stabilization...</p>
                  </div>
             )}
          </div>
        )}

        {/* ThingSpeak Fetch Error Display Area (Show if ThingSpeak error exists and not initial loading) */}
        {error && !isLoading && (
             <div className="w-full max-w-lg bg-red-900 border border-red-600 text-red-100 p-4 rounded-lg shadow-lg mt-6 mb-4 text-center">
                <h3 className="font-semibold text-lg mb-2">⚠ Error Fetching Live Data</h3>
                 <p className="text-sm">{error}</p> {/* Display ThingSpeak specific error */}
             </div>
        )}

        {/* Manual Entry Section (Show if flag is set AND initial fetch failed) */}
        {/* Condition: showManualModal is true (set on fetch error) AND dataFetched is false */}
        {showManualModal && !dataFetched && (
             <div className="w-full items-center justify-center flex flex-col bg-gray-800 p-6 shadow-inner pb-10 mt-6">
                <div className="w-full mb-6 max-w-lg bg-slate-200 p-6 rounded-lg shadow-lg">
                 <h2 className="text-xl font-semibold text-red-700 mb-4 text-center">MANUAL DATA ENTRY OPTION</h2>
                 <p className="text-pink-700 text-center mb-4">
                   Automatic data fetch failed. Enter sensor data manually instead?
                 </p>
               </div>
               <button
                   onClick={handlemanual}
                   className="w-auto px-6 py-3 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700 transition-colors duration-150 shadow-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-opacity-50"
               >
                   Enter NPK Data Manually
               </button>
           </div>
        )}

      </main>

      {/* Footer */}
      <div id="contact" className="w-full mt-auto">
          <Footer />
      </div>

      {/* --- Modals --- */}

      {/* Fertilizer Recommendation Loading Modal */}
      <LoadingModal
          isOpen={isSendingToServer}
          message={`Analyzing data for ${selectedCrop || 'crop'} and getting fertilizer recommendation...`}
      />

      {/* Error Popup Modal (Generic - Shows ThingSpeak OR Server errors) */}
      {showErrorModal && (
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-70 z-[1100] p-4"> {/* High z-index */}
              <div className="bg-white p-6 rounded-lg shadow-xl text-black max-w-sm mx-4 text-center">
                  <div className="text-red-500 mb-3"><svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg></div>
                  <h2 className="text-lg font-bold text-red-600 mb-4">Error!</h2>
                  {/* Show serverError first if it exists, otherwise the ThingSpeak error */}
                  <p className="text-red-700 mb-3">{serverError || error || "An unexpected error occurred."}</p>
                  {(error && error.includes("ThingSpeak")) && <p className="text-sm text-gray-600 mt-2">ThingSpeak fetch failed. Consider trying manual entry if the problem persists.</p>}
                   {(serverError) && <p className="text-sm text-gray-600 mt-2">Could not get recommendation from the server.</p>}
                  <button onClick={() => { setShowErrorModal(false); setServerError(null); setError(null); }} className="mt-4 px-4 py-2 w-full bg-red-500 text-white rounded hover:bg-red-600 transition-colors duration-150">Close</button>
              </div>
          </div>
       )}

      {/* Success Popup Modal (Initial ThingSpeak Fetch) */}
      {showSuccessModal && (
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-70 z-[1100] p-4"> {/* High z-index */}
              <div className="bg-white p-6 rounded-lg shadow-lg text-black max-w-sm mx-4 text-center">
                  <div className="text-green-500 mb-3"><svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg></div>
                  <h2 className="text-lg font-bold text-green-600 mb-4">Data Fetched Successfully!</h2>
                  <p>Starting live updates. View readings below. 'Get Recommendation' button will appear when stabilized.</p>
                  <button onClick={() => setShowSuccessModal(false)} className="mt-4 px-4 py-2 w-full bg-green-500 text-white rounded hover:bg-green-600 transition-colors duration-150">OK</button>
              </div>
          </div>
       )}

    </div>
  );
};

export default FBluetooth;