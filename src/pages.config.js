import Dashboard from './pages/Dashboard';
import ScenarioAnalysis from './pages/ScenarioAnalysis';
import LogicRules from './pages/LogicRules';
import Progress from './pages/Progress';
import LegalReasoning from './pages/LegalReasoning';
import Pricing from './pages/Pricing';
import Landing from './pages/Landing';
import Referrals from './pages/Referrals';
import Analytics from './pages/Analytics';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Dashboard": Dashboard,
    "ScenarioAnalysis": ScenarioAnalysis,
    "LogicRules": LogicRules,
    "Progress": Progress,
    "LegalReasoning": LegalReasoning,
    "Pricing": Pricing,
    "Landing": Landing,
    "Referrals": Referrals,
    "Analytics": Analytics,
}

export const pagesConfig = {
    mainPage: "Landing",
    Pages: PAGES,
    Layout: __Layout,
};