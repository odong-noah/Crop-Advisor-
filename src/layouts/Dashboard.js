import React, { useState } from "react";
import { useNavigate } from 'react-router-dom'
import Footer from "../components/Footer"; // Use correct path
import { FiMenu, FiX } from "react-icons/fi";
import { Link } from 'react-router-dom';
import LogoutButton from "../components/LogoutButton";


const Dashboard = () => {

  const navigate = useNavigate();
  
             const handlelogout= () => {
            // Navigate to the home page after clicking the login button
            navigate('/');
          }; 
          const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [username, setUsername] = useState("Alex Johnson");
  const [email, setEmail] = useState("alex.johnson@example.com");
  const [showHistoryPopup, setShowHistoryPopup] = useState(false);
  const [showFertilizerPopup, setShowFertilizerPopup] = useState(false);


  //handles logout notification
  const handleUserLogout = () => {
    console.log("User logged out");
    
    navigate("/");
  };




  return (
    



    <div className="h-screen w-screen bg-gray-100 flex flex-col items-center py-10 px-4">
      {/* Navigation Bar */}
            <nav className="bg-green-700 top-0 left-0  w-screen fixed text-white z-50 p-4 shadow-lg bg-gradient-to-b h-24 from-green-700 to-gray-200">
              <div className="container mx-auto flex justify-between items-center">
              <button onClick={() => setIsSidebarOpen(true)} className="text-2xl text-white focus:outline-none">
    <FiMenu />
  </button>
                
               
                <ul className="flex space-x-6">
                  <li><Link to="/home" className="hover:underline  text-black">Home</Link></li>
                 
                  
                
                   <LogoutButton onLogout={handleUserLogout} />
                  
                </ul>
              </div>
            </nav>


            
{/* Sidebar Overlay */}
{isSidebarOpen && (
  <div 
    className="fixed inset-0 bg-black bg-opacity-50 z-40"
    onClick={() => setIsSidebarOpen(false)}
  ></div>
)}

{/* Sidebar */}
<div 
  className={`fixed top-0 left-0 h-full w-64 bg-gray-800 text-white z-50 transform ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"} transition-transform duration-300 ease-in-out p-5`}
>
  <button onClick={() => setIsSidebarOpen(false)} className="text-2xl mb-4">
    <FiX />
  </button>
  <ul className="space-y-6">
    <li><Link to="/home" className="hover:text-gray-300 mt-8 block">Home</Link></li>
    <li>
     
      <li><Link to="/CHistory" className="hover:text-gray-300 mt-8 block">Recommendation history</Link></li>
      <li><Link to="/FHistory" className="hover:text-gray-300 mt-8 block">Fertilzer history</Link></li>
      <li><Link to="/" className="hover:text-gray-300 mt-8 block">Blog</Link></li>
      <li><Link to="/Account" className="hover:text-gray-300 mt-8 block">Account Settings</Link></li>
     

  
    </li>
  </ul>
</div>


      <h1 className="text-3xl mt-28  font-bold mb-6">Account Dashboard</h1>
      <div className="flex flex-col md:flex-row gap-6 w-full max-w-4xl">
        {/* Profile Card */}
        <div className="bg-white w-auto mb-36 mt-16 h-80 shadow-lg rounded-2xl p-6 flex flex-col items-center  ">
        <img
        src="profile.jpg" // Replace with actual profile image URL
        alt="User Profile"
        className="w-24 h-24 rounded-full border-4 border-gray-300"
      />
       
          <h2 className="text-xl font-bold mt-4">{username}</h2>
          <p className="text-gray-500 mt-4 ">{email}</p>
          <div className="flex mt-4 gap-2">
           
           
            
          </div>
        </div>

        {/* User Information Card */}
        <div className=" bg-white shadow-lg h-64 mt-16 rounded-2xl p-6 w-screen">
          <h2 className="text-xl font-bold mb-2">User Information</h2>
          <p className="text-gray-500 mb-4">View and manage your account details</p>
          <div className="border-t pt-4 space-y-2">
         
            <div className="flex justify-between">
            
              <span className="text-blue-700 items-start font-semibold">Username</span>
             
              <span>{username}</span>
              <i className='fa-solid items-end fa-user text-xl'> </i>
            </div>

            <div className="flex justify-between">
            
              <span className="text-blue-700 font-semibold">Email</span>
              
              <span>{email}</span>
              <i className='fa-solid fa-envelope text-xl'></i>
              
            </div>
          </div>
          <div className="mt-4 space-x-4 text-right">
            <button
              className="bg-blue-500  text-white px-4 py-2 rounded-lg font-semibold"
              onClick={() => setIsEditing(true)}
            >
              Edit Information
            </button>
            
          </div>
        </div>
      </div>

      {/* Edit Information Popup */}
      {isEditing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center px-4">
          <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Edit Information</h2>
            <label className="block text-gray-700 mb-1">Username</label>
            <input
              type="text"
              className="w-full p-2 border rounded mb-4"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <label className="block text-gray-700 mb-1">Email</label>
            <input
              type="email"
              className="w-full p-2 border rounded mb-4"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <button
                className="bg-gray-300 px-4 py-2 rounded-lg"
                onClick={() => setIsEditing(false)}
              >
                Cancel
              </button>
              <button
                className="bg-blue-500 text-white px-4 py-2 rounded-lg"
                onClick={() => setIsEditing(false)}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Fertilizer History Popup */}
      {showFertilizerPopup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center px-4">
          <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-2xl">
            <h2 className="text-2xl font-bold text-center mb-4">Fertilizer History</h2>

          

            {/* Close Button */}
            <div className="mt-6 text-right">
              <button
                className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600"
                onClick={() => setShowFertilizerPopup(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}




      
      <div>
      
      </div>
      <div className="bottom-0 mb-28 left-0 w-screen ">
        <Footer/>






      </div>
    </div>
  );
};

export default Dashboard;
