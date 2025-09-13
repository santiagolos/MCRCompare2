import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { UploadCloud, FileText, MoreHorizontal } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function FileUpload() {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: files } = useQuery<any[]>({
    queryKey: ['/api/mcr-files'],
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      
      return await apiRequest('POST', '/api/mcr-files', formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/mcr-files'] });
      toast({
        title: "Archivo subido exitosamente",
        description: "El archivo se está procesando en segundo plano.",
      });
      setUploading(false);
      setUploadProgress(0);
    },
    onError: () => {
      toast({
        title: "Error al subir archivo",
        description: "Por favor, intenta nuevamente.",
        variant: "destructive",
      });
      setUploading(false);
      setUploadProgress(0);
    },
  });

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      setUploading(true);
      setUploadProgress(25);
      
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      uploadMutation.mutate(file);
    }
  }, [uploadMutation]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/plain': ['.mcr', '.txt'],
    },
    maxSize: 50 * 1024 * 1024, // 50MB
    multiple: false,
  });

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

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Procesado';
      case 'processing':
        return 'Procesando';
      case 'error':
        return 'Error';
      default:
        return 'Pendiente';
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* File Upload Area */}
      <Card>
        <CardContent className="p-8">
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors cursor-pointer ${
              isDragActive 
                ? 'border-primary/50 bg-primary/5' 
                : 'border-border hover:border-primary/50'
            }`}
            data-testid="dropzone-upload"
          >
            <input {...getInputProps()} />
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <UploadCloud className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Subir Archivos MCR</h3>
            <p className="text-muted-foreground mb-4">
              Arrastra y suelta archivos MCR aquí, o haz clic para seleccionar
            </p>
            <Button disabled={uploading} data-testid="button-select-files">
              Seleccionar Archivos
            </Button>
            <p className="text-xs text-muted-foreground mt-4">
              Formatos soportados: .mcr, .txt | Tamaño máximo: 50MB por archivo
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Upload Progress */}
      {uploading && (
        <Card data-testid="card-upload-progress">
          <CardHeader>
            <CardTitle>Progreso de Subida</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span>Subiendo archivo...</span>
              <span>{uploadProgress}%</span>
            </div>
            <Progress value={uploadProgress} className="w-full" />
          </CardContent>
        </Card>
      )}

      {/* Recent Uploads */}
      <Card>
        <CardHeader>
          <CardTitle>Archivos Recientes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {!files || files.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No hay archivos subidos</p>
              <p className="text-sm">Sube tu primer archivo MCR para comenzar</p>
            </div>
          ) : (
            files.map((file: any) => (
              <div key={file.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-md">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                    <FileText className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{file.fileName}</p>
                    <p className="text-xs text-muted-foreground">
                      Subido: {new Date(file.uploadedAt).toLocaleString()} | {(file.fileSize / 1024 / 1024).toFixed(1)} MB
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(file.status)}`}>
                    {getStatusText(file.status)}
                  </span>
                  <Button variant="ghost" size="sm" data-testid={`button-file-menu-${file.id}`}>
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
