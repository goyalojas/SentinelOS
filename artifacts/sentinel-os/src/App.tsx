import React, { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { Layout } from '@/components/layout';
import MissionControl from '@/pages/mission-control';
import Incidents from '@/pages/incidents';
import IncidentDetail from '@/pages/incident-detail';
import Simulator from '@/pages/simulator';
import Permits from '@/pages/permits';
import ZoneDetail from '@/pages/zone-detail';

const queryClient = new QueryClient();

// Force dark mode permanently
document.documentElement.classList.add('dark');

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={MissionControl} />
        <Route path="/incidents" component={Incidents} />
        <Route path="/incidents/:id" component={IncidentDetail} />
        <Route path="/incidents/:id/simulate" component={Simulator} />
        <Route path="/permits" component={Permits} />
        <Route path="/zones/:id" component={ZoneDetail} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
