import { base44 } from "@/api/base44Client";

// Generate anonymous session ID
const getSessionId = () => {
  let sessionId = sessionStorage.getItem('synthesis_session_id');
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('synthesis_session_id', sessionId);
  }
  return sessionId;
};

export const trackEvent = async (eventType, metadata = {}, project = null) => {
  try {
    await base44.entities.SynthesisTelemetry.create({
      event_type: eventType,
      project_id: project?.id || null,
      metadata: metadata,
      domain: project?.domain || null,
      difficulty: project?.difficulty || null,
      session_id: getSessionId()
    });
  } catch (error) {
    console.error('Telemetry tracking failed:', error);
  }
};

export const trackClassificationChange = (project, nodeIndex, oldBucket, newBucket) => {
  trackEvent('classification_changed', {
    node_index: nodeIndex,
    old_bucket: oldBucket,
    new_bucket: newBucket
  }, project);
};

export const trackRelationshipAccepted = (project, relationship) => {
  trackEvent('relationship_accepted', {
    type: relationship.type,
    confidence: relationship.confidence
  }, project);
};

export const trackRelationshipRejected = (project, relationship) => {
  trackEvent('relationship_rejected', {
    type: relationship.type,
    confidence: relationship.confidence
  }, project);
};

export const trackOptimizationRun = (project, objective, suggestions) => {
  trackEvent('optimization_run', {
    objective: objective,
    suggestions_count: suggestions.length
  }, project);
};

export const trackExport = (project, formats) => {
  trackEvent('export_made', {
    formats: formats
  }, project);
};

export const trackError = (error, context = {}) => {
  trackEvent('error_logged', {
    error_message: error.message || String(error),
    context: context
  }, null);
};

export const trackPracticeCompleted = (exerciseId, score) => {
  trackEvent('practice_completed', {
    exercise_id: exerciseId,
    score: score
  }, null);
};

export const trackVisualizationViewed = (project, viewType) => {
  trackEvent('visualization_viewed', {
    view_type: viewType
  }, project);
};