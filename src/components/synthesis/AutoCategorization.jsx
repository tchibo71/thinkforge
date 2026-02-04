import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FolderTree, Loader2, Edit2, HelpCircle, CheckCircle2, AlertCircle, ArrowUpDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { motion, AnimatePresence } from "framer-motion";

const BUCKETS = [
  { value: 'cause', label: 'Cause', color: 'bg-red-100 text-red-700 border-red-300' },
  { value: 'effect', label: 'Effect', color: 'bg-orange-100 text-orange-700 border-orange-300' },
  { value: 'resource', label: 'Resource', color: 'bg-green-100 text-green-700 border-green-300' },
  { value: 'constraint', label: 'Constraint', color: 'bg-yellow-100 text-yellow-700 border-yellow-300' },
  { value: 'stakeholder', label: 'Stakeholder', color: 'bg-blue-100 text-blue-700 border-blue-300' },
  { value: 'risk', label: 'Risk', color: 'bg-purple-100 text-purple-700 border-purple-300' },
  { value: 'opportunity', label: 'Opportunity', color: 'bg-teal-100 text-teal-700 border-teal-300' },
  { value: 'assumption', label: 'Assumption', color: 'bg-pink-100 text-pink-700 border-pink-300' },
  { value: 'dependency', label: 'Dependency', color: 'bg-indigo-100 text-indigo-700 border-indigo-300' },
  { value: 'unknown', label: 'Unknown', color: 'bg-slate-100 text-slate-700 border-slate-300' }
];

