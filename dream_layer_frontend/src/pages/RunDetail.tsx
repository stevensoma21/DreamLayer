import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ArrowLeft, Copy, Check, Loader2, X } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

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

const RunDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [runData, setRunData] = useState<RunData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (id) {
      fetchRunData();
    }
  }, [id]);

  const fetchRunData = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/runs/${id}`);
      if (response.ok) {
        const data = await response.json();
        setRunData(data.run);
      } else {
        toast({
          title: "Error",
          description: "Run not found",
          variant: "destructive",
        });
        navigate('/runs');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch run data",
        variant: "destructive",
      });
      navigate('/runs');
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
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading run data...</span>
      </div>
    );
  }

  if (!runData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <X className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Run Not Found</h2>
          <p className="text-muted-foreground mb-4">
            The run you're looking for doesn't exist or has been removed.
          </p>
          <Button onClick={() => navigate('/runs')}>
            Back to Runs
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/runs')}
            className="flex items-center space-x-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Runs</span>
          </Button>
        </div>
        <Button
          variant="outline"
          onClick={copyToClipboard}
          className="flex items-center space-x-2"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          <span>{copied ? 'Copied!' : 'Copy Config'}</span>
        </Button>
      </div>

      {/* Run Title */}
      <div>
        <h1 className="text-3xl font-bold">{runData.run_id}</h1>
        <p className="text-muted-foreground">
          Generated on {formatTimestamp(runData.timestamp)}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Model Configuration */}
          <Card>
            <CardHeader>
              <CardTitle>Model Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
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
            </CardContent>
          </Card>

          {/* Generation Parameters */}
          <Card>
            <CardHeader>
              <CardTitle>Generation Parameters</CardTitle>
            </CardHeader>
            <CardContent>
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
            </CardContent>
          </Card>

          {/* Prompts */}
          <Card>
            <CardHeader>
              <CardTitle>Prompts</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-2">Positive Prompt</h4>
                <p className="text-sm bg-muted p-3 rounded-md">
                  {runData.config.prompt || 'No positive prompt'}
                </p>
              </div>
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-2">Negative Prompt</h4>
                <p className="text-sm bg-muted p-3 rounded-md">
                  {runData.config.negative_prompt || 'No negative prompt'}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Basic Info */}
          <Card>
            <CardHeader>
              <CardTitle>Run Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-1">Run ID</h4>
                <p className="text-sm font-mono text-xs">{runData.run_id}</p>
              </div>
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-1">Prompt ID</h4>
                <p className="text-sm font-mono text-xs">{runData.prompt_id}</p>
              </div>
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-1">Version</h4>
                <p className="text-sm">{runData.config.version}</p>
              </div>
            </CardContent>
          </Card>

          {/* Outputs */}
          {runData.outputs && runData.outputs.images && (
            <Card>
              <CardHeader>
                <CardTitle>Generated Images</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  {runData.outputs.images.length} image(s) generated
                </p>
              </CardContent>
            </Card>
          )}

          {/* Meta */}
          {runData.meta && Object.keys(runData.meta).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Additional Info</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {Object.entries(runData.meta).map(([key, value]) => (
                    <div key={key}>
                      <span className="text-sm font-medium text-muted-foreground">{key}: </span>
                      <span className="text-sm">{String(value)}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default RunDetail; 