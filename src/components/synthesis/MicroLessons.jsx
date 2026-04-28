import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion } from "framer-motion";

const LESSONS = {
  categorization: {
    title: "Fact Categorization",
    duration: "3 min",
    content: `
# Understanding Fact Categorization

## The 10 Buckets

**Cause** - Root issues or factors that make things happen
- Example: "Poor inventory management" causes stockouts

**Effect** - Outcomes or results of other factors
- Example: "Customer churn increased by 20%" is an effect

**Resource** - Available assets (people, money, tools, data)
- Example: "Team of 5 engineers" or "$50K budget"

**Constraint** - Limitations or restrictions
- Example: "Regulatory requirement" or "Limited warehouse space"

**Stakeholder** - People or entities involved/affected
- Example: "Customers," "Suppliers," "Board members"

**Risk** - Potential negative outcomes or threats
- Example: "Supply chain disruption" or "Data breach"

**Opportunity** - Potential positive outcomes or openings
- Example: "Growing market segment" or "Partnership possibility"

**Assumption** - Things we're taking as given (may need validation)
- Example: "Users will adopt the new interface" or "Competitors won't react"

**Dependency** - Things that must happen first or be in place
- Example: "Need API integration before launch" or "Requires approval"

**Unknown** - Information gaps or uncertainties
- Example: "Market size unclear" or "Technical feasibility TBD"

## Multi-Label Classification

Some facts can belong to multiple buckets:
- "Limited engineering bandwidth" is both a **Resource** and a **Constraint**
- "Competitor launches similar product" is both a **Risk** and an **Opportunity** (to differentiate)

The AI assigns confidence scores to help you decide.

## Tips for Accurate Categorization

1. **Read carefully** - The exact wording matters
2. **Consider context** - Same fact might categorize differently in different domains
3. **Look for keywords** - Words like "limited," "potential," "unclear" are hints
4. **Start with primary** - What's the MAIN role of this fact?
5. **Add secondaries** - Then consider if it fits other buckets too
    `
  },
  relationships: {
    title: "Relationship Heuristics",
    duration: "4 min",
    content: `
# Building Strong Relationships

## The 8 Relationship Types

**depends_on** - B cannot happen without A
- "Payment processing depends_on secure database"
- Use when there's a hard prerequisite

**enables** - A makes B possible (but B could exist without A)
- "Marketing budget enables ad campaigns"
- Softer than depends_on

**causes** - A directly produces B
- "Price increase causes demand drop"
- Implies causation, not just correlation

**limits** - A restricts or constrains B
- "Regulatory compliance limits feature set"
- Shows a constraining relationship

**contradicts** - A and B cannot both be true/exist
- "Goal: reduce costs" contradicts "Goal: expand rapidly"
- Highlights conflicts

**exception_to** - B is a special case that breaks rule A
- "Premium customers are exception_to standard pricing"
- Shows when rules don't apply

**correlates_with** - A and B are associated (but causation unclear)
- "User engagement correlates_with purchase rate"
- Use when you see a pattern but not sure why

**part_of** - A is a component of larger whole B
- "User authentication is part_of onboarding flow"
- Shows hierarchical structure

## How to Identify Relationships

### Ask These Questions:
1. Can B exist without A? → If no, **depends_on**
2. Does A directly cause B? → **causes**
3. Does A restrict B? → **limits**
4. Are they in conflict? → **contradicts**

### Watch for These Patterns:
- **Time sequences**: First A, then B → likely depends_on or enables
- **Resource flows**: A provides to B → enables
- **Negative impact**: A hurts B → limits or contradicts

### Common Mistakes:
❌ "A and B are related" → Too vague, pick specific type
❌ Using "causes" for correlation → Use correlates_with instead
❌ Missing bidirectional relationships → Some relationships go both ways

## Multi-Hop Reasoning

Relationships chain together:
- If A enables B, and B enables C, then A indirectly enables C
- This is a "depth-2 inference"
- The AI finds these automatically!
    `
  },
  leverage: {
    title: "Leverage Point Detection",
    duration: "3 min",
    content: `
# Finding Leverage Points

## What Are Leverage Points?

Leverage points are nodes where **small changes create big impacts**. They're your system's "pressure points."

## How We Calculate Leverage

**Outgoing Edges (40%)** - How many things does this node influence?
- More edges = more leverage

**Cascade Depth (60%)** - How far does influence spread?
- If A→B→C→D→E, then A has high cascade depth
- Depth matters MORE than breadth

**Leverage Score** = (Outgoing × 0.4 + Cascade Depth × 0.6) / 10

## Types of Leverage Points

**🎯 Strategic Bottlenecks**
- Many dependencies flow through them
- Fixing them unblocks multiple downstream issues
- Example: "Approval process" that gates 10 other tasks

**💡 Cascade Initiators**
- Small changes trigger chain reactions
- Example: "Pricing strategy" affects revenue, customer mix, support load, retention

**🔗 Hub Nodes**
- Connect different parts of the system
- Removing them fragments the network
- Example: "API gateway" connecting multiple services

**⚡ Amplifiers**
- Multiply the effect of inputs
- Example: "Marketing channel" that reaches thousands

## How to Use Leverage Points

1. **Prioritize** - Fix high-leverage problems first
2. **Experiment** - Small tweaks, monitor cascade
3. **Protect** - Ensure critical hubs are resilient
4. **Exploit** - Use positive cascades for growth

## Warning Signs

High leverage = high risk:
- If a leverage point fails, cascading failures occur
- Build redundancy around critical nodes
- Monitor closely
    `
  },
  profit: {
    title: "Simple Profit Modeling",
    duration: "5 min",
    content: `
# Business Profit Modeling

## The Basics

**Profit = Revenue - Costs**

But in systems thinking, we link these to our actual facts and relationships.

## Building Your Model

### 1. Identify Revenue Streams
Link to facts categorized as:
- Opportunities
- Resources (that generate income)
- Effects (positive outcomes)

Example: "Premium subscriptions" (Opportunity) → $29.99 × users

### 2. Identify Cost Centers
Link to facts categorized as:
- Resources (that cost money)
- Constraints
- Dependencies

Example: "Engineering team" (Resource) → $150K/year

### 3. Define Formulas
Keep them simple:
- Revenue = unit_price × volume
- Cost = fixed_cost + (variable_cost × volume)
- ROI = (Profit / Cost) × 100

### 4. Link to Nodes
Connect formulas to your graph nodes:
- "Node [5] affects customer volume"
- "Node [12] is the cost driver"

This shows HOW your system impacts profitability.

## Advanced: Optimization for Profit

Once your model is built, you can:
- Toggle variables to see profit impact
- Optimize for "maximize profit" objective
- Identify profit-killing bottlenecks
- Find highest-ROI opportunities

## Common Patterns

**Profitable Leverage Points**:
- Reduce a constraint → unlock revenue
- Increase a resource efficiency → cut costs
- Exploit an opportunity → new revenue stream

**Profit Risks**:
- Bottlenecks that cap revenue
- Cost dependencies with no alternatives
- Market risks that threaten streams

## Example: SaaS Business

Revenue Streams:
- Subscription revenue = $50/mo × active_users
- Enterprise revenue = $500/mo × enterprise_deals

Cost Centers:
- Hosting = $5 × active_users
- Team = $200K/year (fixed)
- Customer acquisition = $100 × new_signups

Linked nodes:
- [3] Marketing budget → affects new_signups
- [7] Product quality → affects churn → affects active_users
- [11] Enterprise sales team → affects enterprise_deals

Result: Optimize [7] to reduce churn = biggest profit impact.
    `
  },
  implementation: {
    title: "Graph to Implementation Plan",
    duration: "4 min",
    content: `
# Translating Graphs into Action

## From Analysis to Execution

Your graph shows WHAT to do. Now learn HOW to do it.

## Step 1: Identify Critical Path

1. Find all **Dependencies** (depends_on relationships)
2. Order them topologically (what must happen first)
3. This is your execution sequence

Example:
- Node [1] depends on nothing → Start here
- Node [5] depends on [1] → Do after [1]
- Node [9] depends on [5] → Do after [5]

Critical path: 1 → 5 → 9

## Step 2: Assign Owners

1. Match **Stakeholders** to nodes
2. Who should own each deliverable?
3. Build a RACI matrix:
   - Responsible: Who does the work
   - Accountable: Who makes decisions
   - Consulted: Who provides input
   - Informed: Who needs updates

## Step 3: Resource Allocation

1. List all **Resources** from your graph
2. Assign them to critical path nodes
3. Check for conflicts (resource used by multiple nodes simultaneously)

Budget formula:
- Total_cost = Sum(node_resources × node_duration)

## Step 4: Risk Mitigation

1. Review all **Risks** identified
2. For each risk, create:
   - Mitigation plan (reduce likelihood)
   - Contingency plan (reduce impact)
   - Trigger metrics (when to activate)

Map risks to nodes they affect most.

## Step 5: Milestone Definition

Use your **Patterns**:
- Bottlenecks → Critical milestones (must complete)
- Leverage points → Priority milestones (high impact)
- Feedback loops → Checkpoints (measure and adjust)

## Step 6: Build Timeline

  For each node in critical path:
    Duration = resource_estimate + risk_buffer
    Start_date = max(dependencies.end_dates)
    End_date = start_date + duration

Use relationships to determine parallelization:
- Nodes with no shared dependencies can run parallel
- Nodes with 'depends_on' must be sequential

## Step 7: Monitor & Adapt

Create dashboard:
- Track node completion
- Monitor risk triggers
- Measure actual vs. planned
- Update graph as you learn

When reality diverges from plan:
1. Update affected nodes in graph
2. Re-run relationship builder
3. Re-detect patterns
4. Regenerate proposals
5. Compare new plan to old (version control)

## Example: Product Launch

**From Graph**:
- 15 nodes, 23 relationships, 4 bottlenecks

**To Plan**:
1. Critical path: Requirements [1] → Design [3] → Dev [7] → Test [12] → Launch [15]
2. Owner: PM owns [1][3], Eng owns [7][12], Marketing owns [15]
3. Resources: $50K budget, 3 engineers, 8 weeks
4. Risks: [Node 7] Technical feasibility unclear → Prototype first
5. Milestones: Complete [3] by Week 2, [7] by Week 6, [15] by Week 8
6. Timeline: Start Apr 1 → Launch May 27
7. Dashboard: Track weekly progress, measure against plan

**Result**: Clear, executable plan derived directly from your systems analysis.
    `
  }
};

