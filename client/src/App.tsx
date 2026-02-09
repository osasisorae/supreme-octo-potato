import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Simulation from "./pages/Simulation";
import Marketplace from "./pages/Marketplace";
import About from "./pages/About";
import PatternDetail from "./pages/PatternDetail";
import Tokenomics from "./pages/Tokenomics";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/simulation"} component={Simulation} />
      <Route path={"/marketplace"} component={Marketplace} />
      <Route path={"/pattern/:id"} component={PatternDetail} />
      <Route path={"/tokenomics"} component={Tokenomics} />
      <Route path={"/about"} component={About} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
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
