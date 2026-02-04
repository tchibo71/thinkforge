import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, Plus, Trash2, Sparkles, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function InputIngestion({ project, user }) {
  const [singleLineInput, setSingleLineInput] = useState("");
  const [multiLineInput, setMultiLineInput] = useState("");
  const [source, setSource] = useState("");
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const queryClient = useQueryClient();

  const addInputsMutation = useMutation({
    mutationFn: async (newInputs) => {
      if (!newInputs || newInputs.length === 0) {
        throw new Error('No inputs to add');
      }

      console.log('[InputIngestion] Adding', newInputs.length, 'inputs');

      const existingInputs = project.raw_inputs || [];
      const updatedProject = await base44.entities.SystemsSynthesis.update(project.id, {
        raw_inputs: [...existingInputs, ...newInputs],
        status: "in_progress"
      });

      console.log('[InputIngestion] SUCCESS - Added inputs');
      return { updatedProject, addedCount: newInputs.length };
    },
    onSuccess: ({ updatedProject, addedCount }) => {
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis', user.email] });
      
      setSingleLineInput("");
      setMultiLineInput("");
      setSource("");
      setError(null);
      setSuccess(`✓ Added ${addedCount} fact${addedCount > 1 ? 's' : ''}! Total: ${(updatedProject.raw_inputs || []).length}`);
      
      setTimeout(() => setSuccess(null), 3000);
    },
    onError: (error) => {
      console.error('[InputIngestion] ERROR:', error);
      setError(error.message || 'Failed to add inputs');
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
    onSuccess: (updatedProject) => {
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis', user.email] });
    }
  });

  const handleSingleLineAdd = () => {
    const trimmed = singleLineInput.trim();
    
    if (!trimmed) {
      setError("Please enter a fact");
      return;
    }

    if (trimmed.length < 10) {
      setError("Fact is too short. Please provide a meaningful statement.");
      return;
    }

    addInputsMutation.mutate([{
      content: trimmed,
      source: source.trim() || "Manual Entry",
      timestamp: new Date().toISOString(),
      user_id: user.email,
      type: "manual"
    }]);
  };

  const handleMultiLineAdd = () => {
    const lines = multiLineInput
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.length >= 10); // Filter short/empty lines

    if (lines.length === 0) {
      setError("No valid facts found. Each line must be at least 10 characters.");
      return;
    }

    const inputs = lines.map(line => ({
      content: line,
      source: source.trim() || "Bulk Entry",
      timestamp: new Date().toISOString(),
      user_id: user.email,
      type: "manual"
    }));

    addInputsMutation.mutate(inputs);
  };

  const handleFileUpload = async (e) => {
    const uploadedFile = e.target.files[0];
    if (!uploadedFile) return;

    setError(null);

    try {
      const reader = new FileReader();
      
      reader.onerror = () => {
        setError('Failed to read file');
      };

      reader.onload = async (event) => {
        try {
          const text = event.target.result;
          let parsedInputs = [];

          // JSON parsing
          if (uploadedFile.name.endsWith('.json')) {
            try {
              const json = JSON.parse(text);
              if (Array.isArray(json)) {
                parsedInputs = json.map(item => 
                  typeof item === 'string' ? item : (item.content || item.fact || JSON.stringify(item))
                );
              } else if (json.facts && Array.isArray(json.facts)) {
                parsedInputs = json.facts;
              } else {
                parsedInputs = [text];
              }
            } catch (parseError) {
              setError('Invalid JSON file format');
              return;
            }
          } 
          // CSV/TXT parsing
          else {
            parsedInputs = text
              .split('\n')
              .map(l => l.trim())
              .filter(l => l.length >= 10); // Filter short lines
          }

          if (parsedInputs.length === 0) {
            setError('No valid facts found in file');
            return;
          }

          const inputs = parsedInputs.map(content => ({
            content: typeof content === 'string' ? content.trim() : String(content).trim(),
            source: uploadedFile.name,
            timestamp: new Date().toISOString(),
            user_id: user.email,
            type: "file_upload"
          }));

          addInputsMutation.mutate(inputs);
        } catch (err) {
          setError('Error processing file: ' + err.message);
        }
      };

      reader.readAsText(uploadedFile);
    } catch (err) {
      setError('Failed to upload file: ' + err.message);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5 text-indigo-600" />
            Input Ingestion
          </CardTitle>
          <p className="text-sm text-slate-600">
            Add facts manually or via file upload
          </p>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert className="bg-green-50 border-green-200 text-green-800 mb-4">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          <Tabs defaultValue="single" className="w-full">
            <TabsList className="grid grid-cols-3 mb-4">
              <TabsTrigger value="single">Single Fact</TabsTrigger>
              <TabsTrigger value="multi">Bulk Entry</TabsTrigger>
              <TabsTrigger value="file">File Upload</TabsTrigger>
            </TabsList>

            <TabsContent value="single" className="space-y-4">
              <div>
                <Label>Fact or Observation</Label>
                <Input
                  value={singleLineInput}
                  onChange={(e) => {
                    setSingleLineInput(e.target.value);
                    setError(null);
                  }}
                  placeholder="Enter a single fact (min 10 characters)..."
                  onKeyPress={(e) => e.key === 'Enter' && handleSingleLineAdd()}
                  disabled={addInputsMutation.isPending}
                />
              </div>
              <div>
                <Label>Source (optional)</Label>
                <Input
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="e.g., Meeting Notes, Research Report"
                  disabled={addInputsMutation.isPending}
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
                <Label>Multiple Facts (one per line)</Label>
                <Textarea
                  value={multiLineInput}
                  onChange={(e) => {
                    setMultiLineInput(e.target.value);
                    setError(null);
                  }}
                  placeholder="Paste multiple facts, one per line&#10;Each line becomes a separate fact&#10;Empty lines are ignored"
                  className="min-h-[150px] font-mono text-sm"
                  disabled={addInputsMutation.isPending}
                />
                <p className="text-xs text-slate-500 mt-1">
                  {multiLineInput.split('\n').filter(l => l.trim().length >= 10).length} valid facts detected
                </p>
              </div>
              <div>
                <Label>Source (optional)</Label>
                <Input
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="e.g., Brainstorm Session"
                  disabled={addInputsMutation.isPending}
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
                <Label>Upload File</Label>
                <Input
                  type="file"
                  accept=".txt,.csv,.json"
                  onChange={handleFileUpload}
                  disabled={addInputsMutation.isPending}
                  className="cursor-pointer"
                />
                <div className="mt-3 text-xs text-slate-600 space-y-1">
                  <p><strong>Supported formats:</strong></p>
                  <p>• <strong>.txt / .csv</strong> → One fact per line</p>
                  <p>• <strong>.json</strong> → Array of strings or objects with "content" field</p>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Current Data ({(project.raw_inputs || []).length} facts)</CardTitle>
        </CardHeader>
        <CardContent>
          {(project.raw_inputs || []).length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-lg border-2 border-dashed border-slate-300">
              <Upload className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="text-slate-600 font-medium">No data yet</p>
              <p className="text-sm text-slate-500">Add your first fact above</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {(project.raw_inputs || []).map((input, index) => (
                <div key={index} className="p-3 bg-slate-50 rounded-lg border flex justify-between items-start gap-3 hover:bg-slate-100 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-800 mb-2 break-words">{input.content}</p>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="outline" className="text-xs">{input.source}</Badge>
                      <Badge variant="outline" className="text-xs capitalize">{input.type}</Badge>
                      <Badge variant="outline" className="text-xs">
                        {new Date(input.timestamp).toLocaleDateString()}
                      </Badge>
                      {input.classification && (
                        <Badge className="text-xs bg-green-100 text-green-700">
                          Classified
                        </Badge>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteInputMutation.mutate(index)}
                    disabled={deleteInputMutation.isPending}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}