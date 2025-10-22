import Dashboard from './pages/Dashboard';
import ScenarioAnalysis from './pages/ScenarioAnalysis';
import LogicRules from './pages/LogicRules';
import Progress from './pages/Progress';
import LegalReasoning from './pages/LegalReasoning';
import Tests from './pages/Tests';
import TakeTest from './pages/TakeTest';
import TestResults from './pages/TestResults';
import Layout from './Layout.jsx';


export const PAGES = {
    "Dashboard": Dashboard,
    "ScenarioAnalysis": ScenarioAnalysis,
    "LogicRules": LogicRules,
    "Progress": Progress,
    "LegalReasoning": LegalReasoning,
    "Tests": Tests,
    "TakeTest": TakeTest,
    "TestResults": TestResults,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: Layout,
};