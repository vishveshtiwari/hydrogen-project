import { type FC } from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';

const Layout: FC = () => {
  return (
  <div className="flex min-h-screen flex-col text-theme-text-dark dark:text-theme-text-light fluid-bg">
      <Header />
      <main className="flex-grow">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
