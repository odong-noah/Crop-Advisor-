import { useState } from "react";
import { Eye, EyeOff } from "lucide-react"; // Icons for password visibility
import { Link } from 'react-router-dom';

import LogoutButton from "../components/LogoutButton";
import { useNavigate } from 'react-router-dom';

const Account = () => {
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showProfilePicModal, setShowProfilePicModal] = useState(false);

  const [username, setUsername] = useState("Noah odong");
  const [email, setEmail] = useState("noah@gmail.com");

  const [profilePic, setProfilePic] = useState("https://via.placeholder.com/150");
  const [selectedFile, setSelectedFile] = useState(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);


  const handleProfilePicChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setProfilePic(URL.createObjectURL(file)); // Preview image
    }
  };

  const handleSaveProfilePic = () => {
    if (selectedFile) {
      // You can upload 'selectedFile' to a server here
      setShowProfilePicModal(false);
    }
  };

  // handle logout notification
   const navigate = useNavigate();
  const handleUserLogout = () => {
    console.log("User logged out");
    // Add your logout logic (e.g., remove auth token, redirect to login)
    navigate("/");
  };


  return (
    
    <div className="flex flex-col items-center min-h-screen bg-gray-900 text-white p-6">
       {/* Navigation Bar */}
       <div className="fixed mt-0  top-0 left-0 w-full z-50">
      <nav className="bg-green-700 bg-gradient-to-t from-green-700 to-slate-200 fixed w-screen  text-blac p-4 shadow-lg">
        <div className="container mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold  text-black">CropAdvisor</h1>
         
          <ul className="flex space-x-6">
            <li><Link to="/home" className="hover:underline  text-black">Home</Link></li>
           
            
            <li><a href="#contact" className="hover:underline text-black">Contact</a></li>
            <LogoutButton onLogout={handleUserLogout} />
            
          </ul>
        </div>
      </nav>
      </div>
      

        
            

      <h1 className="text-3xl mt-20 font-bold mb-8">Account Settings</h1>

      {/* Profile Picture */}
      <div className="relative mt-14 w-32 h-32 mb-6">
        <img
          src={profilePic}
          alt="Profile"
          className="w-32 h-32 rounded-full object-cover border-4 border-gray-300 shadow-lg"
        />
        <button
          onClick={() => setShowProfilePicModal(true)}
          className="absolute bottom-0 right-0 bg-blue-600 px-3 py-1 text-xs rounded-full hover:bg-blue-700 transition"
        >
          Change
        </button>
      </div>

      {/* Change Profile Picture Modal */}
      {showProfilePicModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white p-6 rounded-lg text-black w-96 shadow-lg">
            <h2 className="text-lg font-semibold mb-6">Change Profile Picture</h2>
            <div className="flex flex-col items-center space-y-4">
              {selectedFile ? (
                <img src={profilePic} alt="Preview" className="w-32 h-32 rounded-full object-cover border-4 border-gray-300 shadow-lg" />
              ) : (
                <p className="text-gray-500">No image selected</p>
              )}
              <input type="file" accept="image/*" onChange={handleProfilePicChange} className="p-2 border rounded w-full" />
            </div>
            <div className="flex justify-end space-x-2 mt-6">
              <button
                onClick={() => setShowProfilePicModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveProfilePic}
                className="px-4 py-2 text-white bg-blue-600 rounded-md hover:bg-blue-700 transition"
              >
                Save Picture
              </button>
            </div>
          </div>
        </div>
      )}



      {/* User Info */}
      <div className="text-center mb-6">
        <p className="text-xl font-medium">{username}</p>
        <p className="text-gray-400">{email}</p>
      </div>

      {/* Action Buttons with Spacing */}
      <div className=" gap-16 space-y-6">
        <button
          onClick={() => setShowEditUserModal(true)}
          className="w-64 bg-blue-600 px-4 gap-28 py-2 rounded-md hover:bg-blue-700 transition"
        >
          Edit User Info
        </button>

        <div className="mt-8">
        <button
          onClick={() => setShowChangePasswordModal(true)}
          className="w-64 bg-red-600 px-4 py-2 rounded-md hover:bg-red-700 transition"
        >
          Change Password
        </button>
        </div>
      </div>

      <div className="mt-16 place-items-end"><LogoutButton onLogout={handleUserLogout} />
      </div>

      {/* Edit User Info Modal */}
      {showEditUserModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white p-6 rounded-lg text-black w-96 shadow-lg">
            <h2 className="text-lg font-semibold mb-6">Edit User Info</h2>
            <div className="space-y-4">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full p-3 border rounded"
                placeholder="Username"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-3 border rounded"
                placeholder="Email"
              />
            </div>
            <div className="flex justify-end space-x-2 mt-6">
              <button
                onClick={() => setShowEditUserModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => setShowEditUserModal(false)}
                className="px-4 py-2 text-white bg-blue-600 rounded-md hover:bg-blue-700 transition"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {showChangePasswordModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white p-6 rounded-lg text-black w-96 shadow-lg">
            <h2 className="text-lg font-semibold mb-6">Change Password</h2>
            <div className="space-y-4">
              {/* Current Password */}
              <div className="relative">
                <input
                  type={showCurrentPassword ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full p-3 border rounded"
                  placeholder="Current Password"
                />
                <button
                  type="button"
                  className="absolute top-3 right-3 text-gray-500"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                >
                  {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* New Password */}
              <div className="relative">
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full p-3 border rounded"
                  placeholder="New Password"
                />
                <button
                  type="button"
                  className="absolute top-3 right-3 text-gray-500"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                >
                  {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* Confirm Password */}
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full p-3 border rounded"
                  placeholder="Confirm New Password"
                />
                <button
                  type="button"
                  className="absolute top-3 right-3 text-gray-500"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div className="flex justify-end space-x-2 mt-6">
              <button
                onClick={() => setShowChangePasswordModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => setShowChangePasswordModal(false)}
                className="px-4 py-2 text-white bg-red-600 rounded-md hover:bg-red-700 transition"
              >
                Update Password
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Account;
