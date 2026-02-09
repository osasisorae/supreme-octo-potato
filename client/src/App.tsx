import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { lazy, Suspense } from "react";

// Eagerly load the home page (first paint)
import Home from "./pages/Home";

// Lazy load heavy pages — they won't be parsed until navigated to
const SimulationHub = lazy(() => import("./pages/SimulationHub"));
const MazeEnvironment = lazy(() => import("./pages/MazeEnvironment"));
const SortingEnvironment = lazy(() => import("./pages/SortingEnvironment"));
const ObstacleEnvironment = lazy(() => import("./pages/ObstacleEnvironment"));
const CoordinationEnvironment = lazy(() => import("./pages/CoordinationEnvironment"));
const Marketplace = lazy(() => import("./pages/Marketplace"));
const About = lazy(() => import("./pages/About"));
const PatternDetail = lazy(() => import("./pages/PatternDetail"));
const Tokenomics = lazy(() => import("./pages/Tokenomics"));
const TransferHub = lazy(() => import("./pages/TransferHub"));

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "oklch(0.08 0.01 280)" }}>
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
        <p className="text-cyan-300/60 text-sm font-mono">Loading environment...</p>
      </div>
    </div>
  );
}
function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Switch>
        <Route path={"/"} component={Home} />
        <Route path={"/simulation"} component={SimulationHub} />
        <Route path={"/simulation/maze"} component={MazeEnvironment} />
        <Route path={"/simulation/sorting"} component={SortingEnvironment} />
        <Route path={"/simulation/obstacle"} component={ObstacleEnvironment} />
        <Route path={"/simulation/coordination"} component={CoordinationEnvironment} />
        <Route path={"/simulation/transfer"} component={TransferHub} />
        <Route path={"/marketplace"} component={Marketplace} />
        <Route path={"/pattern/:id"} component={PatternDetail} />
        <Route path={"/about"} component={About} />
        <Route path={"/tokenomics"} component={Tokenomics} />
        <Route path={"/404"} component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
