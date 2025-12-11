import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Edit2, MessageSquare, GitBranch, Save, X, Check, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { motion, AnimatePresence } from "framer-motion";

const BUCKETS = ['cause', 'effect', 'resource', 'constraint', 'stakeholder', 'risk', 'opportunity', 'assumption', 'dependency', 'unknown'];

export default function EditInterface({ project, user }) {
  const [activeTab, setActiveTab] = useState("edits");
  const [editingNode, setEditingNode] = useState(null);
  const [editedContent, setEditedContent] = useState("");
  const [editedBucket, setEditedBucket] = useState("");
  const [showCommentDialog, setShowCommentDialog] = useState(false);
  const [commentTarget, setCommentTarget] = useState(null);
  const [commentText, setCommentText] = useState("");
  const [isSuggestion, setIsSuggestion] = useState(false);
  const [suggestionData, setSuggestionData] = useState(null);
  const queryClient = useQueryClient();

  const isAdmin = user?.role === 'admin';
  const inputs = project.raw_inputs || [];
  const relationships = project.relationships || [];

  // Fetch comments for this project
  const { data: comments = [] } = useQuery({
    queryKey: ['synthesisComments', project.id],
    queryFn: () => base44.entities.SynthesisComment.filter({ project_id: project.id }),
    initialData: []
  });

  // Save inline edit
  const saveNodeEditMutation = useMutation({
    mutationFn: async () => {
      const updatedInputs = [...inputs];
      updatedInputs[editingNode] = {
        ...updatedInputs[editingNode],
        content: editedContent,
        classification: editedBucket ? {
          ...updatedInputs[editingNode].classification,
          primary_bucket: editedBucket
        } : updatedInputs[editingNode].classification,
        manually_edited: true,
        edited_by: user.email,
        edited_at: new Date().toISOString()
      };

      // Targeted recalculation: find affected relationships
      const affectedRelationships = relationships.filter(r => 
        r.from_index === editingNode || r.to_index === editingNode
      );

      // Create version snapshot
      await base44.entities.SynthesisVersion.create({
        project_id: project.id,
        version_number: (project.version_snapshots || []).length + 1,
        snapshot_data: {
          inputs: inputs,
          relationships: relationships,
          patterns: project.patterns,
          proposals: project.proposals
        },
        change_log: [{
          action: 'edit_node',
          description: `Edited node ${editingNode}`,
          user_email: user.email
        }],
        created_by: user.email
      });

      return base44.entities.SystemsSynthesis.update(project.id, {
        raw_inputs: updatedInputs,
        needs_recalculation: affectedRelationships.length > 0,
        last_edit: {
          type: 'node_edit',
          node_index: editingNode,
          affected_edges: affectedRelationships.length,
          timestamp: new Date().toISOString()
        }
      });
    },
    onSuccess: (updatedProject) => {
      queryClient.setQueryData(['systemsSynthesis', user.email], (oldData) => {
        if (!oldData) return oldData;
        return oldData.map(p => p.id === project.id ? updatedProject : p);
      });
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
      setEditingNode(null);
    }
  });

  // Add comment or suggestion
  const addCommentMutation = useMutation({
    mutationFn: async () => {
      return base44.entities.SynthesisComment.create({
        project_id: project.id,
        user_email: user.email,
        target_type: commentTarget.type,
        target_id: commentTarget.id.toString(),
        comment_text: commentText,
        is_suggestion: isSuggestion,
        suggestion_data: suggestionData,
        status: 'pending'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['synthesisComments'] });
      setShowCommentDialog(false);
      setCommentText("");
      setIsSuggestion(false);
      setSuggestionData(null);
    }
  });

  // Accept/decline suggestion
  const resolveSuggestionMutation = useMutation({
    mutationFn: async ({ commentId, action }) => {
      const comment = comments.find(c => c.id === commentId);
      
      if (action === 'accept' && comment.is_suggestion) {
        // Apply the suggestion
        const updatedInputs = [...inputs];
        if (comment.target_type === 'node' && comment.suggestion_data) {
          const nodeIdx = parseInt(comment.target_id);
          updatedInputs[nodeIdx] = {
            ...updatedInputs[nodeIdx],
            ...comment.suggestion_data
          };
          
          await base44.entities.SystemsSynthesis.update(project.id, {
            raw_inputs: updatedInputs
          });
        }
      }

      return base44.entities.SynthesisComment.update(commentId, {
        status: action === 'accept' ? 'accepted' : 'declined',
        resolved_by: user.email
      });
    },
    onSuccess: (_, { commentId }) => {
      queryClient.invalidateQueries({ queryKey: ['synthesisComments'] });
      const comment = comments.find(c => c.id === commentId);
      if (comment?.is_suggestion && comment.status === 'accepted') {
        queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
      }
    }
  });

  const startNodeEdit = (index) => {
    setEditingNode(index);
    setEditedContent(inputs[index].content);
    setEditedBucket(inputs[index].classification?.primary_bucket || "");
  };

  const openCommentDialog = (type, id) => {
    setCommentTarget({ type, id });
    setShowCommentDialog(true);
  };

  const pendingSuggestions = comments.filter(c => c.is_suggestion && c.status === 'pending');
  const nodeComments = comments.filter(c => c.target_type === 'node');

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Edit2 className="w-5 h-5" />
          Edit & Collaboration
        </CardTitle>
        <p className="text-sm text-slate-600">
          In-line edits with targeted recalculation and collaboration
        </p>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-3 mb-4">
            <TabsTrigger value="edits">
              Edits ({inputs.length})
            </TabsTrigger>
            <TabsTrigger value="comments">
              Comments ({nodeComments.length})
            </TabsTrigger>
            <TabsTrigger value="suggestions">
              Suggestions ({pendingSuggestions.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="edits" className="space-y-3 max-h-[500px] overflow-y-auto">
            {inputs.map((inp, index) => (
              <div key={index} className="p-3 bg-slate-50 rounded-lg border">
                {editingNode === index ? (
                  <div className="space-y-3">
                    <Input
                      value={editedContent}
                      onChange={(e) => setEditedContent(e.target.value)}
                      placeholder="Edit fact content"
                    />
                    <Select value={editedBucket} onValueChange={setEditedBucket}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select bucket" />
                      </SelectTrigger>
                      <SelectContent>
                        {BUCKETS.map(bucket => (
                          <SelectItem key={bucket} value={bucket}>{bucket}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => saveNodeEditMutation.mutate()}
                        disabled={saveNodeEditMutation.isPending}
                        className="bg-green-600"
                      >
                        <Check className="w-4 h-4 mr-2" />
                        Save
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingNode(null)}>
                        <X className="w-4 h-4 mr-2" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline">[{index}]</Badge>
                        {inp.classification?.primary_bucket && (
                          <Badge className="text-xs">{inp.classification.primary_bucket}</Badge>
                        )}
                        {inp.manually_edited && (
                          <Badge className="text-xs bg-blue-100 text-blue-700">Edited</Badge>
                        )}
                      </div>
                      <p className="text-sm text-slate-700">{inp.content}</p>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" onClick={() => startNodeEdit(index)}>
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => openCommentDialog('node', index)}>
                        <MessageSquare className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </TabsContent>

          <TabsContent value="comments" className="space-y-3 max-h-[500px] overflow-y-auto">
            {nodeComments.map((comment) => (
              <motion.div
                key={comment.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-blue-50 rounded-lg border"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <Badge>{comment.target_type} [{comment.target_id}]</Badge>
                    <p className="text-xs text-slate-600 mt-1">{comment.user_email}</p>
                  </div>
                  <Badge variant="outline">{comment.status}</Badge>
                </div>
                <p className="text-sm text-slate-700">{comment.comment_text}</p>
                <p className="text-xs text-slate-500 mt-2">
                  {new Date(comment.created_date).toLocaleString()}
                </p>
              </motion.div>
            ))}
            {nodeComments.length === 0 && (
              <p className="text-center text-slate-500 py-8">No comments yet</p>
            )}
          </TabsContent>

          <TabsContent value="suggestions" className="space-y-3 max-h-[500px] overflow-y-auto">
            {pendingSuggestions.map((suggestion) => (
              <motion.div
                key={suggestion.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-purple-50 rounded-lg border-2 border-purple-300"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <Badge className="bg-purple-600 text-white">
                      {suggestion.target_type} [{suggestion.target_id}]
                    </Badge>
                    <p className="text-xs text-slate-600 mt-1">
                      Suggested by {suggestion.user_email}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-slate-700 mb-3">{suggestion.comment_text}</p>
                {suggestion.suggestion_data && (
                  <div className="p-2 bg-white rounded border mb-3">
                    <p className="text-xs font-mono">
                      {JSON.stringify(suggestion.suggestion_data, null, 2)}
                    </p>
                  </div>
                )}
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => resolveSuggestionMutation.mutate({ commentId: suggestion.id, action: 'accept' })}
                    disabled={resolveSuggestionMutation.isPending || !isAdmin}
                    className="bg-green-600"
                  >
                    <Check className="w-4 h-4 mr-2" />
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => resolveSuggestionMutation.mutate({ commentId: suggestion.id, action: 'decline' })}
                    disabled={resolveSuggestionMutation.isPending || !isAdmin}
                  >
                    <X className="w-4 h-4 mr-2" />
                    Decline
                  </Button>
                </div>
              </motion.div>
            ))}
            {pendingSuggestions.length === 0 && (
              <p className="text-center text-slate-500 py-8">No pending suggestions</p>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>

      {/* Comment Dialog */}
      <Dialog open={showCommentDialog} onOpenChange={setShowCommentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Add {isSuggestion ? 'Suggestion' : 'Comment'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isSuggestion}
                onChange={(e) => setIsSuggestion(e.target.checked)}
                id="is-suggestion"
              />
              <label htmlFor="is-suggestion" className="text-sm">
                This is a suggested edit
              </label>
            </div>
            <Textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Enter your comment or suggestion..."
              rows={4}
            />
            {isSuggestion && (
              <Textarea
                value={suggestionData ? JSON.stringify(suggestionData) : ""}
                onChange={(e) => {
                  try {
                    setSuggestionData(JSON.parse(e.target.value));
                  } catch {}
                }}
                placeholder='{"content": "new content", "classification": {"primary_bucket": "cause"}}'
                rows={3}
              />
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCommentDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => addCommentMutation.mutate()}
              disabled={addCommentMutation.isPending || !commentText}
            >
              {addCommentMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                'Add'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}