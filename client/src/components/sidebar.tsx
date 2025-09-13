import { FileText, BarChart3, Upload, Search, GitCompare, FilePlus, ChartLine } from "lucide-react";

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export default function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', icon: BarChart3, label: 'Dashboard' },
    { id: 'upload', icon: Upload, label: 'Subir Archivos' },
    { id: 'analysis', icon: Search, label: 'Análisis' },
    { id: 'comparison', icon: GitCompare, label: 'Comparación' },
    { id: 'generator', icon: FilePlus, label: 'Generador MCR' },
    { id: 'results', icon: ChartLine, label: 'Resultados' },
  ];

  return (
    <div className="w-64 bg-card border-r border-border flex flex-col">
      {/* Logo and Title */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <FileText className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold">MCR Analyzer</h1>
            <p className="text-sm text-muted-foreground">Desktop v1.0</p>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-4 space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center space-x-3 px-3 py-2 rounded-md text-left transition-colors ${
                isActive 
                  ? 'bg-primary text-primary-foreground' 
                  : 'hover:bg-accent hover:text-accent-foreground'
              }`}
              data-testid={`nav-${item.id}`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Status Footer */}
      <div className="p-4 border-t border-border">
        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          <span>Sistema activo</span>
        </div>
        <div className="mt-2 text-xs text-muted-foreground">
          Archivos procesados: <span>127</span>
        </div>
      </div>
    </div>
  );
}
