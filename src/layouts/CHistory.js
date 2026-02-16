import React, { useState, useRef } from "react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import Footer from "../components/Footer"; // Use correct path
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom'
import LogoutButton from "../components/LogoutButton"; // Use correct pat



const CHistory= () => {

    const navigate = useNavigate();
    
               const handleExit= () => {
              // Navigate to the home page after clicking the login button
              navigate('/Dashboard');
            }; 
          
  const [selectedRecommendation, setSelectedRecommendation] = useState("current");
  const reportRef = useRef();

  const recommendations = {
    current: {
      date: "March 30, 2025",
      crop: "Maize",
      alternative1: "Rice",
      alternative2: "Soybeans",
      rainfall: "120 mm",
      temperature: "22°C",
      humidity: "75%",
      nitrogen: "45 mg/kg",
      potassium: "300 mg/kg",
      phosphorus: "55 mg/kg",
    },
    previous1: {
      date: "March 20, 2025",
      crop: "Wheat",
      alternative1: "Barley",
      alternative2: "Oats",
      rainfall: "110 mm",
      temperature: "20°C",
      humidity: "72%",
      nitrogen: "50 mg/kg",
      potassium: "290 mg/kg",
      phosphorus: "60 mg/kg",
    },
    previous2: {
      date: "March 10, 2025",
      crop: "Corn",
      alternative1: "Sorghum",
      alternative2: "Millet",
      rainfall: "100 mm",
      temperature: "24°C",
      humidity: "78%",
      nitrogen: "48 mg/kg",
      potassium: "310 mg/kg",
      phosphorus: "58 mg/kg",
    },
  };

  const downloadPDF = () => {
    const input = reportRef.current;
    html2canvas(input, { scale: 2 }).then((canvas) => {
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      pdf.addImage(imgData, "PNG", 10, 10, 190, (canvas.height * 190) / canvas.width);
      pdf.save("CropAdvisor_Report.pdf");
    });
  };

  //handle logout notification
  const handleUserLogout = () => {
    console.log("User logged out");
    // Add your logout logic (e.g., remove auth token, redirect to login)
    navigate("/");
  };


  return (
    <div className="min-h-screen  flex flex-col">

      {/* Navigation Bar */}
            <nav className="bg-green-700 fixed w-screen bg-gradient-to-b h-24 from-green-700 to-gray-200 text-blac p-4 shadow-md">
              <div className="container mx-auto flex justify-between items-center">
                <h1 className="text-2xl font-bold  text-black">CropAdvisor</h1>
               
                <ul className="flex space-x-6">
                  <li><Link to="/home" className="hover:underline  text-black">Home</Link></li>
                 
                  
                  <li><a href="#contact" className="hover:underline text-black">Contact</a></li>
                  <LogoutButton onLogout={handleUserLogout} />
                  
                </ul>
              </div>
            </nav>





      <div className="items-center place-items-center rounded-full">
      <header className="bg-gray-200 text-center p-4 text-2xl w-1/2 items-center rounded-full place-items-center mt-32 font-semibold">Crop Recommendation History</header>
      </div>
      <div className="flex justify-center space-x-4 my-4">
        <button className="bg-blue-500 text-white px-4 py-2 rounded-lg" onClick={() => setSelectedRecommendation("current")}>Current Recommendation</button>
        <button className="bg-yellow-500 text-white px-4 py-2 rounded-lg" onClick={() => setSelectedRecommendation("previous1")}>Previous 1</button>
        <button className="bg-orange-500 text-white px-4 py-2 rounded-lg" onClick={() => setSelectedRecommendation("previous2")}>Previous 2</button>
      </div>
      <div ref={reportRef} className="bg-white p-6 mx-auto rounded-lg shadow-lg w-full max-w-2xl">
        <h2 className="text-xl font-bold text-center mb-4">Crop Recommendation Report</h2>
        <h3 className="text-lg font-semibold mb-2">Date: {recommendations[selectedRecommendation].date}</h3>
        <h3 className="text-lg text-blue-700 font-semibold mb-2">Weather Conditions</h3>
        <table className="w-full border border-gray-300 mb-6">
          <thead>
            <tr className="bg-gray-200">
              <th className="px-4 py-2 border">Attribute</th>
              <th className="px-4 py-2 border">Value</th>
            </tr>
          </thead>
          <tbody>
            <tr><td className="px-4 py-2 border">Rainfall</td><td className="px-4 py-2 border">{recommendations[selectedRecommendation].rainfall}</td></tr>
            <tr className="bg-gray-100"><td className="px-4 py-2 border">Temperature</td><td className="px-4 py-2 border">{recommendations[selectedRecommendation].temperature}</td></tr>
            <tr><td className="px-4 py-2 border">Humidity</td><td className="px-4 py-2 border">{recommendations[selectedRecommendation].humidity}</td></tr>
          </tbody>
        </table>
        <h3 className="text-lg text-blue-700 font-semibold mb-2">Soil Nutrient Levels</h3>
        <table className="w-full border border-gray-300 mb-6">
          <thead>
            <tr className="bg-gray-200">
              <th className="px-4 py-2 border">Nutrient</th>
              <th className="px-4 py-2 border">Level</th>
            </tr>
          </thead>
          <tbody>
            <tr className="bg-gray-100"><td className="px-4 py-2 border">Nitrogen</td><td className="px-4 py-2 border">{recommendations[selectedRecommendation].nitrogen}</td></tr>
            <tr><td className="px-4 py-2 border">Potassium</td><td className="px-4 py-2 border">{recommendations[selectedRecommendation].potassium}</td></tr>
            <tr className="bg-gray-100"><td className="px-4 py-2 border">Phosphorus</td><td className="px-4 py-2 border">{recommendations[selectedRecommendation].phosphorus}</td></tr>
          </tbody>
        </table>
        <div className="p-4 bg-green-100 rounded-lg mb-4">
          <h4 className="text-lg font-semibold text-green-800">Most Suitable Crop:</h4>
          <p className="text-gray-700">{recommendations[selectedRecommendation].crop}</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-yellow-100 rounded-lg">
            <h4 className="text-lg font-semibold text-yellow-800">Alternative Crop 1:</h4>
            <p className="text-gray-700">{recommendations[selectedRecommendation].alternative1}</p>
          </div>
          <div className="p-4 bg-orange-100 rounded-lg">
            <h4 className="text-lg font-semibold text-orange-800">Alternative Crop 2:</h4>
            <p className="text-gray-700">{recommendations[selectedRecommendation].alternative2}</p>
          </div>
        </div>
        
      </div>

      <div className="mt-10 flex gap-96 justify-center items-center place-content-center ">
          <button onClick={handleExit} className="bg-red-500  text-white   px-4 py-2  rounded-lg">Exit</button>
          <button className="bg-blue-500 text-white px-4 py-2 rounded-lg" onClick={downloadPDF}>Download Report</button>
        </div>
     
      <div className="mb-0 mt-24">  <Footer/>
      </div>
     

      
    </div>
  );
};

export default CHistory;
