import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TrendingUp, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function FileComparison() {
  const [fileAId, setFileAId] = useState<string>("");
  const [fileBId, setFileBId] = useState<string>("");
  const [comparisonResult, setComparisonResult] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: files } = useQuery<any[]>({
    queryKey: ['/api/mcr-files'],
  });

  const { data: comparisons } = useQuery<any[]>({
    queryKey: ['/api/comparisons'],
  });

  const compareMutation = useMutation({
    mutationFn: async ({ fileAId, fileBId }: { fileAId: string; fileBId: string }) => {
      const response = await apiRequest('POST', '/api/comparisons', { fileAId, fileBId });
      return response.json();
    },
    onSuccess: (data) => {
      setComparisonResult(data);
      queryClient.invalidateQueries({ queryKey: ['/api/comparisons'] });
      toast({
        title: "Comparación completada",
        description: "Los archivos han sido comparados exitosamente.",
      });
    },
    onError: () => {
      toast({
        title: "Error en la comparación",
        description: "No se pudo completar la comparación.",
        variant: "destructive",
      });
    },
  });

  const handleCompare = () => {
    if (fileAId && fileBId && fileAId !== fileBId) {
      compareMutation.mutate({ fileAId, fileBId });
    }
  };

  const getFileById = (id: string) => {
    return files?.find((file: any) => file.id === id);
  };

  const exportComparison = () => {
    if (comparisonResult) {
      const dataStr = JSON.stringify(comparisonResult, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'comparison_result.json';
      link.click();
      URL.revokeObjectURL(url);
    }
  };

  const availableFiles = files?.filter((file: any) => file.status === 'completed') || [];

  return (
    <div className="space-y-6">
      {/* File Selection for Comparison */}
      <Card>
        <CardHeader>
          <CardTitle>Seleccionar Archivos para Comparar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium mb-2">Archivo A</label>
              <Select value={fileAId} onValueChange={setFileAId}>
                <SelectTrigger data-testid="select-file-a">
                  <SelectValue placeholder="Seleccionar archivo A" />
                </SelectTrigger>
                <SelectContent>
                  {availableFiles.map((file: any) => (
                    <SelectItem key={file.id} value={file.id}>
                      {file.fileName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Archivo B</label>
              <Select value={fileBId} onValueChange={setFileBId}>
                <SelectTrigger data-testid="select-file-b">
                  <SelectValue placeholder="Seleccionar archivo B" />
                </SelectTrigger>
                <SelectContent>
                  {availableFiles.map((file: any) => (
                    <SelectItem key={file.id} value={file.id}>
                      {file.fileName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button 
            onClick={handleCompare}
            disabled={!fileAId || !fileBId || fileAId === fileBId || compareMutation.isPending}
            className="mt-4"
            data-testid="button-start-comparison"
          >
            {compareMutation.isPending ? "Comparando..." : "Iniciar Comparación"}
          </Button>
        </CardContent>
      </Card>

      {/* Comparison Results */}
      {comparisonResult && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* File A Details */}
            <Card>
              <CardHeader>
                <CardTitle className="text-primary">
                  Archivo A: {getFileById(comparisonResult.fileAId)?.fileName}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tamaño:</span>
                  <span>{comparisonResult.results.sizeComparison.fileA} bytes</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Líneas:</span>
                  <span>{comparisonResult.results.lineComparison.fileA}</span>
                </div>
              </CardContent>
            </Card>

            {/* File B Details */}
            <Card>
              <CardHeader>
                <CardTitle className="text-green-500">
                  Archivo B: {getFileById(comparisonResult.fileBId)?.fileName}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tamaño:</span>
                  <span>{comparisonResult.results.sizeComparison.fileB} bytes</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Líneas:</span>
                  <span>{comparisonResult.results.lineComparison.fileB}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Differences Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Análisis de Diferencias</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border border-green-500/20 bg-green-500/5 rounded-lg p-4">
                <div className="flex items-center space-x-3 mb-2">
                  <TrendingUp className="w-5 h-5 text-green-500" />
                  <span className="font-medium text-green-500">Mejoras Detectadas</span>
                </div>
                <ul className="text-sm space-y-1 text-muted-foreground">
                  {comparisonResult.results.improvements.map((improvement: string, index: number) => (
                    <li key={index}>• {improvement}</li>
                  ))}
                </ul>
              </div>

              <div className="border border-blue-500/20 bg-blue-500/5 rounded-lg p-4">
                <div className="flex items-center space-x-3 mb-2">
                  <Info className="w-5 h-5 text-blue-500" />
                  <span className="font-medium text-blue-500">Diferencias Principales</span>
                </div>
                <ul className="text-sm space-y-1 text-muted-foreground">
                  {comparisonResult.results.differences.map((difference: string, index: number) => (
                    <li key={index}>• {difference}</li>
                  ))}
                </ul>
              </div>

              <div className="flex space-x-3">
                <Button onClick={exportComparison} data-testid="button-export-comparison">
                  Exportar Comparación
                </Button>
                <Button variant="secondary" data-testid="button-view-details">
                  Ver Detalles
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Previous Comparisons */}
      {comparisons && comparisons.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Comparaciones Anteriores</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {comparisons.map((comparison: any) => (
              <div key={comparison.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-md">
                <div>
                  <p className="text-sm font-medium">
                    {getFileById(comparison.fileAId)?.fileName} vs {getFileById(comparison.fileBId)?.fileName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(comparison.createdAt).toLocaleString()}
                  </p>
                </div>
                <Button variant="ghost" size="sm" data-testid={`button-view-comparison-${comparison.id}`}>
                  Ver Resultados
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
