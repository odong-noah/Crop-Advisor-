import React, { useState, useRef, useEffect } from "react"; // Added useRef
import { jsPDF } from "jspdf"; // Keep jsPDF
import html2canvas from "html2canvas"; // Import html2canvas
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Footer from "../components/Footer"; // Assuming Footer component exists

import { FaCheckCircle, FaTimes, FaLeaf, FaDownload, FaSpinner } from 'react-icons/fa';


// --- Chart.js imports and registration ---
import {
    Chart as ChartJS,
    CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend
);
// --- End Chart.js imports ---

// --- Reusable Suitability Bar Component ---
const SuitabilityBar = ({ percentage, label }) => {
    // (Component code remains the same)
    const displayPercentage = Math.max(0, Math.min(100, Math.round(percentage || 0)));
    const bgColor = displayPercentage >= 85 ? 'bg-green-500' : displayPercentage >= 70 ? 'bg-yellow-500' : 'bg-orange-500';
    return (
        <div className="w-full mt-2">
            <div className="flex justify-between items-center mb-1">
                {label && (<span className="text-sm font-medium text-gray-700 truncate pr-2">{label} Suitability</span>)}
                <span className={`text-sm font-bold ml-auto ${displayPercentage >= 85 ? 'text-green-700' : displayPercentage >= 70 ? 'text-yellow-700' : 'text-orange-700'}`}>{displayPercentage}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700 overflow-hidden">
                <div className={`${bgColor} h-2.5 rounded-full transition-all duration-500 ease-out`} style={{ width: `${displayPercentage}%` }} role="progressbar" aria-valuenow={displayPercentage} aria-valuemin="0" aria-valuemax="100" aria-label={`${label || 'Crop'} Suitability ${displayPercentage}%`}></div>
            </div>
        </div>
    );
};

// --- Recommendation Modal Component ---
const RecommendationModal = ({ isOpen, onClose, cropName }) => {
    // (Component code remains the same)
     if (!isOpen || !cropName || cropName === 'N/A') return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center p-4 z-50 transition-opacity duration-300 ease-out">
            <div className="relative bg-gradient-to-br from-green-50 via-white to-lime-50 p-6 md:p-8 rounded-xl shadow-2xl text-center w-full max-w-md transform transition-all duration-300 ease-out scale-95 opacity-0 animate-fade-scale-in">
                 <FaCheckCircle className="text-green-500 text-6xl mx-auto mb-4" />
                <h2 className="text-xl md:text-2xl font-bold text-green-800 mb-3">Recommendation Ready!</h2>
                <p className="text-gray-600 mb-4 text-sm md:text-base">Based on the data, the most suitable crop is:</p>
                <p className="text-3xl md:text-4xl font-extrabold text-lime-600 uppercase my-3 md:my-4 tracking-wider animate-pulse">{cropName}</p>
                 <p className="text-xs md:text-sm text-gray-500 mb-5 md:mb-6">See the detailed summary and alternatives below.</p>
                <button onClick={onClose} className="bg-green-600 text-white font-semibold px-6 py-2 rounded-lg hover:bg-green-700 transition duration-300 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 text-sm md:text-base" aria-label="Close Recommendation Modal">View Details</button>
                 <button onClick={onClose} className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 transition" aria-label="Close"><FaTimes size={20} /></button>
            </div>
            <style jsx="true">{`@keyframes fade-scale-in { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } } .animate-fade-scale-in { animation: fade-scale-in 0.3s ease-out forwards; }`}</style>
        </div>
    );
};


