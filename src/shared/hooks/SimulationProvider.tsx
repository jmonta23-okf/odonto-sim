import React, { createContext, useContext, useEffect } from 'react';
import { useSimulationStore } from './useSimulationStore';
import { db } from '@/data/database';

interface SimulationContextType {
  store: ReturnType<typeof useSimulationStore>;
}

const SimulationContext = createContext<SimulationContextType | null>(null);

export const SimulationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const store = useSimulationStore();
  
  // Carregar dades inicials de IndexedDB
  useEffect(() => {
    const initializeData = async () => {
      try {
        // Verificar si hi ha dades seed
        const patientCount = await db.patients.count();
        if (patientCount === 0) {
          console.log('🔄 Inicialitzant base de dades amb pacients simulats...');
          // Aquí es cridaria el seed generator
        }
      } catch (error) {
        console.error('Error inicialitzant base de dades:', error);
      }
    };
    
    initializeData();
  }, []);
  
  return (
    <SimulationContext.Provider value={{ store }}>
      {children}
    </SimulationContext.Provider>
  );
};

export const useSimulation = () => {
  const context = useContext(SimulationContext);
  if (!context) {
    throw new Error('useSimulation must be used within SimulationProvider');
  }
  return context.store;
};
