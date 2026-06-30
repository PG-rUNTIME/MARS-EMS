import { Loader2, RefreshCw, Sparkles, TrendingUp, AlertTriangle, Lightbulb, Clock } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Skeleton } from '@/app/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { useRole } from '@/app/contexts/RoleContext';
import {
  getDispatchInsights,
  getClaimsInsights,
  getInventoryInsights,
  getOverviewInsights,
  type InsightData,
} from '@/app/services/insights';

type ModuleKey = 'dispatch' | 'claims' | 'inventory' | 'overview';

const MODULE_LABELS: Record<ModuleKey, string> = {
  dispatch: 'Dispatch',
  claims: 'Claims',
  inventory: 'Inventory',
  overview: 'Executive Overview',
};

const MODULE_FETCHERS: Record<ModuleKey, (force: boolean) => Promise<InsightData>> = {
  dispatch: getDispatchInsights,
  claims: getClaimsInsights,
  inventory: getInventoryInsights,
  overview: getOverviewInsights,
};

function parseNarrative(text: string) {
  const sections: { keyInsights?: string; alert?: string; recommendation?: string } = {};
  const lines = text.split('\n');
  let current: keyof typeof sections | null = null;
  const buf: string[] = [];

  const flush = () => {
    if (current && buf.length) sections[current] = buf.join('\n').trim();
    buf.length = 0;
  };

  for (const line of lines) {
    if (line.startsWith('KEY INSIGHTS:')) {
      flush(); current = 'keyInsights'; buf.push(line.replace('KEY INSIGHTS:', '').trim());
    } else if (line.startsWith('ALERT:')) {
      flush(); current = 'alert'; buf.push(line.replace('ALERT:', '').trim());
    } else if (line.startsWith('RECOMMENDATION:')) {
      flush(); current = 'recommendation'; buf.push(line.replace('RECOMMENDATION:', '').trim());
    } else if (current) {
      buf.push(line);
    }
  }
  flush();
  return sections;
}

function MetricCard({ label, value }: { label: string; value: unknown }) {
  const display = typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value ?? '—');
  const isObject = typeof value === 'object' && value !== null;
  return (
    <div className="bg-gray-50 rounded-lg p-3 border">
      <p className="text-xs text-gray-500 font-medium uppercase tracking-wide mb-1">{label.replace(/_/g, ' ')}</p>
      {isObject ? (
        <pre className="text-xs text-gray-700 whitespace-pre-wrap leading-relaxed">{display}</pre>
      ) : (
        <p className="text-xl font-bold text-gray-900">{display}</p>
      )}
    </div>
  );
}

function NarrativeSection({ narrative }: { narrative: string }) {
  const parsed = parseNarrative(narrative);
  const hasStructure = parsed.keyInsights || parsed.alert || parsed.recommendation;

  if (!hasStructure) {
    return <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{narrative}</p>;
  }

  return (
    <div className="space-y-4">
      {parsed.keyInsights && (
        <div>
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-semibold text-blue-700">Key Insights</span>
          </div>
          <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap pl-6">{parsed.keyInsights}</p>
        </div>
      )}
      {parsed.alert && parsed.alert.toLowerCase() !== 'none' && (
        <div>
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <span className="text-sm font-semibold text-red-700">Alert</span>
          </div>
          <p className="text-sm text-gray-700 leading-relaxed pl-6">{parsed.alert}</p>
        </div>
      )}
      {parsed.recommendation && (
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Lightbulb className="h-4 w-4 text-green-600" />
            <span className="text-sm font-semibold text-green-700">Recommendation</span>
          </div>
          <p className="text-sm text-gray-700 leading-relaxed pl-6">{parsed.recommendation}</p>
        </div>
      )}
    </div>
  );
}

function InsightPanel({ moduleKey }: { moduleKey: ModuleKey }) {
  const [data, setData] = useState<InsightData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const result = await MODULE_FETCHERS[moduleKey](force);
      setData(result);
    } catch {
      setError('Failed to load insights. Check that the backend is running and you have access.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [moduleKey]);

  useEffect(() => { load(false); }, [load]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <AlertTriangle className="h-8 w-8 text-yellow-500 mx-auto mb-3" />
          <p className="text-gray-600 text-sm">{error}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => load(false)}>Retry</Button>
        </CardContent>
      </Card>
    );
  }

  if (!data) return null;

  const topLevelMetrics = Object.entries(data.metrics).filter(([, v]) => typeof v !== 'object' || v === null);
  const nestedMetrics = Object.entries(data.metrics).filter(([, v]) => typeof v === 'object' && v !== null);

  return (
    <div className="space-y-4">
      {/* Stats grid */}
      {topLevelMetrics.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {topLevelMetrics.map(([key, val]) => (
            <MetricCard key={key} label={key} value={val} />
          ))}
        </div>
      )}
      {nestedMetrics.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {nestedMetrics.map(([key, val]) => (
            <MetricCard key={key} label={key} value={val} />
          ))}
        </div>
      )}

      {/* AI Narrative */}
      <Card className="border-purple-200">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-purple-600" />
              AI Analysis
              {data.cached && (
                <Badge variant="outline" className="text-xs text-gray-400 ml-1">cached</Badge>
              )}
            </CardTitle>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {new Date(data.generatedAt).toLocaleTimeString()}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={refreshing}
                onClick={() => load(true)}
              >
                {refreshing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {data.narrative ? (
            <NarrativeSection narrative={data.narrative} />
          ) : (
            <div className="text-center py-6">
              <Sparkles className="h-8 w-8 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-500">AI analysis unavailable.</p>
              <p className="text-xs text-gray-400 mt-1">Add ANTHROPIC_API_KEY to backend .env to enable Claude insights.</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => load(true)}>
                Try again
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function AIInsights() {
  const { currentUser } = useRole();

  const tabs: ModuleKey[] = (() => {
    const role = currentUser?.role;
    if (role === 'platform_admin' || role === 'admin') return ['overview', 'dispatch', 'claims', 'inventory'];
    if (role === 'dispatcher') return ['dispatch'];
    if (role === 'claims_supervisor') return ['claims'];
    if (role === 'inventory_supervisor') return ['inventory'];
    return ['overview'];
  })();

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <Sparkles className="h-8 w-8 text-purple-600" />
          AI Insights
        </h1>
        <p className="text-gray-500 mt-1">
          Real-time analytics and Claude AI narrative summaries across all MARS EMS modules.
        </p>
      </div>

      <Tabs defaultValue={tabs[0]}>
        <TabsList className="mb-4">
          {tabs.map((key) => (
            <TabsTrigger key={key} value={key}>{MODULE_LABELS[key]}</TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((key) => (
          <TabsContent key={key} value={key}>
            <InsightPanel moduleKey={key} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
