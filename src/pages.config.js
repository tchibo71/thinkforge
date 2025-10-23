import Dashboard from './pages/Dashboard';
import ScenarioAnalysis from './pages/ScenarioAnalysis';
import LogicRules from './pages/LogicRules';
import Progress from './pages/Progress';
import LegalReasoning from './pages/LegalReasoning';
import Courses from './pages/Courses';
import CourseView from './pages/CourseView';
import LessonView from './pages/LessonView';
import Layout from './Layout.jsx';


export const PAGES = {
    "Dashboard": Dashboard,
    "ScenarioAnalysis": ScenarioAnalysis,
    "LogicRules": LogicRules,
    "Progress": Progress,
    "LegalReasoning": LegalReasoning,
    "Courses": Courses,
    "CourseView": CourseView,
    "LessonView": LessonView,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: Layout,
};