import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { GraduationCap, Lock, Unlock, CheckCircle, Sparkles, Loader2, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { motion } from "framer-motion";
import GenerateCourseDialog from "../components/GenerateCourseDialog";

export default function Courses() {
  const [user, setUser] = useState(null);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCreatingCourse, setIsCreatingCourse] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => setUser(null));
  }, []);

  const { data: courses = [], isLoading: coursesLoading } = useQuery({
    queryKey: ['courses'],
    queryFn: async () => {
      const allCourses = await base44.entities.Course.list();
      return allCourses;
    },
    initialData: [],
  });

  const { data: subscriptions = [] } = useQuery({
    queryKey: ['subscriptions', user?.email],
    queryFn: () => user ? base44.entities.Subscription.filter({ user_email: user.email }) : [],
    enabled: !!user,
    initialData: [],
  });

  const { data: lessons = [] } = useQuery({
    queryKey: ['lessons'],
    queryFn: () => base44.entities.Lesson.list(),
    initialData: [],
  });

  const { data: lessonProgress = [] } = useQuery({
    queryKey: ['lessonProgress', user?.email],
    queryFn: () => user ? base44.entities.LessonProgress.filter({ user_email: user.email }) : [],
    enabled: !!user,
    initialData: [],
  });

  const createSampleCourse = async () => {
    setIsCreatingCourse(true);
    try {
      const course = await base44.entities.Course.create({
        title: "Comprehensive University Logic Course",
        description: "A complete university-level course covering propositional logic, predicate logic, formal reasoning, fallacies, proof techniques, and advanced logical systems.",
        price: 199,
        is_premium: true,
        total_lessons: 40,
        free_lessons: 5
      });

      // Create 5 sample lessons
      const sampleLessons = [
        {
          title: "Introduction to Logic",
          content: `# Introduction to Logic

## What is Logic?

Logic is the systematic study of the principles of valid reasoning and inference. It provides us with tools to distinguish good arguments from bad ones, helping us think clearly and reason effectively.

### Key Concepts

**Formal vs Informal Logic**
- **Formal logic** uses symbolic representations and mathematical methods
- **Informal logic** deals with everyday reasoning and natural language arguments

**Why Study Logic?**
1. Improves critical thinking skills
2. Helps identify fallacies in arguments
3. Essential for mathematics, computer science, and philosophy
4. Enhances problem-solving abilities

### The Importance of Logical Thinking

In everyday life, we constantly make decisions based on reasoning. Logic helps us:
- Evaluate evidence objectively
- Construct persuasive arguments
- Identify weaknesses in reasoning
- Make better decisions

## Basic Terminology

- **Argument**: A set of statements where one (the conclusion) is claimed to follow from the others (the premises)
- **Premise**: A statement offered as support for a conclusion
- **Conclusion**: The statement that is claimed to follow from the premises
- **Valid**: An argument where if the premises are true, the conclusion must be true

### Example

**Premise 1**: All humans are mortal  
**Premise 2**: Socrates is human  
**Conclusion**: Therefore, Socrates is mortal

This is a valid argument because the conclusion logically follows from the premises.`,
          exercises: [
            {
              question: "What is the difference between formal and informal logic?",
              answer: "Formal logic uses symbolic representations and mathematical methods, while informal logic deals with everyday reasoning and natural language arguments.",
              explanation: "This distinction is important because formal logic provides precise, mathematical tools for analyzing arguments, while informal logic helps us understand and evaluate the arguments we encounter in daily life."
            },
            {
              question: "Identify the premises and conclusion in this argument: 'All birds have wings. Penguins are birds. Therefore, penguins have wings.'",
              answer: "Premises: (1) All birds have wings, (2) Penguins are birds. Conclusion: Therefore, penguins have wings.",
              explanation: "The premises provide support for the conclusion. The conclusion is typically indicated by words like 'therefore', 'thus', or 'so'."
            },
            {
              question: "Why is studying logic valuable in everyday life?",
              answer: "Logic helps us evaluate evidence objectively, construct persuasive arguments, identify weaknesses in reasoning, and make better decisions.",
              explanation: "These skills are applicable in many contexts, from evaluating news articles to making important life decisions and participating in debates."
            }
          ],
          is_free: true
        },
        {
          title: "Basic Logical Concepts",
          content: `# Basic Logical Concepts

## Statements and Truth Values

A **statement** (or proposition) is a declarative sentence that is either true or false, but not both.

### Examples of Statements:
- "Paris is the capital of France" (TRUE)
- "2 + 2 = 5" (FALSE)
- "The sky is blue" (TRUE - generally)

### Not Statements:
- "What time is it?" (question)
- "Close the door!" (command)
- "This statement is false" (paradox)

## Logical Connectives

Logical connectives are words or symbols that combine simple statements into compound statements.

### The Five Basic Connectives:

1. **Negation (NOT)**: ¬p or ~p
   - "It is not raining"

2. **Conjunction (AND)**: p ∧ q
   - "It is raining AND it is cold"

3. **Disjunction (OR)**: p ∨ q
   - "It is raining OR it is snowing"

4. **Conditional (IF...THEN)**: p → q
   - "IF it rains, THEN the ground gets wet"

5. **Biconditional (IF AND ONLY IF)**: p ↔ q
   - "The number is even IF AND ONLY IF it is divisible by 2"

## Truth Tables

Truth tables show all possible truth values for compound statements.

### Example: Conjunction (AND)

| p | q | p ∧ q |
|---|---|-------|
| T | T |   T   |
| T | F |   F   |
| F | T |   F   |
| F | F |   F   |

The conjunction is true only when both statements are true.

### Example: Disjunction (OR)

| p | q | p ∨ q |
|---|---|-------|
| T | T |   T   |
| T | F |   T   |
| F | T |   T   |
| F | F |   F   |

The disjunction is true when at least one statement is true.`,
          exercises: [
            {
              question: "Which of the following are statements? (a) 'The Earth is flat' (b) 'Please sit down' (c) '5 is greater than 3'",
              answer: "(a) and (c) are statements. (b) is a command, not a statement.",
              explanation: "Statements must be declarative sentences that can be evaluated as true or false. Commands, questions, and exclamations are not statements."
            },
            {
              question: "If p = 'It is sunny' and q = 'It is warm', translate 'It is sunny and warm' into logical notation.",
              answer: "p ∧ q",
              explanation: "The word 'and' corresponds to the conjunction connective (∧) in logic."
            },
            {
              question: "Using a truth table, determine when 'p OR q' is false.",
              answer: "'p OR q' is false only when both p and q are false.",
              explanation: "A disjunction is true whenever at least one of its components is true, so it's only false when both components are false."
            }
          ],
          is_free: true
        },
        {
          title: "Propositional Logic",
          content: `# Propositional Logic

## Introduction to Propositions

Propositional logic (also called sentential logic) is the branch of logic that studies propositions and how they combine using logical operators.

### Atomic vs Compound Propositions

- **Atomic proposition**: A simple statement that cannot be broken down further
  - Example: "It is raining" (p)

- **Compound proposition**: Formed by combining atomic propositions with logical operators
  - Example: "It is raining and it is cold" (p ∧ q)

## Logical Operators in Detail

### 1. Negation (¬)
The negation of a statement p is true when p is false, and false when p is true.

**Truth Table:**
| p | ¬p |
|---|---| 
| T | F  |
| F | T  |

### 2. Conjunction (∧)
The conjunction p ∧ q is true only when both p and q are true.

**Example:** "I will go to the store AND I will buy milk"
- True only if I do both things

### 3. Disjunction (∨)
The disjunction p ∨ q is true when at least one of p or q is true.

**Types of "OR":**
- **Inclusive OR** (∨): "You can have cake or ice cream" (can have both)
- **Exclusive OR** (⊕): "The number is even or odd" (but not both)

### 4. Conditional (→)
The conditional p → q is read as "if p then q"
- p is the **antecedent** (hypothesis)
- q is the **consequent** (conclusion)

**Truth Table:**
| p | q | p → q |
|---|---|-------|
| T | T |   T   |
| T | F |   F   |
| F | T |   T   |
| F | F |   T   |

**Important**: A conditional is false only when the antecedent is true and the consequent is false!

### 5. Biconditional (↔)
The biconditional p ↔ q is true when p and q have the same truth value.

**Example:** "A triangle is equilateral if and only if all its sides are equal"

## Complex Formulas

We can combine multiple operators:
- (p ∧ q) → r
- ¬(p ∨ q) ↔ (¬p ∧ ¬q)  [De Morgan's Law]

### Order of Operations
1. Negation (¬)
2. Conjunction (∧)
3. Disjunction (∨)
4. Conditional (→)
5. Biconditional (↔)`,
          exercises: [
            {
              question: "What is the truth value of (T → F)?",
              answer: "False (F)",
              explanation: "A conditional is false only when the antecedent is true and the consequent is false, which is exactly this case."
            },
            {
              question: "Translate into logical notation: 'If it rains, then the ground is wet, but it is not raining.'",
              answer: "(p → q) ∧ ¬p, where p = 'it rains' and q = 'the ground is wet'",
              explanation: "We use the conditional (→) for 'if...then', conjunction (∧) for 'but' (which means 'and'), and negation (¬) for 'not'."
            },
            {
              question: "Create a truth table for ¬p ∨ q and compare it to p → q",
              answer: "They have identical truth tables, making them logically equivalent.",
              explanation: "This is an important logical equivalence: ¬p ∨ q ≡ p → q. This means 'if p then q' is equivalent to 'not p or q'."
            }
          ],
          is_free: true
        },
        {
          title: "Logical Equivalence",
          content: `# Logical Equivalence

## Understanding Equivalence

Two propositional formulas are **logically equivalent** if they have the same truth value in every possible case.

**Notation**: p ≡ q or p ⟺ q

## Tautologies, Contradictions, and Contingencies

### Tautology
A formula that is always true, regardless of truth values of its components.

**Example**: p ∨ ¬p (Law of Excluded Middle)
- "It is either raining or not raining" - always true!

### Contradiction
A formula that is always false.

**Example**: p ∧ ¬p
- "It is raining and not raining" - always false!

### Contingency
A formula that is sometimes true and sometimes false.

**Example**: p ∧ q
- Depends on the truth values of p and q

## Important Laws of Logic

### 1. Identity Laws
- p ∧ T ≡ p
- p ∨ F ≡ p

### 2. Domination Laws
- p ∨ T ≡ T
- p ∧ F ≡ F

### 3. Idempotent Laws
- p ∨ p ≡ p
- p ∧ p ≡ p

### 4. Double Negation
- ¬(¬p) ≡ p

### 5. Commutative Laws
- p ∨ q ≡ q ∨ p
- p ∧ q ≡ q ∧ p

### 6. Associative Laws
- (p ∨ q) ∨ r ≡ p ∨ (q ∨ r)
- (p ∧ q) ∧ r ≡ p ∧ (q ∧ r)

### 7. Distributive Laws
- p ∧ (q ∨ r) ≡ (p ∧ q) ∨ (p ∧ r)
- p ∨ (q ∧ r) ≡ (p ∨ q) ∧ (p ∨ r)

### 8. De Morgan's Laws (Very Important!)
- ¬(p ∧ q) ≡ ¬p ∨ ¬q
- ¬(p ∨ q) ≡ ¬p ∧ ¬q

**Example**: "It is not the case that it is raining and cold"
is equivalent to:
"It is not raining or it is not cold"

### 9. Conditional Equivalences
- p → q ≡ ¬p ∨ q
- p → q ≡ ¬q → ¬p (Contrapositive)
- ¬(p → q) ≡ p ∧ ¬q

## Proving Equivalence

We can prove equivalence using:
1. **Truth tables** - Show both formulas have identical truth values
2. **Algebraic manipulation** - Apply known equivalences step by step

### Example Proof

Prove: ¬(p → q) ≡ p ∧ ¬q

**Step 1**: ¬(p → q)  
**Step 2**: ¬(¬p ∨ q)         [Conditional equivalence]  
**Step 3**: ¬(¬p) ∧ ¬q        [De Morgan's law]  
**Step 4**: p ∧ ¬q            [Double negation]

Therefore, ¬(p → q) ≡ p ∧ ¬q ✓`,
          exercises: [
            {
              question: "Is 'p → p' a tautology, contradiction, or contingency?",
              answer: "Tautology - it is always true.",
              explanation: "'If p then p' is always true regardless of whether p is true or false. When p is true, the conditional is true. When p is false, the conditional is vacuously true."
            },
            {
              question: "Use De Morgan's Law to simplify: ¬(p ∨ ¬q)",
              answer: "¬p ∧ q",
              explanation: "Apply De Morgan's: ¬(p ∨ ¬q) ≡ ¬p ∧ ¬(¬q). Then apply double negation: ¬p ∧ ¬(¬q) ≡ ¬p ∧ q."
            },
            {
              question: "Prove that p → q is equivalent to its contrapositive ¬q → ¬p using a truth table.",
              answer: "Both have the truth values TFTT for inputs TT, TF, FT, FF respectively.",
              explanation: "The contrapositive always has the same truth value as the original conditional, which is why it's a valid form of logical reasoning."
            }
          ],
          is_free: true
        },
        {
          title: "Arguments and Validity",
          content: `# Arguments and Validity

## What is an Argument?

An **argument** consists of:
- **Premises**: Statements offered as support or evidence
- **Conclusion**: The statement being supported

**Example:**
- Premise 1: All mammals are warm-blooded
- Premise 2: Whales are mammals  
- Conclusion: Therefore, whales are warm-blooded

## Valid vs Invalid Arguments

### Valid Argument
An argument is **valid** if: whenever all the premises are true, the conclusion MUST be true.

**Important**: Validity is about the *logical structure*, not whether the premises are actually true!

### Invalid Argument
An argument where the premises can be true but the conclusion false.

**Example of Invalid Argument:**
- Premise: If it rains, the ground is wet
- Premise: The ground is wet
- Conclusion: Therefore, it rained

This is invalid because the ground could be wet for other reasons (sprinkler, etc.)

## Sound vs Unsound Arguments

### Sound Argument
An argument that is:
1. Valid (correct logical structure)
2. Has all true premises

**Example:**
- All humans are mortal (TRUE)
- Socrates is human (TRUE)
- Therefore, Socrates is mortal (MUST BE TRUE)

This is both valid and sound!

### Unsound Argument
Either invalid OR has at least one false premise.

**Example:**
- All birds can fly (FALSE - penguins can't)
- Penguins are birds (TRUE)
- Therefore, penguins can fly (FALSE)

This is valid in structure but unsound because the first premise is false.

## Testing Validity

### Method 1: Truth Tables
Show that there's no row where all premises are true and conclusion is false.

### Method 2: Counterexample
Try to find a case where premises are true but conclusion is false.
- If you can find one → INVALID
- If you can't → likely VALID (but need to prove it)

### Method 3: Formal Proof
Use rules of inference to derive the conclusion from premises.

## Common Argument Forms

### Valid Forms:

**Modus Ponens**
- If p then q
- p
- Therefore, q

**Modus Tollens**
- If p then q  
- Not q
- Therefore, not p

**Hypothetical Syllogism**
- If p then q
- If q then r
- Therefore, if p then r

### Invalid Forms:

**Affirming the Consequent** (INVALID!)
- If p then q
- q
- Therefore, p

**Denying the Antecedent** (INVALID!)
- If p then q
- Not p
- Therefore, not q

## Strength of Arguments

In addition to validity, we can evaluate:
- **Cogency**: For inductive arguments
- **Persuasiveness**: How convincing to an audience
- **Relevance**: Do premises actually support conclusion?`,
          exercises: [
            {
              question: "Is this argument valid? 'If I study, I pass. I passed. Therefore, I studied.'",
              answer: "No, this is invalid. This is the fallacy of affirming the consequent.",
              explanation: "You could have passed without studying (lucky guess, easy test, etc.). Just because the consequent is true doesn't mean the antecedent must be true."
            },
            {
              question: "Identify the logical form: 'If it's a dog, it's a mammal. It's not a mammal. Therefore, it's not a dog.'",
              answer: "This is Modus Tollens, a valid argument form.",
              explanation: "The structure is: p → q, ¬q, therefore ¬p. This is always valid."
            },
            {
              question: "Can an argument be valid but unsound? Give an example.",
              answer: "Yes. Example: All fish can fly (false). Sharks are fish (true). Therefore, sharks can fly (false). The structure is valid, but the first premise is false, making it unsound.",
              explanation: "Validity is about logical structure, soundness requires both valid structure AND true premises."
            }
          ],
          is_free: true
        }
      ];

      for (let i = 0; i < sampleLessons.length; i++) {
        await base44.entities.Lesson.create({
          course_id: course.id,
          lesson_number: i + 1,
          ...sampleLessons[i]
        });
      }

      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['lessons'] });
    } catch (error) {
      console.error("Error creating sample course:", error);
    }
    setIsCreatingCourse(false);
  };

  const deleteAllCourses = async () => {
    if (!window.confirm('Delete ALL courses and lessons? This cannot be undone!')) return;
    
    setIsDeleting(true);
    try {
      for (const lesson of lessons) {
        await base44.entities.Lesson.delete(lesson.id);
      }
      
      for (const course of courses) {
        await base44.entities.Course.delete(course.id);
      }

      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['lessons'] });
    } catch (error) {
      console.error("Error deleting courses:", error);
    }
    setIsDeleting(false);
  };

  const hasAccess = (courseId) => {
    return subscriptions.some(sub => sub.course_id === courseId && sub.is_active);
  };

  const getCourseProgress = (courseId) => {
    const courseLessons = lessons.filter(l => l.course_id === courseId);
    const completed = courseLessons.filter(l => 
      lessonProgress.some(p => p.lesson_id === l.id && p.completed)
    ).length;
    return {
      completed,
      total: courseLessons.length,
      percentage: courseLessons.length > 0 ? (completed / courseLessons.length) * 100 : 0
    };
  };

  if (coursesLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-indigo-600 mx-auto mb-4" />
          <p className="text-lg text-slate-600">Loading courses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <GraduationCap className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold text-slate-900">University Logic Course</h1>
                <p className="text-slate-600">Master formal logic and critical reasoning</p>
              </div>
            </div>
            {user?.role === 'admin' && (
              <div className="flex gap-2">
                <Button
                  onClick={deleteAllCourses}
                  disabled={isDeleting}
                  variant="destructive"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete All
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => setShowGenerateDialog(true)}
                  className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Build Course
                </Button>
              </div>
            )}
          </div>
        </motion.div>

        {courses.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course, index) => {
              const progress = getCourseProgress(course.id);
              const userHasAccess = hasAccess(course.id);
              const courseLessons = lessons.filter(l => l.course_id === course.id).sort((a, b) => a.lesson_number - b.lesson_number);

              return (
                <motion.div
                  key={course.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="h-full hover:shadow-xl transition-all duration-300 border-2 hover:border-indigo-300 bg-white/80 backdrop-blur-sm">
                    <CardHeader>
                      <div className="flex items-start justify-between mb-3">
                        <Badge className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white">
                          {courseLessons.length} Lessons
                        </Badge>
                        {userHasAccess ? (
                          <Badge className="bg-green-100 text-green-700 border-green-200">
                            <Unlock className="w-3 h-3 mr-1" />
                            Full Access
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-100 text-amber-700 border-amber-200">
                            <Lock className="w-3 h-3 mr-1" />
                            {course.free_lessons} Free
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-xl">{course.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-sm text-slate-600 line-clamp-3">
                        {course.description}
                      </p>

                      {userHasAccess && progress.total > 0 && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-slate-600">Progress</span>
                            <span className="font-semibold">{progress.completed}/{progress.total}</span>
                          </div>
                          <Progress value={progress.percentage} className="h-2" />
                        </div>
                      )}

                      <div className="pt-4 border-t flex items-center justify-between">
                        <div>
                          {userHasAccess ? (
                            <p className="text-sm text-green-600 font-medium flex items-center gap-1">
                              <CheckCircle className="w-4 h-4" />
                              Enrolled
                            </p>
                          ) : (
                            <div>
                              <p className="text-2xl font-bold text-indigo-600">${course.price}</p>
                              <p className="text-xs text-slate-500">One-time payment</p>
                            </div>
                          )}
                        </div>
                        <Link to={createPageUrl(`CourseView?courseId=${course.id}`)}>
                          <Button className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white">
                            {userHasAccess ? 'Continue' : 'View Course'}
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-xl p-12 max-w-2xl mx-auto">
              <GraduationCap className="w-20 h-20 mx-auto text-indigo-300 mb-6" />
              <h2 className="text-2xl font-bold text-slate-900 mb-3">No Logic Course Available</h2>
              <p className="text-slate-600 text-lg mb-6">
                Create the comprehensive 40-lesson logic course with 5 free lessons.
              </p>
              <div className="flex gap-3 justify-center">
                <Button 
                  onClick={createSampleCourse}
                  disabled={isCreatingCourse}
                  size="lg"
                  className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white"
                >
                  {isCreatingCourse ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 mr-2" />
                      Create Sample Course (5 Lessons)
                    </>
                  )}
                </Button>
                {user?.role === 'admin' && (
                  <Button 
                    onClick={() => setShowGenerateDialog(true)}
                    size="lg"
                    className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white"
                  >
                    <Sparkles className="w-5 h-5 mr-2" />
                    Generate Full Course (40 Lessons)
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {showGenerateDialog && (
          <GenerateCourseDialog onClose={() => setShowGenerateDialog(false)} />
        )}
      </div>
    </div>
  );
}