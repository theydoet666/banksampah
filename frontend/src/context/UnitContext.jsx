import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../services/supabaseClient.js';

const UnitContext = createContext(null);

export function UnitProvider({ children }) {
  const [units, setUnits] = useState([]);
  const [selectedUnit, setSelectedUnit] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('units')
      .select('*')
      .order('nama_unit', { ascending: true })
      .then(({ data, error }) => {
        if (!error) setUnits(data || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const value = { units, selectedUnit, setSelectedUnit, loading };
  return <UnitContext.Provider value={value}>{children}</UnitContext.Provider>;
}

export function useUnits() {
  const ctx = useContext(UnitContext);
  if (!ctx) throw new Error('useUnits must be used within UnitProvider');
  return ctx;
}
