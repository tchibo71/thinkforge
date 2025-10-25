import React from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Brain, Target, BookOpen, Home, Scale } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import DisclaimerModal from "@/components/DisclaimerModal";

const navigationItems = [
  {
    title: "Dashboard",
    url: createPageUrl("Dashboard"),
    icon: Home,
  },
  {
    title: "Scenario Analysis",
    url: createPageUrl("ScenarioAnalysis"),
    icon: Brain,
  },
  {
    title: "Logic Rules",
    url: createPageUrl("LogicRules"),
    icon: Target,
  },
  {
    title: "Legal Reasoning",
    url: createPageUrl("LegalReasoning"),
    icon: Scale,
  },
  {
    title: "My Progress",
    url: createPageUrl("Progress"),
    icon: BookOpen,
  },
];

export default function Layout({ children }) {
  const location = useLocation();
  const [user, setUser] = React.useState(null);
  const [showDisclaimer, setShowDisclaimer] = React.useState(false);
  const [disclaimerAccepted, setDisclaimerAccepted] = React.useState(false);

  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => setUser(null));
  }, []);

  const { data: subscriptions = [] } = useQuery({
    queryKey: ['subscriptions', user?.email],
    queryFn: () => user ? base44.entities.Subscription.filter({ user_email: user.email, status: 'active' }) : [],
    enabled: !!user,
    initialData: [],
  });

  React.useEffect(() => {
    if (user) {
      const hasActiveSubscription = subscriptions.length > 0;
      const sessionAccepted = sessionStorage.getItem('disclaimer_accepted');
      
      if (!hasActiveSubscription && !sessionAccepted) {
        setShowDisclaimer(true);
      }
    }
  }, [user, subscriptions]);

  const handleAcceptDisclaimer = () => {
    sessionStorage.setItem('disclaimer_accepted', 'true');
    setShowDisclaimer(false);
    setDisclaimerAccepted(true);
  };

  return (
    <SidebarProvider>
      <style>{`
        :root {
          --primary: 270 70% 60%;
          --primary-foreground: 0 0% 100%;
          --secondary: 200 70% 55%;
          --accent: 330 70% 60%;
          --background: 240 10% 98%;
        }
      `}</style>
      
      <DisclaimerModal 
        open={showDisclaimer} 
        onAccept={handleAcceptDisclaimer} 
      />

      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-50 to-blue-50">
        <Sidebar className="border-r border-slate-200">
          <SidebarHeader className="border-b border-slate-200 p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                <Brain className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">ThinkForge</h2>
                <p className="text-xs text-slate-500">Master Critical Thinking</p>
              </div>
            </div>
          </SidebarHeader>
          
          <SidebarContent className="p-3">
            <SidebarGroup>
              <SidebarGroupLabel className="text-xs font-medium text-slate-500 uppercase tracking-wider px-3 py-2">
                Learning Paths
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navigationItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton 
                        asChild 
                        className={`hover:bg-purple-50 hover:text-purple-700 transition-all duration-200 rounded-lg mb-1 ${
                          location.pathname === item.url ? 'bg-purple-100 text-purple-700 shadow-sm' : ''
                        }`}
                      >
                        <Link to={item.url} className="flex items-center gap-3 px-3 py-2.5">
                          <item.icon className="w-4 h-4" />
                          <span className="font-medium">{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        <main className="flex-1 flex flex-col">
          <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200 px-6 py-4 md:hidden sticky top-0 z-10">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="hover:bg-slate-100 p-2 rounded-lg transition-colors duration-200" />
              <h1 className="text-xl font-bold">ThinkForge</h1>
            </div>
          </header>

          <div className="flex-1 overflow-auto">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}