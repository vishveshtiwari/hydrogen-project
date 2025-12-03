import { useState, useEffect } from 'react';
import axios from 'axios';

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

export interface ProductionMethod {
  id: number;
  name: string;
  description: string;
  base_efficiency: number;
  base_cost: number;
  simulation_type: string;
  is_active: boolean;
}

export interface ProductionMethodOption {
  value: string;
  label: string;
  id: number;
}

export const useProductionMethods = (simulationType?: string, includeCostAnalysis: boolean = false) => {
  const [productionMethods, setProductionMethods] = useState<ProductionMethod[]>([]);
  const [methodOptions, setMethodOptions] = useState<ProductionMethodOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProductionMethods = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const url = simulationType 
          ? `${apiBaseUrl}/production-methods/?simulation_type=${simulationType}`
          : `${apiBaseUrl}/production-methods/`;
        
        const response = await axios.get(url, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
            'Content-Type': 'application/json',
          },
        });

        const methods = response.data;
        setProductionMethods(methods);
        
        // Filter methods based on includeCostAnalysis parameter
        const filteredMethods = methods.filter((method: ProductionMethod) => {
          if (includeCostAnalysis) {
            return true; // Include all methods when cost analysis is needed
          }
          // Exclude cost analysis methods by default
          const isCostAnalysis = method.simulation_type?.includes('cost') || 
                                method.name?.toLowerCase().includes('cost');
          return !isCostAnalysis;
        });
        
        const options = filteredMethods.map((method: ProductionMethod) => ({
          value: method.id.toString(), // Use ID as value to avoid duplicates
          label: method.name,
          id: method.id,
        }));
        
        setMethodOptions(options);
      } catch (err) {
        console.error('Error fetching production methods:', err);
        setError('Failed to fetch production methods');
        setProductionMethods([]);
        setMethodOptions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProductionMethods();
  }, [simulationType, includeCostAnalysis]);

  const refetch = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const url = simulationType 
        ? `${apiBaseUrl}/production-methods/?simulation_type=${simulationType}`
        : `${apiBaseUrl}/production-methods/`;
      
      const response = await axios.get(url, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
          'Content-Type': 'application/json',
        },
      });

      const methods = response.data;
      setProductionMethods(methods);
      
      const options = methods.map((method: ProductionMethod) => ({
        value: method.simulation_type,
        label: method.name,
        id: method.id,
      }));
      
      setMethodOptions(options);
    } catch (err) {
      console.error('Error fetching production methods:', err);
      setError('Failed to fetch production methods');
      setProductionMethods([]);
      setMethodOptions([]);
    } finally {
      setLoading(false);
    }
  };

  return {
    productionMethods,
    methodOptions,
    loading,
    error,
    refetch
  };
};

// Legacy method arrays for backward compatibility during transition
export const LEGACY_SIM_METHODS = [
  { value: "pem", label: "PEM Electrolysis" },
  { value: "alkaline", label: "Alkaline Electrolysis" },
  { value: "solidoxide", label: "Solid Oxide" },
  { value: "biomass", label: "Biomass" },
  { value: "ghci", label: "GHCI" },
];

export const LEGACY_GHCI_METHODS = [
  { label: "PEM Electrolysis", value: "pem" },
  { label: "Alkaline Electrolysis", value: "alkaline" },
  { label: "Solid Oxide Electrolysis", value: "solid_oxide" },
];

export const LEGACY_SIMULATION_METHODS = [
  { label: "PEM Electrolysis", value: "pem" },
  { label: "Alkaline Electrolysis", value: "alkaline" },
  { label: "Solid Oxide Electrolysis", value: "solid-oxide" },
  { label: "Biomass Gasification", value: "biomass" },
];
