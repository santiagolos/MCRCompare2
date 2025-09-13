import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Drill, FolderCog, Scissors } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

type Template = 'drilling' | 'milling' | 'cutting';

interface GeneratorConfig {
  width: number;
  height: number;
  diameter: number;
  depth: number;
  pattern: string;
  spacingX: number;
  spacingY: number;
  feedRate: number;
  rpm: number;
}

export default function MCRGenerator() {
  const [activeTemplate, setActiveTemplate] = useState<Template>('drilling');
  const [config, setConfig] = useState<GeneratorConfig>({
    width: 200,
    height: 150,
    diameter: 5,
    depth: 10,
    pattern: 'rectangular',
    spacingX: 20,
    spacingY: 20,
    feedRate: 800,
    rpm: 2500,
  });
  const [previewContent, setPreviewContent] = useState<string>("");
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const generateMutation = useMutation({
    mutationFn: async ({ template, config }: { template: Template; config: GeneratorConfig }) => {
      const response = await apiRequest('POST', '/api/generate', { template, config });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/mcr-files'] });
      toast({
        title: "Archivo MCR generado",
        description: `El archivo ${data.fileName} ha sido creado exitosamente.`,
      });
    },
    onError: () => {
      toast({
        title: "Error al generar archivo",
        description: "No se pudo generar el archivo MCR.",
        variant: "destructive",
      });
    },
  });

  const templates = [
    {
      id: 'drilling' as Template,
      name: 'Perforación',
      description: 'Plantilla optimizada para operaciones de perforación con patrones de agujeros',
      icon: Drill,
      color: 'text-primary bg-primary/10'
    },
    {
      id: 'milling' as Template,
      name: 'Fresado',
      description: 'Plantilla para operaciones de fresado con trayectorias de corte eficientes',
      icon: FolderCog,
      color: 'text-green-500 bg-green-500/10'
    },
    {
      id: 'cutting' as Template,
      name: 'Corte',
      description: 'Plantilla para operaciones de corte con movimientos lineales optimizados',
      icon: Scissors,
      color: 'text-yellow-500 bg-yellow-500/10'
    }
  ];

  const handleConfigChange = (field: keyof GeneratorConfig, value: string | number) => {
    setConfig(prev => ({
      ...prev,
      [field]: typeof value === 'string' ? parseFloat(value) || 0 : value
    }));
  };

  const generatePreview = () => {
    const timestamp = new Date().toISOString();
    let content = `; MCR file generated automatically\n; Template: ${activeTemplate}\n; Date: ${timestamp}\n;\n`;
    
    content += 'G21 ; Units in millimeters\n';
    content += 'G90 ; Absolute coordinates\n';
    content += 'G94 ; Feed per minute\n;\n';
    content += `M03 S${config.rpm} ; Start spindle\n`;
    content += 'G00 Z10 ; Safe position\n;\n';
    content += '; Optimized sequence\n';
    
    if (activeTemplate === 'drilling') {
      for (let x = config.spacingX; x < config.width; x += config.spacingX) {
        for (let y = config.spacingY; y < config.height; y += config.spacingY) {
          content += `G00 X${x} Y${y} ; Position\n`;
          content += `G01 Z-${config.depth} F${config.feedRate} ; Drill\n`;
          content += 'G00 Z10 ; Retract\n';
        }
      }
    }
    
    content += ';\nM05 ; Stop spindle\nM30 ; End program\n';
    setPreviewContent(content);
  };

  const handleGenerate = () => {
    generateMutation.mutate({ template: activeTemplate, config });
  };

  const clearForm = () => {
    setConfig({
      width: 200,
      height: 150,
      diameter: 5,
      depth: 10,
      pattern: 'rectangular',
      spacingX: 20,
      spacingY: 20,
      feedRate: 800,
      rpm: 2500,
    });
    setPreviewContent("");
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Template Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Generador de Archivos MCR</CardTitle>
          <p className="text-muted-foreground">Selecciona una plantilla para generar un nuevo archivo MCR optimizado</p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {templates.map((template) => {
              const Icon = template.icon;
              const isActive = activeTemplate === template.id;
              
              return (
                <div
                  key={template.id}
                  onClick={() => setActiveTemplate(template.id)}
                  className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                    isActive 
                      ? 'border-primary bg-primary/5' 
                      : 'border-border hover:border-primary'
                  }`}
                  data-testid={`template-${template.id}`}
                >
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-3 ${template.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h4 className="font-medium mb-2">{template.name}</h4>
                  <p className="text-sm text-muted-foreground">{template.description}</p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Configuration Form */}
      <Card>
        <CardHeader>
          <CardTitle>Configuración de Plantilla: {templates.find(t => t.id === activeTemplate)?.name}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label className="text-sm font-medium">Dimensiones del Área (mm)</Label>
              <div className="grid grid-cols-2 gap-3 mt-2">
                <Input
                  type="number"
                  placeholder="Ancho"
                  value={config.width}
                  onChange={(e) => handleConfigChange('width', e.target.value)}
                  data-testid="input-width"
                />
                <Input
                  type="number"
                  placeholder="Alto"
                  value={config.height}
                  onChange={(e) => handleConfigChange('height', e.target.value)}
                  data-testid="input-height"
                />
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium">Configuración de Perforación</Label>
              <div className="grid grid-cols-2 gap-3 mt-2">
                <Input
                  type="number"
                  placeholder="Diámetro (mm)"
                  value={config.diameter}
                  onChange={(e) => handleConfigChange('diameter', e.target.value)}
                  data-testid="input-diameter"
                />
                <Input
                  type="number"
                  placeholder="Profundidad (mm)"
                  value={config.depth}
                  onChange={(e) => handleConfigChange('depth', e.target.value)}
                  data-testid="input-depth"
                />
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium">Patrón de Agujeros</Label>
              <Select value={config.pattern} onValueChange={(value) => handleConfigChange('pattern', value)}>
                <SelectTrigger className="mt-2" data-testid="select-pattern">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="rectangular">Matriz rectangular</SelectItem>
                  <SelectItem value="circular">Patrón circular</SelectItem>
                  <SelectItem value="linear">Línea recta</SelectItem>
                  <SelectItem value="custom">Personalizado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-sm font-medium">Espaciado (mm)</Label>
              <div className="grid grid-cols-2 gap-3 mt-2">
                <Input
                  type="number"
                  placeholder="X"
                  value={config.spacingX}
                  onChange={(e) => handleConfigChange('spacingX', e.target.value)}
                  data-testid="input-spacing-x"
                />
                <Input
                  type="number"
                  placeholder="Y"
                  value={config.spacingY}
                  onChange={(e) => handleConfigChange('spacingY', e.target.value)}
                  data-testid="input-spacing-y"
                />
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium">Velocidad de Avance (mm/min)</Label>
              <Input
                type="number"
                placeholder="1000"
                value={config.feedRate}
                onChange={(e) => handleConfigChange('feedRate', e.target.value)}
                className="mt-2"
                data-testid="input-feed-rate"
              />
            </div>

            <div>
              <Label className="text-sm font-medium">Revoluciones (RPM)</Label>
              <Input
                type="number"
                placeholder="3000"
                value={config.rpm}
                onChange={(e) => handleConfigChange('rpm', e.target.value)}
                className="mt-2"
                data-testid="input-rpm"
              />
            </div>
          </div>

          <div className="mt-6 flex space-x-3">
            <Button 
              onClick={handleGenerate}
              disabled={generateMutation.isPending}
              data-testid="button-generate-mcr"
            >
              {generateMutation.isPending ? "Generando..." : "Generar Archivo MCR"}
            </Button>
            <Button 
              variant="secondary" 
              onClick={generatePreview}
              data-testid="button-preview"
            >
              Vista Previa
            </Button>
            <Button 
              variant="outline" 
              onClick={clearForm}
              data-testid="button-clear"
            >
              Limpiar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Preview Area */}
      {previewContent && (
        <Card>
          <CardHeader>
            <CardTitle>Vista Previa del Código MCR</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-muted/50 rounded-lg p-4 font-mono text-sm max-h-64 overflow-y-auto">
              <pre className="text-muted-foreground whitespace-pre-wrap">{previewContent}</pre>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
