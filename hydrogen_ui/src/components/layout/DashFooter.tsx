import { type FC } from "react";
import { Link } from "react-router-dom";

const DashboardFooter: FC = () => {
  const currentYear = new Date().getFullYear();
  return (
    <footer className="w-full border-t border-gray-200 dark:border-gray-800 bg-white/90 dark:bg-[#161B22] px-3 py-2 sm:px-4 sm:py-3 flex flex-col gap-2">
      <div className="border-t bg-gray-50 dark:bg-[#1a202c] dark:border-gray-800">
        <div className="container mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between">
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 text-left">© {currentYear} Hydrogen LCA</p>
          <div className="mt-2 flex gap-4 sm:mt-0">
            <Link to="/privacy-policy" className="text-sm text-gray-600 dark:text-gray-300 hover:text-theme-primary dark:hover:text-theme-primary-dark">
              Privacy Policy
            </Link>
            <Link to="/terms-of-service" className="text-sm text-gray-600 dark:text-gray-300 hover:text-theme-primary dark:hover:text-theme-primary-dark">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default DashboardFooter;
