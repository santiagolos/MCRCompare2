import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Save, RotateCcw, Settings } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface AppSettings {
  analysis: {
    patternConfidenceThreshold: number;
    enableAutoOptimization: boolean;
    maxFileSize: number;
    detectionSensitivity: number;
  };
  interface: {
    theme: string;
    language: string;
    autoRefresh: boolean;
    showAdvancedOptions: boolean;
  };
  optimization: {
    aggressiveOptimization: boolean;
    preserveComments: boolean;
    minimumImprovement: number;
    maxProcessingTime: number;
  };
}

export default function SettingsModal({ open, onOpenChange }: SettingsModalProps) {
  const { toast } = useToast();
  
  const getDefaultSettings = (): AppSettings => ({
    analysis: {
      patternConfidenceThreshold: 85,
      enableAutoOptimization: true,
      maxFileSize: 50,
      detectionSensitivity: 75
    },
    interface: {
      theme: "system",
      language: "es",
      autoRefresh: true,
      showAdvancedOptions: false
    },
    optimization: {
      aggressiveOptimization: false,
      preserveComments: true,
      minimumImprovement: 10,
      maxProcessingTime: 30
    }
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem('mcrAnalyzerSettings');
      if (saved) {
        return { ...getDefaultSettings(), ...JSON.parse(saved) };
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
    return getDefaultSettings();
  });

  const updateSettings = (section: keyof AppSettings, key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value
      }
    }));
  };

  const handleSave = () => {
    // Save settings to localStorage or backend
    localStorage.setItem('mcrAnalyzerSettings', JSON.stringify(settings));
    toast({
      title: "Configuración guardada",
      description: "Las configuraciones han sido aplicadas exitosamente.",
    });
    onOpenChange(false);
  };

  const handleReset = () => {
    localStorage.removeItem('mcrAnalyzerSettings');
    setSettings({
      analysis: {
        patternConfidenceThreshold: 85,
        enableAutoOptimization: true,
        maxFileSize: 50,
        detectionSensitivity: 75
      },
      interface: {
        theme: "system",
        language: "es",
        autoRefresh: true,
        showAdvancedOptions: false
      },
      optimization: {
        aggressiveOptimization: false,
        preserveComments: true,
        minimumImprovement: 10,
        maxProcessingTime: 30
      }
    });
    toast({
      title: "Configuración restablecida",
      description: "Se han restaurado los valores por defecto.",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto" data-testid="dialog-settings">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Configuración del Analizador MCR
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Analysis Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Configuración de Análisis</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="confidence-threshold">
                  Umbral de Confianza para Patrones: {settings.analysis.patternConfidenceThreshold}%
                </Label>
                <Slider
                  id="confidence-threshold"
                  value={[settings.analysis.patternConfidenceThreshold]}
                  onValueChange={(value) => updateSettings('analysis', 'patternConfidenceThreshold', value[0])}
                  max={100}
                  min={50}
                  step={5}
                  className="w-full"
                  data-testid="slider-confidence"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="detection-sensitivity">
                  Sensibilidad de Detección: {settings.analysis.detectionSensitivity}%
                </Label>
                <Slider
                  id="detection-sensitivity"
                  value={[settings.analysis.detectionSensitivity]}
                  onValueChange={(value) => updateSettings('analysis', 'detectionSensitivity', value[0])}
                  max={100}
                  min={25}
                  step={5}
                  className="w-full"
                  data-testid="slider-sensitivity"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="max-file-size">Tamaño Máximo de Archivo (MB)</Label>
                <Input
                  id="max-file-size"
                  type="number"
                  value={settings.analysis.maxFileSize}
                  onChange={(e) => updateSettings('analysis', 'maxFileSize', parseInt(e.target.value))}
                  min={1}
                  max={100}
                  data-testid="input-filesize"
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="auto-optimization">Optimización Automática</Label>
                <Switch
                  id="auto-optimization"
                  checked={settings.analysis.enableAutoOptimization}
                  onCheckedChange={(checked) => updateSettings('analysis', 'enableAutoOptimization', checked)}
                  data-testid="switch-auto-optimization"
                />
              </div>
            </CardContent>
          </Card>

          {/* Interface Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Configuración de Interfaz</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="theme-select">Tema</Label>
                <Select 
                  value={settings.interface.theme} 
                  onValueChange={(value) => updateSettings('interface', 'theme', value)}
                >
                  <SelectTrigger data-testid="select-theme">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Claro</SelectItem>
                    <SelectItem value="dark">Oscuro</SelectItem>
                    <SelectItem value="system">Sistema</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="language-select">Idioma</Label>
                <Select 
                  value={settings.interface.language} 
                  onValueChange={(value) => updateSettings('interface', 'language', value)}
                >
                  <SelectTrigger data-testid="select-language">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="es">Español</SelectItem>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="fr">Français</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="auto-refresh">Actualización Automática</Label>
                <Switch
                  id="auto-refresh"
                  checked={settings.interface.autoRefresh}
                  onCheckedChange={(checked) => updateSettings('interface', 'autoRefresh', checked)}
                  data-testid="switch-auto-refresh"
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="advanced-options">Mostrar Opciones Avanzadas</Label>
                <Switch
                  id="advanced-options"
                  checked={settings.interface.showAdvancedOptions}
                  onCheckedChange={(checked) => updateSettings('interface', 'showAdvancedOptions', checked)}
                  data-testid="switch-advanced"
                />
              </div>
            </CardContent>
          </Card>

          {/* Optimization Settings */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="text-lg">Configuración de Optimización</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="aggressive-optimization">Optimización Agresiva</Label>
                  <Switch
                    id="aggressive-optimization"
                    checked={settings.optimization.aggressiveOptimization}
                    onCheckedChange={(checked) => updateSettings('optimization', 'aggressiveOptimization', checked)}
                    data-testid="switch-aggressive"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="preserve-comments">Preservar Comentarios</Label>
                  <Switch
                    id="preserve-comments"
                    checked={settings.optimization.preserveComments}
                    onCheckedChange={(checked) => updateSettings('optimization', 'preserveComments', checked)}
                    data-testid="switch-comments"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="minimum-improvement">Mejora Mínima Requerida (%)</Label>
                  <Input
                    id="minimum-improvement"
                    type="number"
                    value={settings.optimization.minimumImprovement}
                    onChange={(e) => updateSettings('optimization', 'minimumImprovement', parseInt(e.target.value))}
                    min={1}
                    max={50}
                    data-testid="input-improvement"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="max-processing-time">Tiempo Máximo de Procesamiento (seg)</Label>
                  <Input
                    id="max-processing-time"
                    type="number"
                    value={settings.optimization.maxProcessingTime}
                    onChange={(e) => updateSettings('optimization', 'maxProcessingTime', parseInt(e.target.value))}
                    min={5}
                    max={300}
                    data-testid="input-processing-time"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Separator />

        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={handleReset}
            className="flex items-center gap-2"
            data-testid="button-reset-settings"
          >
            <RotateCcw className="w-4 h-4" />
            Restablecer Valores por Defecto
          </Button>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              data-testid="button-cancel-settings"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              className="flex items-center gap-2"
              data-testid="button-save-settings"
            >
              <Save className="w-4 h-4" />
              Guardar Configuración
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}