export default function MicroLessons() {
  const [activeLesson, setActiveLesson] = useState("categorization");

  const lesson = LESSONS[activeLesson];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="w-5 h-5" />
          Micro-Lessons
        </CardTitle>
        <p className="text-sm text-slate-600">
          Quick 2-5 minute reads on key concepts
        </p>
      </CardHeader>
      <CardContent>
        <Tabs value={activeLesson} onValueChange={setActiveLesson}>
          <TabsList className="grid grid-cols-5 mb-4">
            {Object.keys(LESSONS).map(key => (
              <TabsTrigger key={key} value={key} className="text-xs">
                {LESSONS[key].title.split(' ')[0]}
              </TabsTrigger>
            ))}
          </TabsList>

          {Object.keys(LESSONS).map(key => (
            <TabsContent key={key} value={key}>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold">{LESSONS[key].title}</h3>
                  <Badge variant="outline" className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {LESSONS[key].duration}
                  </Badge>
                </div>
                <div className="prose prose-sm max-w-none">
                  <div className="p-6 bg-slate-50 rounded-lg border max-h-[600px] overflow-y-auto">
                    <pre className="whitespace-pre-wrap font-sans text-sm text-slate-700 leading-relaxed">
                      {LESSONS[key].content}
                    </pre>
                  </div>
                </div>
              </motion.div>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}