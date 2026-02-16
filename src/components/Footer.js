// src/components/Footer.js
import React from "react";

const Footer = () => {
  return (
    <div>
    {/* Other content of your component */}

    {/* Footer */}
    <footer id='contact' className="bg-green-600   bg-gradient-to-t from-green-700 to-slate-200 p-6 h-64">
      <div> <p className="text-center text-sm ">Contacts us via:</p></div>
      <div className="max-w-screen-xl mx-auto flex flex-col items-center">

        {/* Social Media Icons Section */}
        <div className="flex space-x-6 mb-6">
          <a
            href="https://www.facebook.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-3xl text-gray-600 hover:text-blue-600"
          >
            <i className="fab fa-facebook"></i>
          </a>

          <a
            href="https://www.youtube.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-3xl text-gray-600 hover:text-blue-600"
          >
            <i className="fab fa-youtube"></i>
          </a>



          <a
            href="https://www.instagram.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-3xl text-gray-600 hover:text-pink-600"
          >
            <i className="fab fa-instagram"></i>
          </a>
          <a
            href="https://wa.me"
            target="_blank"
            rel="noopener noreferrer"
            className="text-3xl text-gray-600 hover:text-green-600"
          >
            <i className="fab fa-whatsapp"></i>
          </a>
          <a
            href="tel:+256-768182448"
            target="+256-768182448"
            rel="noopener noreferrer"
            className="text-3xl text-gray-600 hover:text-blue-600"
          >
            <i className="fas fa-phone"></i>
          </a>
        </div>

        {/* Statement Section */}
        <div className="flex justify-center">
          <p className="text-center text-lg text-teal-50">
            CropAdvisor to help farmers plant better and wisely.
          </p>
        </div>

      </div>
    </footer>

    {/* Other content of your component */}
  </div>
   
  );
};

export default Footer;
