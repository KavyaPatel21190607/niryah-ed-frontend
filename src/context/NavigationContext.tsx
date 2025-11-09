import React, { createContext, useContext, useState } from 'react';

interface NavigationContextType {
  currentPage: string;
  navigateTo: (page: string) => void;
  pageData: any;
  setPageData: (data: any) => void;
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

export const NavigationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Check for special routes in URL on initial load
  const getInitialPage = () => {
    const path = window.location.pathname;
    const search = window.location.search;
    const fullUrl = window.location.href;
    
    console.log('🔍 NavigationContext - Detecting route:', { path, search, fullUrl });
    
    // Check for email verification
    if (path.includes('verify-email') || fullUrl.includes('verify-email')) {
      console.log('✅ Detected email verification page');
      return 'email-verification';
    }
    
    // Check for password reset
    if (path.includes('reset-password') || fullUrl.includes('reset-password')) {
      console.log('✅ Detected password reset page');
      return 'reset-password';
    }
    
    console.log('📍 Default to dashboard');
    return 'dashboard';
  };

  const [currentPage, setCurrentPage] = useState(getInitialPage());
  const [pageData, setPageData] = useState<any>(null);

  const navigateTo = (page: string) => {
    setCurrentPage(page);
    window.scrollTo(0, 0);
    
    // Update URL for special pages
    if (page === 'email-verification' || page === 'reset-password') {
      window.history.pushState({}, '', `/${page}${window.location.search}`);
    }
  };

  return (
    <NavigationContext.Provider value={{ currentPage, navigateTo, pageData, setPageData }}>
      {children}
    </NavigationContext.Provider>
  );
};

export const useNavigation = () => {
  const context = useContext(NavigationContext);
  if (context === undefined) {
    throw new Error('useNavigation must be used within a NavigationProvider');
  }
  return context;
};
