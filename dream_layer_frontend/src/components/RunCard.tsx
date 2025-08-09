import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Clock, Eye, Image as ImageIcon } from 'lucide-react';
import { FrozenConfigModal } from './FrozenConfigModal';

interface RunCardProps {
  run: {
    run_id: string;
    timestamp: number;
    model: string;
    prompt: string;
  };
}

export const RunCard: React.FC<RunCardProps> = ({ run }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleString();
  };

  const formatPrompt = (prompt: string) => {
    if (prompt.length > 100) {
      return prompt.substring(0, 100) + '...';
    }
    return prompt;
  };

  return (
    <>
      <Card className="w-full">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold">
              {run.run_id}
            </CardTitle>
            <Badge variant="secondary" className="text-xs">
              {run.model || 'Unknown Model'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span>{formatTimestamp(run.timestamp)}</span>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <ImageIcon className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Prompt:</span>
            </div>
            <p className="text-sm text-muted-foreground pl-6">
              {formatPrompt(run.prompt)}
            </p>
          </div>

          <div className="flex justify-end space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsModalOpen(true)}
              className="flex items-center space-x-2"
            >
              <Eye className="h-4 w-4" />
              <span>View Config</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      <FrozenConfigModal
        runId={run.run_id}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}; 