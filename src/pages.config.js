import Home from './pages/Home';
import Analytics from './pages/Analytics';
import CourseView from './pages/CourseView';
import Courses from './pages/Courses';
import Dashboard from './pages/Dashboard';
import Landing from './pages/Landing';
import LegalReasoning from './pages/LegalReasoning';
import LessonView from './pages/LessonView';
import LogicRules from './pages/LogicRules';
import Pricing from './pages/Pricing';
import Progress from './pages/Progress';
import Referrals from './pages/Referrals';
import ScenarioAnalysis from './pages/ScenarioAnalysis';
import TakeTest from './pages/TakeTest';
import TestResults from './pages/TestResults';
import Tests from './pages/Tests';
import Welcome from './pages/Welcome';
import SystemsSynthesis from './pages/SystemsSynthesis';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Home": Home,
    "Analytics": Analytics,
    "CourseView": CourseView,
    "Courses": Courses,
    "Dashboard": Dashboard,
    "Landing": Landing,
    "LegalReasoning": LegalReasoning,
    "LessonView": LessonView,
    "LogicRules": LogicRules,
    "Pricing": Pricing,
    "Progress": Progress,
    "Referrals": Referrals,
    "ScenarioAnalysis": ScenarioAnalysis,
    "TakeTest": TakeTest,
    "TestResults": TestResults,
    "Tests": Tests,
    "Welcome": Welcome,
    "SystemsSynthesis": SystemsSynthesis,
}

export const pagesConfig = {
    mainPage: "Landing",
    Pages: PAGES,
    Layout: __Layout,
};