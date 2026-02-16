import React, { useState, useRef, useEffect } from "react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Footer from "../components/Footer"; // Assuming Footer component exists

// Import necessary icons
import { FaBroadcastTower, FaSeedling, FaLeaf, FaWater, FaInfoCircle } from 'react-icons/fa';
import { GiFertilizerBag, GiPlantWatering } from 'react-icons/gi'; // Example icons

/**
 * Fertilizer Component
 *
 * Displays fertilizer recommendations and a visual guide to common application methods.
 * Allows the user to download the displayed content as a PDF.
 */
const MFertilizer = () => {
  // --- Hooks Initialization ---
  const location = useLocation();
  const navigate = useNavigate();
  const reportContentRef = useRef();

  // --- State Variables ---
  const [recommendations, setRecommendations] = useState([]);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);

  // --- Data Extraction from Route State ---
  const { selectedCrop, recommendationTextResponse } = location.state || {};

  // --- Effect Hook for Processing Server Response ---
  // (This useEffect remains largely the same as before, parsing the response)
  useEffect(() => {
    setIsLoading(true);
    let processedRecs = [];
    let displayMessage = "";
    console.log("Raw server response received:", recommendationTextResponse);
    if (typeof recommendationTextResponse === 'string' && recommendationTextResponse.trim() !== '') {
      try {
        const parsedData = JSON.parse(recommendationTextResponse);
        console.log("Successfully parsed response as JSON:", parsedData);
        if (parsedData && Array.isArray(parsedData.fertilizer_recommendation)) {
          const recArray = parsedData.fertilizer_recommendation;
          if (recArray.length > 0) {
            processedRecs = recArray.map((item, index) => {
              if (item && typeof item.fertilizer_type === 'string' && typeof item.quantity === 'string') {
                return { id: `rec-${index}`, type: item.fertilizer_type, quantity: item.quantity };
              }
              console.warn(`Skipping invalid item at index ${index}:`, item); return null;
            }).filter(rec => rec !== null);
            if (processedRecs.length === 0) { displayMessage = "Received recommendation data, but items were not in the expected format."; }
          } else { displayMessage = "No specific fertilizer recommendations were provided."; }
        } else { console.warn("Parsed JSON, but did not find expected structure."); displayMessage = recommendationTextResponse; }
      } catch (e) { console.log("Response not valid JSON, treating as plain text:", recommendationTextResponse); displayMessage = recommendationTextResponse; }
    } else if (recommendationTextResponse === null || recommendationTextResponse === undefined || recommendationTextResponse === '') {
        displayMessage = "No recommendation data received from the server.";
    } else { console.error("Unexpected format for recommendationTextResponse:", recommendationTextResponse); displayMessage = "Could not understand the format of the recommendations."; }
    setRecommendations(processedRecs); setMessage(displayMessage); setIsLoading(false);
  }, [recommendationTextResponse]);

  // --- Navigation Handlers ---
  // (Navigation handlers remain the same)
  const handleExit = () => navigate('/FBluetooth');
  const handleViewHistory = () => navigate('/FHistory', { state: { currentRecommendation: recommendationTextResponse, selectedCrop } });
  const handleUserLogout = () => { /* Add logout logic */ navigate("/"); };

  // --- PDF Download Handler (Using html2canvas, scale:3 for clarity) ---
  const handleDownloadPdf = () => {
    const contentToCapture = reportContentRef.current;
    if (!contentToCapture) {
      console.error("Content area ref not found for PDF.");
      alert("Error: Could not find content to download.");
      return;
    }
    if (isLoading || isDownloading) { // Allow download even if only message shown
      alert("Download already in progress or page is loading.");
      return;
    }
    if (recommendations.length === 0 && !message) { // Prevent if truly nothing to show
         alert("No recommendations or message available to download.");
         return;
    }

    setIsDownloading(true);
    const options = { scale: 3, useCORS: true, logging: false, backgroundColor: '#ffffff' }; // Increased scale

    html2canvas(contentToCapture, options)
      .then((canvas) => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const margin = 10;
        const availableWidth = pdfWidth - margin * 2;
        const availableHeight = pdfHeight - margin * 2;
        const imgProps = pdf.getImageProperties(imgData);
        const imgRatio = imgProps.width / imgProps.height;
        const pageRatio = availableWidth / availableHeight;
        let finalImgWidth, finalImgHeight, positionX, positionY;

        if (imgRatio > pageRatio) {
            finalImgWidth = availableWidth; finalImgHeight = finalImgWidth / imgRatio; positionX = margin; positionY = margin + (availableHeight - finalImgHeight) / 2;
        } else {
            finalImgHeight = availableHeight; finalImgWidth = finalImgHeight * imgRatio; positionX = margin + (availableWidth - finalImgWidth) / 2; positionY = margin;
        }

        pdf.addImage(imgData, 'PNG', positionX, positionY, finalImgWidth, finalImgHeight);
        const fileName = `CropAdvisor-Fertilizer-Guide-${selectedCrop || 'Report'}-${new Date().toISOString().slice(0,10)}.pdf`;
        pdf.save(fileName);
      })
      .catch((error) => {
        console.error("Error generating PDF:", error);
        alert("Failed to generate PDF.");
      })
      .finally(() => setIsDownloading(false));
  };

  // --- Data for Visualization Guide ---
  const applicationMethods = [
    {
      name: "Broadcasting",
      description: "Spreading fertilizer uniformly over the entire soil surface. Often done before planting or for established lawns/pastures.",
      icon: <FaBroadcastTower size={40} className="text-green-600 mx-auto" />
    },
    {
      name: "Banding / Placement",
      description: "Applying fertilizer in narrow bands near seeds or seedlings (starter fertilizer) or alongside rows of growing plants.",
      icon: <FaSeedling size={40} className="text-lime-600 mx-auto" />
    },
    {
        name: "Top / Side Dressing",
        description: "Applying fertilizer to the soil surface around established plants during the growing season to provide additional nutrients.",
        icon: <GiFertilizerBag size={40} className="text-yellow-600 mx-auto" />
    },
    {
      name: "Foliar Application",
      description: "Spraying diluted liquid fertilizer directly onto the leaves of plants. Used for quick nutrient uptake or correcting micronutrient deficiencies.",
      icon: <FaLeaf size={40} className="text-teal-600 mx-auto" />
    },
    {
      name: "Fertigation",
      description: "Dissolving fertilizer in irrigation water and applying it through drip systems or sprinklers.",
      icon: <GiPlantWatering size={40} className="text-blue-600 mx-auto" />
    },
    {
        name: "General Advice",
        description: "Always follow specific product instructions. Avoid application before heavy rain to prevent runoff. Incorporate granular fertilizers into the soil where possible.",
        icon: <FaInfoCircle size={40} className="text-gray-500 mx-auto" />
      },
  ];


  // --- Render Helper Function ---
  const renderContent = () => {
    if (isLoading) {
      return <p className="text-center text-gray-600 py-10">Loading recommendations...</p>;
    }

    return (
      <>
        {/* Display Specific Recommendations (if any) */}
        {message && (
          <div className="p-6 bg-yellow-100 rounded-lg text-center border border-yellow-300 shadow mb-8">
            <p className="text-yellow-800 text-lg font-medium">{message}</p>
          </div>
        )}

        {recommendations.length > 0 && (
          <div className="mb-8 p-6 bg-blue-50 border border-blue-200 rounded-lg shadow">
            <h3 className="text-xl font-bold mb-4 text-center text-indigo-800">Your Fertilizer Recommendations</h3>
            <div className="space-y-4 max-w-xl mx-auto">
              {recommendations.map((rec, index) => (
                <div key={rec.id || index} className="p-4 bg-white rounded border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <p className="text-md font-semibold text-gray-800">{rec.type}:</p>
                  <p className="text-md text-indigo-700 font-medium sm:ml-auto">{rec.quantity} Per Hectare</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Visual Guide to Application Methods */}
        <div className="mt-6">
          <h3 className="text-2xl font-bold mb-6 text-center text-gray-800">General Fertilizer Application Methods</h3>
          <p className="text-center text-gray-600 mb-8 max-w-2xl mx-auto text-sm">
             Below are common ways fertilizers are applied. The best method depends on the fertilizer type, crop, and soil conditions. Always refer to product labels for specific instructions.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {applicationMethods.map((method) => (
              <div key={method.name} className="p-6 bg-gradient-to-br from-gray-50 to-white rounded-lg border border-gray-200 shadow-lg text-center flex flex-col h-full hover:shadow-xl transition-shadow duration-300">
                <div className="mb-4">{method.icon}</div>
                <h4 className="text-lg font-semibold text-gray-700 mb-2">{method.name}</h4>
                <p className="text-sm text-gray-600 flex-grow">{method.description}</p>
              </div>
            ))}
          </div>
        </div>
      </>
    );
  };

  // --- Main Component JSX Return ---
  return (
    <div className="min-h-screen flex flex-col bg-gray-100"> {/* Changed background */}

      {/* Navigation Bar */}
      {/* (Nav remains the same) */}
      <nav className="bg-green-700 w-screen fixed text-black p-4 shadow-lg bg-gradient-to-b h-24 from-green-700 to-gray-200 z-20"> {/* Increased z-index */}
        <div className="container mx-auto flex justify-between items-center h-full px-4">
          <h1 className="text-2xl font-bold">CropAdvisor</h1>
          <ul className="flex space-x-6 items-center">
            <li><Link to="/home" className="hover:underline">Home</Link></li>
            <li><a href="#contact" className="hover:underline mr-5">Contact</a></li>
            
          </ul>
        </div>
      </nav>

      {/* Main Content Area - Adjusted for wider visualization */}
      <main className="flex-grow container mt-20 mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-12 z-10 relative"> {/* Reduced pt, added relative z-index */}

        {/* --- Content Wrapper for PDF Capture (Wider) --- */}
        {/* Removed max-w-3xl, added bg-white for consistent capture */}
        <div ref={reportContentRef} className="bg-white p-6 md:p-10 rounded-lg shadow-xl w-full mx-auto mb-8">
          {/* Report Header */}
          <header className="bg-gradient-to-r from-green-600 to-teal-500 text-white text-center flex items-center justify-center p-5 text-2xl font-semibold rounded-lg shadow-lg mb-8 -mt-2 -mx-2 md:-mt-4 md:-mx-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 mr-3 inline-block" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Fertilizer Guide
          </header>

          {/* Render Recommendations List AND Visual Guide */}
          {renderContent()}

          {/* Selected Crop Display (Optional - kept for context) */}
          {selectedCrop && (
            <div className="mt-10 p-4 bg-lime-100 rounded-lg text-center border border-lime-300 shadow-sm max-w-md mx-auto">
              <h4 className="text-lg font-semibold text-lime-800">Recommendations For</h4>
              <p className="text-lime-700 text-xl font-medium mt-1">{selectedCrop}</p>
            </div>
          )}
        </div>
        {/* --- End Content Wrapper --- */}


        {/* Action Buttons (Below the captured content) */}
        <div className="mt-6 flex flex-col sm:flex-row gap-4 justify-center items-center w-full mx-auto">
           {/* Kept Exit and History buttons for navigation */}
          
          <button
            onClick={handleDownloadPdf}
            disabled={isLoading || isDownloading} // Allow download even if no recommendations but message exists
            className={`bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg shadow transition duration-150 ease-in-out w-full sm:w-auto font-medium ${isLoading || isDownloading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 inline-block mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            {isDownloading ? 'Downloading...' : 'Download Guide (PDF)'}
          </button>
          
        </div>
      </main>

      {/* Footer */}
      <div id="contact" className="w-full mt-auto">
        <Footer />
      </div>
    </div>
  );
};

export default MFertilizer;