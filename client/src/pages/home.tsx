import { useState } from "react";
import Sidebar from "@/components/sidebar";
import Dashboard from "@/components/dashboard";
import FileUpload from "@/components/file-upload";
import FileAnalysis from "@/components/file-analysis";
import FileComparison from "@/components/file-comparison";
import MCRGenerator from "@/components/mcr-generator";
import ResultsView from "@/components/results-view";
import SettingsModal from "@/components/settings-modal";
import { Download, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";

type Tab = 'dashboard' | 'upload' | 'analysis' | 'comparison' | 'generator' | 'results';

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const tabTitles: Record<Tab, string> = {
    'dashboard': 'Dashboard',
    'upload': 'Subir Archivos',
    'analysis': 'Análisis de Archivos',
    'comparison': 'Comparación de Archivos',
    'generator': 'Generador MCR',
    'results': 'Resultados y Estadísticas'
  };

  const tabDescriptions: Record<Tab, string> = {
    'dashboard': 'Resumen general del sistema de análisis MCR',
    'upload': 'Carga y gestión de archivos MCR para análisis',
    'analysis': 'Análisis detallado de patrones y optimizaciones',
    'comparison': 'Comparación entre múltiples archivos MCR',
    'generator': 'Generación de archivos MCR desde plantillas',
    'results': 'Historial completo de análisis y resultados'
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'upload':
        return <FileUpload />;
      case 'analysis':
        return <FileAnalysis />;
      case 'comparison':
        return <FileComparison />;
      case 'generator':
        return <MCRGenerator />;
      case 'results':
        return <ResultsView />;
      default:
        return <Dashboard />;
    }
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab as Tab);
  };

  return (
    <div className="flex h-screen bg-background">
      <Sidebar activeTab={activeTab} onTabChange={handleTabChange} />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-card border-b border-border p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">{tabTitles[activeTab]}</h2>
              <p className="text-sm text-muted-foreground">{tabDescriptions[activeTab]}</p>
            </div>
            <div className="flex items-center space-x-3">
              <Button variant="secondary" size="sm" data-testid="button-export">
                <Download className="w-4 h-4 mr-2" />
                Exportar
              </Button>
              <Button 
                size="sm" 
                data-testid="button-settings"
                onClick={() => setSettingsOpen(true)}
              >
                <Settings className="w-4 h-4 mr-2" />
                Configuración
              </Button>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-auto p-6">
          {renderTabContent()}
        </main>
      </div>

      {/* Settings Modal */}
      <SettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  );
}
