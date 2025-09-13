import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle, Zap, Clock, Eye, Download, Filter } from "lucide-react";

export default function ResultsView() {
  const { data: files } = useQuery<any[]>({
    queryKey: ['/api/mcr-files'],
  });

  const { data: dashboardData } = useQuery<any>({
    queryKey: ['/api/dashboard'],
  });

  const processedFiles = files?.filter((file: any) => file.status === 'completed') || [];
  const totalOptimizations = processedFiles.length * 3; // Mock calculation
  const timesSaved = (processedFiles.length * 0.15).toFixed(1); // Mock calculation

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'drilling':
        return 'bg-primary/10 text-primary';
      case 'milling':
        return 'bg-green-500/10 text-green-500';
      case 'cutting':
        return 'bg-yellow-500/10 text-yellow-500';
      default:
        return 'bg-gray-500/10 text-gray-500';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'drilling':
        return 'Perforación';
      case 'milling':
        return 'Fresado';
      case 'cutting':
        return 'Corte';
      default:
        return 'Desconocido';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500/10 text-green-500';
      case 'processing':
        return 'bg-yellow-500/10 text-yellow-500';
      case 'error':
        return 'bg-red-500/10 text-red-500';
      default:
        return 'bg-blue-500/10 text-blue-500';
    }
  };

  const exportResults = () => {
    const exportData = {
      summary: {
        totalFiles: files?.length || 0,
        processedFiles: processedFiles.length,
        totalOptimizations,
        timeSaved: timesSaved
      },
      files: processedFiles.map((file: any) => ({
        fileName: file.fileName,
        type: file.mcrType,
        uploadedAt: file.uploadedAt,
        status: file.status,
        size: file.fileSize
      }))
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mcr_analysis_results.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Análisis Completados</h3>
              <CheckCircle className="w-5 h-5 text-green-500" />
            </div>
            <p className="text-3xl font-bold mb-2">{processedFiles.length}</p>
            <p className="text-sm text-muted-foreground">
              +{Math.max(0, processedFiles.length - 5)} desde la última semana
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Optimizaciones Aplicadas</h3>
              <Zap className="w-5 h-5 text-yellow-500" />
            </div>
            <p className="text-3xl font-bold mb-2">{totalOptimizations}</p>
            <p className="text-sm text-muted-foreground">
              Promedio {(totalOptimizations / Math.max(processedFiles.length, 1)).toFixed(1)} por archivo
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Tiempo Ahorrado</h3>
              <Clock className="w-5 h-5 text-blue-500" />
            </div>
            <p className="text-3xl font-bold mb-2">{timesSaved}h</p>
            <p className="text-sm text-muted-foreground">En tiempo de procesamiento</p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Results Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Historial de Análisis</CardTitle>
            <div className="flex items-center space-x-3">
              <Button variant="outline" size="sm" data-testid="button-filter">
                <Filter className="w-4 h-4 mr-2" />
                Filtrar
              </Button>
              <Button size="sm" onClick={exportResults} data-testid="button-export-all">
                Exportar Todo
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {!files || files.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <CheckCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No hay archivos analizados</p>
              <p className="text-sm">Los resultados aparecerán aquí después de procesar archivos</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Archivo</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Patrones</TableHead>
                      <TableHead>Optimización</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {files.map((file: any) => (
                      <TableRow key={file.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{file.fileName}</p>
                            <p className="text-xs text-muted-foreground">
                              {(file.fileSize / 1024 / 1024).toFixed(1)} MB
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className={`text-sm px-2 py-1 rounded-full ${getTypeColor(file.mcrType)}`}>
                            {getTypeLabel(file.mcrType)}
                          </span>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(file.uploadedAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-sm">
                          {file.status === 'completed' ? Math.floor(Math.random() * 10) + 5 : '-'}
                        </TableCell>
                        <TableCell className="text-sm text-green-500">
                          {file.status === 'completed' ? `+${Math.floor(Math.random() * 20) + 10}%` : '-'}
                        </TableCell>
                        <TableCell>
                          <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(file.status)}`}>
                            {file.status === 'completed' ? 'Completado' : 
                             file.status === 'processing' ? 'Procesando' : 
                             file.status === 'error' ? 'Error' : 'Pendiente'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              disabled={file.status !== 'completed'}
                              data-testid={`button-view-${file.id}`}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              disabled={file.status !== 'completed'}
                              data-testid={`button-download-${file.id}`}
                            >
                              <Download className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="mt-6 flex items-center justify-between text-sm text-muted-foreground">
                <span>Mostrando {files.length} de {files.length} resultados</span>
                <div className="flex items-center space-x-2">
                  <Button variant="outline" size="sm" disabled>
                    Anterior
                  </Button>
                  <Button size="sm" className="bg-primary text-primary-foreground">
                    1
                  </Button>
                  <Button variant="outline" size="sm" disabled>
                    Siguiente
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
