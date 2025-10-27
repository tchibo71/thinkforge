import Dashboard from './pages/Dashboard';
import ScenarioAnalysis from './pages/ScenarioAnalysis';
import LogicRules from './pages/LogicRules';
import Progress from './pages/Progress';
import LegalReasoning from './pages/LegalReasoning';
import Pricing from './pages/Pricing';
import Landing from './pages/Landing';
import Layout from './Layout.jsx';


export const PAGES = {
    "Dashboard": Dashboard,
    "ScenarioAnalysis": ScenarioAnalysis,
    "LogicRules": LogicRules,
    "Progress": Progress,
    "LegalReasoning": LegalReasoning,
    "Pricing": Pricing,
    "Landing": Landing,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: Layout,
};