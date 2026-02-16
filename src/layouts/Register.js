import React from 'react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom'
import Footer from "../components/Footer";


export default function Register(){

     const navigate = useNavigate();
    
      const handleRegister = () => {
        // Navigate to the home page after clicking the login button
        navigate('/');
      };
    
    return(
        <div className="min-h-screen flex flex-col">
        {/* Navigation Bar */}
        <nav className="bg-green-700 bg-gradient-to-b h-24 from-green-700 to-gray-200 text-black p-4 shadow-lg">
          <div className="container mx-auto flex justify-between items-center">
            <h1 className="text-2xl font-bold  text-black">CropAdvisor</h1>
           
            <ul className="flex space-x-6">
              
            <li><a href="#contact" className="hover:underline text-black">Contact</a></li>
              <li><Link to="/"  className="hover:underline  text-black">Login</Link></li>
             
             
              
              
              
            </ul>
          </div>
        </nav>
        
        
  
      <div className="container items-center justify-center mx-auto flex p-10 lg:p-20 bg-cover w-screen h-screen " style={{ backgroundImage: "url('wheat.jpg')" }} >
      <div className='w-11/12 items-center justify-center sm:w-5/12 md:w-3/12 text-sm glass'>
  
  <div className='w-full text-center items-center my-3'>
      <h2 className='text-2x1 text-black font-medium'>Register</h2>
  </div>
  <form className=' '> 

     <div className="flex border-black border-b-2 mx-5 my-7 py-1">
          <input type='email' className='w-10/12 bg-transparent outline-none' placeholder='Enter your name'/>
          <div className='w-11/12 flex items-center justify-center placeholder-black'>
          
              
              <i className='fa-solid fa-user text-xl'></i>
  
          </div>
  
      </div>
  
  
      <div className="flex border-black border-b-2 mx-5 my-7 py-1">
          <input type='email' className='w-10/12 bg-transparent outline-none' placeholder='Enter your E-mail'/>
          <div className='w-11/12 flex items-center justify-center placeholder-black'>
          
              
              <i className='fa-solid fa-envelope text-xl'></i>
  
          </div>
  
      </div>
  
  
      <div className="flex border-black border-b-2 mx-5 my-7 py-1">
          <input type='password' className='w-10/12 bg-transparent outline-none' placeholder='Create a password'/>
          <div className='w-11/12 flex items-center justify-center placeholder-black'>
              <i className='fa-solid fa-lock text-xl'></i>
  
          </div>
  
             
          
      </div>
  
     <div className='mx-5 my-7 py-2'>
          <button onClick={handleRegister} className='bg-black w-full h-[35px] rounded-3xl text-white'>Register</button>
      </div>
  
      <div className='mx-3 my-2 py-2 flex items-center justify-center '>
          <p >Already have an Account?<Link to="/" className=' cursor-pointer'>Login</Link> </p>
      </div>
  
  </form>
  
  
  </div>
  
      </div>
  
  
  
      
  
  
  
     
  
  
  
        <div>
        {/* Other content of your component */}
  
        {/* Footer */}
         <Footer />
      </div>
      </div>

    
    );
}
