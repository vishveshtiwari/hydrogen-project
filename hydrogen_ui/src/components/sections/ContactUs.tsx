import React, { useState } from 'react';
import { FaEnvelope } from 'react-icons/fa';
import { FiX } from 'react-icons/fi';
import axios from 'axios';
 
const ContactUsFloating: React.FC = () => {
  const [open, setOpen] = useState(false);
 
  const handleOpen = () => {
    console.log('Contact Us window opened');
    setOpen(true);
  };

  const handleClose = () => {
    console.log('Contact Us window closed');
    setOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const name = (form.elements.namedItem('name') as HTMLInputElement).value;
    const email = (form.elements.namedItem('email') as HTMLInputElement).value;
    const message = (form.elements.namedItem('message') as HTMLTextAreaElement).value;
    console.log('Submitting contact form:', { name, email, message });

    try {
      const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;
      console.log('Sending POST to:', `${apiBaseUrl}/contact/`);
      const response = await axios.post(`${apiBaseUrl}/contact/`, { name, email, message });
      console.log('Contact form submitted successfully:', response.data);
      alert('Thank you for contacting us!');
      setOpen(false);
    } catch (error) {
      console.error('Error submitting contact form:', error);
      alert('Failed to send message. Please try again.');
    }
  };

  return (
    <>
      {/* Floating Icon */}
      <button
        className="fixed bottom-8 right-8 z-50 bg-green-600 hover:bg-green-700 text-white rounded-full shadow-lg p-4 flex items-center justify-center transition-all duration-300 dark:bg-green-500 dark:hover:bg-green-400 md:bottom-8 md:right-8 sm:bottom-4 sm:right-4"
        onClick={handleOpen}
        aria-label="Contact Us"
        style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.2)' }}
      >
        <FaEnvelope size={28} className="text-green-100 dark:text-green-50" />
      </button>
      {/* Popup Window */}
      {open && (
        <div className="fixed bottom-24 right-8 z-50 w-80 bg-white/70 dark:bg-white/10 backdrop-blur-xl rounded-2xl shadow-2xl p-6 flex flex-col gap-4 border border-white/30 dark:border-white/20 animate-fade-in md:bottom-24 md:right-8 sm:bottom-4 sm:right-2 sm:w-[95vw] sm:max-w-xs">
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">Contact Us</h2>
            <button
              className="text-gray-500 hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-100 p-1 rounded-full focus:outline-none focus:ring-2 focus:ring-green-500"
              onClick={handleClose}
              aria-label="Close"
            >
              <FiX size={22} />
            </button>
          </div>
          <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
            <input type="text" name="name" placeholder="Your Name" className="border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700" required />
            <input type="email" name="email" placeholder="Your Email" className="border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700" required />
            <textarea name="message" placeholder="Your Message" className="border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700" rows={3} required />
            <button type="submit" className="bg-green-600 hover:bg-green-700 dark:bg-green-500 dark:hover:bg-green-400 text-white font-semibold rounded-lg py-2 mt-2">Send</button>
          </form>
        </div>
      )}
    </>
  );
};
 
export default ContactUsFloating;