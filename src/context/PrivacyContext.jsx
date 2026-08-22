import { createContext, useContext, useEffect, useState } from 'react';

const PrivacyContext = createContext();

export function PrivacyProvider({ children }) {
  const [isPrivate, setIsPrivate] = useState(() => {
    const saved = localStorage.getItem('privacy_mode');
    return saved === 'true';
  });

  useEffect(() => {
    localStorage.setItem('privacy_mode', isPrivate);
  }, [isPrivate]);

  const togglePrivacy = () => {
    setIsPrivate((prev) => !prev);
  };

  const formatAmount = (value) => {
    if (isPrivate) return 'R$ •••••';
    const num = Number(value) || 0;
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(num);
  };

  return (
    <PrivacyContext.Provider value={{ isPrivate, togglePrivacy, formatAmount }}>
      {children}
    </PrivacyContext.Provider>
  );
}

export function usePrivacy() {
  const context = useContext(PrivacyContext);
  if (!context) {
    throw new Error('usePrivacy deve ser usado dentro de um PrivacyProvider');
  }
  return context;
}
