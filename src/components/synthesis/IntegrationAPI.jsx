import { base44 } from "@/api/base44Client";

/**
 * Integration API for cross-module communication
 * Allows Scenario, Logic, and Legal modules to interact with Systems Synthesis
 */

// Export project data for other modules
export const exportProjectData = async (projectId) => {
  const project = await base44.entities.SystemsSynthesis.filter({ id: projectId });
  if (project.length === 0) throw new Error("Project not found");

  return {
    nodes: project[0].raw_inputs || [],
    edges: project[0].relationships || [],
    patterns: project[0].patterns || [],
    proposals: project[0].proposals || [],
    metadata: {
      domain: project[0].domain,
      name: project[0].name,
      created_date: project[0].created_date
    }
  };
};

// Send facts to Scenario Analysis module
export const sendToScenarioModule = async (projectId, selectedNodes = []) => {
  const data = await exportProjectData(projectId);
  
  const facts = selectedNodes.length > 0 
    ? data.nodes.filter((_, i) => selectedNodes.includes(i))
    : data.nodes;

  // Create a scenario exercise with these facts
  const scenarioContent = facts.map(f => f.content).join('\n\n');
  
  return {
    content: scenarioContent,
    metadata: {
      source: 'systems_synthesis',
      project_id: projectId,
      node_count: facts.length
    }
  };
};

// Receive legal constraints from Legal Reasoning module
export const receiveLegalConstraints = async (projectId, legalData) => {
  const project = await base44.entities.SystemsSynthesis.filter({ id: projectId });
  if (project.length === 0) throw new Error("Project not found");

  const currentInputs = project[0].raw_inputs || [];
  
  // Add legal constraints as new facts with special annotation
  const legalFacts = legalData.constraints.map(constraint => ({
    content: constraint.text,
    source: 'legal_reasoning_module',
    type: 'imported',
    classification: {
      primary_bucket: constraint.is_assumption ? 'assumption' : 'constraint',
      confidence: 1.0,
      reasoning: `Legal constraint from ${constraint.jurisdiction || 'general law'}`,
      manually_edited: false
    },
    legal_metadata: {
      jurisdiction: constraint.jurisdiction,
      code_reference: constraint.code_reference,
      severity: constraint.severity || 'medium'
    }
  }));

  await base44.entities.SystemsSynthesis.update(projectId, {
    raw_inputs: [...currentInputs, ...legalFacts],
    integration_metadata: {
      ...project[0].integration_metadata,
      legal_constraints_imported: new Date().toISOString(),
      legal_constraint_count: legalFacts.length
    }
  });

  return { success: true, imported: legalFacts.length };
};

// Push facts from other modules to Systems Synthesis
export const pushFacts = async (projectId, facts, sourceModule) => {
  const project = await base44.entities.SystemsSynthesis.filter({ id: projectId });
  if (project.length === 0) throw new Error("Project not found");

  const currentInputs = project[0].raw_inputs || [];
  
  const newFacts = facts.map(fact => ({
    content: typeof fact === 'string' ? fact : fact.content,
    source: sourceModule,
    type: 'imported',
    classification: fact.classification || null
  }));

  await base44.entities.SystemsSynthesis.update(projectId, {
    raw_inputs: [...currentInputs, ...newFacts]
  });

  return { success: true, imported: newFacts.length };
};

// Pull graph data for external tools
export const pullGraphData = async (projectId, format = 'json') => {
  const data = await exportProjectData(projectId);

  if (format === 'json') {
    return {
      nodes: data.nodes.map((node, i) => ({
        id: i,
        label: node.content,
        bucket: node.classification?.primary_bucket,
        metadata: node
      })),
      edges: data.edges.map(edge => ({
        source: edge.from_index,
        target: edge.to_index,
        type: edge.type,
        weight: edge.confidence
      }))
    };
  }

  if (format === 'graphml') {
    // GraphML format for external graph tools
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<graphml xmlns="http://graphml.graphdrawing.org/xmlns">\n';
    xml += '  <graph id="G" edgedefault="directed">\n';
    
    data.nodes.forEach((node, i) => {
      xml += `    <node id="n${i}"><data key="label">${node.content}</data></node>\n`;
    });

    data.edges.forEach((edge, i) => {
      xml += `    <edge id="e${i}" source="n${edge.from_index}" target="n${edge.to_index}"/>\n`;
    });

    xml += '  </graph>\n</graphml>';
    return xml;
  }

  throw new Error(`Unsupported format: ${format}`);
};