import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Loader2, X, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';

interface FrozenConfigModalProps {
  runId: string;
  isOpen: boolean;
  onClose: () => void;
}

interface RunConfig {
  model: string | null;
  vae: string | null;
  loras: Array<{
    name: string;
    strength_model: number;
    strength_clip: number;
  }>;
  controlnets: Array<{
    name: string;
    strength: number;
  }>;
  prompt: string;
  negative_prompt: string;
  seed: number | null;
  sampler: string | null;
  steps: number | null;
  cfg: number | null;
  workflow: any;
  version: string;
}

interface RunData {
  run_id: string;
  prompt_id: string;
  timestamp: number;
  config: RunConfig;
  outputs: any;
  meta: any;
}

export const FrozenConfigModal: React.FC<FrozenConfigModalProps> = ({
  runId,
  isOpen,
  onClose
}) => {
  const [runData, setRunData] = useState<RunData | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen && runId) {
      fetchRunData();
    }
  }, [isOpen, runId]);

  const fetchRunData = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/runs/${runId}`);
      if (response.ok) {
        const data = await response.json();
        setRunData(data.run);
      } else {
        toast({
          title: "Error",
          description: "Failed to fetch run data",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch run data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    if (!runData) return;
    
    try {
      const configText = JSON.stringify(runData.config, null, 2);
      await navigator.clipboard.writeText(configText);
      setCopied(true);
      toast({
        title: "Copied!",
        description: "Configuration copied to clipboard",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleString();
  };

  if (loading) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-2">Loading run data...</span>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!runData) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>Frozen Configuration - {runData.run_id}</DialogTitle>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <ScrollArea className="max-h-[70vh]">
          <div className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h3 className="font-semibold text-sm text-muted-foreground mb-2">Run ID</h3>
                <p className="text-sm">{runData.run_id}</p>
              </div>
              <div>
                <h3 className="font-semibold text-sm text-muted-foreground mb-2">Prompt ID</h3>
                <p className="text-sm font-mono text-xs">{runData.prompt_id}</p>
              </div>
              <div>
                <h3 className="font-semibold text-sm text-muted-foreground mb-2">Timestamp</h3>
                <p className="text-sm">{formatTimestamp(runData.timestamp)}</p>
              </div>
              <div>
                <h3 className="font-semibold text-sm text-muted-foreground mb-2">Version</h3>
                <p className="text-sm">{runData.config.version}</p>
              </div>
            </div>

            <Separator />

            {/* Model Configuration */}
            <div className="space-y-4">
              <h3 className="font-semibold">Model Configuration</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Checkpoint</h4>
                  <p className="text-sm">{runData.config.model || 'Not specified'}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">VAE</h4>
                  <p className="text-sm">{runData.config.vae || 'Not specified'}</p>
                </div>
              </div>

              {/* LoRAs */}
              {runData.config.loras.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-2">LoRAs</h4>
                  <div className="space-y-2">
                    {runData.config.loras.map((lora, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <Badge variant="outline">{lora.name}</Badge>
                        <span className="text-xs text-muted-foreground">
                          Model: {lora.strength_model}, Clip: {lora.strength_clip}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ControlNets */}
              {runData.config.controlnets.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-2">ControlNets</h4>
                  <div className="space-y-2">
                    {runData.config.controlnets.map((controlnet, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <Badge variant="outline">{controlnet.name}</Badge>
                        <span className="text-xs text-muted-foreground">
                          Strength: {controlnet.strength}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Separator />

            {/* Generation Parameters */}
            <div className="space-y-4">
              <h3 className="font-semibold">Generation Parameters</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Seed</h4>
                  <p className="text-sm font-mono">{runData.config.seed || 'Not specified'}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Sampler</h4>
                  <p className="text-sm">{runData.config.sampler || 'Not specified'}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Steps</h4>
                  <p className="text-sm">{runData.config.steps || 'Not specified'}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">CFG Scale</h4>
                  <p className="text-sm">{runData.config.cfg || 'Not specified'}</p>
                </div>
              </div>
            </div>

            <Separator />

            {/* Prompts */}
            <div className="space-y-4">
              <h3 className="font-semibold">Prompts</h3>
              <div className="space-y-3">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Positive Prompt</h4>
                  <p className="text-sm bg-muted p-3 rounded-md">
                    {runData.config.prompt || 'No positive prompt'}
                  </p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Negative Prompt</h4>
                  <p className="text-sm bg-muted p-3 rounded-md">
                    {runData.config.negative_prompt || 'No negative prompt'}
                  </p>
                </div>
              </div>
            </div>

            <Separator />

            {/* Actions */}
            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={copyToClipboard}
                className="flex items-center space-x-2"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Copied!' : 'Copy Config'}</span>
              </Button>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}; 