export default function AutoCategorization({ project, user }) {
  const [isCategorizing, setIsCategorizing] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [showExplanation, setShowExplanation] = useState({});
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [sortBy, setSortBy] = useState('original'); // original, bucket, confidence
  const queryClient = useQueryClient();

  const categorizeMutation = useMutation({
    mutationFn: async () => {
      const inputs = project.raw_inputs || [];
      
      if (inputs.length === 0) {
        throw new Error("No inputs to categorize. Add facts first in the Input tab.");
      }

      console.log('[AutoCat] Starting classification for', inputs.length, 'inputs');

      // SURGICAL PROMPT - Maximum clarity
      const prompt = `You are a systems analysis expert. Classify EVERY fact below into ONE primary bucket.

AVAILABLE BUCKETS:
- cause: Root causes, triggers, initiating factors
- effect: Outcomes, results, consequences
- resource: Assets, tools, capabilities, inputs
- constraint: Limitations, restrictions, bottlenecks
- stakeholder: People, organizations, entities involved
- risk: Threats, dangers, potential problems
- opportunity: Potential gains, improvements, advantages
- assumption: Beliefs, hypotheses, unverified claims
- dependency: Prerequisites, required conditions
- unknown: Unclear or ambiguous facts

FACTS TO CLASSIFY:
${inputs.map((inp, i) => `[${i}] ${inp.content}`).join('\n\n')}

For each fact, provide:
1. fact_index (the number in brackets)
2. primary_bucket (ONE of the buckets above)
3. confidence (0.0 to 1.0 - how certain are you?)
4. reasoning (ONE sentence explaining why this bucket)
5. secondary_buckets (array of up to 2 additional relevant buckets)

CRITICAL: You must classify ALL ${inputs.length} facts. Do not skip any.

Return JSON:
{
  "classifications": [
    {
      "fact_index": 0,
      "primary_bucket": "cause",
      "confidence": 0.92,
      "reasoning": "This describes a root trigger that initiates the process.",
      "secondary_buckets": ["dependency"]
    }
  ]
}`;

      console.log('[AutoCat] Sending to LLM...');

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            classifications: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  fact_index: { type: "integer" },
                  primary_bucket: { 
                    type: "string",
                    enum: ['cause', 'effect', 'resource', 'constraint', 'stakeholder', 'risk', 'opportunity', 'assumption', 'dependency', 'unknown']
                  },
                  confidence: { type: "number", minimum: 0, maximum: 1 },
                  reasoning: { type: "string" },
                  secondary_buckets: { 
                    type: "array", 
                    items: { type: "string" },
                    maxItems: 2
                  }
                },
                required: ["fact_index", "primary_bucket", "confidence", "reasoning"]
              }
            }
          },
          required: ["classifications"]
        }
      });

      console.log('[AutoCat] LLM returned:', response);

      // VALIDATION
      if (!response || !response.classifications) {
        throw new Error('LLM returned invalid response - missing classifications array');
      }

      if (!Array.isArray(response.classifications)) {
        throw new Error('LLM response classifications is not an array');
      }

      if (response.classifications.length === 0) {
        throw new Error('LLM returned zero classifications');
      }

      // Check we got all facts classified
      if (response.classifications.length < inputs.length) {
        console.warn(`[AutoCat] Only ${response.classifications.length} of ${inputs.length} facts were classified`);
      }

      // BUILD UPDATED INPUTS with classifications - CRITICAL FIX
      const classificationMap = new Map();
      response.classifications.forEach(c => {
        classificationMap.set(c.fact_index, c);
      });

      console.log('[AutoCat] Classification map size:', classificationMap.size);
      console.log('[AutoCat] Building updated inputs for', inputs.length, 'facts');

      const updatedInputs = inputs.map((inp, idx) => {
        const classification = classificationMap.get(idx);
        
        if (!classification) {
          console.warn(`[AutoCat] MISSING classification for index ${idx}`);
          // Still mark as classified, but with unknown
          return {
            ...inp,
            classification: {
              primary_bucket: 'unknown',
              confidence: 0.5,
              secondary_buckets: [],
              reasoning: 'AI did not provide classification for this fact',
              manually_edited: false,
              classified_at: new Date().toISOString(),
              error: true
            }
          };
        }

        // VALIDATE bucket value
        const validBuckets = ['cause', 'effect', 'resource', 'constraint', 'stakeholder', 'risk', 'opportunity', 'assumption', 'dependency', 'unknown'];
        const bucket = validBuckets.includes(classification.primary_bucket) ? classification.primary_bucket : 'unknown';

        if (!validBuckets.includes(classification.primary_bucket)) {
          console.warn(`[AutoCat] Invalid bucket "${classification.primary_bucket}" for index ${idx}, using "unknown"`);
        }

        console.log(`[AutoCat] Fact ${idx} → ${bucket} (${Math.round((classification.confidence || 0) * 100)}%)`);

        return {
          ...inp,
          classification: {
            primary_bucket: bucket,
            confidence: Math.max(0, Math.min(1, classification.confidence || 0)),
            secondary_buckets: (classification.secondary_buckets || []).filter(b => validBuckets.includes(b)),
            reasoning: classification.reasoning || 'No reasoning provided',
            manually_edited: false,
            classified_at: new Date().toISOString()
          }
        };
      });

      console.log('[AutoCat] Updated inputs built:', updatedInputs.filter(i => i.classification).length, 'have classifications');

      console.log('[AutoCat] Updating project with', updatedInputs.length, 'inputs');
      console.log('[AutoCat] Sample updated input:', updatedInputs[0]);

      // CRITICAL: Force complete object replacement to ensure classifications save
      const projectUpdate = {
        raw_inputs: updatedInputs,
        classification_metadata: {
          last_classified: new Date().toISOString(),
          total_classified: updatedInputs.filter(i => i.classification && !i.classification.error).length,
          total_inputs: inputs.length,
          manual_edits: 0,
          needs_recalculation: false,
          classification_version: (project.classification_metadata?.classification_version || 0) + 1
        }
      };

      console.log('[AutoCat] Sending update to database:', JSON.stringify(projectUpdate, null, 2).substring(0, 500));

      const updatedProject = await base44.entities.SystemsSynthesis.update(project.id, projectUpdate);

      console.log('[AutoCat] Database response received');
      console.log('[AutoCat] Checking first input has classification:', !!updatedProject.raw_inputs?.[0]?.classification);
      console.log('[AutoCat] Total inputs:', updatedProject.raw_inputs?.length);
      console.log('[AutoCat] Inputs with classification:', updatedProject.raw_inputs?.filter(i => i.classification).length);

      return updatedProject;
    },
    onSuccess: (updatedProject) => {
      console.log('[AutoCat] onSuccess called with project:', updatedProject?.id);
      console.log('[AutoCat] Classified facts count:', (updatedProject.raw_inputs || []).filter(i => i.classification).length);

      // AGGRESSIVE CACHE UPDATE - Force re-render
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
      
      // Invalidate all related queries to force refetch
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
      
      setIsCategorizing(false);
      setError(null);
      
      const classifiedCount = (updatedProject.raw_inputs || []).filter(i => i.classification).length;
      setSuccess(`✓ Successfully classified ${classifiedCount} of ${(updatedProject.raw_inputs || []).length} facts!`);
      
      console.log('[AutoCat] SUCCESS message set, classifiedCount:', classifiedCount);
      
      // Clear success after 8 seconds
      setTimeout(() => setSuccess(null), 8000);
    },
    onError: (error) => {
      console.error('[AutoCat] ERROR:', error);
      setError(error.message || 'Unknown error during classification');
      setIsCategorizing(false);
    }
  });

  const updateBucketMutation = useMutation({
    mutationFn: async ({ index, newBucket }) => {
      const inputs = project.raw_inputs || [];
      const updatedInputs = [...inputs];
      
      if (!updatedInputs[index]) {
        throw new Error('Invalid fact index');
      }

      updatedInputs[index] = {
        ...updatedInputs[index],
        classification: {
          ...(updatedInputs[index].classification || {}),
          primary_bucket: newBucket,
          manually_edited: true,
          edited_by: user.email,
          edited_at: new Date().toISOString()
        }
      };

      const manualEditsCount = (project.classification_metadata?.manual_edits || 0) + 1;

      return base44.entities.SystemsSynthesis.update(project.id, {
        raw_inputs: updatedInputs,
        classification_metadata: {
          ...project.classification_metadata,
          manual_edits: manualEditsCount,
          last_edit: new Date().toISOString(),
          needs_recalculation: true
        }
      });
    },
    onSuccess: (updatedProject) => {
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis', user.email] });
      setEditingIndex(null);
    }
  });

  // SORTED AND CLASSIFIED INPUTS
  const classifiedInputs = useMemo(() => {
    const inputs = (project.raw_inputs || []).filter(inp => inp.classification);
    
    if (sortBy === 'bucket') {
      return [...inputs].sort((a, b) => {
        const bucketA = a.classification?.primary_bucket || 'unknown';
        const bucketB = b.classification?.primary_bucket || 'unknown';
        return bucketA.localeCompare(bucketB);
      });
    }
    
    if (sortBy === 'confidence') {
      return [...inputs].sort((a, b) => {
        const confA = a.classification?.confidence || 0;
        const confB = b.classification?.confidence || 0;
        return confB - confA; // Highest confidence first
      });
    }
    
    return inputs; // original order
  }, [project.raw_inputs, sortBy]);

  const getBucketColor = (bucket) => {
    return BUCKETS.find(b => b.value === bucket)?.color || 'bg-slate-100 text-slate-700';
  };

  const totalInputs = (project.raw_inputs || []).length;
  const classifiedCount = classifiedInputs.length;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderTree className="w-5 h-5 text-indigo-600" />
              Auto-Categorization
            </div>
            <div className="flex gap-2">
              {project.classification_metadata?.manual_edits > 0 && (
                <Badge variant="outline" className="bg-amber-50 text-amber-700">
                  {project.classification_metadata.manual_edits} manual edits
                </Badge>
              )}
              <Badge variant="outline">
                {classifiedCount} / {totalInputs} classified
              </Badge>
            </div>
          </CardTitle>
          <p className="text-sm text-slate-600">
            Classify facts into system buckets (takes 10-60 seconds depending on fact count)
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Classification Failed:</strong> {error}
              </AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert className="bg-green-50 border-green-200 text-green-800">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          <Button
            onClick={() => {
              setError(null);
              setSuccess(null);
              setIsCategorizing(true);
              categorizeMutation.mutate();
            }}
            disabled={isCategorizing || totalInputs === 0}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 h-12 text-base font-semibold"
          >
            {isCategorizing ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Classifying {totalInputs} facts... ({Math.floor(totalInputs * 2)} to {Math.floor(totalInputs * 4)} seconds)
              </>
            ) : (
              <>
                <FolderTree className="w-5 h-5 mr-2" />
                {classifiedCount > 0 ? 'Re-classify All Facts' : 'Classify All Facts'} ({totalInputs} total)
              </>
            )}
          </Button>

          {totalInputs === 0 && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No facts available. Go to the <strong>Input</strong> or <strong>Generate</strong> tab to add data first.
              </AlertDescription>
            </Alert>
          )}

          {isCategorizing && (
            <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
              <p className="text-sm text-blue-900 mb-2">
                <strong>Processing Classification...</strong>
              </p>
              <p className="text-xs text-blue-700">
                • Analyzing {totalInputs} facts<br/>
                • Expected time: {Math.floor(totalInputs * 2)}-{Math.floor(totalInputs * 4)} seconds<br/>
                • Do not close this tab
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {classifiedInputs.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Classified Facts ({classifiedCount})</CardTitle>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-48">
                  <ArrowUpDown className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="original">Original Order</SelectItem>
                  <SelectItem value="bucket">Sort by Bucket</SelectItem>
                  <SelectItem value="confidence">Sort by Confidence</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              {BUCKETS.map(bucket => {
                const count = classifiedInputs.filter(inp => inp.classification?.primary_bucket === bucket.value).length;
                return count > 0 ? (
                  <Badge key={bucket.value} className={bucket.color}>
                    {bucket.label}: {count}
                  </Badge>
                ) : null;
              })}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {classifiedInputs.map((input, displayIndex) => {
                  // Find actual index in original array
                  const actualIndex = (project.raw_inputs || []).indexOf(input);
                  const classification = input.classification;
                  const isEditing = editingIndex === actualIndex;
                  const showExplain = showExplanation[actualIndex];

                  if (!classification) return null;

                  return (
                    <motion.div
                      key={actualIndex}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="p-4 bg-white rounded-lg border-2 shadow-sm hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex-1">
                          <p className="text-sm text-slate-700 mb-2 font-medium">{input.content}</p>
                          <div className="flex flex-wrap gap-2 items-center">
                            {isEditing ? (
                              <Select 
                                value={classification.primary_bucket}
                                onValueChange={(val) => {
                                  updateBucketMutation.mutate({ index: actualIndex, newBucket: val });
                                }}
                              >
                                <SelectTrigger className="w-40">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {BUCKETS.map(bucket => (
                                    <SelectItem key={bucket.value} value={bucket.value}>
                                      {bucket.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              <Badge className={`${getBucketColor(classification.primary_bucket)} border font-semibold`}>
                                {BUCKETS.find(b => b.value === classification.primary_bucket)?.label || classification.primary_bucket}
                              </Badge>
                            )}
                            <Badge variant="outline" className="text-xs">
                              {Math.round((classification.confidence || 0) * 100)}% confident
                            </Badge>
                            {classification.secondary_buckets?.map(bucket => (
                              <Badge key={bucket} variant="outline" className="text-xs">
                                +{BUCKETS.find(b => b.value === bucket)?.label || bucket}
                              </Badge>
                            ))}
                            {classification.manually_edited && (
                              <Badge className="text-xs bg-blue-100 text-blue-700">
                                Edited by {classification.edited_by}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowExplanation(prev => ({ ...prev, [actualIndex]: !prev[actualIndex] }))}
                            title="Show reasoning"
                          >
                            <HelpCircle className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingIndex(isEditing ? null : actualIndex)}
                            disabled={updateBucketMutation.isPending}
                            title="Edit bucket"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      <AnimatePresence>
                        {showExplain && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-3 p-3 bg-blue-50 rounded border border-blue-200"
                          >
                            <p className="text-sm text-blue-900">
                              <strong>Why {BUCKETS.find(b => b.value === classification.primary_bucket)?.label}?</strong>
                              <br />
                              {classification.reasoning}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <Progress value={(classification.confidence || 0) * 100} className="h-1 mt-2" />
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}