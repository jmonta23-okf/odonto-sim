/**
 * Pàgina /preparation - Fase de Preparació del Gabinet
 * © 2026 Josep Montañà Piqué - CC BY-NC-SA 4.0
 */
import { useNavigate } from 'react-router-dom';
import { PreparationPhase } from '../modules/preparation/PreparationPhase';

export function PreparationPage() {
  const navigate = useNavigate();

  const handleProceed = () => {
    navigate('/simulation');
  };

  return <PreparationPhase onProceedToSimulation={handleProceed} />;
}
