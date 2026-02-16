// src/layouts/Climate.js

import React, { useEffect, useState } from "react";
import { FaSearch } from "react-icons/fa";
import { Link, useLocation, useNavigate } from 'react-router-dom';
import GaugeChart from 'react-gauge-chart';
// Component Imports (Ensure these paths are correct)
import Footer from "../components/Footer";


// --- Loading Modal Component Definition (Embedded) ---
// This single definition will be used for both weather and recommendation loading states.
const LoadingModal = ({ isOpen, message = "Loading..." }) => {
  if (!isOpen) {
    return null; // Don't render anything if not open
  }

  // CSS styles are embedded directly using a <style> tag
  const modalStyles = `
    .modal-overlay-embedded {
      position: fixed; /* Stay in place */
      z-index: 1000; /* Sit on top */
      left: 0;
      top: 0;
      width: 100%; /* Full width */
      height: 100%; /* Full height */
      overflow: auto; /* Enable scroll if needed */
      background-color: rgba(0, 0, 0, 0.6); /* Slightly darker overlay */
      display: flex;
      justify-content: center;
      align-items: center;
      backdrop-filter: blur(3px); /* Optional: blur background */
    }

    .modal-content-embedded {
      background-color: #fefefe;
      color: #333; /* Text color for modal content */
      margin: auto;
      padding: 25px 45px;
      border: 1px solid #888;
      width: 80%;
      max-width: 320px;
      text-align: center;
      border-radius: 10px;
      box-shadow: 0 5px 15px rgba(0,0,0,0.3);
    }

    .modal-content-embedded p {
      margin-bottom: 20px;
      font-size: 1.15em;
      font-weight: 500;
    }

    /* Simple Spinner CSS */
    .spinner-embedded {
      border: 5px solid #f3f3f3; /* Light grey */
      border-top: 5px solid #3498db; /* Blue */
      border-radius: 50%;
      width: 40px;
      height: 40px;
      animation: spin-embedded 1s linear infinite;
      margin: 0 auto; /* Center spinner */
    }

    @keyframes spin-embedded {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;

  return (
    <>
      <style>{modalStyles}</style> {/* Embed the styles */}
      <div className="modal-overlay-embedded">
        <div className="modal-content-embedded">
          <p>{message}</p>
          <div className="spinner-embedded"></div>
        </div>
      </div>
    </>
  );
};
// --- End of Embedded Loading Modal Definition ---


// --- Main Climate Component ---
export default function Climate() {
    const location = useLocation();
    const navigate = useNavigate();

    // Destructure sensorData safely (though NPK is removed from display later)
    const { sensorData = {} } = location.state || {};

    // --- State Variables ---
    const [city, setCity] = useState("");
    const [weather, setWeather] = useState(null);
    const [loadingWeather, setLoadingWeather] = useState(false); // For search button icon state
    const [isLoadingWeatherModal, setIsLoadingWeatherModal] = useState(false); // <-- STATE FOR WEATHER LOADING MODAL
    const [loadingPrediction, setLoadingPrediction] = useState(false); // For proceed button text
    const [isLoadingRecommendation, setIsLoadingRecommendation] = useState(false); // State for recommendation modal
    const [error, setError] = useState(null);
    const [canProceed, setCanProceed] = useState(false);
    const [showErrorModal, setShowErrorModal] = useState(false); // For general errors (popup)
    const [showSuccessModal, setShowSuccessModal] = useState(false); // For weather fetch success (popup)

    // --- Extract Weather Data (NPK removed) ---
    const temperature = weather?.current?.temp_c ?? "not available";
    const humidity = weather?.current?.humidity ?? "not available";
    const rainfall = weather?.current?.precip_mm ?? "not available";

    const isNumeric = (value) => value !== "not available" && !isNaN(parseFloat(value)) && isFinite(value);

    // --- Fetch Weather Data ---
    const fetchWeather = async () => {
        if (!city) {
            setError("Please enter a city name.");
            setShowErrorModal(true);
            return;
        }
        // Reset states and show weather loading states
        setLoadingWeather(true); // For button icon
        setIsLoadingWeatherModal(true); // <-- SHOW WEATHER MODAL
        setError(null);
        setCanProceed(false);
        setWeather(null);

        try {
            const apiKey = "c9bd72ec0fc04093a1982220252303"; // Replace with your key
            const response = await fetch(`https://api.weatherapi.com/v1/current.json?key=${apiKey}&q=${city}`);
            const data = await response.json();

            if (data.error) {
                setError(`Weather API Error: ${data.error.message}`);
                setShowErrorModal(true); setWeather(null);
            } else {
                setWeather(data); setCanProceed(true); setShowSuccessModal(true); setError(null);
            }
        } catch (fetchError) {
            console.error("Error fetching weather data:", fetchError);
            setError("Failed to fetch weather data. Check network connection or API key.");
            setShowErrorModal(true); setWeather(null);
        } finally {
            setLoadingWeather(false); // Reset button icon
            setIsLoadingWeatherModal(false); // <-- HIDE WEATHER MODAL
        }
    };

    // --- Send Data to Server (Requires NPK data even if not displayed here) ---
    const sendDataToServer = async () => {
        const serverUrl = "https://kibalamaa.pythonanywhere.com//predict_top5";
        // NOTE: Still need NPK from sensorData for the prediction API call
        const nitrogen = sensorData?.nitrogen ?? "not available";
        const phosphorus = sensorData?.phosphorus ?? "not available";
        const potassium = sensorData?.potassium ?? "not available";

        const dataPoints = [nitrogen, phosphorus, potassium, rainfall, temperature, humidity];
        const dataLabels = ["Nitrogen", "Phosphorus", "Potassium", "Rainfall", "Temperature", "Humidity"];

        for (let i = 0; i < dataPoints.length; i++) {
            if (!isNumeric(dataPoints[i])) {
                 setError(`Invalid or missing value for ${dataLabels[i]} ('${dataPoints[i]}'). Cannot get prediction.`);
                 setShowErrorModal(true); return null;
            }
        }
        const payload = { 'features': dataPoints.map(p => parseFloat(p)) };

        console.log("Sending data to prediction server:", JSON.stringify(payload));
        setLoadingPrediction(true); setError(null);

        try {
            const response = await fetch(serverUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
            if (!response.ok) {
                let errorMsg = `Server Error: ${response.status} ${response.statusText}`; try { const d = await response.json(); errorMsg += ` - ${d.message || d.error || JSON.stringify(d)}`; } catch (e) {} throw new Error(errorMsg);
            }
            const data = await response.json(); console.log("Server Response Received:", data);
            if (data && Array.isArray(data.top5_predictions)) { return data; }
            else { console.error("Invalid response structure:", data); throw new Error("Prediction server response did not contain 'top5_predictions' array."); }
        } catch (serverError) {
            console.error("Error in sendDataToServer:", serverError);
            setError(`Failed to get prediction: ${serverError.message}`);
            setShowErrorModal(true); return null;
        } finally {
            setLoadingPrediction(false);
        }
    };

    // --- Navigate to Recommend ---
    const navigateToRecommend = (predictionData) => {
         if (predictionData) {
            console.log("Navigating to /Recommend with prediction data:", predictionData);
             navigate('/Recommend', { state: { serverData: predictionData, weather: weather, sensorData: sensorData } });
         } else { console.error("Internal Error: navigateToRecommend called without valid predictionData."); }
    };

    // --- Handle Proceed Button Click ---
     const handleProceedAndPredict = async () => {
        if (!canProceed || loadingPrediction || isLoadingRecommendation) return;

        console.log("Proceed button clicked. Showing modal and calling sendDataToServer...");
        setIsLoadingRecommendation(true); // <-- SHOW RECOMMENDATION MODAL
        setError(null);

        let predictionResult = null;
        try {
            predictionResult = await sendDataToServer();
            console.log("Result from sendDataToServer:", predictionResult);
            if (predictionResult) {
                console.log("Prediction result is valid. Navigating...");
                navigateToRecommend(predictionResult);
            } else { console.log("Prediction result is null or invalid. Navigation aborted."); }
        } catch (err) {
            console.error("Unexpected error during the proceed/predict process:", err);
            setError(`An unexpected error occurred: ${err.message}`); setShowErrorModal(true);
        } finally {
             setIsLoadingRecommendation(false); // <-- HIDE RECOMMENDATION MODAL
        }
     };

    // --- Logout Handler ---
    const handleUserLogout = () => { console.log("User logged out"); navigate("/"); };

    // --- JSX Rendering ---
    return (
        <div className="min-h-screen flex flex-col bg-gray-900">
            {/* Navigation Bar - Ensure alignment with flex */}
            <nav className="bg-gradient-to-b h-24 from-green-700 to-gray-200 fixed w-full text-black p-4 shadow-lg z-20"> {/* Use w-full and higher z-index */}
                <div className="container mx-auto flex justify-between items-center h-full"> {/* Added h-full for vertical alignment */}
                    {/* Left Side: Brand */}
                    <h1 className="text-2xl font-bold text-black">CropAdvisor</h1>

                    {/* Right Side: Links and Logout */}
                    <div className="flex items-center space-x-6"> {/* Group right items */}
                        <ul className="flex space-x-6 items-center"> {/* Links */}
                            <li><Link to="/home" className="hover:underline text-black">Home</Link></li>
                            <li><a href="#contact" className="hover:underline text-black mr-5">Contact</a></li> {/* Removed mr-5 as space-x handles spacing */}
                        </ul>
                        {/* Logout Button */}
                       
                    </div>
                </div>
            </nav>

            {/* Content Area - Adjust top padding for fixed nav */}
            <div className="flex-grow pt-28 md:pt-32"> {/* Increased padding slightly */}
                 <div className="bg-gray-800 p-4 md:p-6 text-center text-white mt-4 mx-auto shadow-xl rounded-lg max-w-2xl w-11/12 ">
                     <p className="text-sm md:text-base text-gray-300">Enter your city to get Historical weather conditions. This data will be used to recommend suitable crops.</p>
                 </div>

                {/* Weather Search Section */}
                <div className="container mx-auto flex flex-col items-center justify-center p-6 md:p-10 text-white">
                    <h2 className="text-2xl md:text-3xl font-bold mb-6">Check  Historical Weather</h2>
                    <div className="flex bg-gray-800 p-3 rounded-lg shadow-lg w-full max-w-md mb-6">
                        <input
                            type="text"
                            placeholder="Enter city name..."
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && fetchWeather()}
                            className="flex-grow p-2 bg-transparent border-none outline-none text-white placeholder-gray-400"
                            disabled={isLoadingWeatherModal} // Disable input while weather modal is up
                        />
                        <button
                            onClick={fetchWeather}
                            // Disable button if city is empty, weather button icon is loading, OR weather modal is showing
                            className={`p-2 rounded-lg transition ${loadingWeather || isLoadingWeatherModal ? 'bg-gray-500 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                            disabled={!city || loadingWeather || isLoadingWeatherModal}
                        >
                           {/* Show spinner based on button loading state, not modal state */}
                           {loadingWeather ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : <FaSearch size={20} />}
                        </button>
                    </div>

                    {/* Display Weather Data & Proceed Button */}
                    {weather && !error && canProceed && (
                        <div className="mt-6 bg-gray-800 p-6 rounded-lg shadow-lg text-center w-full max-w-md">
                            <h3 className="text-xl md:text-2xl font-semibold">{weather?.location?.name}, {weather?.location?.country}</h3>
                            <p className="text-lg mb-4 capitalize">{weather?.current?.condition?.text}</p>
                            {/* Data Table - NPK Section REMOVED */}
                            <table className="table-auto border-collapse w-full text-white mb-6 text-sm md:text-base">
                                <thead className="bg-gray-700"><tr><th className="border border-gray-600 px-4 py-2 text-left">Parameter</th><th className="border border-gray-600 px-4 py-2 text-right">Value</th></tr></thead>
                                <tbody>
                                    {/* Weather Data Only */}
                                    <tr className="bg-gray-900"><td colSpan="2" className="p-2 font-semibold text-cyan-400">Historical  Weather</td></tr>
                                    <tr className="bg-gray-800"><td className="border border-gray-600 px-4 py-2">🌡️ Temperature</td><td className="border border-gray-600 px-4 py-2 text-right">{isNumeric(temperature) ? `${temperature}°C` : <span className="text-red-400">{temperature}</span>}</td></tr>
                                    <tr className="bg-gray-900"><td className="border border-gray-600 px-4 py-2">💧 Humidity</td><td className="border border-gray-600 px-4 py-2 text-right">{isNumeric(humidity) ? `${humidity}%` : <span className="text-red-400">{humidity}</span>}</td></tr>
                                    <tr className="bg-gray-800"><td className="border border-gray-600 px-4 py-2">🌧️ Rainfall (Prec.)</td><td className="border border-gray-600 px-4 py-2 text-right">{isNumeric(rainfall) ? `${rainfall} mm` : <span className="text-red-400">{rainfall}</span>}</td></tr>
                                </tbody>
                            </table>
                            {/* Proceed Button */}
                             <button
                                 onClick={handleProceedAndPredict}
                                 className={`mt-4 px-6 py-3 text-white rounded-lg transition w-full ${(!canProceed || loadingPrediction || isLoadingRecommendation) ? 'bg-gray-500 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700'}`}
                                 disabled={!canProceed || loadingPrediction || isLoadingRecommendation}
                             >
                                 {loadingPrediction ? 'Getting Prediction...' : 'Proceed to Recommendation'}
                             </button>
                        </div>
                    )}
                    {/* Display general errors if not showing the modal version */}
                    {error && !showErrorModal && !isLoadingWeatherModal && !isLoadingRecommendation &&
                        <p className="mt-6 text-lg text-red-500">{error}</p>
                    }
                </div>
            </div>

            {/* Footer */}
            <Footer />

            {/* --- Modals Section --- */}

            {/* Weather Loading Modal (Full Screen Overlay) */}
            <LoadingModal
                isOpen={isLoadingWeatherModal}
                message="Fetching weather data..."
            />

            {/* Recommendation Loading Modal (Full Screen Overlay) */}
            <LoadingModal
                isOpen={isLoadingRecommendation}
                message="Analyzing data & fetching crop recommendations..."
            />

            {/* Error Modal (standard popup) */}
            {showErrorModal && (
                <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-75 z-50"> {/* High z-index */}
                    <div className="bg-white p-6 rounded-lg shadow-xl text-black max-w-sm w-11/12">
                        <h2 className="text-xl font-bold text-red-600 mb-4">Error!</h2>
                        <p className="text-gray-700 mb-6">{error || "An unexpected error occurred."}</p>
                        <button onClick={() => {setShowErrorModal(false); setError(null);}} className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 w-full">Close</button>
                    </div>
                </div>
            )}

            {/* Success Modal (standard popup for weather fetch) */}
            {showSuccessModal && (
                 <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-75 z-50"> {/* High z-index */}
                    <div className="bg-white p-6 rounded-lg shadow-xl text-black max-w-sm w-11/12">
                        <h2 className="text-xl font-bold text-green-600 mb-4">Success</h2>
                        <p className="text-gray-700 mb-6">Weather Data fetched successfully! Review the data and click 'Proceed' for recommendations.</p>
                        <button onClick={() => setShowSuccessModal(false)} className="mt-4 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 w-full">OK</button>
                    </div>
                </div>
            )}
        </div>
    );
}