// --- Main Recommend Component ---
const Recommend = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const reportContentRef = useRef(); // Ref for the content to capture

    const [allPredictions, setAllPredictions] = useState([]);
    const [mainCrop, setMainCrop] = useState({ name: 'N/A', suitability: 0 });
    const [alternativeCrops, setAlternativeCrops] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isDownloading, setIsDownloading] = useState(false);

    // Accessing passed state data
    const stateData = location.state;
    const serverData = stateData?.serverData;
    const weather = stateData?.weather;
    const sensorData = stateData?.sensorData;
    const predictionsFromServer = serverData?.top5_predictions;

    useEffect(() => {
        // (Processing logic remains the same)
        setIsLoading(true);
        let processed = false;
        console.log("Recommend Page - Received full state data:", stateData);
        if (predictionsFromServer && Array.isArray(predictionsFromServer) && predictionsFromServer.length > 0) {
            const processedPredictions = predictionsFromServer.map(pred => ({ name: pred.crop ?? 'Unknown Crop', suitability: Math.round((pred.probability ?? 0) * 100) })).slice(0, 5);
            setAllPredictions(processedPredictions);
            const topPrediction = processedPredictions[0];
            if (topPrediction && topPrediction.name !== 'Unknown Crop') {
                setMainCrop(topPrediction); setAlternativeCrops(processedPredictions.slice(1)); setIsModalOpen(true); processed = true;
            } else { console.warn("Recommend Page - Top prediction is invalid."); }
        }
        if (!processed) {
            console.warn("Recommend Page - Prediction data not found or invalid."); setMainCrop({ name: 'N/A', suitability: 0 }); setAlternativeCrops([]); setAllPredictions([]); setIsModalOpen(false);
        }
        setIsLoading(false);
    }, [stateData]);

    const closeModal = () => setIsModalOpen(false);
    const handleUserLogout = () => {
        console.log("User logged out from Recommend page");
        navigate("/home");
    };

    // --- PDF Download Handler (Using html2canvas with Scaling) ---
    const handleDownloadPdf = () => {
        const contentToCapture = reportContentRef.current;
        if (!contentToCapture) {
            console.error("Content area ref not found for PDF.");
            alert("Error: Could not find content to download.");
            return;
        }
        if (!mainCrop || mainCrop.name === 'N/A' || isLoading || isDownloading) {
            alert("No recommendations available to download or download already in progress.");
            return;
        }

        setIsDownloading(true);
        const options = { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff' };

        console.log("Attempting html2canvas capture...");

        html2canvas(contentToCapture, options)
          .then((canvas) => {
            console.log("html2canvas capture successful.");
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4'); // Portrait, mm, A4

            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const margin = 10; // Margin (e.g., 10mm on each side)

            // Calculate available space on PDF page
            const availableWidth = pdfWidth - margin * 2;
            const availableHeight = pdfHeight - margin * 2;

            const imgProps = pdf.getImageProperties(imgData);
            const imgRatio = imgProps.width / imgProps.height;
            const pageRatio = availableWidth / availableHeight;

            let finalImgWidth, finalImgHeight, positionX, positionY;

            // --- Scaling Logic ---
            // Check if image is wider than available space relative to height
            if (imgRatio > pageRatio) {
                // Fit by width (image is relatively wide)
                finalImgWidth = availableWidth;
                finalImgHeight = finalImgWidth / imgRatio;
                positionX = margin;
                // Center vertically (optional)
                positionY = margin + (availableHeight - finalImgHeight) / 2;

            } else {
                // Fit by height (image is relatively tall)
                finalImgHeight = availableHeight;
                finalImgWidth = finalImgHeight * imgRatio;
                 // Center horizontally
                positionX = margin + (availableWidth - finalImgWidth) / 2;
                positionY = margin; // Align to top margin
            }

            // Add the potentially scaled image
            pdf.addImage(imgData, 'PNG', positionX, positionY, finalImgWidth, finalImgHeight);
            console.log(`Image added to PDF. Original dims: ${imgProps.width}x${imgProps.height}, Scaled dims: ${finalImgWidth.toFixed(2)}x${finalImgHeight.toFixed(2)}`);
            if (finalImgHeight < availableHeight * 0.95 || finalImgWidth < availableWidth * 0.95) { // Heuristic check
                console.log("Image scaled down to fit the page.");
            }

            // Generate filename
            const safeCropName = mainCrop.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
            const fileName = `CropAdvisor-Recommendation-${safeCropName}-${new Date().toISOString().slice(0,10)}.pdf`;

            pdf.save(fileName);
            console.log(`PDF saved as ${fileName}`);
          })
          .catch((error) => {
            console.error("Error generating PDF with html2canvas:", error);
            alert("Failed to generate PDF. Check console for details.");
          })
          .finally(() => {
            setIsDownloading(false);
            console.log("PDF download process finished.");
          });
    };


    // --- Prepare Data for Rendering & Chart ---
    // (Data prep logic remains the same)
    const hasSensorOrWeatherData = sensorData || weather?.current;
    const chartLabels = allPredictions.map(crop => crop.name);
    const chartSuitabilityData = allPredictions.map(crop => crop.suitability);
    const chartBackgroundColors = allPredictions.map(crop => { const p = crop.suitability; if (p >= 85) return 'rgba(34, 197, 94, 0.6)'; if (p >= 70) return 'rgba(234, 179, 8, 0.6)'; return 'rgba(249, 115, 22, 0.6)'; });
    const chartBorderColors = chartBackgroundColors.map(color => color.replace('0.6', '1'));
    const chartData = { labels: chartLabels, datasets: [{ label: 'Suitability (%)', data: chartSuitabilityData, backgroundColor: chartBackgroundColors, borderColor: chartBorderColors, borderWidth: 1 }], };
    const chartOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, title: { display: true, text: 'Top 5 Crop Suitability Comparison', font: { size: 16 }, padding: { top: 10, bottom: 20 } }, tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label || ''}: ${ctx.parsed.y}%` } } }, scales: { y: { beginAtZero: true, max: 100, title: { display: true, text: 'Suitability (%)' } }, x: { title: { display: true, text: 'Predicted Crops' } } }, };
    const paddedAlternatives = [...alternativeCrops]; while (paddedAlternatives.length < 4) { paddedAlternatives.push({ name: 'Not Available', suitability: 0, isPlaceholder: true }); } const displayAlternatives = paddedAlternatives.slice(0, 4);


    // --- Component Rendering ---
    return (
        <div className="bg-gray-100 min-h-screen flex flex-col">
            {/* Navigation Bar */}
             <nav className="bg-green-700 bg-gradient-to-t from-green-700 to-slate-200 fixed w-screen text-black p-4 shadow-lg z-10">
                {/* Nav content */}
                <div className="container mx-auto flex justify-between items-center">
                  <h1 className="text-2xl font-bold text-black">CropAdvisor</h1>
                  <ul className="flex space-x-6 items-center">
                    <li><Link to="/home" className="hover:underline text-black">Home</Link></li>
                    <li><a href="#contact" className="hover:underline text-black mr-5">Contact</a></li>
                   
                  </ul>
                </div>
            </nav>

            {/* Recommendation Modal */}
            <RecommendationModal isOpen={isModalOpen} onClose={closeModal} cropName={mainCrop.name} />

            {/* Main Content Area */}
            <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-8 pt-24 md:pt-28">
                {/* Header Title */}
                <header className="text-center mb-8 md:mb-12">
                    {/* Header content */}
                    <h2 className="text-3xl md:text-4xl font-bold text-gray-800"> Crop Recommendations</h2>
                    <p className="text-gray-500 mt-2 text-sm md:text-base">Analysis based on provided soil & weather data</p>
                </header>

                {/* Loading Indicator */}
                {isLoading && ( <div className="text-center py-10 flex justify-center items-center gap-3"> {/* Loading content */} <FaSpinner className="animate-spin text-2xl text-green-600"/> <p className="text-lg text-gray-600">Loading recommendations...</p> </div> )}

                {/* Layout Container */}
                {!isLoading && (
                    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
                        {/* Left Column: Data Table */}
                        <div className="w-full lg:w-1/3 flex-shrink-0">
                           {/* Data table content remains the same */}
                           <div className="bg-white p-4 md:p-6 rounded-lg shadow-lg h-full">
                                <h3 className="text-lg md:text-xl font-semibold text-gray-700 text-center mb-4">Input Data Summary</h3>
                                {!hasSensorOrWeatherData ? ( <p className="text-center text-gray-500 italic">Input data not available.</p> ) : (
                                    <table className="w-full border-collapse text-sm md:text-base">
                                        <thead> <tr className="bg-gray-100"> <th className="border border-gray-300 p-2 text-left font-medium text-gray-600">Parameter</th> <th className="border border-gray-300 p-2 text-left font-medium text-gray-600">Value</th> </tr> </thead>
                                        <tbody>
                                            {sensorData && Object.keys(sensorData).length > 0 && ( <> <tr className="bg-gray-50"><td colSpan="2" className="border border-gray-300 p-2 font-semibold text-gray-700">Soil Nutrients</td></tr> <tr><td className="border border-gray-300 p-2">Nitrogen (N)</td><td className="border border-gray-300 p-2 font-medium text-blue-600">{sensorData.nitrogen ?? "N/A"} {sensorData.nitrogen != null ? ' mg/kg' : ''}</td></tr> <tr><td className="border border-gray-300 p-2">Phosphorus (P)</td><td className="border border-gray-300 p-2 font-medium text-blue-600">{sensorData.phosphorus ?? "N/A"} {sensorData.phosphorus != null ? ' mg/kg' : ''}</td></tr> <tr><td className="border border-gray-300 p-2">Potassium (K)</td><td className="border border-gray-300 p-2 font-medium text-blue-600">{sensorData.potassium ?? "N/A"} {sensorData.potassium != null ? ' mg/kg' : ''}</td></tr> </> )}
                                             {weather?.current && ( <> <tr className="bg-gray-50"><td colSpan="2" className="border border-gray-300 p-2 font-semibold text-gray-700">Weather Conditions ({weather?.location?.name ?? 'N/A'})</td></tr> <tr><td className="border border-gray-300 p-2">Temperature</td><td className="border border-gray-300 p-2 font-medium text-blue-600">{weather.current.temp_c ?? "N/A"}{weather.current.temp_c != null ? '°C' : ''}</td></tr> <tr><td className="border border-gray-300 p-2">Humidity</td><td className="border border-gray-300 p-2 font-medium text-blue-600">{weather.current.humidity ?? "N/A"}{weather.current.humidity != null ? '%' : ''}</td></tr> <tr><td className="border border-gray-300 p-2">Rainfall (Prec.)</td><td className="border border-gray-300 p-2 font-medium text-blue-600">{weather.current.precip_mm ?? "N/A"}{weather.current.precip_mm != null ? ' mm' : ''}</td></tr> </> )}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>

                        {/* Right Column: Recommendations */}
                        {/* Outer div maintains layout */}
                        <div className="w-full lg:w-2/3 flex flex-col gap-6">

                            {/* --- Inner Wrapper for PDF Capture --- */}
                            {/* This div holds the content to be screenshotted */}
                            {/* Added bg-white to ensure consistent background for capture */}
                            <div ref={reportContentRef} className="bg-white p-4 md:p-6 rounded-lg shadow-lg">
                                {mainCrop.name === 'N/A' && !isLoading ? (
                                    <div className="text-center text-gray-500 py-10">Could not determine crop recommendations. Please check input data or try again.</div>
                                ) : mainCrop.name !== 'N/A' && (
                                    <div className="flex flex-col gap-6"> {/* Use flex-col gap here instead of on outer */}
                                        {/* Main Recommendation Card (INSIDE ref) */}
                                        <div className="bg-gradient-to-br from-green-50 to-lime-100 p-4 md:p-6 rounded-lg shadow-inner border border-green-200">
                                            <h3 className="text-lg md:text-xl font-semibold text-green-800 text-center mb-3 flex items-center justify-center gap-2"><FaLeaf className="text-green-600"/> Most Suitable Crop</h3>
                                            <p className="text-2xl md:text-3xl font-bold text-center text-lime-700 mb-3 uppercase">{mainCrop.name}</p>
                                            {mainCrop.suitability > 0 && <SuitabilityBar percentage={mainCrop.suitability} label={mainCrop.name} />}
                                        </div>

                                        {/* Alternative Recommendations Grid (INSIDE ref) */}
                                        {alternativeCrops.length > 0 && (
                                            <div className="bg-white p-4 md:p-6 rounded-lg shadow-inner border border-gray-200">
                                                <h3 className="text-lg md:text-xl font-semibold text-gray-700 text-center mb-4">Alternative Crop Options</h3>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                                                    {displayAlternatives.map((altCrop, index) => (
                                                        <div key={altCrop.name + index} className={`p-4 rounded-lg border flex flex-col justify-between transition-shadow min-h-[90px] ${altCrop.isPlaceholder ? 'bg-gray-100 border-gray-200 opacity-60' : 'bg-gray-50 border-gray-200 hover:shadow-md'}`}>
                                                            {!altCrop.isPlaceholder ? ( <> <div> <p className="text-md md:text-lg font-semibold text-center text-gray-800 mb-2">{altCrop.name}</p> {altCrop.suitability > 0 && <SuitabilityBar percentage={altCrop.suitability} label={altCrop.name} />} </div> </> ) : ( <div className="text-center text-gray-400 italic p-4 h-full flex items-center justify-center text-sm">No alternative available</div> )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Suitability Chart Section (INSIDE ref) */}
                                        {allPredictions.length > 0 && (
                                            <div className="bg-white p-4 md:p-6 rounded-lg shadow-inner border border-gray-200">
                                                <h3 className="text-lg md:text-xl font-semibold text-gray-700 text-center mb-4">Suitability Comparison</h3>
                                                <div className="relative h-64 md:h-80 lg:h-96"> <Bar options={chartOptions} data={chartData} /> </div>
                                            </div>
                                        )}
                                    </div> // End inner flex-col gap-6 div
                                )}
                            </div>
                             {/* --- End of Inner Wrapper for PDF Capture --- */}


                            {/* --- PDF Download Button (Placed Outside the captured div, but within the right column flow) --- */}
                            {!isLoading && mainCrop.name !== 'N/A' && (
                                <div className="text-center mt-6"> {/* Spacing for the button */}
                                    <button
                                        onClick={handleDownloadPdf}
                                        disabled={isDownloading}
                                        className={`bg-slate-600 text-white font-semibold px-5 py-2 text-sm rounded-lg hover:bg-slate-700 transition duration-300 inline-flex items-center gap-2 ${isDownloading ? 'opacity-50 cursor-not-allowed' : ''}`}
                                        aria-label="Download recommendation report as PDF"
                                    >
                                        {isDownloading ? ( <> <FaSpinner className="animate-spin" /> Generating PDF... </> ) : ( <> <FaDownload /> Download Report (PDF) </> )}
                                    </button>
                                </div>
                             )}

                        </div> {/* End of Right Column */}
                    </div> // End Layout Row/Col Flex container
                )}
            </main>

            {/* Footer */}
            <Footer />
        </div>
    );
}

// Export the component
export { Recommend };