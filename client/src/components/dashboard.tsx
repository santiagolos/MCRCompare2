import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Target, Zap, TrendingUp, FilePlus, GitCompare } from "lucide-react";

interface DashboardData {
  totalFiles: number;
  processedFiles: number;
  totalComparisons: number;
  recentActivity: Array<{
    action: string;
    timestamp: string;
    details?: {
      fileName?: string;
    };
  }>;
}

export default function Dashboard() {
  const { data: dashboardData } = useQuery<DashboardData>({
    queryKey: ['/api/dashboard'],
  });

  const statsCards = [
    {
      title: "Archivos Analizados",
      value: dashboardData?.totalFiles || 0,
      change: "+12%",
      changeLabel: "vs. mes anterior",
      icon: FileText,
      color: "text-primary"
    },
    {
      title: "Patrones Detectados",
      value: "1,247",
      change: "+23%",
      changeLabel: "precisión mejorada",
      icon: Target,
      color: "text-green-500"
    },
    {
      title: "Optimizaciones",
      value: "89",
      change: "-15%",
      changeLabel: "tiempo de proceso",
      icon: Zap,
      color: "text-yellow-500"
    },
    {
      title: "Eficiencia",
      value: "94.7%",
      change: "+5.2%",
      changeLabel: "mejora general",
      icon: TrendingUp,
      color: "text-primary"
    }
  ];

  const analysisTypes = [
    { type: "Perforación", percentage: 45, color: "bg-primary" },
    { type: "Fresado", percentage: 32, color: "bg-green-500" },
    { type: "Corte", percentage: 23, color: "bg-yellow-500" }
  ];

  const recentActivity = dashboardData?.recentActivity || [];

  return (
    <div className="space-y-8">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {statsCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <Card key={index}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{card.title}</p>
                    <p className="text-2xl font-bold">{card.value}</p>
                  </div>
                  <div className={`w-12 h-12 ${card.color}/10 rounded-lg flex items-center justify-center`}>
                    <Icon className={`w-6 h-6 ${card.color}`} />
                  </div>
                </div>
                <div className="mt-4 flex items-center text-sm">
                  <span className="text-green-500">{card.change}</span>
                  <span className="text-muted-foreground ml-1">{card.changeLabel}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Analysis Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Análisis por Tipo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {analysisTypes.map((type, index) => (
              <div key={index}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${type.color}`}></div>
                    <span className="text-sm">{type.type}</span>
                  </div>
                  <span className="text-sm font-medium">{type.percentage}%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2 mt-2">
                  <div 
                    className={`${type.color} h-2 rounded-full transition-all duration-300`}
                    style={{ width: `${type.percentage}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Actividad Reciente</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {recentActivity.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>No hay actividad reciente</p>
                <p className="text-sm">Los archivos procesados aparecerán aquí</p>
              </div>
            ) : (
              recentActivity.map((activity: any, index: number) => (
                <div key={index} className="flex items-center space-x-3 p-3 bg-muted/50 rounded-md">
                  <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                    {activity.action === 'file_uploaded' ? (
                      <FilePlus className="w-4 h-4 text-primary" />
                    ) : (
                      <GitCompare className="w-4 h-4 text-green-500" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{activity.details?.fileName || 'Archivo procesado'}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(activity.timestamp).toLocaleString()}
                    </p>
                  </div>
                  <span className="text-xs bg-green-500/10 text-green-500 px-2 py-1 rounded-full">
                    Exitoso
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
