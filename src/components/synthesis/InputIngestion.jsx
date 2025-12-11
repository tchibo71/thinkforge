import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, Plus, Trash2, FileText, Sparkles, Wand2, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";

export default function InputIngestion({ project, user }) {
  const [singleLineInput, setSingleLineInput] = useState("");
  const [multiLineInput, setMultiLineInput] = useState("");
  const [source, setSource] = useState("");
  const [file, setFile] = useState(null);
  const [isNormalizing, setIsNormalizing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [autoGenEnabled, setAutoGenEnabled] = useState(false);
  const [genDomain, setGenDomain] = useState(project.domain || 'all_agnostic');
  const [genDifficulty, setGenDifficulty] = useState(project.difficulty || 'beginner');
  const [sampleSize, setSampleSize] = useState(getDefaultSampleSize(project.difficulty || 'beginner'));
  const [mixedSet, setMixedSet] = useState((project.difficulty || 'beginner') !== 'beginner');
  const queryClient = useQueryClient();

  function getDefaultSampleSize(difficulty) {
    switch (difficulty) {
      case 'beginner': return 5; // 3-7 recommended
      case 'intermediate': return 10; // 8-12 recommended
      case 'advanced': return 20; // 15-25 recommended
      case 'expert': return 35; // 25-50 recommended
      default: return 10;
    }
  }

  function getSampleSizeRange(difficulty) {
    switch (difficulty) {
      case 'beginner': return { min: 3, max: 7 };
      case 'intermediate': return { min: 8, max: 12 };
      case 'advanced': return { min: 15, max: 25 };
      case 'expert': return { min: 25, max: 50 };
      default: return { min: 8, max: 12 };
    }
  }

  function getMixingPercentage(difficulty) {
    switch (difficulty) {
      case 'beginner': return 0.05; // low mixing: 5%
      case 'intermediate': return 0.15; // moderate: 15%
      case 'advanced': return 0.25; // high: 25%
      case 'expert': return 0.35; // very high: 35%
      default: return 0.15;
    }
  }

  const addInputsMutation = useMutation({
    mutationFn: async (newInputs) => {
      const existingInputs = project.raw_inputs || [];
      return base44.entities.SystemsSynthesis.update(project.id, {
        raw_inputs: [...existingInputs, ...newInputs],
        status: "in_progress"
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
      setSingleLineInput("");
      setMultiLineInput("");
      setFile(null);
      setSource("");
    }
  });

  const deleteInputMutation = useMutation({
    mutationFn: async (index) => {
      const existingInputs = project.raw_inputs || [];
      const updated = existingInputs.filter((_, i) => i !== index);
      return base44.entities.SystemsSynthesis.update(project.id, {
        raw_inputs: updated
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
    }
  });

  const handleSingleLineAdd = () => {
    if (!singleLineInput.trim()) return;
    addInputsMutation.mutate([{
      content: singleLineInput.trim(),
      source: source.trim() || "Single-Line Entry",
      timestamp: new Date().toISOString(),
      user_id: user.email,
      type: "manual"
    }]);
  };

  const handleMultiLineAdd = () => {
    if (!multiLineInput.trim()) return;
    const lines = multiLineInput.split('\n').filter(l => l.trim());
    const inputs = lines.map(line => ({
      content: line.trim(),
      source: source.trim() || "Multi-Line Entry",
      timestamp: new Date().toISOString(),
      user_id: user.email,
      type: "manual"
    }));
    addInputsMutation.mutate(inputs);
  };

  const handleFileUpload = async (e) => {
    const uploadedFile = e.target.files[0];
    if (!uploadedFile) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target.result;
      let parsedInputs = [];

      if (uploadedFile.name.endsWith('.json')) {
        try {
          const json = JSON.parse(text);
          parsedInputs = Array.isArray(json) ? json.map(item => 
            typeof item === 'string' ? item : item.content || JSON.stringify(item)
          ) : [text];
        } catch {
          parsedInputs = [text];
        }
      } else if (uploadedFile.name.endsWith('.csv')) {
        parsedInputs = text.split('\n').filter(l => l.trim());
      } else {
        parsedInputs = text.split('\n').filter(l => l.trim());
      }

      const inputs = parsedInputs.map(content => ({
        content: typeof content === 'string' ? content.trim() : String(content).trim(),
        source: uploadedFile.name,
        timestamp: new Date().toISOString(),
        user_id: user.email,
        type: "file_upload"
      }));

      addInputsMutation.mutate(inputs);
    };
    reader.readAsText(uploadedFile);
  };

  const handleNormalize = async () => {
    const existingInputs = project.raw_inputs || [];
    if (existingInputs.length === 0) return;

    setIsNormalizing(true);
    try {
      const prompt = `You are a data normalization expert. Convert the following inputs into clean, 1-2 sentence fact-statements. Apply NLP: sentence-splitting, trimming, deduplication.

Inputs:
${existingInputs.map((inp, i) => `${i + 1}. ${inp.content}`).join('\n')}

Return normalized facts as JSON array: [{"content": "...", "metadata": {"original_index": 0, "confidence": 0.95}}]`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            normalized: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  content: { type: "string" },
                  metadata: { type: "object" }
                }
              }
            }
          }
        }
      });

      const normalized = response.normalized.map(item => ({
        content: item.content,
        source: "Normalized",
        timestamp: new Date().toISOString(),
        user_id: user.email,
        type: "normalized",
        metadata: item.metadata
      }));

      await base44.entities.SystemsSynthesis.update(project.id, {
        raw_inputs: normalized
      });

      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
    } catch (error) {
      alert("Normalization failed: " + error.message);
    }
    setIsNormalizing(false);
  };

  const handleAutoGenerate = async () => {
    setIsGenerating(true);
    try {
      const mixingPercentage = getMixingPercentage(genDifficulty);
      const mixedSetInstruction = mixedSet 
        ? `Include approximately ${Math.floor(sampleSize * mixingPercentage)} intentionally unrelated items (${Math.round(mixingPercentage * 100)}% mixing for ${genDifficulty} level).` 
        : '';

      const domainContext = genDomain === 'all_agnostic' 
        ? 'general cross-domain' 
        : genDomain === 'business' 
        ? 'business/profit-oriented' 
        : genDomain;

      const profitModeNote = genDomain === 'business' 
        ? 'Focus on profit-relevant metrics, KPIs, and business outcomes.' 
        : '';

      const prompt = `Generate ${sampleSize} realistic data points for a ${domainContext} system at ${genDifficulty} difficulty level.

${profitModeNote}
${mixedSetInstruction}

Each data point should be a discrete fact or observation. Vary complexity based on difficulty:
- Beginner: Simple, clear facts
- Intermediate: More nuanced observations
- Advanced: Complex, interconnected data
- Expert: Highly sophisticated, multi-layered insights

Return as JSON: {"facts": [{"content": "...", "difficulty_score": 0.75, "is_unrelated": false}]}`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            facts: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  content: { type: "string" },
                  difficulty_score: { type: "number" },
                  is_unrelated: { type: "boolean" }
                }
              }
            }
          }
        }
      });

      const generated = response.facts.map(fact => ({
        content: fact.content,
        source: "AI Generated",
        timestamp: new Date().toISOString(),
        user_id: user.email,
        type: "generated",
        provenance: {
          domain: genDomain,
          difficulty: genDifficulty,
          difficulty_score: fact.difficulty_score,
          is_unrelated: fact.is_unrelated || false,
          mixed_set: mixedSet,
          profit_mode: genDomain === 'business'
        }
      }));

      addInputsMutation.mutate(generated);
    } catch (error) {
      alert("Generation failed: " + error.message);
    }
    setIsGenerating(false);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            Input Ingestion System
          </CardTitle>
          <p className="text-sm text-slate-600">Multiple input methods for data collection</p>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="single" className="w-full">
            <TabsList className="grid grid-cols-3 mb-4">
              <TabsTrigger value="single">Single-Line</TabsTrigger>
              <TabsTrigger value="multi">Multi-Line</TabsTrigger>
              <TabsTrigger value="file">File Upload</TabsTrigger>
            </TabsList>

            <TabsContent value="single" className="space-y-4">
              <div>
                <Label>Single Fact Entry</Label>
                <Input
                  value={singleLineInput}
                  onChange={(e) => setSingleLineInput(e.target.value)}
                  placeholder="Enter a single fact or data point..."
                  onKeyPress={(e) => e.key === 'Enter' && handleSingleLineAdd()}
                />
              </div>
              <div>
                <Label>Source (optional)</Label>
                <Input
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="e.g., Report, Meeting Notes"
                />
              </div>
              <Button 
                onClick={handleSingleLineAdd}
                disabled={addInputsMutation.isPending || !singleLineInput.trim()}
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Fact
              </Button>
            </TabsContent>

            <TabsContent value="multi" className="space-y-4">
              <div>
                <Label>Multi-Line Entry (one fact per line)</Label>
                <Textarea
                  value={multiLineInput}
                  onChange={(e) => setMultiLineInput(e.target.value)}
                  placeholder="Paste multiple facts, observations, or bullet points..."
                  className="min-h-[150px]"
                />
              </div>
              <div>
                <Label>Source (optional)</Label>
                <Input
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="e.g., Report, Meeting Notes"
                />
              </div>
              <Button 
                onClick={handleMultiLineAdd}
                disabled={addInputsMutation.isPending || !multiLineInput.trim()}
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add All Facts
              </Button>
            </TabsContent>

            <TabsContent value="file" className="space-y-4">
              <div>
                <Label>Upload File (txt, csv, json)</Label>
                <Input
                  type="file"
                  accept=".txt,.csv,.json"
                  onChange={handleFileUpload}
                  disabled={addInputsMutation.isPending}
                />
                <p className="text-xs text-slate-500 mt-2">
                  Parser will extract discrete facts from your file
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            AI-Powered Tools
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3">
            <Button
              onClick={handleNormalize}
              disabled={isNormalizing || (project.raw_inputs || []).length === 0}
              variant="outline"
              className="flex-1"
            >
              {isNormalizing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Normalizing...
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4 mr-2" />
                  Normalize Data
                </>
              )}
            </Button>
            <Button
              onClick={() => setAutoGenEnabled(!autoGenEnabled)}
              variant={autoGenEnabled ? "default" : "outline"}
              className="flex-1"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              {autoGenEnabled ? "Hide" : "Show"} Auto-Generate
            </Button>
          </div>

          {autoGenEnabled && (
            <div className="space-y-4 p-4 bg-purple-50 rounded-lg border border-purple-200">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Domain</Label>
                  <Select value={genDomain} onValueChange={setGenDomain}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all_agnostic">All/Agnostic</SelectItem>
                      <SelectItem value="business">Business (Profit Mode)</SelectItem>
                      <SelectItem value="law">Law</SelectItem>
                      <SelectItem value="engineering">Engineering</SelectItem>
                      <SelectItem value="social_systems">Social Systems</SelectItem>
                      <SelectItem value="personal_decisions">Personal Decisions</SelectItem>
                      <SelectItem value="survival_operations">Survival/Operations</SelectItem>
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Difficulty</Label>
                  <Select value={genDifficulty} onValueChange={(val) => {
                    setGenDifficulty(val);
                    setSampleSize(getDefaultSampleSize(val));
                    setMixedSet(val !== 'beginner');
                  }}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="advanced">Advanced</SelectItem>
                      <SelectItem value="expert">Expert</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Sample Size: {sampleSize}</Label>
                <Slider
                  value={[sampleSize]}
                  onValueChange={(val) => setSampleSize(val[0])}
                  min={3}
                  max={50}
                  step={1}
                  className="mt-2"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Recommended for {genDifficulty}: {getSampleSizeRange(genDifficulty).min}-{getSampleSizeRange(genDifficulty).max} facts
                  {(sampleSize < getSampleSizeRange(genDifficulty).min || sampleSize > getSampleSizeRange(genDifficulty).max) && 
                    <span className="text-amber-600 font-semibold"> (outside recommended band)</span>
                  }
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="mixedSet"
                  checked={mixedSet}
                  onCheckedChange={setMixedSet}
                />
                <Label htmlFor="mixedSet" className="cursor-pointer">
                  Mixed Set ({Math.round(getMixingPercentage(genDifficulty) * 100)}% unrelated items - {genDifficulty === 'beginner' ? 'low' : genDifficulty === 'intermediate' ? 'moderate' : genDifficulty === 'advanced' ? 'high' : 'very high'} mixing)
                </Label>
              </div>

              <Button
                onClick={handleAutoGenerate}
                disabled={isGenerating}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate {sampleSize} Data Points
                  </>
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ingested Data ({(project.raw_inputs || []).length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {(project.raw_inputs || []).map((input, index) => (
              <div key={index} className="p-4 bg-slate-50 rounded-lg border flex justify-between">
                <div className="flex-1">
                  <p className="text-sm text-slate-700 mb-2">{input.content}</p>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className="text-xs">{input.source}</Badge>
                    <Badge variant="outline" className="text-xs">{input.type}</Badge>
                    {input.provenance?.is_unrelated && (
                      <Badge className="text-xs bg-amber-100 text-amber-700">Unrelated</Badge>
                    )}
                    {input.type === 'generated' && (
                      <Badge className="text-xs bg-purple-100 text-purple-700">
                        AI • {Math.round((input.provenance?.difficulty_score || 0) * 100)}%
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-xs">
                      {new Date(input.timestamp).toLocaleDateString()}
                    </Badge>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteInputMutation.mutate(index)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
            {(project.raw_inputs || []).length === 0 && (
              <p className="text-center text-slate-500 py-8">No data ingested yet</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}