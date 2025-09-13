import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Repeat, MapPin, Clock } from "lucide-react";

export default function FileAnalysis() {
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);

  const { data: files } = useQuery<any[]>({
    queryKey: ['/api/mcr-files'],
  });

  const { data: analysisData } = useQuery<any>({
    queryKey: ['/api/mcr-files', selectedFileId, 'analysis'],
    enabled: !!selectedFileId,
  });

  const getPatternIcon = (type: string) => {
    switch (type) {
      case 'repetitive':
        return Repeat;
      case 'coordinate_cluster':
        return MapPin;
      case 'timing':
        return Clock;
      default:
        return FileText;
    }
  };

  const getPatternColor = (type: string) => {
    switch (type) {
      case 'repetitive':
        return 'text-green-500 bg-green-500/10';
      case 'coordinate_cluster':
        return 'text-blue-500 bg-blue-500/10';
      case 'timing':
        return 'text-yellow-500 bg-yellow-500/10';
      default:
        return 'text-gray-500 bg-gray-500/10';
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* File Selection */}
      <div className="lg:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle>Seleccionar Archivo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {!files || files.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No hay archivos disponibles</p>
              </div>
            ) : (
              files
                .filter((file: any) => file.status === 'completed')
                .map((file: any) => (
                  <div
                    key={file.id}
                    onClick={() => setSelectedFileId(file.id)}
                    className={`p-3 border rounded-md cursor-pointer transition-colors ${
                      selectedFileId === file.id
                        ? 'bg-primary/10 border-primary'
                        : 'border-border hover:bg-accent'
                    }`}
                    data-testid={`file-item-${file.id}`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">{file.fileName}</p>
                        <p className="text-xs text-muted-foreground">
                          {(file.fileSize / 1024 / 1024).toFixed(1)} MB
                        </p>
                      </div>
                      <div className={`w-3 h-3 rounded-full ${
                        selectedFileId === file.id ? 'bg-primary' : 'border-2 border-primary'
                      }`}></div>
                    </div>
                  </div>
                ))
            )}

            <Button 
              className="w-full mt-4" 
              disabled={!selectedFileId}
              data-testid="button-analyze-file"
            >
              Analizar Archivo
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Analysis Results */}
      <div className="lg:col-span-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Resultados del Análisis</CardTitle>
              {analysisData && (
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Análisis completado</span>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {!selectedFileId ? (
              <div className="text-center py-12 text-muted-foreground">
                <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Selecciona un archivo para ver el análisis</p>
              </div>
            ) : !analysisData ? (
              <div className="text-center py-12 text-muted-foreground">
                <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
                <p>Cargando análisis...</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* File Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-muted/50 rounded-lg p-4">
                    <p className="text-sm text-muted-foreground">Archivo</p>
                    <p className="font-medium">{analysisData.file.fileName}</p>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-4">
                    <p className="text-sm text-muted-foreground">Tamaño</p>
                    <p className="font-medium">
                      {(analysisData.file.fileSize / 1024 / 1024).toFixed(1)} MB
                    </p>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-4">
                    <p className="text-sm text-muted-foreground">Comandos</p>
                    <p className="font-medium">{analysisData.statistics.commands}</p>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-4">
                    <p className="text-sm text-muted-foreground">Tipo</p>
                    <p className="font-medium capitalize">{analysisData.file.mcrType}</p>
                  </div>
                </div>

                {/* Pattern Detection */}
                <div className="space-y-4">
                  <h4 className="font-semibold">Patrones Detectados</h4>
                  
                  {analysisData.patterns.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <p>No se detectaron patrones optimizables</p>
                    </div>
                  ) : (
                    analysisData.patterns.map((pattern: any) => {
                      const Icon = getPatternIcon(pattern.patternType);
                      const colorClasses = getPatternColor(pattern.patternType);
                      
                      return (
                        <div key={pattern.id} className="border border-border rounded-lg p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${colorClasses}`}>
                                <Icon className="w-4 h-4" />
                              </div>
                              <div>
                                <p className="font-medium">{pattern.description}</p>
                                <p className="text-sm text-muted-foreground">
                                  Líneas: {pattern.lineNumbers.join(', ')}
                                </p>
                              </div>
                            </div>
                            <span className={`text-sm px-2 py-1 rounded-full ${colorClasses}`}>
                              {pattern.confidence}% confianza
                            </span>
                          </div>
                          {pattern.optimizationSuggestion && (
                            <p className="text-sm text-muted-foreground">
                              Optimización sugerida: {pattern.optimizationSuggestion}
                            </p>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
