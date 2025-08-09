import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { RefreshCw, Search, History } from 'lucide-react';
import { RunCard } from './RunCard';
import { toast } from '@/hooks/use-toast';

interface Run {
  run_id: string;
  timestamp: number;
  model: string;
  prompt: string;
}

export const RunRegistry: React.FC = () => {
  const [runs, setRuns] = useState<Run[]>([]);
  const [filteredRuns, setFilteredRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [totalRuns, setTotalRuns] = useState(0);

  useEffect(() => {
    fetchRuns();
  }, []);

  useEffect(() => {
    // Filter runs based on search term
    if (searchTerm.trim() === '') {
      setFilteredRuns(runs);
    } else {
      const filtered = runs.filter(run => 
        run.run_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        run.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
        run.prompt.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredRuns(filtered);
    }
  }, [searchTerm, runs]);

  const fetchRuns = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/runs');
      if (response.ok) {
        const data = await response.json();
        setRuns(data.runs || []);
        setTotalRuns(data.total || 0);
      } else {
        toast({
          title: "Error",
          description: "Failed to fetch runs",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch runs",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    fetchRuns();
    toast({
      title: "Refreshed",
      description: "Run registry updated",
    });
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleDateString();
  };

  return (
    <div className="w-full max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <History className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Run Registry</h1>
            <p className="text-muted-foreground">
              Track and review all your completed image generations
            </p>
          </div>
        </div>
        <Button onClick={handleRefresh} disabled={loading} className="flex items-center space-x-2">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Runs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalRuns}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {runs.filter(run => {
                const today = new Date();
                const runDate = new Date(run.timestamp * 1000);
                return runDate.toDateString() === today.toDateString();
              }).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">This Week</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {runs.filter(run => {
                const now = new Date();
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                const runDate = new Date(run.timestamp * 1000);
                return runDate >= weekAgo;
              }).length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search runs by ID, model, or prompt..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="pl-10"
          />
        </div>
        <Badge variant="secondary">
          {filteredRuns.length} of {totalRuns} runs
        </Badge>
      </div>

      {/* Runs List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">Loading runs...</span>
        </div>
      ) : filteredRuns.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <History className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              {searchTerm ? 'No runs found' : 'No runs yet'}
            </h3>
            <p className="text-muted-foreground text-center">
              {searchTerm 
                ? 'Try adjusting your search terms or clear the search to see all runs.'
                : 'Complete your first image generation to see it appear here.'
              }
            </p>
            {!searchTerm && (
              <Button onClick={handleRefresh} className="mt-4">
                Check for new runs
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRuns.map((run) => (
            <RunCard key={run.run_id} run={run} />
          ))}
        </div>
      )}

      {/* Load More Button (if needed) */}
      {filteredRuns.length > 0 && filteredRuns.length < totalRuns && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={handleRefresh}>
            Load More Runs
          </Button>
        </div>
      )}
    </div>
  );
}; 